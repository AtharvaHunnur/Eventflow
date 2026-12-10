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

  if (loading) return <PageLoader message="Loading confirmation ticket..." />;

  if (error || !registration) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Ticket Not Found</h1>
          <p className="text-sm text-slate-600">{error || 'Invalid ticket reference.'}</p>
          <Link to={`/event/${slug}`} className="text-sm font-medium text-indigo-600 hover:underline">
            Return to Event Page
          </Link>
        </Card>
      </div>
    );
  }

  const qrUrl = publicService.getQrImageUrl(registration.verification_token);
  const downloadUrl = publicService.getTicketDownloadUrl(registration.verification_token);

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          to={`/event/${slug}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 print:hidden"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {registration.event_title}
        </Link>

        <Card className="border-emerald-200 bg-emerald-50/40">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-slate-900">Registration Confirmed!</h1>
                <Badge tone="success">{registration.registration_id}</Badge>
              </div>
              <p className="text-sm text-slate-600 mt-1">
                Thank you, <strong>{registration.participant_name}</strong>. Your spot for{' '}
                <strong>{registration.event_title}</strong> is reserved.
              </p>
              <p className="text-xs text-slate-500 mt-1 inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {registration.confirmation_email_sent
                  ? 'A confirmation email with your ticket link has been sent.'
                  : 'Your ticket is active and ready for download below.'}
              </p>
            </div>
          </div>
        </Card>

        <Card padding="p-0" className="overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">
                {registration.organization_name}
              </p>
              <h2 className="text-xl font-bold mt-0.5">{registration.event_title}</h2>
            </div>
            <Badge tone="info" className="w-fit">
              {registration.ticket_category_name}
            </Badge>
          </div>

          <div className="p-6 grid md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">Attendee Name</p>
                  <p className="font-semibold text-slate-900">{registration.participant_name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Registration ID</p>
                  <p className="font-mono font-semibold text-indigo-700">
                    {registration.registration_id}
                  </p>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500">Date &amp; Time</p>
                    <p className="font-medium text-slate-800">
                      {registration.event_date} &middot; {registration.start_time?.slice(0, 5)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-500">Location</p>
                    <p className="font-medium text-slate-800">
                      {registration.venue_name || registration.mode}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-3 print:hidden">
                <a
                  href={downloadUrl}
                  download={`ticket-${registration.registration_id}.png`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  Download QR Ticket (PNG)
                </a>
                <Button variant="outline" size="md" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" />
                  Print Pass
                </Button>
                <Link
                  to={`/verify/${registration.verification_token}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Verify Pass
                </Link>
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-xl bg-slate-50 border border-slate-200">
              <img
                src={qrUrl}
                alt={`QR Ticket ${registration.registration_id}`}
                className="h-44 w-44 rounded-lg bg-white p-2 border border-slate-200"
              />
              <p className="mt-2.5 text-xs text-slate-500 text-center inline-flex items-center gap-1">
                <Ticket className="h-3.5 w-3.5 text-indigo-600" />
                Scan QR code at event check-in
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

