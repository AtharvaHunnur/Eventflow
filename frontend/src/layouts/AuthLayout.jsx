import { Link } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2 } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#F7F6F2] bg-dot-grid flex flex-col justify-between p-4 sm:p-8">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5 group">
          <div className="h-9 w-9 rounded-xl bg-zinc-900 text-white flex items-center justify-center shadow-xs group-hover:bg-emerald-700 transition-colors">
            <Calendar className="h-4 w-4" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-zinc-900">EventFlow</span>
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-stone-200 text-xs font-semibold text-zinc-700 hover:bg-stone-50 shadow-2xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
      </header>

      <main className="my-8 max-w-lg w-full mx-auto">
        <div className="bg-white rounded-3xl border border-stone-200/90 shadow-[0_12px_40px_-12px_rgba(24,24,27,0.08)] p-6 sm:p-10">
          <div className="mb-7">
            <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[11px] font-semibold uppercase tracking-wider mb-3">
              Organizer Studio
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">
              {title}
            </h1>
            {subtitle && <p className="mt-1.5 text-sm text-zinc-500 leading-relaxed">{subtitle}</p>}
          </div>

          {children}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
            No-code Page Studio
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
            Dynamic Form Validation
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
            QR Entry Passes
          </span>
        </div>
      </main>

      <footer className="text-center text-xs text-zinc-400">
        EventFlow &mdash; Built for Modern Event Organizers
      </footer>
    </div>
  );
}
