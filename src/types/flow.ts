export type FlowDetectionConfidence = 'home' | 'project' | 'unknown';

export interface FlowDetectionResult {
  url: string;
  confidence: FlowDetectionConfidence;
  message: string;
  title?: string;
}
