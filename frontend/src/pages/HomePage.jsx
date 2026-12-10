import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Layers,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const BENTO_FEATURES = [
  {
    icon: Layers,
    tag: 'Page Studio',
    title: 'Visual Landing Page Builder',
    desc: 'Drag-and-drop 9 structured sections, switch between conference and editorial templates, and preview live on desktop or mobile.',
  },
  {
    icon: ClipboardList,
    tag: 'Form Schema',
    title: 'Dynamic Registration Forms',
    desc: 'Mix 11 predefined fields and custom questions across 10 input types with client and server-side schema validation.',
  },
  {
    icon: QrCode,
    tag: 'Atomic Passes',
    title: 'Capacity-Safe QR Ticketing',
    desc: 'Database row locking prevents overselling across free ticket tiers while issuing verifiable PNG passes and email confirmations.',
  },
  {
    icon: ShieldCheck,
    tag: 'Multi-Tenant',
    title: 'Strict Organization Isolation',
    desc: 'Role-scoped JWT authentication ensures every organization privately owns its events, analytics, and CSV exports.',
  },
];

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="bg-[#F7F6F2]">
      <section className="border-b border-stone-200/90 bg-dot-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-24 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-stone-200 text-xs font-semibold text-zinc-700 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
              Event Publishing &amp; Registration Studio
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-zinc-900 tracking-tight leading-[1.05]">
              Craft remarkable event sites{' '}
              <span className="font-display italic font-normal text-emerald-800">
                without writing code.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-600 max-w-xl leading-relaxed">
              Design custom event landing pages, configure dynamic registration schemas, enforce
              capacity-locked free tickets, and track live attendee analytics in one calm workspace.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {isAuthenticated ? (
                <Link
                  to={user?.role === 'admin' ? '/admin' : '/dashboard'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-900 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-sm"
                >
                  Open Your Studio
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-900 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors shadow-sm"
                  >
                    Create Organization
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-zinc-800 text-sm font-semibold border border-stone-300 hover:bg-stone-50 transition-colors"
                  >
                    Sign In
                  </Link>
                </>
              )}
              <Link
                to="/event/techfest-2027"
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-emerald-800 hover:text-emerald-900"
              >
                Explore Demo Event
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl border border-stone-200 shadow-[0_20px_50px_-15px_rgba(24,24,27,0.12)] overflow-hidden">
              <div className="bg-zinc-900 text-white px-6 py-5 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-widest text-emerald-400">
                    PUBLIC WORKFLOW
                  </p>
                  <p className="text-lg font-bold mt-0.5">End-to-End Event Lifecycle</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-mono">
                  v1.0
                </span>
              </div>

              <div className="p-6 space-y-3.5">
                {[
                  { step: '01', title: '6-Step Event Setup', detail: 'Schedule, mode, media & capacity' },
                  { step: '02', title: 'Visual Page Studio', detail: 'dnd-kit sections + 2 live templates' },
                  { step: '03', title: 'Dynamic Form Schema', detail: 'Custom validation & file uploads' },
                  { step: '04', title: 'QR Ticket & Analytics', detail: 'Atomic seats, CSV & Recharts' },
                ].map((row) => (
                  <div
                    key={row.step}
                    className="flex items-center gap-3.5 p-3 rounded-2xl bg-stone-50 border border-stone-200/80"
                  >
                    <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-100/80 px-2.5 py-1 rounded-lg">
                      {row.step}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-zinc-900">{row.title}</p>
                      <p className="text-xs text-zinc-500">{row.detail}</p>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-emerald-700 font-semibold">
              Platform Architecture
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-zinc-900">
              Everything organizers need in one modular workspace
            </h2>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {BENTO_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-white rounded-2xl border border-stone-200/90 p-6 shadow-[0_1px_3px_rgba(24,24,27,0.03)] hover:border-emerald-700/40 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className="h-10 w-10 rounded-xl bg-stone-100 border border-stone-200 text-zinc-900 flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                      {feat.tag}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-zinc-900">{feat.title}</h3>
                  <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
