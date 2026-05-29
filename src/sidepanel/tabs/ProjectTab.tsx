import { Brain, Trash2, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import type { EntitiProject, ProjectAsset } from '../../types/project';
import type { CapturedChatGptText, RuntimeResponse } from '../../types/message';
import { sendRuntimeMessage } from '../../messaging/messageBus';
import { createAssetFromFile, fileToDataUrl } from '../../storage/assetStore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { WarningBox } from '../../ui/WarningBox';
import { createTVCPlanFromInput } from '../../pipeline/tvcPlanner';
import { buildFlowVideoPrompt } from '../../pipeline/promptBuilder';
import type { TabId } from '../SidePanel';

function scriptClipCount(durationSeconds: number): number {
  return durationSeconds <= 6 ? 2 : durationSeconds <= 15 ? 4 : 6;
}

function isProductReferenceAsset(asset: ProjectAsset): boolean {
  return asset.source === 'manual_upload' && (asset.type === 'product' || asset.type === 'brand');
}

function referenceTypeForFile(file: File): ProjectAsset['type'] {
  if (file.type.startsWith('image/') || file.type.startsWith('video/')) return 'product';
  return 'brand';
}

function referenceSummary(references: ProjectAsset[], referenceNotes: string): string {
  const files = references.length
    ? references.map((asset, index) => `${index + 1}. ${asset.name} (${asset.mimeType ?? 'unknown'}): ${asset.note || 'không có ghi chú riêng'}`).join('\n')
    : 'Chưa có file tham chiếu upload.';
  return [
    'THAM CHIẾU SẢN PHẨM/BRAND:',
    referenceNotes.trim() || 'Không có ghi chú sản phẩm riêng.',
    '',
    'FILE THAM CHIẾU ĐÍNH KÈM/LƯU TRONG ENTITI:',
    files
  ].join('\n');
}

function buildChatGptDirectorPrompt({
  input,
  platform,
  durationSeconds,
  aspectRatio,
  references,
  referenceNotes
}: {
  input: string;
  platform: EntitiProject['platform'];
  durationSeconds: number;
  aspectRatio: EntitiProject['aspectRatio'];
  references: ProjectAsset[];
  referenceNotes: string;
}) {
  const clipCount = scriptClipCount(durationSeconds);
  return [
    'Bạn là đạo diễn TVC senior 20 năm kinh nghiệm kiêm creative strategist performance marketing.',
    'Nhiệm vụ: biến brief sau thành kịch bản TVC có thể đưa thẳng vào pipeline tạo ảnh reference và video Google Flow.',
    '',
    `Nền tảng: ${platform}`,
    `Thời lượng: ${durationSeconds}s`,
    `Tỷ lệ khung hình: ${aspectRatio}`,
    `Số clip/cảnh bắt buộc: ${clipCount}`,
    '',
    referenceSummary(references, referenceNotes),
    '',
    'Nếu có file ảnh/tài liệu đính kèm trong ChatGPT, hãy đọc chúng như reference sản phẩm thật: bao bì, màu sắc, chất liệu, logo, claim, tone thương hiệu, chi tiết không được làm sai.',
    '',
    'BRIEF GỐC:',
    input,
    '',
    'YÊU CẦU ĐẠO DIỄN:',
    '- Clip 01 phải có hook và thấy rõ sản phẩm/dịch vụ trong 2 giây đầu.',
    '- Mỗi clip phải có blocking, camera, ánh sáng, acting, VO, text màn hình, âm thanh/SFX.',
    '- Không viết chung chung. Phải có hành động cụ thể, bối cảnh cụ thể, nhịp dựng cụ thể.',
    '- Kịch bản phải bán được hàng: thấy vấn đề, thấy giải pháp, thấy lợi ích, thấy CTA.',
    '- Viết tiếng Việt, nhưng mô tả hình ảnh/camera đủ rõ để chuyển thành prompt video.',
    '',
    'CHỈ TRẢ LỜI THEO KHUNG SAU, KHÔNG THÊM GIẢI THÍCH NGOÀI KHUNG:',
    'ENTITI_SCRIPT_V1',
    'Tên TVC:',
    'Sản phẩm/Dịch vụ:',
    'Khách hàng mục tiêu:',
    'Insight/Nỗi đau:',
    'Lợi ích chính:',
    'Offer/CTA:',
    'Tone:',
    '',
    Array.from({ length: clipCount }, (_, index) => {
      const clipNumber = String(index + 1).padStart(2, '0');
      const role = index === 0 ? 'hook' : index === clipCount - 1 ? 'cta' : index === 1 ? 'problem' : index === 2 ? 'solution' : index === 3 ? 'proof' : 'offer';
      return [
        `CLIP ${clipNumber} - [tiêu đề ngắn, có ý đồ bán hàng]`,
        `Vai trò: ${role}`,
        `Thời lượng: [mốc thời gian trong tổng ${durationSeconds}s]`,
        'Hình ảnh/Blocking: [mô tả cảnh, chủ thể, hành động, sản phẩm xuất hiện thế nào]',
        'Camera: [góc máy, chuyển động máy, cỡ cảnh, nhịp dựng]',
        'Ánh sáng: [key light, mood, màu ánh sáng, độ tương phản]',
        'VO: [câu voice-over ngắn, tự nhiên, bán hàng nhưng không sáo]',
        'Text màn hình: [text ngắn nhìn được trên video]',
        'Âm thanh/SFX: [music, ambient, foley, transition accent]',
        'Ảnh reference cần tạo: [product/character/scene cần dùng]'
      ].join('\n');
    }).join('\n\n')
  ].join('\n');
}

export function ProjectTab({
  project,
  pendingFlowProjectUrl,
  pendingFlowProjectTitle,
  onFlowConsumed,
  onProject,
  onNavigate
}: {
  project?: EntitiProject;
  pendingFlowProjectUrl?: string;
  pendingFlowProjectTitle?: string;
  onFlowConsumed: () => void;
  onProject: (project: EntitiProject, message?: string) => void;
  onNavigate: (tab: TabId) => void;
}) {
  const [inputMode, setInputMode] = useState<EntitiProject['inputMode']>(project?.inputMode ?? 'idea');
  const [input, setInput] = useState(project?.userInput ?? '');
  const [platform, setPlatform] = useState<EntitiProject['platform']>(project?.platform ?? 'TikTok');
  const [durationSeconds, setDurationSeconds] = useState(project?.durationSeconds ?? 30);
  const [aspectRatio, setAspectRatio] = useState<EntitiProject['aspectRatio']>(project?.aspectRatio ?? '9:16');
  const [directorRunning, setDirectorRunning] = useState(false);
  const [directorMessage, setDirectorMessage] = useState('');
  const [draftReferenceAssets, setDraftReferenceAssets] = useState<ProjectAsset[]>([]);
  const [referenceNotes, setReferenceNotes] = useState(project?.productReferenceNotes ?? '');

  const references = project ? project.assets.filter(isProductReferenceAsset) : draftReferenceAssets;

  useEffect(() => {
    if (project) setReferenceNotes(project.productReferenceNotes ?? '');
  }, [project?.id]);

  function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function captureLatestDirectorText() {
    const result = (await sendRuntimeMessage<CapturedChatGptText>({ type: 'CAPTURE_CHATGPT_LATEST_TEXT', silent: true })) as RuntimeResponse<CapturedChatGptText>;
    return result.ok ? result.data?.text : undefined;
  }

  async function pollDirectorScript(previousText?: string) {
    let lastText = '';
    let stableCount = 0;
    for (let attempt = 0; attempt < 36; attempt += 1) {
      setDirectorMessage(`Đang chờ ChatGPT viết kịch bản (${attempt + 1}/36)...`);
      await sleep(attempt === 0 ? 14000 : 4000);
      const text = await captureLatestDirectorText();
      if (!text || text === previousText || !text.includes('CLIP 01')) continue;
      if (text === lastText) stableCount += 1;
      else {
        lastText = text;
        stableCount = 0;
      }
      if (stableCount >= 2 && text.length > 800) return text;
    }
    throw new Error('ChatGPT chưa trả kịch bản ổn định để capture. Hãy thử lại khi câu trả lời đã render xong.');
  }

  async function createScriptWithChatGpt() {
    if (!input.trim()) {
      setDirectorMessage('Nhập brief trước, rồi để ChatGPT viết kịch bản theo khung đạo diễn.');
      return;
    }
    setDirectorRunning(true);
    setDirectorMessage('Đang gửi brief sang ChatGPT...');
    try {
      const previousText = await captureLatestDirectorText();
      const prompt = buildChatGptDirectorPrompt({ input, platform, durationSeconds, aspectRatio, references, referenceNotes });
      const referenceFiles = references
        .filter((asset) => asset.dataUrl?.startsWith('data:'))
        .map((asset) => ({ name: asset.name, dataUrl: asset.dataUrl!, mimeType: asset.mimeType ?? 'application/octet-stream' }));
      const fill = await sendRuntimeMessage({ type: 'FILL_CHATGPT_PROMPT', prompt, autoSubmit: true, silent: true, referenceFiles });
      if (!fill.ok) throw new Error(fill.error ?? 'Không gửi được prompt sang ChatGPT.');
      const script = await pollDirectorScript(previousText);
      setInput(script);
      setInputMode('script');
      setDirectorMessage('Đã lấy kịch bản từ ChatGPT. Bạn có thể sửa trong ô này rồi bấm Tạo kịch bản TVC.');
    } catch (error) {
      setDirectorMessage(error instanceof Error ? error.message : 'Không tạo được kịch bản bằng ChatGPT.');
    } finally {
      setDirectorRunning(false);
    }
  }

  function createPlan() {
    const planned = createTVCPlanFromInput({ input, inputMode, platform, durationSeconds, aspectRatio });
    const referenceIds = references.map((asset) => asset.id);
    const nextWithReferences = {
      ...planned,
      productReferenceNotes: referenceNotes.trim() || undefined,
      assets: [...planned.assets, ...references.filter((asset) => !planned.assets.some((item) => item.id === asset.id))],
      clips: planned.clips.map((clip) => {
        const nextClip = {
          ...clip,
          requiredAssetIds: Array.from(new Set([...clip.requiredAssetIds, ...referenceIds]))
        };
        return {
          ...nextClip,
          flowVideoPrompt: buildFlowVideoPrompt(
            {
              ...planned,
              productReferenceNotes: referenceNotes.trim() || undefined,
              assets: [...planned.assets, ...references.filter((asset) => !planned.assets.some((item) => item.id === asset.id))]
            },
            nextClip
          )
        };
      })
    };
    const flowPatch = pendingFlowProjectUrl
      ? {
          status: 'flow_project_ready' as const,
          flowProjectUrl: pendingFlowProjectUrl,
          flowProjectTitle: pendingFlowProjectTitle,
          flowProjectConfirmedAt: new Date().toISOString()
        }
      : { status: 'flow_project_needed' as const };
    onProject({ ...nextWithReferences, ...flowPatch, settings: { ...nextWithReferences.settings, autoClickGenerate: true } }, pendingFlowProjectUrl ? 'Đã tạo kịch bản. Agent đã sẵn sàng chạy tự động.' : 'Đã tạo kịch bản. Hãy chọn/capture Flow project ở đầu panel để bật Agent.');
    setDraftReferenceAssets([]);
    onFlowConsumed();
    onNavigate('project');
  }

  async function addReferenceFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;
    const nextAssets: ProjectAsset[] = [];
    for (const file of files) {
      const asset = await createAssetFromFile(file, {
        type: referenceTypeForFile(file),
        name: file.name,
        source: 'manual_upload',
        note: referenceNotes
      });
      asset.dataUrl = await fileToDataUrl(file);
      nextAssets.push(asset);
    }

    if (project) {
      const assets = [...project.assets, ...nextAssets];
      const referenceIds = nextAssets.map((asset) => asset.id);
      const clips = project.clips.map((clip) => {
        const nextClip = {
          ...clip,
          requiredAssetIds: Array.from(new Set([...clip.requiredAssetIds, ...referenceIds]))
        };
        return { ...nextClip, flowVideoPrompt: buildFlowVideoPrompt({ ...project, assets, productReferenceNotes: referenceNotes }, nextClip) };
      });
      onProject({ ...project, productReferenceNotes: referenceNotes, assets, clips }, 'Đã thêm tham chiếu sản phẩm.');
    } else {
      setDraftReferenceAssets((current) => [...current, ...nextAssets]);
    }
    event.target.value = '';
  }

  function updateReferenceNote(assetId: string, note: string) {
    if (project) {
      const assets = project.assets.map((asset) => (asset.id === assetId ? { ...asset, note } : asset));
      onProject({ ...project, assets }, 'Đã cập nhật ghi chú tham chiếu.');
      return;
    }
    setDraftReferenceAssets((current) => current.map((asset) => (asset.id === assetId ? { ...asset, note } : asset)));
  }

  function removeReferenceAsset(assetId: string) {
    if (project) {
      const assets = project.assets.filter((asset) => asset.id !== assetId);
      const clips = project.clips.map((clip) => {
        const nextClip = {
          ...clip,
          requiredAssetIds: clip.requiredAssetIds.filter((id) => id !== assetId)
        };
        return { ...nextClip, flowVideoPrompt: buildFlowVideoPrompt({ ...project, assets }, nextClip) };
      });
      onProject({ ...project, assets, clips }, 'Đã xoá tham chiếu sản phẩm.');
      return;
    }
    setDraftReferenceAssets((current) => current.filter((asset) => asset.id !== assetId));
  }

  function commitReferenceNotes() {
    if (project && project.productReferenceNotes !== referenceNotes) {
      onProject({ ...project, productReferenceNotes: referenceNotes }, 'Đã lưu ghi chú tham chiếu.');
    }
  }

  function updateClip(clipId: string, patch: Partial<EntitiProject['clips'][number]>) {
    if (!project) return;
    const clips = project.clips.map((clip) => {
      if (clip.id !== clipId) return clip;
      const nextClip = {
        ...clip,
        ...patch,
        status: 'prompt_ready' as const,
        outputAssetId: undefined,
        generatedAt: undefined
      };
      return {
        ...nextClip,
        flowVideoPrompt: buildFlowVideoPrompt(project, nextClip)
      };
    });
    onProject({ ...project, clips }, 'Đã cập nhật kịch bản và prompt Flow.');
  }

  return (
    <div className="space-y-3">
      <Card className="space-y-3">
        <div className="space-y-2 rounded-md border border-white/10 bg-black/20 p-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-white/80">Tham chiếu sản phẩm</div>
              <div className="mt-1 text-[11px] text-white/45">Ảnh sản phẩm, bao bì, brand guide, claim, offer, tài liệu bán hàng.</div>
            </div>
            <label className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-2 rounded-md border border-white/10 bg-entiti-card px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-entiti-cardHover">
              <input className="hidden" type="file" accept="image/*,video/*,application/pdf,.txt,.doc,.docx" multiple onChange={addReferenceFiles} />
              <Upload size={14} />
              Upload
            </label>
          </div>
          <textarea
            className="min-h-20 w-full resize-y rounded-md border border-white/10 bg-black/30 p-2 text-xs leading-5 text-white outline-none"
            placeholder="USP, điểm khác biệt, giá/offer, màu brand, điều bắt buộc phải đúng, điều không được nói sai..."
            value={referenceNotes}
            onChange={(event) => setReferenceNotes(event.target.value)}
            onBlur={commitReferenceNotes}
          />
          {references.length ? (
            <div className="grid grid-cols-2 gap-2">
              {references.map((asset) => (
                <div key={asset.id} className="rounded-md border border-white/10 bg-black/25 p-2">
                  {asset.dataUrl?.startsWith('data:image') ? <img className="mb-2 h-20 w-full rounded object-cover" src={asset.dataUrl} alt={asset.name} /> : null}
                  <div className="truncate text-[11px] font-semibold text-white/75">{asset.name}</div>
                  <input
                    className="mt-2 w-full rounded-md border border-white/10 bg-black/30 p-2 text-[11px] text-white outline-none"
                    placeholder="Ghi chú riêng cho file này"
                    value={asset.note ?? ''}
                    onChange={(event) => updateReferenceNote(asset.id, event.target.value)}
                  />
                  <Button className="mt-2 w-full" variant="ghost" icon={<Trash2 size={13} />} onClick={() => removeReferenceAsset(asset.id)}>Remove</Button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <label className="text-xs font-semibold text-white/70">Input mode</label>
          <div className="mt-2 grid grid-cols-2 rounded-md border border-white/10 bg-black/20 p-1">
            {(['idea', 'script'] as const).map((mode) => (
              <button key={mode} className={`rounded px-2 py-1.5 text-xs font-semibold ${inputMode === mode ? 'bg-entiti-accent text-black' : 'text-white/55'}`} onClick={() => setInputMode(mode)}>
                {mode === 'idea' ? 'Ý tưởng' : 'Kịch bản hoàn chỉnh'}
              </button>
            ))}
          </div>
        </div>
        <textarea
          className="min-h-40 w-full resize-y rounded-md border border-white/10 bg-black/30 p-3 text-sm leading-6 text-white outline-none focus:shadow-focus"
          placeholder="Ví dụ: Tạo TVC 30s cho quán xôi bán buổi sáng, khách là dân văn phòng, combo 35k, phong cách ấm áp, đăng TikTok."
          value={input}
          onChange={(event) => setInput(event.target.value)}
        />
        <div className="grid grid-cols-3 gap-2">
          <select className="rounded-md border border-white/10 bg-black/30 p-2 text-xs" value={platform} onChange={(event) => setPlatform(event.target.value as EntitiProject['platform'])}>
            {['TikTok', 'Reels', 'YouTube', 'Facebook', 'TVC', 'Other'].map((item) => <option key={item}>{item}</option>)}
          </select>
          <select className="rounded-md border border-white/10 bg-black/30 p-2 text-xs" value={durationSeconds} onChange={(event) => setDurationSeconds(Number(event.target.value))}>
            {[6, 15, 30, 60].map((item) => <option key={item} value={item}>{item}s</option>)}
          </select>
          <select className="rounded-md border border-white/10 bg-black/30 p-2 text-xs" value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value as EntitiProject['aspectRatio'])}>
            {['9:16', '16:9', '1:1', '4:5'].map((item) => <option key={item}>{item}</option>)}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button icon={<Brain size={14} />} disabled={!input.trim() || directorRunning} onClick={createScriptWithChatGpt}>
            {directorRunning ? 'ChatGPT đang viết...' : 'Tạo kịch bản bằng ChatGPT'}
          </Button>
          <Button variant="primary" disabled={!input.trim()} onClick={createPlan}>Tạo kịch bản TVC</Button>
        </div>
        {directorMessage ? <div className="text-[11px] leading-4 text-white/45">{directorMessage}</div> : null}
      </Card>

      {project ? (
        <div className="space-y-3">
          {!project.flowProjectUrl ? (
            <WarningBox>Project này chưa có Google Flow project. Chọn hoặc capture Flow project ở khối đầu panel để bật Agent.</WarningBox>
          ) : null}
          <WarningBox>Video đẹp chưa chắc bán được hàng. Clip đầu phải rõ hook/sản phẩm trong 2 giây đầu.</WarningBox>
          <Card>
            <h2 className="text-sm font-semibold">Brief</h2>
            <dl className="mt-2 space-y-2 text-xs text-white/65">
              {Object.entries(project.brief).map(([key, value]) => <div key={key}><dt className="font-mono text-white/40">{key}</dt><dd>{value}</dd></div>)}
            </dl>
          </Card>
          <Card>
            <h2 className="text-sm font-semibold">Characters</h2>
            {project.characters.map((item) => <div key={item.id} className="mt-2 text-xs text-white/65">{item.id} · {item.name} · {item.role}</div>)}
          </Card>
          <Card>
            <h2 className="text-sm font-semibold">Scenes</h2>
            {project.scenes.map((item) => <div key={item.id} className="mt-2 text-xs text-white/65">{item.id} · {item.name} · {item.location}</div>)}
          </Card>
          <Card>
            <h2 className="text-sm font-semibold">Kịch bản có thể chỉnh trước khi chạy Agent</h2>
            <div className="mt-2 space-y-3">
              {project.clips.map((clip) => (
                <div key={clip.id} className="rounded-md border border-white/10 bg-black/20 p-2">
                  <div className="mb-2 text-[11px] font-mono text-white/45">CLIP {clip.index} · {clip.timeRange}</div>
                  <input
                    className="w-full rounded-md border border-white/10 bg-black/30 p-2 text-xs font-semibold text-white outline-none"
                    value={clip.title}
                    onChange={(event) => updateClip(clip.id, { title: event.target.value })}
                  />
                  <textarea
                    className="mt-2 min-h-20 w-full resize-y rounded-md border border-white/10 bg-black/30 p-2 text-xs leading-5 text-white outline-none"
                    value={clip.visual}
                    onChange={(event) => updateClip(clip.id, { visual: event.target.value })}
                  />
                  <textarea
                    className="mt-2 min-h-16 w-full resize-y rounded-md border border-white/10 bg-black/30 p-2 text-xs leading-5 text-white outline-none"
                    value={clip.voiceOver}
                    onChange={(event) => updateClip(clip.id, { voiceOver: event.target.value })}
                  />
                  <input
                    className="mt-2 w-full rounded-md border border-white/10 bg-black/30 p-2 text-xs text-white outline-none"
                    value={clip.onScreenText}
                    onChange={(event) => updateClip(clip.id, { onScreenText: event.target.value })}
                  />
                  <textarea
                    className="mt-2 min-h-16 w-full resize-y rounded-md border border-white/10 bg-black/30 p-2 text-xs leading-5 text-white outline-none"
                    value={clip.soundNote}
                    onChange={(event) => updateClip(clip.id, { soundNote: event.target.value })}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <EmptyState title="Chưa có project">Nhập một prompt hoặc kịch bản để tạo plan TVC đầu tiên.</EmptyState>
      )}
    </div>
  );
}
