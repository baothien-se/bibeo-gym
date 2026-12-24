import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ children, className = '', ...rest }: CardProps) {
  return (
    <div
      className={`hud-panel rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-sm transition-colors dark:border-cyan-500/20 dark:bg-[#0C1322]/90 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
