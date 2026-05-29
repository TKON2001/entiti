import type { ReactNode } from 'react';

export function WarningBox({ children }: { children: ReactNode }) {
  return <div className="rounded-md border border-yellow-300/20 bg-yellow-300/10 p-3 text-xs leading-5 text-yellow-100">{children}</div>;
}
