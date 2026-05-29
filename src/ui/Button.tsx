import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  icon?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: 'bg-entiti-accent text-black border-entiti-accent hover:brightness-95',
  secondary: 'bg-entiti-card text-white border-white/10 hover:bg-entiti-cardHover',
  ghost: 'bg-transparent text-white/70 border-white/10 hover:text-white hover:bg-white/5',
  danger: 'bg-red-500/10 text-red-200 border-red-500/30 hover:bg-red-500/20'
};

export function Button({ variant = 'secondary', icon, children, className = '', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-8 items-center justify-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus:shadow-focus disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}
