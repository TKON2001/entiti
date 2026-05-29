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
  badge.textContent = `Entiti Agent MVP đang dùng ChatGPT · ${label}`;
  badge.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);background:#B8FF2C;color:#050505;border-radius:999px;padding:7px 12px;font:700 12px ui-sans-serif,system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.35)';
  glow.append(style, badge);
  document.body.appendChild(glow);
}

function clickSubmit(): boolean {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button'));
  const submit = buttons.find((button) => {
    const label = `${button.ariaLabel ?? ''} ${button.textContent ?? ''} ${button.dataset.testid ?? ''}`.toLowerCase();
    return !button.disabled && (label.includes('send') || label.includes('submit') || label.includes('gửi'));
  });
  if (submit) {
    submit.click();
    return true;
  }
  const input = findTextInput();
  input?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter', code: 'Enter', ctrlKey: true }));
  return Boolean(input);
}

function dataUrlToFile(dataUrl: string, name: string, mimeType: string): File {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new File([bytes], name, { type: mimeType });
}

function tryUploadReferenceFiles(referenceFiles: Array<{ name: string; dataUrl: string; mimeType: string }> = []): boolean {
  if (!referenceFiles.length) return false;
  const input = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) return false;
  const transfer = new DataTransfer();
  for (const file of referenceFiles) {
    transfer.items.add(dataUrlToFile(file.dataUrl, file.name.replace(/[^\w.-]+/g, '_'), file.mimeType));
  }
  input.files = transfer.files;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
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

async function captureLatestImage(): Promise<{ dataUrl: string; mimeType: string; sourceUrl?: string; width?: number; height?: number }> {
  const candidates = Array.from(document.images)
    .map((image) => {
      const rect = image.getBoundingClientRect();
      return {
        image,
        rect,
        score: Math.max(image.naturalWidth, rect.width) * Math.max(image.naturalHeight, rect.height)
      };
    })
    .filter(({ image, rect, score }) => {
      const src = image.currentSrc || image.src;
      return score > 40000 && rect.width > 120 && rect.height > 120 && Boolean(src) && !src.includes('avatar') && !src.includes('favicon');
    })
    .sort((a, b) => b.image.compareDocumentPosition(a.image) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : b.score - a.score);

  const latest = candidates.sort((a, b) => {
    const position = a.image.compareDocumentPosition(b.image);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) return 1;
    if (position & Node.DOCUMENT_POSITION_PRECEDING) return -1;
    return b.score - a.score;
  })[0];
  if (!latest) throw new Error('Không tìm thấy ảnh kết quả đủ lớn trên ChatGPT.');

  const sourceUrl = latest.image.currentSrc || latest.image.src;
  const response = await fetch(sourceUrl);
  if (!response.ok) throw new Error('Không tải được ảnh từ ChatGPT DOM.');
  const blob = await response.blob();
  return {
    dataUrl: await blobToDataUrl(blob),
    mimeType: blob.type || 'image/png',
    sourceUrl,
    width: latest.image.naturalWidth,
    height: latest.image.naturalHeight
  };
}

function captureLatestAssistantText(): { text: string; length: number } {
  const assistantElements = Array.from(document.querySelectorAll<HTMLElement>('[data-message-author-role="assistant"]'));
  const fallbackElements = assistantElements.length
    ? assistantElements
    : Array.from(document.querySelectorAll<HTMLElement>('article, [data-testid^="conversation-turn-"]'));

  const candidates = fallbackElements
    .map((element) => {
      const rect = element.getBoundingClientRect();
      const text = element.innerText.replace(/\n{3,}/g, '\n\n').trim();
      return { element, rect, text };
    })
    .filter(({ rect, text }) => text.length > 120 && rect.width > 120 && rect.height > 40)
    .filter(({ text }) => !/^you said:/i.test(text))
    .filter(({ text }) => !text.includes('CHỈ TRẢ LỜI THEO KHUNG SAU'))
    .filter(({ text }) => !text.includes('BRIEF GỐC:'));

  const latest = candidates.sort((a, b) => {
    const position = a.element.compareDocumentPosition(b.element);
    if (position & Node.DOCUMENT_POSITION_FOLLOWING) return 1;
    if (position & Node.DOCUMENT_POSITION_PRECEDING) return -1;
    return b.text.length - a.text.length;
  })[0];

  if (!latest) throw new Error('Không tìm thấy câu trả lời text mới nhất từ ChatGPT.');
  return { text: latest.text, length: latest.text.length };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'CAPTURE_CHATGPT_LATEST_IMAGE') {
    void captureLatestImage()
      .then((data) => {
        if (!message.silent) showEntitiOverlay('Entiti đã lấy ảnh mới nhất từ ChatGPT và gửi về project hiện tại. Hãy kiểm tra preview trong tab Images.');
        sendResponse({ ok: true, data });
      })
      .catch((error) => sendResponse({ ok: false, error: error instanceof Error ? error.message : 'Không capture được ảnh ChatGPT.' }));
    return true;
  }

  if (message.type === 'CAPTURE_CHATGPT_LATEST_TEXT') {
    try {
      const data = captureLatestAssistantText();
      if (!message.silent) showEntitiOverlay('Entiti đã lấy kịch bản mới nhất từ ChatGPT và đưa về project.');
      sendResponse({ ok: true, data });
    } catch (error) {
      sendResponse({ ok: false, error: error instanceof Error ? error.message : 'Không capture được text ChatGPT.' });
    }
    return true;
  }

  if (message.type !== 'FILL_CHATGPT_PROMPT') return false;
  const input = findTextInput();
  if (!input) {
    sendResponse({ ok: false, error: 'Không tìm thấy ô nhập ChatGPT. Hãy mở một cuộc trò chuyện rồi thử lại.' });
    return true;
  }

  showAgentGlow(message.autoSubmit ? 'auto submit image prompt' : 'fill image prompt');
  const uploaded = tryUploadReferenceFiles(message.referenceFiles);
  setTextValue(input, message.prompt);
  if (message.autoSubmit) {
    setTimeout(() => clickSubmit(), uploaded ? 900 : 250);
  }
  if (!message.silent) {
    showEntitiOverlay(message.autoSubmit ? 'Entiti Agent đã điền và tự gửi prompt vào ChatGPT. Agent sẽ tự capture ảnh khi render xong.' : 'Entiti đã điền prompt vào ChatGPT. Nếu chạy thủ công, hãy gửi prompt rồi dùng Capture latest image ở Entiti.', message.autoSubmit ? [] : [
      { label: 'Copy Prompt', onClick: () => void navigator.clipboard.writeText(message.prompt) }
    ]);
  }
  sendResponse({ ok: true });
  return true;
});
