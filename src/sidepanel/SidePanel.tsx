import { Bot, ExternalLink, RotateCcw, Save, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { EntitiProject, ProjectAsset } from '../types/project';
import type { CapturedChatGptImage, CapturedFlowVideo, CaptureFlowResponse, RuntimeResponse } from '../types/message';
import { Button } from '../ui/Button';
import { StatusChip } from '../ui/StatusChip';
import { getActiveProject, getAllProjects, setActiveProject, updateProject } from '../storage/chromeStorage';
import { createAssetFromDataUrl } from '../storage/assetStore';
import { sendRuntimeMessage } from '../messaging/messageBus';
import { buildProductImagePrompt } from '../pipeline/promptBuilder';
import { ProjectTab } from './tabs/ProjectTab';
import { ImagesTab } from './tabs/ImagesTab';
import { FlowTab } from './tabs/FlowTab';
import { ClipsTab } from './tabs/ClipsTab';
import { ExportTab } from './tabs/ExportTab';
import { SettingsTab } from './tabs/SettingsTab';

export type TabId = 'project' | 'images' | 'flow' | 'clips' | 'export' | 'settings';

const tabs: Array<{ id: TabId; label: string }> = [
  { id: 'project', label: 'Project' },
  { id: 'flow', label: 'Flow' },
  { id: 'images', label: 'Images' },
  { id: 'clips', label: 'Clips' },
  { id: 'export', label: 'Export' },
  { id: 'settings', label: 'Settings' }
];

type AgentLogLevel = 'info' | 'success' | 'warning' | 'error';

const AGENT_STOPPED_MESSAGE = 'Agent đã dừng theo yêu cầu người dùng.';

export function SidePanel() {
  const [project, setProject] = useState<EntitiProject | undefined>();
  const [projects, setProjects] = useState<EntitiProject[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>('project');
  const [notice, setNotice] = useState('');
  const [agentRunning, setAgentRunning] = useState(false);
  const [pendingFlowProjectUrl, setPendingFlowProjectUrl] = useState('');
  const [pendingFlowProjectTitle, setPendingFlowProjectTitle] = useState('');
  const [manualFlowUrl, setManualFlowUrl] = useState('');
  const [agentLogs, setAgentLogs] = useState<Array<{ id: string; at: string; message: string; level: AgentLogLevel }>>([]);
  const agentStopRequestedRef = useRef(false);

  useEffect(() => {
    void Promise.all([getActiveProject(), getAllProjects()]).then(([active, all]) => {
      setProject(active);
      setProjects(all);
    });
  }, []);

  async function persist(next: EntitiProject, message = 'Đã lưu project.') {
    await updateProject(next);
    setProject(next);
    setProjects(await getAllProjects());
    setNotice(message);
  }

  function pushAgentLog(message: string, level: AgentLogLevel = 'info') {
    setNotice(message);
    setAgentLogs((current) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        at: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        message,
        level
      },
      ...current
    ].slice(0, 60));
  }

  async function chooseProject(projectId: string) {
    const selected = projects.find((item) => item.id === projectId);
    if (!selected) return;
    await setActiveProject(projectId);
    setProject(selected);
    setPendingFlowProjectUrl('');
    setPendingFlowProjectTitle('');
    setManualFlowUrl('');
    setNotice(`Đã chọn project: ${selected.title}`);
  }

  function reset() {
    if (!confirm('Reset project hiện tại khỏi side panel? Dữ liệu đã lưu trong extension vẫn còn trừ khi bạn reset toàn bộ ở Settings.')) return;
    setProject(undefined);
    setActiveTab('project');
  }

  function imageTasks(current: EntitiProject) {
    return [
      ...current.characters.map((character) => ({
        id: character.id,
        type: 'character' as const,
        title: `${character.id} character reference`,
        prompt: character.imagePrompt,
        linkedCharacterId: character.id,
        linkedSceneId: undefined
      })),
      {
        id: 'SP_01',
        type: 'product' as const,
        title: 'Product reference',
        prompt: buildProductImagePrompt(current.product ?? current.title),
        linkedCharacterId: undefined,
        linkedSceneId: undefined
      },
      ...current.scenes.map((scene) => ({
        id: scene.id,
        type: 'scene' as const,
        title: `${scene.id} scene reference`,
        prompt: scene.imagePrompt,
        linkedSceneId: scene.id,
        linkedCharacterId: undefined
      }))
    ];
  }

  function throwIfAgentStopped() {
    if (agentStopRequestedRef.current) throw new Error(AGENT_STOPPED_MESSAGE);
  }

  async function sleep(ms: number) {
    let elapsed = 0;
    while (elapsed < ms) {
      throwIfAgentStopped();
      const step = Math.min(500, ms - elapsed);
      await new Promise((resolve) => setTimeout(resolve, step));
      elapsed += step;
    }
    throwIfAgentStopped();
  }

  async function captureLatestChatGptImageSilently(): Promise<CapturedChatGptImage | undefined> {
    const result = (await sendRuntimeMessage<CapturedChatGptImage>({ type: 'CAPTURE_CHATGPT_LATEST_IMAGE', silent: true })) as RuntimeResponse<CapturedChatGptImage>;
    return result.ok ? result.data : undefined;
  }

  async function captureLatestFlowVideoSilently(flowProjectUrl: string): Promise<CapturedFlowVideo | undefined> {
    const result = (await sendRuntimeMessage<CapturedFlowVideo>({ type: 'FLOW_CAPTURE_LATEST_VIDEO', flowProjectUrl, silent: true })) as RuntimeResponse<CapturedFlowVideo>;
    return result.ok ? result.data : undefined;
  }

  async function pollChatGptImage(taskTitle: string, previousSourceUrl?: string): Promise<CapturedChatGptImage> {
    const maxAttempts = 30;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      throwIfAgentStopped();
      setNotice(`Agent đang chờ ảnh ChatGPT: ${taskTitle} (${attempt + 1}/${maxAttempts})`);
      if (attempt === 0 || (attempt + 1) % 5 === 0) pushAgentLog(`Đang chờ ảnh ChatGPT: ${taskTitle} (${attempt + 1}/${maxAttempts})`);
      await sleep(attempt === 0 ? 14000 : 7000);
      const result = (await sendRuntimeMessage<CapturedChatGptImage>({ type: 'CAPTURE_CHATGPT_LATEST_IMAGE', silent: true })) as RuntimeResponse<CapturedChatGptImage>;
      if (result.ok && result.data?.dataUrl.startsWith('data:image')) {
        if (!previousSourceUrl || !result.data.sourceUrl || result.data.sourceUrl !== previousSourceUrl) {
          pushAgentLog(`Đã capture ảnh ChatGPT: ${taskTitle}`, 'success');
          return result.data;
        }
      }
    }
    throw new Error(`Không capture được ảnh ChatGPT cho ${taskTitle}.`);
  }

  async function pollFlowVideo(flowProjectUrl: string, clipTitle: string, previousSourceUrl?: string): Promise<CapturedFlowVideo> {
    const maxAttempts = 90;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      throwIfAgentStopped();
      setNotice(`Agent đang chờ video Flow: ${clipTitle} (${attempt + 1}/${maxAttempts})`);
      if (attempt === 0 || (attempt + 1) % 6 === 0) pushAgentLog(`Đang chờ video Flow: ${clipTitle} (${attempt + 1}/${maxAttempts})`);
      await sleep(attempt === 0 ? 20000 : 10000);
      const result = (await sendRuntimeMessage<CapturedFlowVideo>({ type: 'FLOW_CAPTURE_LATEST_VIDEO', flowProjectUrl, silent: true })) as RuntimeResponse<CapturedFlowVideo>;
      if (result.ok && result.data?.dataUrl.startsWith('data:video')) {
        if (!previousSourceUrl || !result.data.sourceUrl || result.data.sourceUrl !== previousSourceUrl) {
          pushAgentLog(`Đã capture video Flow: ${clipTitle}`, 'success');
          return result.data;
        }
      }
    }
    throw new Error(`Không capture được video Flow cho ${clipTitle}.`);
  }

  async function saveFlowProject(url: string, title?: string) {
    if (!url.startsWith('https://labs.google/fx/tools/flow')) {
      setNotice('Flow URL phải thuộc https://labs.google/fx/tools/flow');
      return;
    }
    if (project) {
      await persist({ ...project, status: 'flow_project_ready', flowProjectUrl: url, flowProjectTitle: title, flowProjectConfirmedAt: new Date().toISOString() }, 'Đã lưu Flow project ở đầu luồng.');
      return;
    }
    setPendingFlowProjectUrl(url);
    setPendingFlowProjectTitle(title ?? '');
    setNotice('Đã giữ Flow project. Bước tiếp theo: tạo kịch bản.');
  }

  async function captureFlowProjectFromActiveTab() {
    const result = (await sendRuntimeMessage<CaptureFlowResponse>({ type: 'CAPTURE_FLOW_PROJECT' })) as RuntimeResponse<CaptureFlowResponse>;
    if (!result.ok || !result.data) {
      setNotice(result.error ?? 'Không capture được Flow project.');
      return;
    }
    if (result.data.confidence !== 'project') {
      setNotice(result.data.message);
      return;
    }
    await saveFlowProject(result.data.url, result.data.title);
  }

  async function saveManualFlowProject() {
    await saveFlowProject(manualFlowUrl.trim());
  }

  async function clearFlowProject() {
    if (project?.flowProjectUrl) {
      const { flowProjectUrl, flowProjectTitle, flowProjectConfirmedAt, ...rest } = project;
      await persist({ ...rest, status: 'flow_project_needed' }, 'Đã clear Flow project.');
      return;
    }
    setPendingFlowProjectUrl('');
    setPendingFlowProjectTitle('');
    setManualFlowUrl('');
    setNotice('Đã clear Flow project đang giữ.');
  }

  function upsertCapturedAsset(current: EntitiProject, asset: ProjectAsset, task: ReturnType<typeof imageTasks>[number]): EntitiProject {
    const nextAsset = {
      ...asset,
      id: task.id,
      linkedCharacterId: task.linkedCharacterId,
      linkedSceneId: task.linkedSceneId
    };
    const characters = current.characters.map((character) => (character.id === task.linkedCharacterId ? { ...character, assetId: task.id } : character));
    const scenes = current.scenes.map((scene) => (scene.id === task.linkedSceneId ? { ...scene, assetId: task.id } : scene));
    const clips = current.clips.map((clip) => {
      const belongsToClip =
        task.type === 'product' ||
        (task.linkedCharacterId ? clip.characterIds.includes(task.linkedCharacterId) : false) ||
        (task.linkedSceneId ? clip.sceneId === task.linkedSceneId : false);
      return {
        ...clip,
        requiredAssetIds: belongsToClip ? Array.from(new Set([...clip.requiredAssetIds, task.id])) : clip.requiredAssetIds,
        status: 'image_ready' as const
      };
    });
    return {
      ...current,
      status: 'images_ready',
      assets: [...current.assets.filter((item) => item.id !== task.id), nextAsset],
      characters,
      scenes,
      clips
    };
  }

  async function runAgentMvp() {
    if (!project) return;
    if (!project.flowProjectUrl) {
      setNotice('Chọn/capture Google Flow project ở đầu panel trước khi chạy Agent.');
      return;
    }

    agentStopRequestedRef.current = false;
    setAgentLogs([]);
    setAgentRunning(true);
    let current = project;
    try {
      pushAgentLog(`Bắt đầu Agent cho project: ${current.title}`);
      const savedFlowProjectUrl = current.flowProjectUrl;
      if (!savedFlowProjectUrl) throw new Error('Chưa có Google Flow project để Agent chạy.');
      if (!current.settings.autoClickGenerate) {
        pushAgentLog('Bật Auto Click Generate cho lần chạy này.');
        current = { ...current, settings: { ...current.settings, autoClickGenerate: true } };
        await updateProject(current);
        setProject(current);
      }
      setActiveTab('images');
      const tasks = imageTasks(current);
      for (const [index, task] of tasks.entries()) {
        throwIfAgentStopped();
        const existing = current.assets.find((asset) => asset.id === task.id && asset.blobKey);
        if (existing) {
          pushAgentLog(`Bỏ qua ảnh đã có (${index + 1}/${tasks.length}): ${task.title}`, 'success');
          continue;
        }
        pushAgentLog(`Tạo ảnh reference (${index + 1}/${tasks.length}): ${task.title}`);
        const previousImage = await captureLatestChatGptImageSilently();
        await sendRuntimeMessage({ type: 'FILL_CHATGPT_PROMPT', prompt: task.prompt, autoSubmit: true, silent: true });
        const captured = await pollChatGptImage(task.title, previousImage?.sourceUrl);
        const asset = await createAssetFromDataUrl(captured.dataUrl, {
          id: task.id,
          type: task.type,
          name: task.title,
          source: 'chatgpt',
          mimeType: captured.mimeType,
          sourceUrl: captured.sourceUrl,
          linkedCharacterId: task.linkedCharacterId,
          linkedSceneId: task.linkedSceneId
        });
        current = upsertCapturedAsset(current, asset, task);
        await updateProject(current);
        setProject(current);
      }

      setActiveTab('clips');
      for (const [index, clip] of current.clips.entries()) {
        throwIfAgentStopped();
        if (clip.outputAssetId) {
          pushAgentLog(`Bỏ qua clip đã có output (${index + 1}/${current.clips.length}): ${clip.title}`, 'success');
          continue;
        }
        const referenceImages = clip.requiredAssetIds
          .map((id) => current.assets.find((asset) => asset.id === id))
          .filter((asset): asset is ProjectAsset => Boolean(asset?.dataUrl?.startsWith('data:image')))
          .map((asset) => ({ name: `${asset.id}.png`, dataUrl: asset.dataUrl!, mimeType: asset.mimeType ?? 'image/png' }));
        pushAgentLog(`Tạo video Flow (${index + 1}/${current.clips.length}): clip ${clip.index} - ${clip.title}`);
        const previousVideo = await captureLatestFlowVideoSilently(savedFlowProjectUrl);
        await sendRuntimeMessage({
          type: 'FILL_FLOW_PROMPT',
          prompt: `${clip.flowVideoPrompt}\n\nNegative prompt: ${clip.negativePrompt}`,
          flowProjectUrl: savedFlowProjectUrl,
          referenceImages,
          autoGenerate: true,
          silent: true
        });
        const capturedVideo = await pollFlowVideo(savedFlowProjectUrl, clip.title, previousVideo?.sourceUrl);
        const outputAsset = await createAssetFromDataUrl(capturedVideo.dataUrl, {
          type: 'other',
          name: `Flow output clip ${clip.index}.mp4`,
          source: 'flow',
          mimeType: capturedVideo.mimeType,
          sourceUrl: capturedVideo.sourceUrl,
          linkedClipId: clip.id
        });
        if (current.settings.agentAutoDownload) {
          pushAgentLog(`Đang tải output clip ${clip.index} về Downloads.`);
          await sendRuntimeMessage({ type: 'DOWNLOAD_DATA_URL', filename: `entiti-oneprompt/clip-${clip.index}.mp4`, dataUrl: capturedVideo.dataUrl });
        }
        current = {
          ...current,
          status: 'creating_clips',
          assets: [...current.assets, outputAsset],
          clips: current.clips.map((item) => (item.id === clip.id ? { ...item, status: 'downloaded', generatedAt: new Date().toISOString(), outputAssetId: outputAsset.id } : item))
        };
        await updateProject(current);
        setProject(current);
        pushAgentLog(`Đã lưu output clip ${clip.index}.`, 'success');
      }

      current = { ...current, status: 'completed' };
      await persist(current, 'Agent MVP đã hoàn tất pipeline và lưu output clip.');
      pushAgentLog('Agent hoàn tất toàn bộ pipeline.', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Agent MVP bị dừng bởi lỗi không xác định.';
      if (message === AGENT_STOPPED_MESSAGE) {
        await persist(current, AGENT_STOPPED_MESSAGE);
        pushAgentLog(AGENT_STOPPED_MESSAGE, 'warning');
      } else {
        await persist({ ...current, status: 'error' }, message);
        pushAgentLog(message, 'error');
      }
    } finally {
      agentStopRequestedRef.current = false;
      setAgentRunning(false);
    }
  }

  function stopAgent() {
    if (!agentRunning) return;
    agentStopRequestedRef.current = true;
    pushAgentLog('Đang yêu cầu tắt bot. Agent sẽ dừng ở điểm kiểm tra kế tiếp.', 'warning');
  }

  const currentFlowProjectUrl = project ? project.flowProjectUrl : pendingFlowProjectUrl;
  const currentFlowProjectTitle = project ? project.flowProjectTitle : pendingFlowProjectTitle;
  const hasGeneratedScript = Boolean(project?.clips.length);

  return (
    <div className="flex min-h-screen flex-col bg-entiti-background text-white">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-entiti-panel px-3 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-normal text-entiti-accent">Entiti OnePrompt</div>
            <h1 className="truncate text-base font-bold">{project?.title ?? 'AI TVC Pipeline Extension'}</h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <StatusChip status={project?.status ?? 'draft'} />
              <StatusChip status={project?.flowProjectUrl ? 'flow_project_ready' : 'flow_project_needed'} />
            </div>
            {projects.length > 0 ? (
              <select
                className="mt-2 w-full rounded-md border border-white/10 bg-black/30 p-2 text-xs text-white"
                value={project?.id ?? ''}
                onChange={(event) => chooseProject(event.target.value)}
              >
                <option value="" disabled>Chọn project</option>
                {projects.map((item) => (
                  <option key={item.id} value={item.id}>{item.title}</option>
                ))}
              </select>
            ) : null}
          </div>
        </div>

        <div className="mt-3 rounded-md border border-white/10 bg-black/20 p-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase text-entiti-accent">1. Flow project</div>
              <div className="mt-1 font-mono text-[11px] leading-4 text-white/50">
                {currentFlowProjectUrl || 'Chọn hoặc capture Google Flow project trước khi tạo kịch bản.'}
              </div>
              {currentFlowProjectTitle ? <div className="mt-1 truncate text-[11px] text-white/40">{currentFlowProjectTitle}</div> : null}
            </div>
            <StatusChip status={currentFlowProjectUrl ? 'flow_project_ready' : 'flow_project_needed'} />
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="ghost" icon={<ExternalLink size={13} />} onClick={() => sendRuntimeMessage({ type: 'OPEN_FLOW_HOME' })}>Open Flow</Button>
            <Button variant="primary" onClick={captureFlowProjectFromActiveTab}>Capture Flow</Button>
            {currentFlowProjectUrl ? (
              <>
                <Button onClick={() => sendRuntimeMessage({ type: 'OPEN_FLOW_PROJECT', flowProjectUrl: currentFlowProjectUrl })}>Open Saved</Button>
                <Button variant="danger" onClick={clearFlowProject}>Clear</Button>
              </>
            ) : null}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-black/30 p-2 font-mono text-[11px] text-white outline-none"
              placeholder="Paste Flow project URL"
              value={manualFlowUrl}
              onChange={(event) => setManualFlowUrl(event.target.value)}
            />
            <Button disabled={!manualFlowUrl.trim()} onClick={saveManualFlowProject}>Save URL</Button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {hasGeneratedScript ? (
            <Button variant="primary" icon={<Bot size={13} />} disabled={!project?.flowProjectUrl || agentRunning} onClick={runAgentMvp}>
              {agentRunning ? 'Agent đang chạy...' : 'Agent'}
            </Button>
          ) : null}
          {agentRunning ? (
            <Button variant="danger" icon={<Square size={13} />} onClick={stopAgent}>Tắt bot</Button>
          ) : null}
          <Button variant="ghost" icon={<ExternalLink size={13} />} onClick={() => sendRuntimeMessage({ type: 'OPEN_CHATGPT' })}>ChatGPT</Button>
          <Button variant="ghost" icon={<ExternalLink size={13} />} onClick={() => sendRuntimeMessage({ type: 'OPEN_FLOW_HOME' })}>Flow</Button>
          <Button variant="ghost" icon={<Save size={13} />} disabled={!project} onClick={() => project && persist(project)}>Save</Button>
          <Button variant="danger" icon={<RotateCcw size={13} />} onClick={reset}>Reset</Button>
        </div>
        {notice ? <div className="mt-2 text-[11px] text-white/45">{notice}</div> : null}
        {agentLogs.length ? (
          <div className="mt-2 rounded-md border border-white/10 bg-black/25 p-2">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="text-[11px] font-bold uppercase text-entiti-accent">Bot log</div>
              <button className="text-[11px] font-semibold text-white/45 hover:text-white" type="button" onClick={() => setAgentLogs([])}>Clear</button>
            </div>
            <div className="max-h-28 space-y-1 overflow-auto pr-1">
              {agentLogs.slice(0, 8).map((log) => (
                <div
                  key={log.id}
                  className={`text-[11px] leading-4 ${
                    log.level === 'success'
                      ? 'text-green-200'
                      : log.level === 'warning'
                        ? 'text-yellow-100'
                        : log.level === 'error'
                          ? 'text-red-200'
                          : 'text-white/55'
                  }`}
                >
                  <span className="font-mono text-white/35">{log.at}</span> {log.message}
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {project && !project.flowProjectUrl ? (
          <div className="mt-2 rounded-md border border-yellow-300/20 bg-yellow-300/10 px-2 py-1.5 text-[11px] leading-4 text-yellow-100">
            Điều tiên quyết: tạo hoặc chọn đúng Google Flow project trước khi làm ảnh và clip.
          </div>
        ) : null}
      </header>

      <nav className="grid grid-cols-6 border-b border-white/10 bg-entiti-panel px-2 py-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`rounded-md px-2 py-1.5 text-[11px] font-semibold ${activeTab === tab.id ? 'bg-white text-black' : 'text-white/55 hover:bg-white/5 hover:text-white'}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <main className="scrollbar-thin flex-1 overflow-auto p-3">
        {activeTab === 'project' && (
          <ProjectTab
            project={project}
            pendingFlowProjectUrl={pendingFlowProjectUrl}
            pendingFlowProjectTitle={pendingFlowProjectTitle}
            onFlowConsumed={() => {
              setPendingFlowProjectUrl('');
              setPendingFlowProjectTitle('');
              setManualFlowUrl('');
            }}
            onProject={(next) => persist(next)}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'images' && <ImagesTab project={project} onProject={persist} />}
        {activeTab === 'flow' && <FlowTab project={project} onProject={persist} />}
        {activeTab === 'clips' && <ClipsTab project={project} onProject={persist} />}
        {activeTab === 'export' && <ExportTab project={project} />}
        {activeTab === 'settings' && <SettingsTab project={project} onProject={persist} onProjectCleared={() => setProject(undefined)} />}
      </main>
    </div>
  );
}
