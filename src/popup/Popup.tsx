import { PanelRightOpen } from 'lucide-react';
import { Button } from '../ui/Button';

export function Popup() {
  async function openPanel() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.windowId) await chrome.sidePanel.open({ windowId: tab.windowId });
  }

  return (
    <div className="w-72 bg-entiti-background p-3 text-white">
      <div className="text-[11px] font-semibold uppercase text-entiti-accent">Entiti OnePrompt</div>
      <h1 className="mt-1 text-base font-bold">AI TVC Pipeline Extension</h1>
      <p className="mt-2 text-xs leading-5 text-white/55">Mở side panel để tạo plan, ảnh reference ChatGPT và prompt clip Flow.</p>
      <Button className="mt-3 w-full" variant="primary" icon={<PanelRightOpen size={14} />} onClick={openPanel}>Open Side Panel</Button>
    </div>
  );
}
