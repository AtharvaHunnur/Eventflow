import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Plus, Search, Trash2 } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useToast } from '../context/ToastContext';
import { eventService } from '../services/eventService';
import { parseApiError } from '../utils/errorUtils';

const STATUS_BADGE = {
  draft: 'neutral',
  published: 'success',
  cancelled: 'danger',
  taken_down: 'danger',
};

function formatDateChip(dateStr) {
  if (!dateStr) return { mon: '—', day: '—' };
  const d = new Date(`${dateStr}T00:00:00`);
  return {
    mon: d.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
  };
}

export default function EventListPage() {
  const toast = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const data = await eventService.listEvents({
        status: statusFilter,
        search: search.trim() || undefined,
      });
      setEvents(data);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load events.').message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadEvents();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventService.deleteEvent(deleteTarget.id);
      toast.success('Event deleted.');
      setDeleteTarget(null);
      loadEvents();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to delete event.').message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-emerald-700 font-semibold">
            Event Directory
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 mt-1">Your Events</h1>
        </div>
        <Link to="/events/create">
          <Button variant="primary">
            <Plus className="h-4 w-4" />
            New Event
          </Button>
        </Link>
      </div>

      <Card padding="p-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search by title or category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-emerald-700"
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>

          <div className="inline-flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200">
            {['all', 'published', 'draft', 'cancelled'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  statusFilter === s
                    ? 'bg-white text-zinc-900 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <Card key={idx} padding="p-5">
              <Skeleton className="h-16 w-full" />
            </Card>
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No events match this view"
          description="Create your first event with the 6-step setup wizard."
          action={
            <Link to="/events/create">
              <Button variant="accent">Create Event</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {events.map((ev) => {
            const chip = formatDateChip(ev.event_date);
            const pct = Math.min(
              100,
              Math.round((ev.registrations_count / Math.max(1, ev.max_capacity)) * 100)
            );
            return (
              <Card
                key={ev.id}
                padding="p-4 sm:p-5"
                className="hover:border-stone-300 transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    {ev.banner ? (
                      <img
                        src={ev.banner}
                        alt={ev.title}
                        className="h-16 w-24 rounded-xl object-cover border border-stone-200 shrink-0 hidden sm:block"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-2xl bg-stone-100 border border-stone-200 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] font-bold text-emerald-700 leading-none">
                          {chip.mon}
                        </span>
                        <span className="text-lg font-extrabold font-mono text-zinc-900 leading-tight">
                          {chip.day}
                        </span>
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/events/${ev.id}`}
                          className="text-base font-bold text-zinc-900 hover:text-emerald-800 truncate"
                        >
                          {ev.title}
                        </Link>
                        <Badge tone={STATUS_BADGE[ev.status] || 'neutral'} dot>
                          {ev.status}
                        </Badge>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-stone-100 text-zinc-600 uppercase">
                          {ev.category}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 font-mono">
                        {ev.event_date} &middot; {ev.start_time?.slice(0, 5)} &middot; {ev.mode} &middot;{' '}
                        <span className="text-zinc-700">/event/{ev.slug}</span>
                      </p>
                      <div className="flex items-center gap-2 pt-1 max-w-xs">
                        <div className="flex-1 h-1.5 rounded-full bg-stone-200 overflow-hidden">
                          <div
                            className="h-full bg-emerald-700 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-mono text-zinc-600">
                          {ev.registrations_count}/{ev.max_capacity}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      to={`/events/${ev.id}/builder`}
                      className="px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold text-zinc-700 hover:bg-white hover:border-stone-300"
                    >
                      Page Studio
                    </Link>
                    <Link
                      to={`/events/${ev.id}/form-builder`}
                      className="px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold text-zinc-700 hover:bg-white hover:border-stone-300"
                    >
                      Form
                    </Link>
                    <Link
                      to={`/events/${ev.id}/participants`}
                      className="px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 text-xs font-semibold text-zinc-700 hover:bg-white hover:border-stone-300"
                    >
                      Attendees
                    </Link>
                    <Link
                      to={`/events/${ev.id}`}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                    >
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(ev)}
                      className="p-2 rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      aria-label="Delete event"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Event"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
