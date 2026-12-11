import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Flag, Ticket, Users } from 'lucide-react';
import LandingPageRenderer from '../components/templates/LandingPageRenderer';
import DynamicFormRenderer from '../components/formBuilder/DynamicFormRenderer';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Textarea from '../components/ui/Textarea';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import { publicService } from '../services/publicService';
import { parseApiError } from '../utils/errorUtils';

export default function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formServerErrors, setFormServerErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ reporter_email: '', reason: '', details: '' });
  const [reporting, setReporting] = useState(false);

  const loadPublicEvent = () => {
    setLoading(true);
    setNotFound(false);
    publicService
      .getPublicEvent(slug)
      .then((data) => {
        setPayload(data);
        const firstAvailable = data.ticket_categories.find(
          (t) => t.is_available && t.remaining_seats > 0
        );
        setSelectedTicketId(firstAvailable?.id || data.ticket_categories[0]?.id || null);
      })
      .catch(() => {
        setNotFound(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPublicEvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  if (loading) return <PageLoader message="Loading event..." />;

  if (notFound || !payload) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center space-y-4">
          <AlertCircle className="h-10 w-10 text-slate-400 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
          <p className="text-sm text-slate-600">
            This event may be unpublished, cancelled, or the link may be incorrect.
          </p>
          <Link to="/" className="inline-block text-sm font-medium text-indigo-600 hover:underline">
            Return to EventFlow Home
          </Link>
        </Card>
      </div>
    );
  }

  const { event, page, sections, registration_fields, ticket_categories, availability } = payload;
  const primaryColor = page?.theme_config?.primary_color || '#4F46E5';
  const selectedTicket = ticket_categories.find((t) => t.id === selectedTicketId);

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReporting(true);
    try {
      await publicService.reportEvent(slug, reportForm);
      toast.success('Report submitted for administrator review.');
      setReportOpen(false);
      setReportForm({ reporter_email: '', reason: '', details: '' });
    } catch (err) {
      toast.error(parseApiError(err, 'Failed to submit report.').message);
    } finally {
      setReporting(false);
    }
  };

  const registrationSlot = (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Event Registration</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Hosted by {event.organization_name} &middot; Free admission
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 border border-stone-200 text-xs font-semibold text-zinc-700">
          <Users className="h-3.5 w-3.5 text-emerald-700" />
          <span>{availability.overall_remaining} seats remaining</span>
        </div>
      </div>

      {!availability.can_register ? (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-sm text-amber-800">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Registration Closed</p>
            <p className="text-xs mt-0.5">{availability.reason}</p>
            {event.registration_start &&
              availability.reason?.includes('not opened yet') && (
                <p className="text-xs mt-1 font-mono">
                  Opens: {new Date(event.registration_start).toLocaleString()}
                </p>
              )}
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-900">
              1. Select a Ticket Category
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              {ticket_categories.map((ticket) => {
                const disabled = !ticket.is_available || ticket.remaining_seats <= 0;
                const selected = ticket.id === selectedTicketId;
                return (
                  <button
                    key={ticket.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedTicketId(ticket.id)}
                    className={`text-left p-4 rounded-2xl border transition-all ${disabled
                        ? 'opacity-50 cursor-not-allowed bg-stone-50 border-stone-200'
                        : selected
                          ? 'border-emerald-700 bg-emerald-50/50 ring-4 ring-emerald-700/10'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-zinc-900 inline-flex items-center gap-1.5">
                        <Ticket className="h-4 w-4 text-emerald-700" />
                        {ticket.name}
                      </span>
                      <Badge tone={disabled ? 'danger' : 'success'}>
                        {disabled ? 'Sold Out' : `${ticket.remaining_seats} left`}
                      </Badge>
                    </div>
                    {ticket.description && (
                      <p className="text-xs text-slate-600 mt-1.5">{ticket.description}</p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {selectedTicket && selectedTicket.is_available && selectedTicket.remaining_seats > 0 && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>2. Complete Participant Information ({selectedTicket.name})</span>
              </div>
              {submitError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
                  {submitError}
                </div>
              )}
              <DynamicFormRenderer
                fields={registration_fields}
                submitLabel="Complete Registration"
                submitting={submitting}
                serverErrors={formServerErrors}
                primaryColor={primaryColor}
                onSubmit={async ({ answers, files }) => {
                  setSubmitting(true);
                  setFormServerErrors({});
                  setSubmitError('');
                  try {
                    const registration = await publicService.registerForEvent(slug, {
                      ticketCategoryId: selectedTicketId,
                      answers,
                      files,
                    });
                    toast.success('Registration confirmed!');
                    navigate(`/event/${slug}/confirmation/${registration.verification_token}`, {
                      state: { registration },
                    });
                  } catch (err) {
                    const data = err?.response?.data;
                    if (data?.errors) {
                      setFormServerErrors(data.errors);
                      toast.error('Please review the highlighted fields.');
                    } else {
                      const msg = parseApiError(err, 'Unable to complete registration.').message;
                      setSubmitError(msg);
                      toast.error(msg);
                    }
                    loadPublicEvent();
                  } finally {
                    setSubmitting(false);
                  }
                }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">
        <LandingPageRenderer
          event={event}
          page={page}
          sections={sections}
          registrationSlot={registrationSlot}
        />
      </div>

      <footer className="bg-white border-t border-slate-200 py-5 px-6">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Powered by{' '}
            <Link to="/" className="font-semibold text-slate-700 hover:text-indigo-600">
              EventFlow
            </Link>
          </span>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 text-slate-500 hover:text-rose-600"
          >
            <Flag className="h-3.5 w-3.5" />
            Report Event
          </button>
        </div>
      </footer>

      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full space-y-4">
            <h3 className="text-base font-bold text-slate-900">Report Event</h3>
            <form onSubmit={handleReportSubmit} className="space-y-3">
              <Input
                label="Your Email (Optional)"
                type="email"
                value={reportForm.reporter_email}
                onChange={(e) => setReportForm({ ...reportForm, reporter_email: e.target.value })}
              />
              <Input
                label="Reason"
                required
                placeholder="e.g. Misleading information or spam"
                value={reportForm.reason}
                onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
              />
              <Textarea
                label="Additional Details"
                rows={3}
                value={reportForm.details}
                onChange={(e) => setReportForm({ ...reportForm, details: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setReportOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" size="sm" loading={reporting}>
                  Submit Report
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
