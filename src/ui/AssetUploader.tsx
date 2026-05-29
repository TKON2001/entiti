import { Upload } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { AssetType, ProjectAsset } from '../types/project';
import { createAssetFromFile, fileToDataUrl } from '../storage/assetStore';
import { Button } from './Button';

export function AssetUploader({
  label,
  type,
  onAsset
}: {
  label: string;
  type: AssetType;
  onAsset: (asset: ProjectAsset) => void;
}) {
  async function onChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const asset = await createAssetFromFile(file, { type, name: label, source: 'chatgpt' });
    asset.dataUrl = await fileToDataUrl(file);
    onAsset(asset);
    event.target.value = '';
  }

  return (
    <label className="block">
      <input className="hidden" type="file" accept="image/*,video/*" onChange={onChange} />
      <span className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-white/10 bg-entiti-card px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-entiti-cardHover">
        <Upload size={14} />
        Upload Result Image
      </span>
    </label>
  );
}
