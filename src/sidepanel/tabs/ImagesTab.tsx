import { Copy, ExternalLink } from 'lucide-react';
import type { EntitiProject, ProjectAsset } from '../../types/project';
import type { CapturedChatGptImage, RuntimeResponse } from '../../types/message';
import { sendRuntimeMessage } from '../../messaging/messageBus';
import { buildProductImagePrompt } from '../../pipeline/promptBuilder';
import { createAssetFromDataUrl } from '../../storage/assetStore';
import { AssetUploader } from '../../ui/AssetUploader';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { PromptBox } from '../../ui/PromptBox';
import { StatusChip } from '../../ui/StatusChip';
import { WarningBox } from '../../ui/WarningBox';

export function ImagesTab({ project, onProject }: { project?: EntitiProject; onProject: (project: EntitiProject, message?: string) => void }) {
  if (!project) return <EmptyState title="Chưa có plan">Tạo kế hoạch TVC ở tab Project trước.</EmptyState>;
  if (!project.flowProjectUrl) {
    return (
      <div className="space-y-3">
        <EmptyState title="Cần Flow project trước">Tạo hoặc mở đúng Google Flow project ở tab Flow, rồi quay lại Images để capture ảnh ChatGPT vào đúng project.</EmptyState>
        <WarningBox>Entiti chặn bước Images để tránh tạo asset rời rạc không liên kết được với project Flow thật.</WarningBox>
      </div>
    );
  }
  const current = project;

  const tasks = [
    ...current.characters.map((character) => ({ stage: '1. Tạo ảnh nhân vật cố định', id: character.id, type: 'character' as const, title: `${character.id} character reference`, prompt: character.imagePrompt, linkedCharacterId: character.id, linkedSceneId: undefined })),
    { stage: '1. Tạo ảnh nhân vật cố định', id: 'SP_01', type: 'product' as const, title: 'Product reference', prompt: buildProductImagePrompt(current.product ?? current.title), linkedCharacterId: undefined, linkedSceneId: undefined },
    ...current.scenes.map((scene) => ({ stage: '2. Tạo ảnh từng cảnh theo kịch bản', id: scene.id, type: 'scene' as const, title: `${scene.id} scene reference`, prompt: scene.imagePrompt, linkedSceneId: scene.id, linkedCharacterId: undefined }))
  ];
  const stages = Array.from(new Set(tasks.map((task) => task.stage)));

  function upsertAsset(asset: ProjectAsset, task: (typeof tasks)[number]) {
    const taskId = task.id;
    const filtered = current.assets.filter((item) => item.id !== taskId);
    const nextAsset = {
      ...asset,
      id: taskId,
      linkedCharacterId: task.linkedCharacterId,
      linkedSceneId: task.linkedSceneId
    };
    const characters = current.characters.map((character) => (character.id === task.linkedCharacterId ? { ...character, assetId: taskId } : character));
    const scenes = current.scenes.map((scene) => (scene.id === task.linkedSceneId ? { ...scene, assetId: taskId } : scene));
    const clips = current.clips.map((clip) => {
      const belongsToClip =
        task.type === 'product' ||
        (task.linkedCharacterId ? clip.characterIds.includes(task.linkedCharacterId) : false) ||
        (task.linkedSceneId ? clip.sceneId === task.linkedSceneId : false);
      const requiredAssetIds = belongsToClip ? Array.from(new Set([...clip.requiredAssetIds, taskId])) : clip.requiredAssetIds;
      return { ...clip, requiredAssetIds, status: 'image_ready' as const };
    });
    onProject({ ...current, status: 'images_ready', assets: [...filtered, nextAsset], characters, scenes, clips }, 'Đã tự lưu ảnh ChatGPT vào IndexedDB và link asset vào project.');
  }

  async function captureFromChatGpt(task: (typeof tasks)[number]) {
    const result = (await sendRuntimeMessage<CapturedChatGptImage>({ type: 'CAPTURE_CHATGPT_LATEST_IMAGE' })) as RuntimeResponse<CapturedChatGptImage>;
    if (!result.ok || !result.data) {
      alert(result.error ?? 'Không capture được ảnh ChatGPT.');
      return;
    }
    const asset = await createAssetFromDataUrl(result.data.dataUrl, {
      id: task.id,
      type: task.type,
      name: task.title,
      source: 'chatgpt',
      mimeType: result.data.mimeType,
      linkedCharacterId: task.linkedCharacterId,
      linkedSceneId: task.linkedSceneId
    });
    upsertAsset(asset, task);
  }

  return (
    <div className="space-y-3">
      <WarningBox>Agent sẽ tự submit prompt ChatGPT và tự capture ảnh khi chạy. Các nút trong tab này chỉ là fallback thủ công khi cần kiểm tra riêng từng asset.</WarningBox>
      {stages.map((stage) => (
        <section key={stage} className="space-y-2">
          <div className="sticky top-0 z-[1] rounded-md border border-white/10 bg-entiti-panel px-3 py-2 text-xs font-bold text-entiti-accent">{stage}</div>
          {tasks.filter((task) => task.stage === stage).map((task) => {
            const asset = current.assets.find((item) => item.id === task.id);
            const status = asset?.blobKey ? 'uploaded' : 'pending';
            return (
              <Card key={task.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">{task.title}</h3>
                    <div className="mt-1 text-[11px] text-white/45">ChatGPT first · capture vào đúng project Flow · manual upload fallback</div>
                  </div>
                  <StatusChip status={status} />
                </div>
                <PromptBox prompt={task.prompt} title="ChatGPT image prompt" />
                {asset?.dataUrl?.startsWith('data:image') ? <img className="h-32 w-full rounded-md object-cover" src={asset.dataUrl} alt={asset.name} /> : null}
                <div className="flex flex-wrap gap-2">
                  <Button icon={<Copy size={14} />} onClick={() => navigator.clipboard.writeText(task.prompt)}>Copy Prompt</Button>
                  <Button icon={<ExternalLink size={14} />} onClick={() => sendRuntimeMessage({ type: 'FILL_CHATGPT_PROMPT', prompt: task.prompt })}>Fill in ChatGPT</Button>
                  <Button variant="primary" onClick={() => captureFromChatGpt(task)}>Capture latest image</Button>
                  <AssetUploader label={task.title} type={task.type} onAsset={(asset) => upsertAsset(asset, task)} />
                  <Button variant="ghost" disabled={!asset?.blobKey}>Link Asset</Button>
                </div>
                <div className="text-[11px] text-white/40">Capture sẽ lấy ảnh lớn mới nhất trên tab ChatGPT hiện tại. Nếu ChatGPT đổi DOM hoặc ảnh chưa render xong, dùng upload thủ công.</div>
              </Card>
            );
          })}
        </section>
      ))}
    </div>
  );
}
