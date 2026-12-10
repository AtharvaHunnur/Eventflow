import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarDays, Flag, ShieldAlert, Users } from 'lucide-react';
import Card from '../components/ui/Card';
import { PageLoader } from '../components/ui/Spinner';
import { adminService } from '../services/adminService';
import { useToast } from '../context/ToastContext';
import { parseApiError } from '../utils/errorUtils';

export default function AdminDashboardPage() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getOverview()
      .then(setStats)
      .catch((err) => toast.error(parseApiError(err, 'Failed to load admin overview.').message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <PageLoader message="Loading platform metrics..." />;
  if (!stats) return null;

  const cards = [
    { label: 'Total Organizations', value: stats.total_organizations, icon: Building2, tone: 'text-indigo-600 bg-indigo-50' },
    { label: 'Active Organizations', value: stats.active_organizations, icon: Building2, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Events', value: stats.total_events, icon: CalendarDays, tone: 'text-sky-600 bg-sky-50' },
    { label: 'Published Events', value: stats.published_events, icon: CalendarDays, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Total Registrations', value: stats.total_registrations, icon: Users, tone: 'text-indigo-600 bg-indigo-50' },
    { label: 'Taken Down Events', value: stats.taken_down_events, icon: ShieldAlert, tone: 'text-rose-600 bg-rose-50' },
    { label: 'Open Reports', value: stats.open_reports, icon: Flag, tone: 'text-amber-600 bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Overview</h1>
        <p className="text-sm text-slate-500 mt-1">
          Cross-platform organization, event, and registration activity.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Card key={c.label} padding="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{c.label}</span>
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${c.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">{c.value}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Manage Organizations</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review registered organizers and activate or deactivate accounts.
            </p>
          </div>
          <Link
            to="/admin/organizations"
            className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
          >
            View Orgs
          </Link>
        </Card>

        <Card className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-zinc-900">Moderate Events</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Inspect published events, review visitor reports, or take down violations.
            </p>
          </div>
          <Link
            to="/admin/events"
            className="px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800"
          >
            View Events
          </Link>
        </Card>
      </div>
    </div>
  );
}

