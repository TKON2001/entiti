import { ExternalLink, Trash2 } from 'lucide-react';
import { Button } from './Button';
import { Card } from './Card';
import { StatusChip } from './StatusChip';

export function FlowProjectCard({
  url,
  onOpen,
  onClear,
  onChange
}: {
  url?: string;
  onOpen: () => void;
  onClear: () => void;
  onChange: () => void;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Google Flow Project</div>
          <div className="mt-1 font-mono text-[11px] leading-4 text-white/50">{url ?? 'Chưa lưu URL project Flow'}</div>
        </div>
        <StatusChip status={url ? 'flow_project_ready' : 'flow_project_needed'} />
      </div>
      {url ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button icon={<ExternalLink size={14} />} onClick={onOpen}>
            Open Project
          </Button>
          <Button variant="ghost" onClick={onChange}>
            Change Project
          </Button>
          <Button variant="danger" icon={<Trash2 size={14} />} onClick={onClear}>
            Clear
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
