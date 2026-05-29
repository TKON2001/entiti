import type { EntitiProject, TVCClip } from '../../types/project';
import { sendRuntimeMessage } from '../../messaging/messageBus';
import { createAssetFromFile, fileToDataUrl } from '../../storage/assetStore';
import { ClipCard } from '../../ui/ClipCard';
import { EmptyState } from '../../ui/EmptyState';

export function ClipsTab({ project, onProject }: { project?: EntitiProject; onProject: (project: EntitiProject, message?: string) => void }) {
  if (!project) return <EmptyState title="Chưa có clip">Tạo kế hoạch TVC ở tab Project trước.</EmptyState>;
  const current = project;

  function updateClip(clipId: string, patch: Partial<TVCClip>, message: string) {
    const clips = current.clips.map((clip) => (clip.id === clipId ? { ...clip, ...patch } : clip));
    onProject({ ...current, status: 'creating_clips', clips }, message);
  }

  return (
    <div className="space-y-3">
      {current.clips.map((clip) => (
        <ClipCard
          key={clip.id}
          clip={clip}
          assets={current.assets}
          hasFlowProject={Boolean(current.flowProjectUrl)}
          onCopy={() => navigator.clipboard.writeText(`${clip.flowVideoPrompt}\n\nNegative prompt: ${clip.negativePrompt}`)}
          onOpenFlow={() => current.flowProjectUrl && sendRuntimeMessage({ type: 'OPEN_FLOW_PROJECT', flowProjectUrl: current.flowProjectUrl })}
          onFillFlow={async () => {
            const result = await sendRuntimeMessage({ type: 'FILL_FLOW_PROMPT', prompt: `${clip.flowVideoPrompt}\n\nNegative prompt: ${clip.negativePrompt}`, flowProjectUrl: current.flowProjectUrl });
            if (result.ok) updateClip(clip.id, { status: 'waiting_generate', flowPromptFilledAt: new Date().toISOString() }, 'Prompt đã được điền vào Flow. Hãy upload ảnh reference và bấm Generate thủ công.');
          }}
          onMarkGenerated={() => updateClip(clip.id, { status: 'generated', generatedAt: new Date().toISOString() }, 'Đã đánh dấu clip Generated theo xác nhận người dùng.')}
          onUploadOutput={async (file) => {
            const asset = await createAssetFromFile(file, {
              type: 'other',
              name: `Output clip ${clip.index} - ${file.name}`,
              source: 'manual_upload',
              linkedClipId: clip.id
            });
            asset.dataUrl = await fileToDataUrl(file);
            const clips = current.clips.map((item) => (item.id === clip.id ? { ...item, status: 'downloaded' as const, outputAssetId: asset.id } : item));
            onProject({ ...current, clips, assets: [...current.assets, asset] }, 'Đã lưu output video clip vào IndexedDB.');
          }}
          onNeedsFix={() => updateClip(clip.id, { status: 'error', error: 'Needs manual fix' }, 'Clip được đánh dấu cần sửa.')}
        />
      ))}
    </div>
  );
}
