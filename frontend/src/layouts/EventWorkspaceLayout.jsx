import { Link, NavLink } from 'react-router-dom';
import {
  BarChart3,
  ChevronRight,
  ClipboardList,
  Copy,
  ExternalLink,
  Globe,
  LayoutDashboard,
  Lock,
  Paintbrush,
  Pencil,
  Ticket,
  Users,
} from 'lucide-react';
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
    { to: `/events/${event.id}`, label: 'Overview', icon: LayoutDashboard, end: true },
    { to: `/events/${event.id}/builder`, label: 'Page Studio', icon: Paintbrush },
    { to: `/events/${event.id}/form-builder`, label: 'Form Schema', icon: ClipboardList },
    { to: `/events/${event.id}/tickets`, label: 'Tickets', icon: Ticket },
    { to: `/events/${event.id}/participants`, label: 'Attendees', icon: Users },
    { to: `/events/${event.id}/analytics`, label: 'Analytics', icon: BarChart3 },
    { to: `/events/${event.id}/edit`, label: 'Settings', icon: Pencil },
  ];

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    toast.success('Public event URL copied to clipboard.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-stone-200/90 p-5 sm:p-6 shadow-[0_1px_3px_rgba(24,24,27,0.04)] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
              <Link to="/events" className="hover:text-zinc-900">
                Events
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-zinc-800 font-semibold truncate max-w-[260px]">
                {event.title}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 tracking-tight">
                {event.title}
              </h1>
              <Badge tone={statusInfo.tone} dot>
                {statusInfo.label}
              </Badge>
              <Badge tone={event.registrations_open ? 'info' : 'warning'} dot>
                {event.registrations_open ? 'Registrations Open' : 'Registrations Paused'}
              </Badge>
            </div>

            <p className="text-xs text-zinc-500 font-mono">
              {event.event_date} &middot; {event.start_time?.slice(0, 5)}&ndash;
              {event.end_time?.slice(0, 5)} &middot; /event/{event.slug}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {event.status === 'published' && (
              <>
                <Button variant="outline" size="sm" onClick={handleCopyUrl}>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </Button>
                <a
                  href={`/event/${event.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-stone-50"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-emerald-700" />
                  Live Page
                </a>
              </>
            )}

            {event.status !== 'taken_down' && event.status !== 'cancelled' && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  loading={actionLoading}
                  onClick={onRegistrationToggle}
                >
                  <Lock className="h-3.5 w-3.5" />
                  {event.registrations_open ? 'Close Regs' : 'Reopen Regs'}
                </Button>
                <Button
                  variant={event.status === 'published' ? 'secondary' : 'accent'}
                  size="sm"
                  loading={actionLoading}
                  onClick={onPublishToggle}
                >
                  <Globe className="h-3.5 w-3.5" />
                  {event.status === 'published' ? 'Unpublish' : 'Publish Live'}
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-stone-100 overflow-x-auto">
          <nav className="inline-flex items-center gap-1 bg-stone-100 p-1 rounded-2xl min-w-max">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-white text-zinc-900 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      {children}
    </div>
  );
}
