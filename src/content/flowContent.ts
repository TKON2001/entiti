import type { FlowDetectionResult } from '../types/flow';

function findTextInput(): HTMLElement | null {
  for (const selector of ['textarea', '[contenteditable="true"]', '[role="textbox"]']) {
    const elements = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => !el.hasAttribute('disabled'));
    const visible = elements.find((el) => el.offsetParent !== null || el.getClientRects().length > 0);
    if (visible) return visible;
  }
  return null;
}

function setTextValue(element: HTMLElement, value: string): void {
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement) {
    element.focus();
    element.value = value;
  } else {
    element.focus();
    element.textContent = value;
  }
  element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: value }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

function showEntitiOverlay(message: string, actions: Array<{ label: string; onClick: () => void }> = []): void {
  document.getElementById('entiti-overlay')?.remove();
  const root = document.createElement('div');
  root.id = 'entiti-overlay';
  root.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:min(360px,calc(100vw - 32px));background:#0D0D0D;color:rgba(255,255,255,.92);border:1px solid rgba(255,255,255,.14);border-radius:8px;box-shadow:0 16px 48px rgba(0,0,0,.45);font:13px/1.45 ui-sans-serif,system-ui,sans-serif;padding:12px';
  const title = document.createElement('div');
  title.textContent = 'Entiti OnePrompt';
  title.style.cssText = 'font-weight:700;margin-bottom:6px;color:#B8FF2C';
  const body = document.createElement('div');
  body.textContent = message;
  body.style.cssText = 'white-space:pre-wrap';
  const footer = document.createElement('div');
  footer.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px';
  for (const action of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = action.label;
    button.style.cssText = 'background:#151515;color:white;border:1px solid rgba(255,255,255,.14);border-radius:6px;padding:6px 9px;cursor:pointer';
    button.onclick = action.onClick;
    footer.appendChild(button);
  }
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.style.cssText = 'background:#B8FF2C;color:#050505;border:0;border-radius:6px;padding:6px 9px;cursor:pointer;font-weight:700';
  close.onclick = () => root.remove();
  footer.appendChild(close);
  root.append(title, body, footer);
  document.body.appendChild(root);
}

function showAgentGlow(label: string): void {
  document.getElementById('entiti-agent-glow')?.remove();
  const glow = document.createElement('div');
  glow.id = 'entiti-agent-glow';
  glow.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;border:4px solid #B8FF2C;box-shadow:inset 0 0 32px rgba(184,255,44,.55),0 0 28px rgba(184,255,44,.45);animation:entitiPulse 1.1s ease-in-out infinite';
  const style = document.createElement('style');
  style.textContent = '@keyframes entitiPulse{0%,100%{opacity:.55}50%{opacity:1}}';
  const badge = document.createElement('div');
  badge.textContent = `Entiti Agent MVP đang dùng Flow · ${label}`;
  badge.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#B8FF2C;color:#050505;border-radius:999px;padding:7px 12px;font:700 12px ui-sans-serif,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.35)';
  glow.append(style, badge);
  document.body.appendChild(glow);
}

function dataUrlToFile(dataUrl: string, name: string, mimeType: string): File {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new File([bytes], name, { type: mimeType });
}

function tryUploadReferenceImages(referenceImages: Array<{ name: string; dataUrl: string; mimeType: string }> = []): boolean {
  if (!referenceImages.length) return false;
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) return false;
  const transfer = new DataTransfer();
  for (const image of referenceImages) {
    transfer.items.add(dataUrlToFile(image.dataUrl, image.name.replace(/[^\w.-]+/g, '_'), image.mimeType));
  }
  input.files = transfer.files;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function clickGenerate(): boolean {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
  const button = buttons.find((item) => {
    const label = `${item.ariaLabel ?? ''} ${item.textContent ?? ''} ${item.dataset.testid ?? ''}`.toLowerCase();
    return !item.disabled && (label.includes('generate') || label.includes('tạo') || label.includes('create'));
  });
  if (!button) return false;
  button.click();
  return true;
}

