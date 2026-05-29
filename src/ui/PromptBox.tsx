import { Copy } from 'lucide-react';
import { Button } from './Button';

export function PromptBox({ prompt, title = 'Prompt' }: { prompt: string; title?: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/30">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div className="text-xs font-semibold text-white/70">{title}</div>
        <Button variant="ghost" icon={<Copy size={14} />} onClick={() => navigator.clipboard.writeText(prompt)}>
          Copy
        </Button>
      </div>
      <pre className="max-h-52 overflow-auto whitespace-pre-wrap p-3 font-mono text-[11px] leading-5 text-white/78">{prompt}</pre>
    </div>
  );
}
