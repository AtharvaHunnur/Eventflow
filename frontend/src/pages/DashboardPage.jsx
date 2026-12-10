import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  History,
  PlusCircle,
  Users,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { dashboardService } from '../services/dashboardService';
import { parseApiError } from '../utils/errorUtils';

const STAT_META = [
  { key: 'total_events', label: 'Total Events', icon: CalendarDays, tone: 'bg-indigo-50 text-indigo-600' },
  { key: 'active_events', label: 'Active Events', icon: CalendarCheck, tone: 'bg-emerald-50 text-emerald-600' },
  { key: 'total_registrations', label: 'Total Registrations', icon: Users, tone: 'bg-sky-50 text-sky-600' },
  { key: 'upcoming_events', label: 'Upcoming Events', icon: CalendarClock, tone: 'bg-amber-50 text-amber-600' },
  { key: 'past_events', label: 'Past Events', icon: History, tone: 'bg-slate-100 text-slate-600' },
];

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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {organization?.name || 'Organization'} Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time overview of your events, schedules, and participant registrations.
          </p>
        </div>
        <Link to="/events/create">
          <Button>
            <PlusCircle className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      {error && (
        <Card className="border-rose-200 bg-rose-50/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-rose-700 text-sm">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {STAT_META.map((s) => (
            <Card key={s.key} padding="p-5">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-8 w-16" />
            </Card>
          ))}
        </div>
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {STAT_META.map((stat) => {
                const Icon = stat.icon;
                return (
                  <Card key={stat.key} padding="p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">{stat.label}</span>
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${stat.tone}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 text-2xl font-bold text-slate-900">
                      {data.summary[stat.key] ?? 0}
                    </p>
                  </Card>
                );
              })}
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold text-slate-900">Upcoming Events</h2>
                  <Link
                    to="/events"
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
                  >
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {data.upcoming_events.length === 0 ? (
                  <EmptyState
                    icon={CalendarClock}
                    title="No upcoming events"
                    description="Create your first event to start building its landing page and registration form."
                    action={
                      <Link to="/events/create">
                        <Button size="sm">Create Event</Button>
                      </Link>
                    }
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {data.upcoming_events.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/events/${ev.id}`}
                        className="py-3 flex items-center justify-between gap-4 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">{ev.title}</p>
                          <p className="text-xs text-slate-500">
                            {ev.event_date} &middot; {ev.mode} &middot; {ev.registrations_count} / {ev.max_capacity} registered
                          </p>
                        </div>
                        <Badge tone={ev.status === 'published' ? 'success' : 'neutral'}>
                          {ev.status}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-semibold text-slate-900">Recent Registrations</h2>
                </div>

                {data.recent_registrations.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No registrations yet"
                    description="Participant registrations will appear here as soon as visitors sign up for your published events."
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {data.recent_registrations.map((reg) => (
                      <div key={reg.id} className="py-3 flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {reg.participant_name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {reg.event_title} &middot; {reg.ticket_category}
                          </p>
                        </div>
                        <Badge tone="success">{reg.registration_id}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {data.past_events.length > 0 && (
              <Card>
                <h2 className="text-base font-semibold text-slate-900 mb-3">Past Events</h2>
                <div className="divide-y divide-slate-100">
                  {data.past_events.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      className="py-2.5 flex items-center justify-between gap-4 hover:bg-slate-50 -mx-2 px-2 rounded-lg"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-800">{ev.title}</p>
                        <p className="text-xs text-slate-500">{ev.event_date}</p>
                      </div>
                      <span className="text-xs text-slate-500">
                        {ev.registrations_count} attendees
                      </span>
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
