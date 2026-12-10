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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center space-y-4">
          <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
          <h1 className="text-xl font-bold text-slate-900">Invalid Ticket Pass</h1>
          <p className="text-sm text-slate-600">{error}</p>
          <Link to="/" className="text-sm font-medium text-indigo-600 hover:underline">
            Go to EventFlow Home
          </Link>
        </Card>
      </div>
    );
  }

  const confirmed = data.status === 'confirmed';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <Card className="max-w-lg w-full space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            {confirmed ? (
              <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            ) : (
              <AlertCircle className="h-7 w-7 text-rose-600" />
            )}
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {confirmed ? 'Valid Event Pass' : 'Cancelled Registration'}
              </h1>
              <p className="text-xs text-slate-500">EventFlow Verification Portal</p>
            </div>
          </div>
          <Badge tone={confirmed ? 'success' : 'danger'}>{data.status}</Badge>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <p className="text-xs text-slate-500">Event</p>
            <p className="font-semibold text-slate-900 text-base">{data.event_title}</p>
            <p className="text-xs text-slate-500">Organized by {data.organization_name}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <p className="text-xs text-slate-500">Attendee</p>
              <p className="font-semibold text-slate-900">{data.participant_name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Registration ID</p>
              <p className="font-mono font-semibold text-indigo-700">{data.registration_id}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="flex items-center gap-2 text-slate-700">
              <Ticket className="h-4 w-4 text-slate-400" />
              <span>{data.ticket_category_name}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-700">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span>{data.event_date}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-700">
            <MapPin className="h-4 w-4 text-slate-400" />
            <span>{data.venue_name || data.mode}</span>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Verified via opaque token
          </span>
          <Link to={`/event/${data.event_slug}`} className="text-indigo-600 font-medium hover:underline">
            View Event Page
          </Link>
        </div>
      </Card>
    </div>
  );
}

