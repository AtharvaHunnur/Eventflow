import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowUpRight,
  Ban,
  Calendar,
  ClipboardList,
  Mail,
  MapPin,
  Paintbrush,
  Phone,
  Ticket,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import EventWorkspaceLayout from '../layouts/EventWorkspaceLayout';
import EventGalleryManager from '../components/events/EventGalleryManager';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { eventService } from '../services/eventService';
import { parseApiError } from '../utils/errorUtils';

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);

  const loadEvent = async () => {
    try {
      const data = await eventService.getEvent(id);
      setEvent(data);
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to load event.').message);
      navigate('/events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <PageLoader message="Loading event workspace..." />;
  if (!event) return null;

  const handlePublishToggle = async () => {
    setActionLoading(true);
    try {
      const updated =
        event.status === 'published'
          ? await eventService.unpublishEvent(event.id)
          : await eventService.publishEvent(event.id);
      setEvent(updated);
      toast.success(
        updated.status === 'published' ? 'Event published!' : 'Event moved back to draft.'
      );
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to change publish status.').message);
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
      toast.success(
        updated.registrations_open ? 'Registrations reopened.' : 'Registrations closed.'
      );
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to update registration status.').message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDestructiveConfirm = async () => {
    setActionLoading(true);
    try {
      if (confirmAction === 'cancel') {
        const updated = await eventService.cancelEvent(event.id);
        setEvent(updated);
        toast.info('Event has been cancelled.');
      } else if (confirmAction === 'delete') {
        await eventService.deleteEvent(event.id);
        toast.success('Event deleted.');
        navigate('/events');
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(parseApiError(err, 'Action failed.').message);
    } finally {
      setActionLoading(false);
    }
  };

  const quickLaunch = [
    {
      to: `/events/${event.id}/builder`,
      title: 'Page Studio',
      desc: 'Customize template, colors & sections',
      icon: Paintbrush,
    },
    {
      to: `/events/${event.id}/form-builder`,
      title: 'Form Schema',
      desc: 'Add predefined & custom fields',
      icon: ClipboardList,
    },
    {
      to: `/events/${event.id}/tickets`,
      title: 'Tickets & Capacity',
      desc: 'Manage pass tiers & dates',
      icon: Ticket,
    },
    {
      to: `/events/${event.id}/participants`,
      title: 'Attendees & CSV',
      desc: `${event.registrations_count} confirmed passes`,
      icon: Users,
    },
  ];

  return (
    <EventWorkspaceLayout
      event={event}
      onPublishToggle={handlePublishToggle}
      onRegistrationToggle={handleRegistrationToggle}
      actionLoading={actionLoading}
    >
      {event.status === 'taken_down' && (
        <Card className="border-rose-200 bg-rose-50">
          <p className="text-sm font-bold text-rose-800">
            This event was taken down by a platform administrator.
          </p>
          {event.takedown_reason && (
            <p className="text-xs text-rose-700 mt-1">Reason: {event.takedown_reason}</p>
          )}
        </Card>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickLaunch.map((q) => {
          const Icon = q.icon;
          return (
            <Link
              key={q.to}
              to={q.to}
              className="group bg-white rounded-2xl border border-stone-200/90 p-5 hover:border-emerald-700/50 transition-all shadow-2xs"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="h-9 w-9 rounded-xl bg-stone-100 text-zinc-900 group-hover:bg-emerald-700 group-hover:text-white flex items-center justify-center transition-colors">
                  <Icon className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-zinc-400 group-hover:text-emerald-700" />
              </div>
              <h3 className="text-sm font-bold text-zinc-900">{q.title}</h3>
              <p className="text-xs text-zinc-500 mt-0.5">{q.desc}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 space-y-5">
          {event.banner && (
            <img
              src={event.banner}
              alt={event.title}
              className="w-full h-56 object-cover rounded-2xl border border-stone-200"
            />
          )}

          <div className="flex items-start gap-4">
            {event.logo && (
              <img
                src={event.logo}
                alt="Event logo"
                className="h-14 w-14 rounded-2xl object-cover border border-stone-200 shrink-0"
              />
            )}
            <div>
              <h2 className="text-lg font-bold text-zinc-900">About This Event</h2>
              <p className="mt-2 text-sm text-zinc-600 whitespace-pre-line leading-relaxed">
                {event.description}
              </p>
            </div>
          </div>

          {event.promo_video_url && (
            <div className="pt-4 border-t border-stone-100 flex items-center gap-2 text-sm">
              <Video className="h-4 w-4 text-emerald-700" />
              <span className="font-semibold text-zinc-700">Promo Video:</span>
              <a
                href={event.promo_video_url}
                target="_blank"
                rel="noreferrer"
                className="text-emerald-700 hover:underline truncate"
              >
                {event.promo_video_url}
              </a>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          <Card className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
              Event Logistics
            </h3>
            <div className="space-y-3 text-sm text-zinc-600">
              <div className="flex items-start gap-2.5">
                <Calendar className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-zinc-900 font-mono">{event.event_date}</p>
                  <p className="text-xs font-mono">
                    {event.start_time?.slice(0, 5)} &ndash; {event.end_time?.slice(0, 5)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold text-zinc-900 capitalize">{event.mode}</p>
                  {event.venue_name && <p className="text-xs">{event.venue_name}</p>}
                  {event.venue_address && <p className="text-xs text-zinc-500">{event.venue_address}</p>}
                  {event.meeting_link && (
                    <a
                      href={event.meeting_link}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-emerald-700 hover:underline break-all"
                    >
                      {event.meeting_link}
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>
                  Capacity:{' '}
                  <strong className="font-mono text-zinc-900">
                    {event.registrations_count} / {event.max_capacity}
                  </strong>
                </span>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500">
              Organizer Contact
            </h3>
            <p className="text-sm font-bold text-zinc-900">{event.organizer_name}</p>
            <div className="flex items-center gap-2 text-xs text-zinc-600">
              <Mail className="h-3.5 w-3.5 text-zinc-400" />
              <span>{event.organizer_email}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-600">
              <Phone className="h-3.5 w-3.5 text-zinc-400" />
              <span>{event.organizer_phone}</span>
            </div>
          </Card>

          <Card className="space-y-3 border-rose-200/70">
            <h3 className="text-xs font-bold uppercase tracking-wider text-rose-700">
              Danger Zone
            </h3>
            <div className="flex flex-wrap gap-2">
              {event.status !== 'cancelled' && event.status !== 'taken_down' && (
                <Button variant="outline" size="sm" onClick={() => setConfirmAction('cancel')}>
                  <Ban className="h-3.5 w-3.5" />
                  Cancel Event
                </Button>
              )}
              <Button variant="danger" size="sm" onClick={() => setConfirmAction('delete')}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete Event
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <EventGalleryManager eventId={event.id} images={event.gallery_images} onUpdated={loadEvent} />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction === 'delete' ? 'Delete Event' : 'Cancel Event'}
        message={
          confirmAction === 'delete'
            ? `Permanently delete "${event.title}" and all associated data?`
            : `Cancel "${event.title}"? Registrations will close immediately.`
        }
        confirmLabel={confirmAction === 'delete' ? 'Delete Event' : 'Cancel Event'}
        loading={actionLoading}
        onConfirm={handleDestructiveConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </EventWorkspaceLayout>
  );
}
