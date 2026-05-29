import { CheckCircle2, Copy, Download, ExternalLink, Upload, Wand2 } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { ProjectAsset, TVCClip } from '../types/project';
import { Button } from './Button';
import { Card } from './Card';
import { PromptBox } from './PromptBox';
import { StatusChip } from './StatusChip';
import { WarningBox } from './WarningBox';

export function ClipCard({
  clip,
  assets,
  hasFlowProject,
  onCopy,
  onOpenFlow,
  onFillFlow,
  onMarkGenerated,
  onUploadOutput,
  onNeedsFix
}: {
  clip: TVCClip;
  assets: ProjectAsset[];
  hasFlowProject: boolean;
  onCopy: () => void;
  onOpenFlow: () => void;
  onFillFlow: () => void;
  onMarkGenerated: () => void;
  onUploadOutput: (file: File) => void;
  onNeedsFix: () => void;
}) {
  const required = clip.requiredAssetIds.map((id) => assets.find((asset) => asset.id === id)).filter(Boolean) as ProjectAsset[];
  const missingAssets = clip.requiredAssetIds.filter((id) => !assets.find((asset) => asset.id === id && asset.blobKey));
  const outputAsset = clip.outputAssetId ? assets.find((asset) => asset.id === clip.outputAssetId) : undefined;

  function handleOutput(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    onUploadOutput(file);
    event.target.value = '';
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono text-white/45">CLIP {clip.index} · {clip.timeRange}</div>
          <h3 className="mt-1 text-sm font-semibold">{clip.title}</h3>
          <div className="mt-1 text-xs text-white/55">{clip.role}</div>
        </div>
        <StatusChip status={clip.status} />
      </div>
      {!hasFlowProject ? <WarningBox>Cần tạo/mở Flow project trước.</WarningBox> : null}
      {missingAssets.length > 0 ? <WarningBox>Cần upload ảnh reference trước: {missingAssets.join(', ')}</WarningBox> : null}
      <div className="rounded-md border border-white/10 bg-black/20 p-2">
        <div className="mb-2 text-xs font-semibold text-white/70">Reference cần dùng</div>
        {required.length ? (
          <div className="grid grid-cols-2 gap-2">
            {required.map((asset) => (
              <div key={asset.id} className="rounded border border-white/10 p-2">
                {asset.dataUrl?.startsWith('data:image') ? <img src={asset.dataUrl} alt={asset.name} className="mb-2 h-20 w-full rounded object-cover" /> : null}
                <div className="truncate text-[11px] text-white/70">{asset.name}</div>
                <Button variant="ghost" className="mt-2 w-full" onClick={() => navigator.clipboard.writeText(asset.name)}>
                  Copy asset name
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-white/45">Chưa có asset bắt buộc.</div>
        )}
        <div className="mt-2 text-[11px] leading-4 text-white/45">Kéo ảnh này vào Flow hoặc dùng nút upload trong Flow.</div>
      </div>
      <PromptBox prompt={`${clip.flowVideoPrompt}\n\nNegative prompt: ${clip.negativePrompt}`} title="Flow video prompt" />
      {outputAsset ? (
        <div className="rounded-md border border-green-400/20 bg-green-400/10 p-2">
          <div className="text-xs font-semibold text-green-200">Output clip đã lưu</div>
          <div className="mt-1 truncate font-mono text-[11px] text-green-100/70">{outputAsset.name}</div>
          {outputAsset.dataUrl ? (
            <a className="mt-2 inline-flex min-h-8 items-center gap-2 rounded-md border border-green-300/30 px-3 py-1.5 text-xs font-semibold text-green-100" href={outputAsset.dataUrl} download={outputAsset.name}>
              <Download size={14} />
              Download Output
            </a>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button icon={<Copy size={14} />} onClick={onCopy}>Copy Prompt</Button>
        <Button icon={<ExternalLink size={14} />} onClick={onOpenFlow}>Open Flow Project</Button>
        <Button variant="primary" icon={<Wand2 size={14} />} disabled={!hasFlowProject || missingAssets.length > 0} onClick={onFillFlow}>
          Fill Prompt in Flow
        </Button>
        <Button icon={<CheckCircle2 size={14} />} onClick={onMarkGenerated}>Mark Generated</Button>
        <label className="inline-flex min-h-8 cursor-pointer items-center justify-center gap-2 rounded-md border border-white/10 bg-entiti-card px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-entiti-cardHover">
          <input className="hidden" type="file" accept="video/*" onChange={handleOutput} />
          <Upload size={14} />
          Upload Output Clip
        </label>
        <Button variant="ghost" onClick={onNeedsFix}>Needs Fix</Button>
      </div>
    </Card>
  );
}
