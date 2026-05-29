import type { ReactNode } from 'react';
import { Card } from './Card';
import { StatusChip } from './StatusChip';

export function StepCard({ title, status, children }: { title: string; status: string; children: ReactNode }) {
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <StatusChip status={status as never} />
      </div>
      {children}
    </Card>
  );
}
