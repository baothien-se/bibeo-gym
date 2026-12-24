import type { ReactNode } from 'react';

type Tone = 'emerald' | 'amber' | 'rose' | 'sky' | 'slate';

const TONE_MAP: Record<Tone, string> = {
  emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  sky: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  slate: 'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300/60 dark:border-slate-700',
};

export function Badge({
  tone = 'slate',
  className = '',
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
