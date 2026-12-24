import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'amber' | 'cyber';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-emerald-500 to-cyan-400 hover:from-emerald-400 hover:to-cyan-300 active:scale-[0.98] text-slate-950 font-bold shadow-md shadow-cyan-500/20',
  cyber:
    'bg-gradient-to-r from-cyan-500 via-sky-400 to-violet-500 hover:brightness-110 active:scale-[0.98] text-slate-950 font-extrabold shadow-md shadow-cyan-500/25',
  secondary:
    'bg-slate-200/80 hover:bg-slate-300/80 active:scale-[0.98] text-slate-900 dark:bg-slate-800/90 dark:hover:bg-slate-700/90 dark:text-slate-100 border border-slate-300/70 dark:border-cyan-500/25 font-semibold',
  ghost:
    'bg-transparent hover:bg-slate-200/70 dark:hover:bg-cyan-500/10 text-slate-700 dark:text-slate-300 font-semibold',
  danger:
    'bg-rose-500/15 hover:bg-rose-500/25 active:scale-[0.98] text-rose-600 dark:text-rose-300 border border-rose-500/35 font-semibold',
  amber:
    'bg-gradient-to-r from-amber-500 to-orange-400 hover:brightness-110 active:scale-[0.98] text-slate-950 font-bold shadow-md shadow-amber-500/20',
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: 'min-h-[38px] px-3 py-1.5 text-xs rounded-lg',
  md: 'min-h-[44px] px-4 py-2 text-sm rounded-xl',
  lg: 'min-h-[48px] px-5 py-3 text-base rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 transition-all disabled:pointer-events-none disabled:opacity-45 cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
