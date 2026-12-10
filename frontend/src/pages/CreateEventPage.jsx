import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EventWizard from '../components/wizard/EventWizard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { eventService } from '../services/eventService';
import { parseApiError } from '../utils/errorUtils';

export default function CreateEventPage() {
  const { organization } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    setServerErrors({});
    try {
      const created = await eventService.createEvent(formData);
      toast.success('Event created as draft!');
      navigate(`/events/${created.id}`);
    } catch (err) {
      const parsed = parseApiError(err, 'Failed to create event.');
      setServerErrors(parsed.fieldErrors);
      toast.error(parsed.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
        <p className="text-sm text-slate-500 mt-1">
          Follow the 6-step setup wizard to configure your event details and media.
        </p>
      </div>

      <EventWizard
        organization={organization}
        onSubmit={handleSubmit}
        submitting={submitting}
        serverErrors={serverErrors}
      />
    </div>
  );
}

