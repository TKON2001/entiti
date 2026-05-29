export function logInfo(message: string, data?: unknown): void {
  console.info(`[Entiti] ${message}`, data ?? '');
}

export function logError(message: string, error?: unknown): void {
  console.error(`[Entiti] ${message}`, error ?? '');
}
