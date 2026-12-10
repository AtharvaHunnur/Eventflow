import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import EventWizard from '../components/wizard/EventWizard';
import { PageLoader } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { eventService } from '../services/eventService';
import { parseApiError } from '../utils/errorUtils';

export default function EditEventPage() {
  const { id } = useParams();
  const { organization } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  useEffect(() => {
    eventService
      .getEvent(id)
      .then(setEvent)
      .catch((err) => {
        toast.error(parseApiError(err, 'Unable to load event.').message);
        navigate('/events');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading) return <PageLoader message="Loading event details..." />;
  if (!event) return null;

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    setServerErrors({});
    try {
      await eventService.updateEvent(id, formData);
      toast.success('Event details updated.');
      navigate(`/events/${id}`);
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to update event.');
      setServerErrors(parsed.fieldErrors);
      toast.error(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Edit Event: {event.title}</h1>
        <p className="text-sm text-slate-500 mt-1">Update schedule, location, organizer, or media.</p>
      </div>

      <EventWizard
        initialEvent={event}
        organization={organization}
        onSubmit={handleSubmit}
        submitting={submitting}
        serverErrors={serverErrors}
        isEdit
      />
    </div>
  );
}

