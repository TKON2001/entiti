import type { FlowDetectionResult } from './flow';

export type RuntimeMessage =
  | { type: 'OPEN_CHATGPT' }
  | { type: 'OPEN_FLOW_HOME' }
  | { type: 'OPEN_FLOW_PROJECT'; flowProjectUrl: string }
  | { type: 'CAPTURE_FLOW_PROJECT' }
  | {
      type: 'FILL_CHATGPT_PROMPT';
      prompt: string;
      autoSubmit?: boolean;
      silent?: boolean;
      referenceFiles?: Array<{ name: string; dataUrl: string; mimeType: string }>;
    }
  | { type: 'CAPTURE_CHATGPT_LATEST_IMAGE'; silent?: boolean }
  | { type: 'CAPTURE_CHATGPT_LATEST_TEXT'; silent?: boolean }
  | {
      type: 'FILL_FLOW_PROMPT';
      prompt: string;
      flowProjectUrl?: string;
      referenceImages?: Array<{ name: string; dataUrl: string; mimeType: string }>;
      autoGenerate?: boolean;
      silent?: boolean;
    }
  | { type: 'FLOW_CAPTURE_LATEST_VIDEO'; flowProjectUrl?: string; silent?: boolean }
  | { type: 'FLOW_PING' }
  | { type: 'FLOW_GET_CURRENT_URL' }
  | { type: 'FLOW_CREATE_PROJECT' }
  | { type: 'FLOW_SHOW_PROJECT_GUIDE' }
  | { type: 'FLOW_TRY_UPLOAD_ASSET_EXPERIMENTAL' }
  | { type: 'EXPORT_FILE'; filename: string; mimeType: string; content: string }
  | { type: 'DOWNLOAD_DATA_URL'; filename: string; dataUrl: string };

export interface RuntimeResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

export type CaptureFlowResponse = FlowDetectionResult;

export interface CapturedChatGptImage {
  dataUrl: string;
  mimeType: string;
  sourceUrl?: string;
  width?: number;
  height?: number;
}

export interface CapturedChatGptText {
  text: string;
  length: number;
}

export interface CapturedFlowVideo {
  dataUrl: string;
  mimeType: string;
  sourceUrl?: string;
  width?: number;
  height?: number;
}
