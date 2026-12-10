import { Link, NavLink } from 'react-router-dom';
import { ArrowLeft, Copy, ExternalLink, Globe, Lock, Pencil } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { useToast } from '../context/ToastContext';

const STATUS_BADGE = {
  draft: { tone: 'neutral', label: 'Draft' },
  published: { tone: 'success', label: 'Published' },
  cancelled: { tone: 'danger', label: 'Cancelled' },
  taken_down: { tone: 'danger', label: 'Taken Down' },
};

export default function EventWorkspaceLayout({
  event,
  onPublishToggle,
  onRegistrationToggle,
  actionLoading = false,
  children,
}) {
  const toast = useToast();
  const statusInfo = STATUS_BADGE[event.status] || STATUS_BADGE.draft;
  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  const tabs = [
    { to: `/events/${event.id}`, label: 'Overview', end: true },
    { to: `/events/${event.id}/builder`, label: 'Landing Page' },
    { to: `/events/${event.id}/form-builder`, label: 'Form Builder' },
    { to: `/events/${event.id}/tickets`, label: 'Tickets' },
    { to: `/events/${event.id}/participants`, label: 'Participants' },
    { to: `/events/${event.id}/analytics`, label: 'Analytics' },
    { to: `/events/${event.id}/edit`, label: 'Edit Details' },
  ];

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success('Public event URL copied to clipboard.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 w-fit"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Events
        </Link>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{event.title}</h1>
              <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
              <Badge tone={event.registrations_open ? 'info' : 'warning'}>
                {event.registrations_open ? 'Registrations Open' : 'Registrations Closed'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500">
              {event.event_date} &middot; {event.start_time?.slice(0, 5)} &ndash;{' '}
              {event.end_time?.slice(0, 5)} &middot; Slug:{' '}
              <code className="text-slate-700">/event/{event.slug}</code>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {event.status === 'published' && (
              <>
                <Button variant="outline" size="sm" onClick={handleCopyUrl}>
                  <Copy className="h-3.5 w-3.5" />
                  Copy URL
                </Button>
                <a
                  href={`/event/${event.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Public Page
                </a>
              </>
            )}

            {event.status !== 'taken_down' && event.status !== 'cancelled' && (
              <>
                <Button
                  variant={event.registrations_open ? 'outline' : 'secondary'}
                  size="sm"
                  loading={actionLoading}
                  onClick={onRegistrationToggle}
                >
                  <Lock className="h-3.5 w-3.5" />
                  {event.registrations_open ? 'Close Regs' : 'Reopen Regs'}
                </Button>
                <Button
                  variant={event.status === 'published' ? 'outline' : 'primary'}
                  size="sm"
                  loading={actionLoading}
                  onClick={onPublishToggle}
                >
                  <Globe className="h-3.5 w-3.5" />
                  {event.status === 'published' ? 'Unpublish' : 'Publish Event'}
                </Button>
              </>
            )}

            <Link
              to={`/events/${event.id}/edit`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Link>
          </div>
        </div>

        <nav className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>

      {children}
    </div>
  );
}

