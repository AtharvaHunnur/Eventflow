import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  CalendarDays,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { publicService } from '../services/publicService';
import { parseApiError } from '../utils/errorUtils';

const CATEGORIES = [
  { value: 'all', label: 'All Categories' },
  { value: 'conference', label: 'Conferences' },
  { value: 'workshop', label: 'Workshops' },
  { value: 'hackathon', label: 'Hackathons' },
  { value: 'meetup', label: 'Meetups' },
  { value: 'seminar', label: 'Seminars' },
  { value: 'cultural', label: 'Cultural' },
  { value: 'webinar', label: 'Webinars' },
];

const MODES = [
  { value: 'all', label: 'All Formats' },
  { value: 'offline', label: 'In-Person' },
  { value: 'online', label: 'Online' },
  { value: 'hybrid', label: 'Hybrid' },
];

function formatDateChip(dateStr) {
  if (!dateStr) return { mon: '—', day: '—' };
  const d = new Date(`${dateStr}T00:00:00`);
  return {
    mon: d.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
  };
}

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [mode, setMode] = useState('all');

  const fetchEvents = async (overrides = {}) => {
    setLoading(true);
    setError('');
    const nextSearch = overrides.search !== undefined ? overrides.search : search;
    const nextCat = overrides.category !== undefined ? overrides.category : category;
    const nextMode = overrides.mode !== undefined ? overrides.mode : mode;

    try {
      const data = await publicService.listPublicEvents({
        search: nextSearch.trim() || undefined,
        category: nextCat !== 'all' ? nextCat : undefined,
        mode: nextMode !== 'all' ? nextMode : undefined,
      });
      setEvents(data);
    } catch (err) {
      setError(parseApiError(err, 'Unable to load public events right now.').message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, mode]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchEvents();
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setMode('all');
    fetchEvents({ search: '', category: 'all', mode: 'all' });
  };

  return (
    <div className="bg-[#F7F6F2] min-h-full">
      <section className="border-b border-stone-200/90 bg-dot-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-stone-200 text-xs font-semibold text-zinc-700 shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 text-emerald-700" />
                Live Public Events
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold text-zinc-900 tracking-tight leading-[1.08]">
                Discover upcoming events{' '}
                <span className="font-display italic font-normal text-emerald-800">
                  &amp; reserve your pass.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-zinc-600">
                Browse live conferences, workshops, hackathons, and meetups hosted on EventFlow.
                All tickets are free with instant QR entry confirmation.
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                to="/signup"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-stone-300 text-xs font-semibold text-zinc-800 hover:bg-stone-50"
              >
                Host an Event
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <Card padding="p-4" className="space-y-4">
            <div className="flex flex-col lg:flex-row gap-3">
              <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-zinc-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Search events, venues, or organizers..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 text-sm rounded-xl border border-stone-300 bg-white focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <Button type="submit" variant="primary">
                  Search
                </Button>
              </form>

              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-sm bg-white font-medium text-zinc-700"
              >
                {MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    category === cat.value
                      ? 'bg-zinc-900 text-white'
                      : 'bg-stone-100 text-zinc-600 hover:bg-stone-200/80 hover:text-zinc-900'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </Card>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        {error && (
          <Card className="border-rose-200 bg-rose-50/70 mb-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-rose-700 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
              <Button size="sm" variant="outline" onClick={() => fetchEvents()}>
                Retry
              </Button>
            </div>
          </Card>
        )}

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <Card key={idx} padding="p-0" className="overflow-hidden">
                <Skeleton className="h-44 w-full rounded-none" />
                <div className="p-5 space-y-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </Card>
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No public events found"
            description="No published events match your current search or filter criteria."
            action={
              (search || category !== 'all' || mode !== 'all') && (
                <Button variant="outline" onClick={resetFilters}>
                  Reset Filters
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <p className="text-xs font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Showing {events.length} {events.length === 1 ? 'public event' : 'public events'}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((ev) => {
                const chip = formatDateChip(ev.event_date);
                return (
                  <Link
                    key={ev.id}
                    to={`/event/${ev.slug}`}
                    className="group bg-white rounded-3xl border border-stone-200/90 overflow-hidden shadow-[0_1px_3px_rgba(24,24,27,0.04)] hover:border-emerald-700/50 hover:shadow-[0_12px_30px_-12px_rgba(24,24,27,0.12)] transition-all flex flex-col"
                  >
                    <div className="relative h-44 bg-zinc-900 overflow-hidden">
                      {ev.banner ? (
                        <img
                          src={ev.banner}
                          alt={ev.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-800 to-emerald-900 flex items-center justify-center p-6">
                          <span className="font-display italic text-2xl text-white/90 text-center">
                            {ev.title}
                          </span>
                        </div>
                      )}

                      <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs rounded-xl px-2.5 py-1.5 text-center shadow-sm">
                        <span className="block text-[10px] font-bold text-emerald-700 leading-none">
                          {chip.mon}
                        </span>
                        <span className="block text-base font-extrabold font-mono text-zinc-900 leading-tight">
                          {chip.day}
                        </span>
                      </div>

                      <div className="absolute top-3 right-3">
                        <span className="px-2.5 py-1 rounded-full bg-zinc-950/75 backdrop-blur-xs text-white text-[11px] font-semibold capitalize">
                          {ev.mode}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-800 font-semibold">
                            {ev.category}
                          </span>
                          <Badge tone={ev.can_register ? 'success' : 'warning'} dot>
                            {ev.can_register ? `${ev.seats_remaining} seats left` : 'Closed / Full'}
                          </Badge>
                        </div>

                        <h2 className="text-lg font-extrabold text-zinc-900 group-hover:text-emerald-800 transition-colors line-clamp-2">
                          {ev.title}
                        </h2>

                        <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                          {ev.description}
                        </p>
                      </div>

                      <div className="space-y-3 pt-3 border-t border-stone-100">
                        <div className="space-y-1 text-xs text-zinc-500">
                          <p className="flex items-center gap-1.5 font-mono">
                            <Clock className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                            <span>
                              {ev.event_date} &middot; {ev.start_time?.slice(0, 5)}
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5 truncate">
                            <MapPin className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                            <span className="truncate">
                              {ev.venue_name || 'Online Virtual Event'}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {ev.organization_logo ? (
                              <img
                                src={ev.organization_logo}
                                alt={ev.organization_name}
                                className="h-6 w-6 rounded-full object-cover border border-stone-200"
                              />
                            ) : (
                              <div className="h-6 w-6 rounded-full bg-stone-100 text-zinc-700 flex items-center justify-center text-[10px] font-bold">
                                {(ev.organization_name || 'O').slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <span className="text-xs font-semibold text-zinc-700 truncate">
                              {ev.organization_name}
                            </span>
                          </div>

                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 group-hover:translate-x-0.5 transition-transform shrink-0">
                            <Users className="h-3.5 w-3.5" />
                            Register
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
