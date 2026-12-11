import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Pencil, Plus, Ticket, Trash2 } from 'lucide-react';
import EventWorkspaceLayout from '../layouts/EventWorkspaceLayout';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { eventService } from '../services/eventService';
import { ticketService } from '../services/ticketService';
import { parseApiError } from '../utils/errorUtils';
import {
  getLocalTimezoneName,
  localInputToUtcIso,
  utcIsoToLocalInput,
} from '../utils/dateUtils';

export default function TicketManagementPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [capacityForm, setCapacityForm] = useState({
    max_capacity: 100,
    registration_start: '',
    registration_end: '',
  });
  const [savingCapacity, setSavingCapacity] = useState(false);

  const [editingTicket, setEditingTicket] = useState(null);
  const [ticketForm, setTicketForm] = useState({
    name: '',
    description: '',
    total_quantity: 50,
    is_available: true,
  });
  const [savingTicket, setSavingTicket] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = async () => {
    try {
      const [ev, tix] = await Promise.all([
        eventService.getEvent(id),
        ticketService.listTickets(id),
      ]);
      setEvent(ev);
      setTickets(tix);
      setCapacityForm({
        max_capacity: ev.max_capacity,
        registration_start: utcIsoToLocalInput(ev.registration_start),
        registration_end: utcIsoToLocalInput(ev.registration_end),
      });
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load tickets.').message);
      navigate('/events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <PageLoader message="Loading ticket categories..." />;
  if (!event) return null;

  const handleCapacitySave = async (e) => {
    e.preventDefault();
    setSavingCapacity(true);
    try {
      const payload = new FormData();
      payload.append('max_capacity', String(capacityForm.max_capacity));
      payload.append('registration_start', localInputToUtcIso(capacityForm.registration_start));
      payload.append('registration_end', localInputToUtcIso(capacityForm.registration_end));
      const updated = await eventService.updateEvent(id, payload);
      setEvent(updated);
      setCapacityForm({
        max_capacity: updated.max_capacity,
        registration_start: utcIsoToLocalInput(updated.registration_start),
        registration_end: utcIsoToLocalInput(updated.registration_end),
      });
      toast.success('Event capacity and registration window updated.');
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to save capacity settings.').message);
    } finally {
      setSavingCapacity(false);
    }
  };

  const resetTicketForm = () => {
    setEditingTicket(null);
    setTicketForm({ name: '', description: '', total_quantity: 50, is_available: true });
  };

  const startEditTicket = (ticket) => {
    setEditingTicket(ticket);
    setTicketForm({
      name: ticket.name,
      description: ticket.description || '',
      total_quantity: ticket.total_quantity,
      is_available: ticket.is_available,
    });
  };

  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    setSavingTicket(true);
    try {
      if (editingTicket) {
        const updated = await ticketService.updateTicket(id, editingTicket.id, {
          ...ticketForm,
          total_quantity: Number(ticketForm.total_quantity),
        });
        setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        toast.success('Ticket category updated.');
      } else {
        const created = await ticketService.createTicket(id, {
          ...ticketForm,
          total_quantity: Number(ticketForm.total_quantity),
        });
        setTickets((prev) => [...prev, created]);
        toast.success('Ticket category created.');
      }
      resetTicketForm();
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to save ticket category.').message);
    } finally {
      setSavingTicket(false);
    }
  };

  const handleDeleteTicket = async () => {
    if (!deleteTarget) return;
    try {
      await ticketService.deleteTicket(id, deleteTarget.id);
      setTickets((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success('Ticket category deleted.');
    } catch (err) {
      toast.error(parseApiError(err, 'Cannot delete ticket category.').message);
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

  return (
    <EventWorkspaceLayout
      event={event}
      onPublishToggle={handlePublishToggle}
      onRegistrationToggle={handleRegistrationToggle}
      actionLoading={actionLoading}
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Event Capacity &amp; Registration Window
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Enforced atomically alongside individual ticket category limits.
            </p>
            <form onSubmit={handleCapacitySave} className="space-y-4">
              <Input
                label="Maximum Event Capacity"
                type="number"
                min={1}
                required
                value={capacityForm.max_capacity}
                onChange={(e) =>
                  setCapacityForm({ ...capacityForm, max_capacity: e.target.value })
                }
              />
              <Input
                label="Registration Opens"
                type="datetime-local"
                helperText={`Uses your local timezone (${getLocalTimezoneName()}). Leave blank to open immediately.`}
                value={capacityForm.registration_start}
                onChange={(e) =>
                  setCapacityForm({ ...capacityForm, registration_start: e.target.value })
                }
              />
              <Input
                label="Registration Closes"
                type="datetime-local"
                helperText="Leave blank to keep open until event capacity is reached."
                value={capacityForm.registration_end}
                onChange={(e) =>
                  setCapacityForm({ ...capacityForm, registration_end: e.target.value })
                }
              />
              <Button type="submit" loading={savingCapacity}>
                Save Capacity Settings
              </Button>
            </form>
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">
                {editingTicket ? `Edit "${editingTicket.name}"` : 'Add Ticket Category'}
              </h2>
              {editingTicket && (
                <button
                  type="button"
                  onClick={resetTicketForm}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <form onSubmit={handleTicketSubmit} className="space-y-4">
              <Input
                label="Category Name"
                required
                placeholder="e.g. Student Pass, VIP Pass"
                value={ticketForm.name}
                onChange={(e) => setTicketForm({ ...ticketForm, name: e.target.value })}
              />
              <Textarea
                label="Description"
                rows={2}
                placeholder="Included perks or eligibility notes..."
                value={ticketForm.description}
                onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
              />
              <Input
                label="Total Quantity"
                type="number"
                min={1}
                required
                value={ticketForm.total_quantity}
                onChange={(e) =>
                  setTicketForm({ ...ticketForm, total_quantity: e.target.value })
                }
              />
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ticketForm.is_available}
                  onChange={(e) =>
                    setTicketForm({ ...ticketForm, is_available: e.target.checked })
                  }
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Available for public registration
              </label>

              <Button type="submit" className="w-full" loading={savingTicket}>
                <Plus className="h-4 w-4" />
                {editingTicket ? 'Update Ticket Category' : 'Create Free Ticket Category'}
              </Button>
            </form>
          </Card>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Ticket Categories</h2>
                <p className="text-xs text-slate-500">All passes are free &amp; capacity-tracked.</p>
              </div>
              <Badge tone="info">{tickets.length} tiers</Badge>
            </div>

            <div className="space-y-3">
              {tickets.map((ticket) => {
                const pct = Math.min(
                  100,
                  Math.round((ticket.sold_count / Math.max(1, ticket.total_quantity)) * 100)
                );
                return (
                  <div
                    key={ticket.id}
                    className="p-5 rounded-2xl border border-stone-200 bg-stone-50/60 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Ticket className="h-4 w-4 text-emerald-700" />
                          <h3 className="font-bold text-zinc-900">{ticket.name}</h3>
                          <Badge tone="success">Free</Badge>
                          <Badge tone={ticket.is_available ? 'info' : 'warning'} dot>
                            {ticket.is_available ? 'Open' : 'Paused'}
                          </Badge>
                        </div>
                        {ticket.description && (
                          <p className="text-xs text-zinc-600 mt-1">{ticket.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditTicket(ticket)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:bg-white hover:text-zinc-900"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ticket)}
                          className="p-1.5 rounded-lg text-zinc-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-zinc-600 font-mono">
                        <span>
                          {ticket.sold_count} / {ticket.total_quantity} claimed
                        </span>
                        <span className="font-bold text-zinc-900">
                          {ticket.remaining_seats} seats left
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full bg-emerald-700 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Ticket Category"
        message={`Delete "${deleteTarget?.name}"? Categories with existing registrations cannot be deleted.`}
        confirmLabel="Delete Ticket"
        onConfirm={handleDeleteTicket}
        onCancel={() => setDeleteTarget(null)}
      />
    </EventWorkspaceLayout>
  );
}

