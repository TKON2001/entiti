export function isChatGptUrl(url: string): boolean {
  return /^https:\/\/(chatgpt\.com|chat\.openai\.com)\//.test(url);
}

export function isFlowUrl(url: string): boolean {
  return /^https:\/\/labs\.google\/fx\/tools\/flow/.test(url);
}

export function isLikelyFlowProjectUrl(url: string): boolean {
  if (!isFlowUrl(url)) return false;
  const parsed = new URL(url);
  return parsed.pathname.replace(/\/$/, '') !== '/fx/tools/flow' || parsed.search.length > 0 || parsed.hash.length > 0;
}
