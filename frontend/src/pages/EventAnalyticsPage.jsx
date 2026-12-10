import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Ticket, Users, Gauge } from 'lucide-react';
import EventWorkspaceLayout from '../layouts/EventWorkspaceLayout';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { eventService } from '../services/eventService';
import { participantService } from '../services/participantService';
import { parseApiError } from '../utils/errorUtils';

export default function EventAnalyticsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    Promise.all([eventService.getEvent(id), participantService.getEventStats(id)])
      .then(([ev, st]) => {
        setEvent(ev);
        setStats(st);
      })
      .catch((err) => {
        toast.error(parseApiError(err, 'Failed to load event analytics.').message);
        navigate('/events');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <PageLoader message="Loading event analytics..." />;
  if (!event || !stats) return null;

  const handlePublishToggle = async () => {
    setActionLoading(true);
    try {
      const updated =
        event.status === 'published'
          ? await eventService.unpublishEvent(event.id)
          : await eventService.publishEvent(event.id);
      setEvent(updated);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRegistrationToggle = async () => {
    setActionLoading(true);
    try {
      const updated = event.registrations_open
        ? await eventService.closeRegistrations(event.id)
        : await eventService.reopenRegistrations(event.id);
      setEvent(updated);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <EventWorkspaceLayout
      event={event}
      onPublishToggle={handlePublishToggle}
      onRegistrationToggle={handleRegistrationToggle}
      actionLoading={actionLoading}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="p-5" className="border-t-4 border-t-zinc-900">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <span>Total Registrations</span>
            <Users className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold font-mono text-zinc-900">
            {stats.total_registrations}
          </p>
        </Card>

        <Card padding="p-5" className="border-t-4 border-t-emerald-700">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <span>Seats Remaining</span>
            <Ticket className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold font-mono text-zinc-900">
            {stats.seats_remaining}
          </p>
        </Card>

        <Card padding="p-5" className="border-t-4 border-t-amber-600">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <span>Max Capacity</span>
            <Gauge className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold font-mono text-zinc-900">
            {stats.max_capacity}
          </p>
        </Card>

        <Card padding="p-5" className="border-t-4 border-t-stone-400">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <span>Status</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-3">
            <Badge tone={stats.can_register ? 'success' : 'warning'} dot>
              {stats.can_register ? 'Open' : 'Closed / Unavailable'}
            </Badge>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Registration Trends Over Time</h2>
            <p className="text-xs text-slate-500">Daily confirmed participant signups.</p>
          </div>

          {stats.trends_over_time.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No registration trend data available yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.trends_over_time}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#0D6E5B"
                    fill="#D1FAE5"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Registrations by Ticket Category</h2>
            <p className="text-xs text-slate-500">Claimed passes vs total allocation.</p>
          </div>

          {stats.by_ticket_category.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No ticket categories configured.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.by_ticket_category}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="sold_count" name="Registered" fill="#0D6E5B" radius={[6, 6, 0, 0]} />
                  <Bar
                    dataKey="remaining_seats"
                    name="Remaining"
                    fill="#D6D3CD"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>
    </EventWorkspaceLayout>
  );
}

