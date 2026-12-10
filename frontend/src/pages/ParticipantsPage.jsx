import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Search,
  Users,
  X,
} from 'lucide-react';
import EventWorkspaceLayout from '../layouts/EventWorkspaceLayout';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import EmptyState from '../components/ui/EmptyState';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { eventService } from '../services/eventService';
import { participantService } from '../services/participantService';
import { ticketService } from '../services/ticketService';
import { parseApiError } from '../utils/errorUtils';

export default function ParticipantsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [data, setData] = useState({ count: 0, results: [], next: null, previous: null });
  const [loading, setLoading] = useState(true);
  const [tableLoading, setTableLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [ticketFilter, setTicketFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const buildQueryParams = (pageNum = page) => ({
    page: pageNum,
    search: search.trim() || undefined,
    ticket_category: ticketFilter || undefined,
    date: dateFilter || undefined,
  });

  const loadParticipants = async (pageNum = page) => {
    setTableLoading(true);
    try {
      const res = await participantService.listParticipants(id, buildQueryParams(pageNum));
      setData(res);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load participants.').message);
    } finally {
      setTableLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      eventService.getEvent(id),
      ticketService.listTickets(id),
      participantService.listParticipants(id, { page: 1 }),
    ])
      .then(([ev, tix, regs]) => {
        setEvent(ev);
        setTickets(tix);
        setData(regs);
      })
      .catch((err) => {
        toast.error(parseApiError(err, 'Failed to load event participants.').message);
        navigate('/events');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (!loading) {
      loadParticipants(page);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, ticketFilter, dateFilter]);

  if (loading) return <PageLoader message="Loading participants..." />;
  if (!event) return null;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadParticipants(1);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await participantService.exportCsv(id, {
        search: search.trim() || undefined,
        ticket_category: ticketFilter || undefined,
        date: dateFilter || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.slug}-participants.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV export downloaded.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to export CSV.').message);
    } finally {
      setExporting(false);
    }
  };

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

  const totalPages = Math.max(1, Math.ceil((data.count || 0) / 20));

  return (
    <EventWorkspaceLayout
      event={event}
      onPublishToggle={handlePublishToggle}
      onRegistrationToggle={handleRegistrationToggle}
      actionLoading={actionLoading}
    >
      <Card padding="p-4" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2 flex-1">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by name, email, phone, or Reg ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={ticketFilter}
              onChange={(e) => {
                setTicketFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">All Ticket Categories</option>
              {tickets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />

            <Button variant="secondary" onClick={handleExportCsv} loading={exporting}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {tableLoading ? (
          <div className="py-12 text-center text-sm text-slate-500">Refreshing participants...</div>
        ) : data.results.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No participants match your filters"
            description="Registrations appear here as soon as attendees sign up for your event."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-mono uppercase text-zinc-500 bg-stone-50">
                    <th className="py-3 px-4 font-semibold">Reg ID</th>
                    <th className="py-3 px-4 font-semibold">Participant</th>
                    <th className="py-3 px-4 font-semibold">Email</th>
                    <th className="py-3 px-4 font-semibold">Phone</th>
                    <th className="py-3 px-4 font-semibold">Ticket</th>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.results.map((reg) => (
                    <tr key={reg.id} className="hover:bg-stone-50/70">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-emerald-800">
                        {reg.registration_id}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {reg.participant_name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{reg.participant_email}</td>
                      <td className="py-3 px-4 text-slate-600">{reg.participant_phone || '—'}</td>
                      <td className="py-3 px-4">
                        <Badge tone="info">{reg.ticket_category_name}</Badge>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {new Date(reg.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={reg.status === 'confirmed' ? 'success' : 'danger'}>
                          {reg.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedParticipant(reg)}
                        >
                          <Eye className="h-4 w-4" />
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Showing page {page} of {totalPages} ({data.count} total participants)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.previous}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.next}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {selectedParticipant && (
        <div className="fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full shadow-2xl border-l border-stone-200 p-6 overflow-y-auto space-y-6">
            <div className="flex items-start justify-between border-b border-stone-100 pb-4">
              <div>
                <p className="text-xs font-mono font-bold text-emerald-800">
                  {selectedParticipant.registration_id}
                </p>
                <h3 className="text-lg font-extrabold text-zinc-900 mt-0.5">
                  {selectedParticipant.participant_name}
                </h3>
                <p className="text-xs text-zinc-500">
                  {selectedParticipant.participant_email} &middot;{' '}
                  {selectedParticipant.ticket_category_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="p-1.5 rounded-xl bg-stone-100 text-zinc-500 hover:text-zinc-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                Dynamic Registration Responses
              </h4>
              <div className="divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-stone-50/60">
                {Object.entries(selectedParticipant.answers || {}).map(([key, val]) => (
                  <div key={key} className="px-4 py-3 flex justify-between gap-4 text-sm">
                    <span className="font-semibold text-zinc-600 capitalize">
                      {key.replace(/_/g, ' ')}
                    </span>
                    <span className="text-zinc-900 text-right break-all">
                      {Array.isArray(val)
                        ? val.join(', ')
                        : typeof val === 'boolean'
                        ? val
                          ? 'Yes'
                          : 'No'
                        : String(val || '—')}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {selectedParticipant.files?.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-500">
                  Uploaded Attachments
                </h4>
                {selectedParticipant.files.map((f) => (
                  <a
                    key={f.id}
                    href={f.file}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 p-3 rounded-xl border border-stone-200 text-xs font-semibold text-emerald-800 hover:bg-stone-50"
                  >
                    <FileText className="h-4 w-4" />
                    {f.original_filename}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </EventWorkspaceLayout>
  );
}

