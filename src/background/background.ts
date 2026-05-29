import type { RuntimeMessage, RuntimeResponse } from '../types/message';

const CHATGPT_URL = 'https://chatgpt.com/';
const FLOW_HOME_URL = 'https://labs.google/fx/tools/flow';

async function queryTabs(urls: string[]): Promise<chrome.tabs.Tab[]> {
  const results = await Promise.all(urls.map((url) => chrome.tabs.query({ url })));
  return results.flat();
}

async function focusTab(tab: chrome.tabs.Tab): Promise<chrome.tabs.Tab> {
  if (tab.windowId) await chrome.windows.update(tab.windowId, { focused: true });
  if (tab.id) {
    const updated = await chrome.tabs.update(tab.id, { active: true });
    return updated ?? tab;
  }
  return tab;
}

async function openOrFocusChatGPT(): Promise<chrome.tabs.Tab> {
  const tabs = await queryTabs(['https://chatgpt.com/*', 'https://chat.openai.com/*']);
  if (tabs[0]) return focusTab(tabs[0]);
  return chrome.tabs.create({ url: CHATGPT_URL, active: true });
}

async function openFlowHome(): Promise<chrome.tabs.Tab> {
  return chrome.tabs.create({ url: FLOW_HOME_URL, active: true });
}

async function createFlowProjectBestEffort(): Promise<RuntimeResponse> {
  const tab = await openFlowHome();
  if (!tab.id) return { ok: false, error: 'Không mở được Google Flow.' };
  await new Promise((resolve) => setTimeout(resolve, 2500));
  return sendMessageToTab(tab.id, { type: 'FLOW_CREATE_PROJECT' }, 8);
}

async function openFlowProject(flowProjectUrl: string): Promise<chrome.tabs.Tab> {
  const tabs = await chrome.tabs.query({ url: flowProjectUrl });
  if (tabs[0]) return focusTab(tabs[0]);
  return chrome.tabs.create({ url: flowProjectUrl, active: true });
}

async function sendMessageToTab<T>(tabId: number, message: RuntimeMessage, retries = 8): Promise<RuntimeResponse<T>> {
  for (let attempt = 0; attempt < retries; attempt += 1) {
    try {
      return (await chrome.tabs.sendMessage(tabId, message)) as RuntimeResponse<T>;
    } catch (error) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      if (attempt === retries - 1) {
        return { ok: false, error: error instanceof Error ? error.message : 'Content script chưa sẵn sàng.' };
      }
    }
  }
  return { ok: false, error: 'Không thể gửi message đến tab.' };
}

async function captureCurrentFlowProject(): Promise<RuntimeResponse> {
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!active?.id || !active.url?.startsWith(FLOW_HOME_URL)) {
    return { ok: false, error: 'Hãy mở tab Google Flow project rồi bấm Capture.' };
  }
  return sendMessageToTab(active.id, { type: 'FLOW_GET_CURRENT_URL' });
}

async function sendPromptToChatGPT(message: Extract<RuntimeMessage, { type: 'FILL_CHATGPT_PROMPT' }>): Promise<RuntimeResponse> {
  const tab = await openOrFocusChatGPT();
  if (!tab.id) return { ok: false, error: 'Không mở được tab ChatGPT.' };
  return sendMessageToTab(tab.id, message);
}

async function captureLatestChatGptImage(silent?: boolean): Promise<RuntimeResponse> {
  const tab = await openOrFocusChatGPT();
  if (!tab.id) return { ok: false, error: 'Không mở được tab ChatGPT.' };
  return sendMessageToTab(tab.id, { type: 'CAPTURE_CHATGPT_LATEST_IMAGE', silent });
}

async function captureLatestChatGptText(silent?: boolean): Promise<RuntimeResponse> {
  const tab = await openOrFocusChatGPT();
  if (!tab.id) return { ok: false, error: 'Không mở được tab ChatGPT.' };
  return sendMessageToTab(tab.id, { type: 'CAPTURE_CHATGPT_LATEST_TEXT', silent });
}

async function sendPromptToFlow(message: Extract<RuntimeMessage, { type: 'FILL_FLOW_PROMPT' }>): Promise<RuntimeResponse> {
  const { prompt, flowProjectUrl, referenceImages, autoGenerate, silent } = message;
  const tab = flowProjectUrl ? await openFlowProject(flowProjectUrl) : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!tab?.id) return { ok: false, error: 'Không mở được tab Flow.' };
  return sendMessageToTab(tab.id, { type: 'FILL_FLOW_PROMPT', prompt, flowProjectUrl, referenceImages, autoGenerate, silent });
}

async function captureLatestFlowVideo(flowProjectUrl?: string, silent?: boolean): Promise<RuntimeResponse> {
  const tab = flowProjectUrl ? await openFlowProject(flowProjectUrl) : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  if (!tab?.id) return { ok: false, error: 'Không mở được tab Flow.' };
  return sendMessageToTab(tab.id, { type: 'FLOW_CAPTURE_LATEST_VIDEO', silent }, 4);
}

async function exportFile(filename: string, content: string, mimeType: string): Promise<RuntimeResponse> {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  await chrome.downloads.download({ url, filename, saveAs: true });
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return { ok: true };
}

async function downloadDataUrl(filename: string, dataUrl: string): Promise<RuntimeResponse> {
  await chrome.downloads.download({ url: dataUrl, filename, saveAs: false });
  return { ok: true };
}

chrome.runtime.onInstalled.addListener(() => {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  void (async () => {
    try {
      if (message.type === 'OPEN_CHATGPT') sendResponse({ ok: true, data: await openOrFocusChatGPT() });
      else if (message.type === 'OPEN_FLOW_HOME') {
        const tab = await openFlowHome();
        if (tab.id) void sendMessageToTab(tab.id, { type: 'FLOW_SHOW_PROJECT_GUIDE' }, 4);
        sendResponse({ ok: true, data: tab });
      } else if (message.type === 'OPEN_FLOW_PROJECT') sendResponse({ ok: true, data: await openFlowProject(message.flowProjectUrl) });
      else if (message.type === 'CAPTURE_FLOW_PROJECT') sendResponse(await captureCurrentFlowProject());
      else if (message.type === 'FLOW_CREATE_PROJECT') sendResponse(await createFlowProjectBestEffort());
      else if (message.type === 'FILL_CHATGPT_PROMPT') sendResponse(await sendPromptToChatGPT(message));
      else if (message.type === 'CAPTURE_CHATGPT_LATEST_IMAGE') sendResponse(await captureLatestChatGptImage(message.silent));
      else if (message.type === 'CAPTURE_CHATGPT_LATEST_TEXT') sendResponse(await captureLatestChatGptText(message.silent));
      else if (message.type === 'FILL_FLOW_PROMPT') sendResponse(await sendPromptToFlow(message));
      else if (message.type === 'FLOW_CAPTURE_LATEST_VIDEO') sendResponse(await captureLatestFlowVideo(message.flowProjectUrl, message.silent));
      else if (message.type === 'EXPORT_FILE') sendResponse(await exportFile(message.filename, message.content, message.mimeType));
      else if (message.type === 'DOWNLOAD_DATA_URL') sendResponse(await downloadDataUrl(message.filename, message.dataUrl));
      else sendResponse({ ok: false, error: 'Message không hỗ trợ.' });
    } catch (error) {
      sendResponse({ ok: false, error: error instanceof Error ? error.message : 'Lỗi không xác định.' });
    }
  })();
  return true;
});
