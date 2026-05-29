import type { ReactNode } from 'react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-white/10 bg-entiti-card p-3 ${className}`}>{children}</section>;
}