function clickCreateProject(): boolean {
  const candidates = Array.from(document.querySelectorAll<HTMLButtonElement | HTMLAnchorElement>('button,a'));
  const target = candidates.find((item) => {
    const label = `${item.ariaLabel ?? ''} ${item.textContent ?? ''}`.toLowerCase();
    return label.includes('new project') || label.includes('create project') || label.includes('start') || label.includes('dự án mới') || label.includes('tạo dự án');
  });
  if (!target) return false;
  target.click();
  return true;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function captureLatestVideo(): Promise<{ dataUrl: string; mimeType: string; sourceUrl?: string; width?: number; height?: number }> {
  const videos = Array.from(document.querySelectorAll<HTMLVideoElement>('video'))
    .map((video) => {
      const rect = video.getBoundingClientRect();
      return { video, score: Math.max(video.videoWidth, rect.width) * Math.max(video.videoHeight, rect.height) };
    })
    .filter(({ video, score }) => score > 40000 && Boolean(video.currentSrc || video.src))
    .sort((a, b) => {
      const position = a.video.compareDocumentPosition(b.video);
      if (position & Node.DOCUMENT_POSITION_FOLLOWING) return 1;
      if (position & Node.DOCUMENT_POSITION_PRECEDING) return -1;
      return b.score - a.score;
    });
  const latest = videos[0];
  if (!latest) throw new Error('Không tìm thấy video output đủ lớn trong Flow.');
  const sourceUrl = latest.video.currentSrc || latest.video.src;
  const response = await fetch(sourceUrl);
  if (!response.ok) throw new Error('Không tải được video từ Flow DOM.');
  const blob = await response.blob();
  return {
    dataUrl: await blobToDataUrl(blob),
    mimeType: blob.type || 'video/mp4',
    sourceUrl,
    width: latest.video.videoWidth,
    height: latest.video.videoHeight
  };
}

export function isFlowHomePage(): boolean {
  return location.hostname === 'labs.google' && location.pathname.replace(/\/$/, '') === '/fx/tools/flow' && !location.search && !location.hash;
}

export function isFlowProjectPage(): boolean {
  if (location.hostname !== 'labs.google' || !location.pathname.includes('/fx/tools/flow')) return false;
  if (!isFlowHomePage()) return true;
  const indicators = ['textarea', '[contenteditable="true"]', '[role="textbox"]', '[data-testid*="prompt" i]'];
  return indicators.some((selector) => document.querySelector(selector));
}

function detectFlow(): FlowDetectionResult {
  if (isFlowProjectPage()) {
    return { url: location.href, confidence: 'project', title: document.title, message: 'Đã phát hiện trang project Flow.' };
  }
  if (isFlowHomePage()) {
    return { url: location.href, confidence: 'home', title: document.title, message: 'Bạn đang ở trang Flow home, chưa vào project.' };
  }
  return { url: location.href, confidence: 'unknown', title: document.title, message: 'Không xác định được project. Hãy paste URL thủ công.' };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'FLOW_PING') {
    sendResponse({ ok: true });
    return true;
  }
  if (message.type === 'FLOW_GET_CURRENT_URL') {
    sendResponse({ ok: true, data: detectFlow() });
    return true;
  }
  if (message.type === 'FLOW_SHOW_PROJECT_GUIDE') {
    showEntitiOverlay('Hãy tạo project mới hoặc mở project bạn muốn dùng cho TVC này. Sau khi vào bên trong project, quay lại Entiti và bấm Capture.');
    sendResponse({ ok: true });
    return true;
  }
  if (message.type === 'FLOW_CREATE_PROJECT') {
    showAgentGlow('create/open project');
    const clicked = clickCreateProject();
    showEntitiOverlay(clicked ? 'Entiti Agent đã thử bấm tạo/mở project Flow. Nếu Flow yêu cầu chọn thêm option, hãy để trang hoàn tất hoặc thao tác một lần.' : 'Không tìm thấy nút tạo project Flow. Hãy tạo/mở project thủ công lần đầu.');
    setTimeout(() => sendResponse({ ok: clicked, data: detectFlow(), error: clicked ? undefined : 'Không tìm thấy nút tạo project Flow.' }), 1500);
    return true;
  }
  if (message.type === 'FLOW_TRY_UPLOAD_ASSET_EXPERIMENTAL') {
    sendResponse({ ok: false, error: 'Auto upload Flow đang ở chế độ thử nghiệm và chưa được xác nhận trên trang này. Hãy upload thủ công.' });
    return true;
  }
  if (message.type === 'FLOW_CAPTURE_LATEST_VIDEO') {
    if (!message.silent) showAgentGlow('capture output video');
    void captureLatestVideo()
      .then((data) => sendResponse({ ok: true, data }))
      .catch((error) => sendResponse({ ok: false, error: error instanceof Error ? error.message : 'Không capture được video Flow.' }));
    return true;
  }

  if (message.type !== 'FILL_FLOW_PROMPT') return false;

  const detection = detectFlow();
  if (detection.confidence === 'home') {
    sendResponse({ ok: false, error: 'Bạn đang ở trang Flow home, chưa vào project.' });
    return true;
  }

  const input = findTextInput();
  if (!input) {
    sendResponse({ ok: false, error: 'Không tìm thấy ô prompt Flow. Hãy mở đúng project hoặc paste prompt thủ công.' });
    return true;
  }

  showAgentGlow(message.autoGenerate ? 'upload refs + generate' : 'fill video prompt');
  setTextValue(input, message.prompt);
  const uploaded = tryUploadReferenceImages(message.referenceImages);
  if (message.autoGenerate) setTimeout(() => clickGenerate(), 600);
  if (!message.silent) {
    showEntitiOverlay(message.autoGenerate ? `Entiti Agent đã điền prompt${uploaded ? ', thử upload ảnh reference' : ''} và tự bấm Generate trong Flow.` : 'Entiti đã điền prompt vào Flow. Nếu chạy thủ công, hãy thêm ảnh reference và bấm Generate.', message.autoGenerate ? [] : [
      { label: 'Copy Prompt', onClick: () => void navigator.clipboard.writeText(message.prompt) }
    ]);
  }
  sendResponse({ ok: true, data: detection });
  return true;
});
