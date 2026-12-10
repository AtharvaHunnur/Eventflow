import { useEffect, useState } from 'react';
import { Flag, Search, ShieldAlert, RotateCcw } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { adminService } from '../services/adminService';
import { parseApiError } from '../utils/errorUtils';

const STATUS_TONE = {
  draft: 'neutral',
  published: 'success',
  cancelled: 'danger',
  taken_down: 'danger',
};

export default function AdminEventsPage() {
  const toast = useToast();
  const [events, setEvents] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [takedownTarget, setTakedownTarget] = useState(null);
  const [takedownReason, setTakedownReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [evData, repData] = await Promise.all([
        adminService.listEvents({
          status: statusFilter,
          search: search.trim() || undefined,
        }),
        adminService.listReports(),
      ]);
      setEvents(evData);
      setReports(repData);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load platform events.').message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleTakedown = async (e) => {
    e.preventDefault();
    if (!takedownTarget) return;
    setSubmitting(true);
    try {
      await adminService.moderateEvent(takedownTarget.id, {
        status: 'taken_down',
        takedown_reason: takedownReason.trim() || 'Violates platform guidelines.',
      });
      toast.success(`"${takedownTarget.title}" taken down.`);
      setTakedownTarget(null);
      setTakedownReason('');
      loadAll();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to take down event.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestore = async (ev) => {
    try {
      await adminService.moderateEvent(ev.id, { status: 'draft' });
      toast.success(`"${ev.title}" restored to draft.`);
      loadAll();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to restore event.').message);
    }
  };

  if (loading) return <PageLoader message="Loading platform events..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Events &amp; Reports</h1>
        <p className="text-sm text-slate-500 mt-1">
          Inspect all events and take down reported or policy-violating listings.
        </p>
      </div>

      <Card padding="p-4" className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadAll();
            }}
            className="flex gap-2 flex-1 max-w-md"
          >
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search event or organization..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300"
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="taken_down">Taken Down</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-[11px] font-mono uppercase text-zinc-500 bg-stone-50">
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Registrations</th>
                <th className="py-3 px-4">Reports</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {events.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-semibold text-slate-900">{ev.title}</td>
                  <td className="py-3 px-4 text-slate-600">{ev.organization_name}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">{ev.event_date}</td>
                  <td className="py-3 px-4">{ev.registrations_count}</td>
                  <td className="py-3 px-4">
                    {ev.open_reports_count > 0 ? (
                      <Badge tone="warning">{ev.open_reports_count} open</Badge>
                    ) : (
                      <span className="text-xs text-slate-400">0</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <Badge tone={STATUS_TONE[ev.status] || 'neutral'}>{ev.status}</Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {ev.status === 'taken_down' ? (
                      <Button size="sm" variant="outline" onClick={() => handleRestore(ev)}>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => {
                          setTakedownTarget(ev);
                          setTakedownReason('');
                        }}
                      >
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Take Down
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {reports.length > 0 && (
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">Submitted Event Reports</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {reports.map((r) => (
              <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">
                    {r.event_title} <span className="text-xs text-slate-500">({r.organization_name})</span>
                  </p>
                  <p className="text-xs text-slate-600">
                    Reason: {r.reason} {r.details && `— ${r.details}`}
                  </p>
                </div>
                <Badge tone={r.status === 'open' ? 'warning' : 'neutral'}>{r.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {takedownTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Take Down &ldquo;{takedownTarget.title}&rdquo;
            </h3>
            <p className="text-xs text-slate-600">
              Taking down an event immediately removes its public URL and blocks further edits or publishing.
            </p>
            <form onSubmit={handleTakedown} className="space-y-3">
              <Input
                label="Takedown Reason"
                required
                placeholder="e.g. Violates community or spam policy"
                value={takedownReason}
                onChange={(e) => setTakedownReason(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setTakedownTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" size="sm" loading={submitting}>
                  Confirm Takedown
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

