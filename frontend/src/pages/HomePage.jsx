import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, LayoutTemplate, ClipboardList, QrCode, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: LayoutTemplate,
    title: 'Visual Landing Page Builder',
    desc: 'Build responsive event microsites with drag-and-drop sections, custom themes, and templates.',
  },
  {
    icon: ClipboardList,
    title: 'Dynamic Registration Forms',
    desc: 'Configure predefined and custom fields with client and server-side validation rules.',
  },
  {
    icon: QrCode,
    title: 'Capacity-Safe QR Ticketing',
    desc: 'Prevent overselling with atomic database locks, email confirmations, and verifiable passes.',
  },
  {
    icon: ShieldCheck,
    title: 'Organization Isolation',
    desc: 'Role-based JWT access control ensures every organization owns its data privately.',
  },
];

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div>
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-100">
            <Calendar className="h-3.5 w-3.5" />
            All-in-One Event SaaS Platform
          </span>
          <h1 className="mt-6 text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight max-w-3xl mx-auto">
            Design event pages, customize forms, and manage attendees in one place.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            EventFlow gives organizations a complete workspace to launch branded public event sites,
            enforce ticket limits, issue QR passes, and export real-time registration analytics.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {isAuthenticated ? (
              <Link
                to={user?.role === 'admin' ? '/admin' : '/dashboard'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow-sm transition-colors"
              >
                Open Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/signup"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow-sm transition-colors"
                >
                  Create Organization Account
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-slate-800 font-semibold border border-slate-300 hover:bg-slate-50 transition-colors"
                >
                  Organization Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs"
              >
                <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

