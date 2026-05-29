import type { ProjectAsset } from '../types/project';
import { createId } from '../utils/ids';
import { nowIso } from '../utils/time';
import { saveAssetBlob } from './indexedDb';

export async function createAssetFromFile(file: File, partial: Partial<ProjectAsset>): Promise<ProjectAsset> {
  const id = partial.id ?? createId('AST');
  const blobKey = `asset:${id}`;
  await saveAssetBlob(blobKey, file, file.type || 'application/octet-stream');
  return {
    id,
    type: partial.type ?? 'other',
    name: partial.name ?? file.name,
    source: partial.source ?? 'manual_upload',
    mimeType: file.type,
    blobKey,
    sourceUrl: partial.sourceUrl,
    note: partial.note,
    createdAt: nowIso(),
    linkedCharacterId: partial.linkedCharacterId,
    linkedSceneId: partial.linkedSceneId,
    linkedClipId: partial.linkedClipId
  };
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, base64] = dataUrl.split(',');
  const mimeType = meta.match(/data:(.*?);base64/)?.[1] ?? 'application/octet-stream';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: mimeType });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function createAssetFromDataUrl(dataUrl: string, partial: Partial<ProjectAsset>): Promise<ProjectAsset> {
  const id = partial.id ?? createId('AST');
  const blobKey = `asset:${id}`;
  const blob = dataUrlToBlob(dataUrl);
  await saveAssetBlob(blobKey, blob, partial.mimeType ?? blob.type);
  return {
    id,
    type: partial.type ?? 'other',
    name: partial.name ?? id,
    source: partial.source ?? 'chatgpt',
    mimeType: partial.mimeType ?? blob.type,
    blobKey,
    dataUrl,
    sourceUrl: partial.sourceUrl,
    note: partial.note,
    createdAt: nowIso(),
    linkedCharacterId: partial.linkedCharacterId,
    linkedSceneId: partial.linkedSceneId,
    linkedClipId: partial.linkedClipId
  };
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
