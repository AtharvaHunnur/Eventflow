import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, Calendar, CheckCircle2, MapPin, ShieldCheck, Ticket } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import { PageLoader } from '../components/ui/Spinner';
import { publicService } from '../services/publicService';

export default function VerifyRegistrationPage() {
  const { verificationToken } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    publicService
      .verifyRegistration(verificationToken)
      .then(setData)
      .catch(() => setError('This ticket verification code is invalid or expired.'))
      .finally(() => setLoading(false));
  }, [verificationToken]);

  if (loading) return <PageLoader message="Verifying entry pass..." />;

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] bg-dot-grid flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center space-y-4">
          <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
          <h1 className="text-xl font-bold text-zinc-900">Invalid Ticket Pass</h1>
          <p className="text-sm text-zinc-600">{error}</p>
          <Link to="/" className="text-sm font-semibold text-emerald-700 hover:underline">
            Go to EventFlow Home
          </Link>
        </Card>
      </div>
    );
  }

  const confirmed = data.status === 'confirmed';

  return (
    <div className="min-h-screen bg-[#F7F6F2] bg-dot-grid flex items-center justify-center p-6">
      <Card className="max-w-lg w-full space-y-5">
        <div className="flex items-center justify-between border-b border-stone-100 pb-4">
          <div className="flex items-center gap-3">
            {confirmed ? (
              <CheckCircle2 className="h-8 w-8 text-emerald-700" />
            ) : (
              <AlertCircle className="h-8 w-8 text-rose-600" />
            )}
            <div>
              <h1 className="text-lg font-extrabold text-zinc-900">
                {confirmed ? 'Valid Event Entry Pass' : 'Cancelled Registration'}
              </h1>
              <p className="text-xs text-zinc-500">EventFlow Verification Desk</p>
            </div>
          </div>
          <Badge tone={confirmed ? 'success' : 'danger'} dot>
            {data.status}
          </Badge>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <p className="text-[11px] font-mono uppercase text-zinc-400">Event</p>
            <p className="font-bold text-zinc-900 text-base">{data.event_title}</p>
            <p className="text-xs text-zinc-500">Hosted by {data.organization_name}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-stone-100">
            <div>
              <p className="text-[11px] font-mono uppercase text-zinc-400">Attendee</p>
              <p className="font-bold text-zinc-900">{data.participant_name}</p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase text-zinc-400">Pass ID</p>
              <p className="font-mono font-bold text-emerald-800">{data.registration_id}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="flex items-center gap-2 text-zinc-700">
              <Ticket className="h-4 w-4 text-emerald-700" />
              <span className="font-medium">{data.ticket_category_name}</span>
            </div>
            <div className="flex items-center gap-2 text-zinc-700 font-mono text-xs">
              <Calendar className="h-4 w-4 text-emerald-700" />
              <span>{data.event_date}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-zinc-700">
            <MapPin className="h-4 w-4 text-emerald-700" />
            <span>{data.venue_name || data.mode}</span>
          </div>
        </div>

        <div className="pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            Verified via opaque token
          </span>
          <Link
            to={`/event/${data.event_slug}`}
            className="text-emerald-700 font-semibold hover:underline"
          >
            View Event Page
          </Link>
        </div>
      </Card>
    </div>
  );
}
