import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-zinc-900 text-white hover:bg-zinc-800 focus:ring-zinc-900/20 border-transparent shadow-xs',
  accent:
    'bg-emerald-700 text-white hover:bg-emerald-800 focus:ring-emerald-700/20 border-transparent shadow-xs',
  secondary:
    'bg-stone-100 text-zinc-900 hover:bg-stone-200/80 focus:ring-stone-400/20 border-stone-200',
  outline:
    'bg-white text-zinc-800 hover:bg-stone-50 border-stone-300 focus:ring-emerald-700/15 shadow-[0_1px_1px_rgba(0,0,0,0.02)]',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-500/20 border-transparent shadow-xs',
  ghost:
    'bg-transparent text-zinc-600 hover:bg-stone-100 hover:text-zinc-900 border-transparent',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg',
  md: 'px-4 py-2 text-sm rounded-xl',
  lg: 'px-5 py-2.5 text-sm rounded-xl',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-semibold border transition-all duration-150 focus:outline-none focus:ring-4 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
