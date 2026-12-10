import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Printer,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { PageLoader } from '../components/ui/Spinner';
import { publicService } from '../services/publicService';

export default function RegistrationConfirmationPage() {
  const { slug, verificationToken } = useParams();
  const location = useLocation();
  const [registration, setRegistration] = useState(location.state?.registration || null);
  const [loading, setLoading] = useState(!location.state?.registration);
  const [error, setError] = useState('');

  useEffect(() => {
    if (registration) return;
    publicService
      .verifyRegistration(verificationToken)
      .then(setRegistration)
      .catch(() => setError('Registration ticket could not be found.'))
      .finally(() => setLoading(false));
  }, [registration, verificationToken]);

  if (loading) return <PageLoader message="Generating your pass..." />;

  if (error || !registration) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center space-y-4">
          <h1 className="text-xl font-bold text-zinc-900">Ticket Not Found</h1>
          <p className="text-sm text-zinc-600">{error || 'Invalid ticket reference.'}</p>
          <Link to={`/event/${slug}`} className="text-sm font-semibold text-emerald-700 hover:underline">
            Return to Event Page
          </Link>
        </Card>
      </div>
    );
  }

  const qrUrl = publicService.getQrImageUrl(registration.verification_token);
  const downloadUrl = publicService.getTicketDownloadUrl(registration.verification_token);

  return (
    <div className="min-h-screen bg-[#F7F6F2] bg-dot-grid py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          to={`/event/${slug}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-stone-200 text-xs font-semibold text-zinc-700 hover:bg-stone-50 print:hidden"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {registration.event_title}
        </Link>

        <div className="bg-emerald-900 text-white rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center gap-4 shadow-sm">
          <div className="h-12 w-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold">Your Spot Is Confirmed</h1>
              <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-white/15 text-emerald-100">
                {registration.registration_id}
              </span>
            </div>
            <p className="text-sm text-emerald-100/90 mt-1">
              Pass issued to <strong>{registration.participant_name}</strong> for{' '}
              <strong>{registration.event_title}</strong>.
            </p>
            <p className="text-xs text-emerald-200/80 mt-1 inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" />
              {registration.confirmation_email_sent
                ? 'Confirmation email dispatched with verification link.'
                : 'Your digital pass is active and ready below.'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-stone-200 shadow-[0_20px_50px_-15px_rgba(24,24,27,0.12)] overflow-hidden">
          <div className="bg-zinc-950 text-white px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-4 border-emerald-700">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                {registration.organization_name} &middot; ENTRY PASS
              </p>
              <h2 className="text-xl font-extrabold mt-0.5">{registration.event_title}</h2>
            </div>
            <Badge tone="success" className="w-fit bg-emerald-500/20 text-emerald-200 border-emerald-500/30">
              {registration.ticket_category_name}
            </Badge>
          </div>

          <div className="p-6 sm:p-8 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-[11px] font-mono uppercase text-zinc-400">Attendee</p>
                  <p className="font-bold text-zinc-900 mt-0.5">{registration.participant_name}</p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase text-zinc-400">Pass ID</p>
                  <p className="font-mono font-bold text-emerald-800 mt-0.5">
                    {registration.registration_id}
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-mono uppercase text-zinc-400">Date &amp; Time</p>
                    <p className="font-mono font-semibold text-zinc-800">
                      {registration.event_date} &middot; {registration.start_time?.slice(0, 5)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[11px] font-mono uppercase text-zinc-400">Location</p>
                    <p className="font-semibold text-zinc-800">
                      {registration.venue_name || registration.mode}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-dashed border-stone-300 flex flex-wrap gap-2.5 print:hidden">
                <a
                  href={downloadUrl}
                  download={`ticket-${registration.registration_id}.png`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  Download Pass (PNG)
                </a>
                <Button variant="outline" size="md" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  Print
                </Button>
                <Link
                  to={`/verify/${registration.verification_token}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  Verify Status
                </Link>
              </div>
            </div>

            <div className="md:col-span-5 md:border-l md:border-dashed md:border-stone-300 md:pl-6 flex flex-col items-center justify-center">
              <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200">
                <img
                  src={qrUrl}
                  alt={`QR Ticket ${registration.registration_id}`}
                  className="h-44 w-44 rounded-xl bg-white p-2 border border-stone-200"
                />
              </div>
              <p className="mt-3 text-xs text-zinc-500 text-center inline-flex items-center gap-1.5 font-medium">
                <Ticket className="h-3.5 w-3.5 text-emerald-700" />
                Scan at check-in desk
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
