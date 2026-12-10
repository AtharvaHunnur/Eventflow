import { Link } from 'react-router-dom';
import { Building2, CheckCircle2 } from 'lucide-react';
import Card from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { organization, user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome, {organization?.name || 'Organization'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Signed in as {user?.email}. Your organization workspace is active.
        </p>
      </div>

      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Authentication &amp; Tenant Isolation Active
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Event analytics, upcoming events, and quick event creation will connect here in Phase 3
                once the Events backend APIs are added.
              </p>
            </div>
          </div>
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 shrink-0"
          >
            <Building2 className="h-4 w-4" />
            Manage Profile
          </Link>
        </div>
      </Card>
    </div>
  );
}

