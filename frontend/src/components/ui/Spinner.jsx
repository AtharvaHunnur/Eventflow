import { Loader2 } from 'lucide-react';

export function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'h-4 w-4', md: 'h-6 w-6', lg: 'h-8 w-8' };
  return (
    <Loader2
      className={`animate-spin text-emerald-700 ${sizes[size] || sizes.md} ${className}`}
    />
  );
}

export function PageLoader({ message = 'Loading workspace...' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-zinc-500">
      <Spinner size="lg" />
      <p className="text-sm font-medium tracking-tight">{message}</p>
    </div>
  );
}
