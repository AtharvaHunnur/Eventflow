import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  History,
  Plus,
  Users,
} from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/dashboardService';
import { parseApiError } from '../utils/errorUtils';

const STAT_META = [
  { key: 'total_events', label: 'Total Events', icon: CalendarDays, accent: 'border-t-zinc-900' },
  { key: 'active_events', label: 'Live Published', icon: CalendarCheck, accent: 'border-t-emerald-700' },
  { key: 'total_registrations', label: 'Registrations', icon: Users, accent: 'border-t-teal-600' },
  { key: 'upcoming_events', label: 'Upcoming', icon: CalendarClock, accent: 'border-t-amber-600' },
  { key: 'past_events', label: 'Completed', icon: History, accent: 'border-t-stone-400' },
];

function formatDateChip(dateStr) {
  if (!dateStr) return { mon: '—', day: '—' };
  const d = new Date(`${dateStr}T00:00:00`);
  return {
    mon: d.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
  };
}

export default function DashboardPage() {
  const { organization } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardService.getDashboard();
      setData(res);
    } catch (err) {
      setError(parseApiError(err, 'Failed to load dashboard metrics.').message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-zinc-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-emerald-400">
            Organization Command Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {organization?.name || 'Organization'} Studio
          </h1>
          <p className="text-sm text-zinc-400 max-w-xl">
            Monitor live event capacity, launch custom registration pages, and review attendee
            activity across your organization.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link to="/events">
            <Button variant="outline" className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">
              All Events
            </Button>
          </Link>
          <Link to="/events/create">
            <Button variant="accent">
              <Plus className="h-4 w-4" />
              Create New Event
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50/70">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-rose-700 text-sm font-medium">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="outline" size="sm" onClick={fetchDashboard}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {STAT_META.map((s) => (
            <Card key={s.key} padding="p-5">
              <Skeleton className="h-3 w-20 mb-4" />
              <Skeleton className="h-8 w-14" />
            </Card>
          ))}
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {STAT_META.map((stat) => {
                const Icon = stat.icon;
                return (
                  <Card
                    key={stat.key}
                    padding="p-5"
                    className={`border-t-4 ${stat.accent} flex flex-col justify-between`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                        {stat.label}
                      </span>
                      <Icon className="h-4 w-4 text-zinc-400" />
                    </div>
                    <p className="mt-3 text-3xl font-extrabold font-mono text-zinc-900">
                      {data.summary[stat.key] ?? 0}
                    </p>
                  </Card>
                );
              })}
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <Card className="lg:col-span-7">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h2 className="text-base font-bold text-zinc-900">Upcoming Schedule</h2>
                    <p className="text-xs text-zinc-500">Jump straight into your active events.</p>
                  </div>
                  <Link
                    to="/events"
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
                  >
                    Manage all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {data.upcoming_events.length === 0 ? (
                  <EmptyState
                    icon={CalendarClock}
                    title="No upcoming events"
                    description="Launch your first event with the 6-step setup wizard."
                    action={
                      <Link to="/events/create">
                        <Button size="sm" variant="accent">
                          Create Event
                        </Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="space-y-3">
                    {data.upcoming_events.map((ev) => {
                      const chip = formatDateChip(ev.event_date);
                      return (
                        <div
                          key={ev.id}
                          className="p-3.5 rounded-2xl border border-stone-200/90 bg-stone-50/50 hover:bg-white transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="h-12 w-12 rounded-xl bg-white border border-stone-200 flex flex-col items-center justify-center shrink-0">
                              <span className="text-[10px] font-bold text-emerald-700 leading-none">
                                {chip.mon}
                              </span>
                              <span className="text-base font-extrabold font-mono text-zinc-900 leading-tight">
                                {chip.day}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Link
                                  to={`/events/${ev.id}`}
                                  className="text-sm font-bold text-zinc-900 hover:text-emerald-800 truncate"
                                >
                                  {ev.title}
                                </Link>
                                <Badge tone={ev.status === 'published' ? 'success' : 'neutral'} dot>
                                  {ev.status}
                                </Badge>
                              </div>
                              <p className="text-xs text-zinc-500 mt-0.5 font-mono">
                                {ev.registrations_count}/{ev.max_capacity} seats &middot; {ev.mode}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Link
                              to={`/events/${ev.id}/builder`}
                              className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-[11px] font-semibold text-zinc-700 hover:border-emerald-700/40"
                            >
                              Studio
                            </Link>
                            <Link
                              to={`/events/${ev.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 text-white text-[11px] font-semibold hover:bg-emerald-700"
                            >
                              Open <ArrowUpRight className="h-3 w-3" />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card className="lg:col-span-5">
                <div className="mb-5">
                  <h2 className="text-base font-bold text-zinc-900">Recent Registrations</h2>
                  <p className="text-xs text-zinc-500">Latest confirmed participant passes.</p>
                </div>

                {data.recent_registrations.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No registrations yet"
                    description="Confirmed attendee passes will stream in here automatically."
                  />
                ) : (
                  <div className="divide-y divide-stone-100">
                    {data.recent_registrations.map((reg) => (
                      <div key={reg.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-8 w-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-xs font-bold shrink-0">
                            {(reg.participant_name || 'P').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-zinc-900 truncate">
                              {reg.participant_name}
                            </p>
                            <p className="text-xs text-zinc-500 truncate">
                              {reg.event_title} &middot; {reg.ticket_category}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] font-semibold px-2 py-1 rounded-lg bg-stone-100 text-zinc-700 shrink-0">
                          {reg.registration_id}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {data.past_events.length > 0 && (
              <Card>
                <h2 className="text-base font-bold text-zinc-900 mb-3">Past Events Archive</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {data.past_events.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      className="p-3.5 rounded-xl border border-stone-200 hover:border-zinc-400 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 truncate">{ev.title}</p>
                        <p className="text-xs text-zinc-500 font-mono">{ev.event_date}</p>
                      </div>
                      <Badge tone="neutral">{ev.registrations_count} joined</Badge>
                    </Link>
                  ))}
                </div>
              </Card>
            )}
          </>
        )
      )}
    </div>
  );
}
