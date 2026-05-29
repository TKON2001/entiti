export type ProjectStatus =
  | 'draft'
  | 'planned'
  | 'creating_images'
  | 'images_ready'
  | 'flow_project_needed'
  | 'flow_project_ready'
  | 'creating_clips'
  | 'completed'
  | 'error';

export type AssetType = 'character' | 'product' | 'scene' | 'brand' | 'other';

export type ClipStatus =
  | 'pending'
  | 'image_needed'
  | 'image_ready'
  | 'flow_project_needed'
  | 'prompt_ready'
  | 'prompt_filled'
  | 'waiting_generate'
  | 'generated'
  | 'downloaded'
  | 'manual_done'
  | 'error';

export interface EntitiProject {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  userInput: string;
  inputMode: 'idea' | 'script';
  brand?: string;
  product?: string;
  productReferenceNotes?: string;
  platform: 'TikTok' | 'Reels' | 'YouTube' | 'Facebook' | 'TVC' | 'Other';
  durationSeconds: number;
  aspectRatio: '9:16' | '16:9' | '1:1' | '4:5';
  status: ProjectStatus;
  flowProjectUrl?: string;
  flowProjectTitle?: string;
  flowProjectConfirmedAt?: string;
  brief: TVCBrief;
  characters: TVCCharacter[];
  scenes: TVCScene[];
  assets: ProjectAsset[];
  clips: TVCClip[];
  settings: ProjectSettings;
}

export interface TVCBrief {
  targetAudience: string;
  painPoint: string;
  benefit: string;
  offer: string;
  cta: string;
  tone: string;
  directorNote: string;
}

export interface TVCCharacter {
  id: string;
  name: string;
  role: string;
  description: string;
  appearance: string;
  wardrobe: string;
  imagePrompt: string;
  assetId?: string;
}

export interface TVCScene {
  id: string;
  name: string;
  location: string;
  lighting: string;
  props: string;
  mood: string;
  imagePrompt: string;
  assetId?: string;
}

export interface ProjectAsset {
  id: string;
  type: AssetType;
  name: string;
  source: 'chatgpt' | 'manual_upload' | 'flow' | 'extension';
  mimeType?: string;
  blobKey?: string;
  dataUrl?: string;
  sourceUrl?: string;
  note?: string;
  createdAt: string;
  linkedCharacterId?: string;
  linkedSceneId?: string;
  linkedClipId?: string;
}

export interface TVCClip {
  id: string;
  index: number;
  role: 'hook' | 'problem' | 'solution' | 'proof' | 'offer' | 'cta';
  title: string;
  timeRange: string;
  durationSeconds: number;
  sceneId: string;
  characterIds: string[];
  requiredAssetIds: string[];
  visual: string;
  voiceOver: string;
  onScreenText: string;
  soundNote: string;
  chatgptImagePrompt?: string;
  flowVideoPrompt: string;
  negativePrompt: string;
  status: ClipStatus;
  flowPromptFilledAt?: string;
  generatedAt?: string;
  outputAssetId?: string;
  error?: string;
}

export interface ProjectSettings {
  safeMode: boolean;
  autoUploadToFlowExperimental: boolean;
  autoClickGenerate: boolean;
  agentAutoDownload: boolean;
  defaultClipDurationSeconds: number;
}
