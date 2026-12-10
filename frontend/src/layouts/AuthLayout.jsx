import { Link } from 'react-router-dom';
import { Calendar, ShieldCheck, Layers, Ticket } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-slate-50 grid lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 bg-slate-900 text-white p-10 flex-col justify-between">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center">
              <Calendar className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">EventFlow</span>
          </Link>

          <h1 className="mt-12 text-3xl font-bold leading-tight text-white">
            Launch branded event sites and manage registrations in minutes.
          </h1>
          <p className="mt-4 text-slate-300 text-sm leading-relaxed">
            Built for organizations running conferences, fests, workshops, and meetups with zero-code
            landing pages, dynamic forms, and capacity-safe ticketing.
          </p>

          <div className="mt-10 space-y-5">
            <div className="flex items-start gap-3">
              <Layers className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Visual Landing Page Builder</p>
                <p className="text-xs text-slate-400">
                  Drag-and-drop sections, custom themes, and multiple responsive templates.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Ticket className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Concurrency-Safe Ticketing</p>
                <p className="text-xs text-slate-400">
                  Atomic capacity enforcement, instant confirmations, and QR pass verification.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">Strict Tenant Isolation</p>
                <p className="text-xs text-slate-400">
                  Every organization manages its own events, forms, and participant data privately.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          EventFlow SaaS &middot; Built with React &amp; Django REST Framework
        </p>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                <Calendar className="h-4 w-4" />
              </div>
              <span className="font-bold text-slate-900">EventFlow</span>
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

