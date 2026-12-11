import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Upload } from 'lucide-react';
import Button from '../ui/Button';
import Card from '../ui/Card';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Textarea from '../ui/Textarea';
import { localInputToUtcIso, utcIsoToLocalInput } from '../../utils/dateUtils';

const STEPS = [
  { id: 1, title: 'Basic Info', desc: 'Title, category & URL slug' },
  { id: 2, title: 'Schedule', desc: 'Date, time & capacity' },
  { id: 3, title: 'Location', desc: 'Venue or online stream' },
  { id: 4, title: 'Organizer', desc: 'Public contact details' },
  { id: 5, title: 'Media', desc: 'Banner, logo & video' },
  { id: 6, title: 'Review', desc: 'Confirm & save event' },
];

const CATEGORY_OPTIONS = [
  { value: 'conference', label: 'Conference' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'seminar', label: 'Seminar' },
  { value: 'meetup', label: 'Meetup' },
  { value: 'cultural', label: 'Cultural Fest' },
  { value: 'webinar', label: 'Webinar' },
  { value: 'other', label: 'Other' },
];

const MODE_OPTIONS = [
  { value: 'offline', label: 'In-Person (Offline)' },
  { value: 'online', label: 'Online (Virtual)' },
  { value: 'hybrid', label: 'Hybrid' },
];

export default function EventWizard({
  initialEvent = null,
  organization = null,
  onSubmit,
  submitting = false,
  serverErrors = {},
  isEdit = false,
}) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    title: initialEvent?.title || '',
    slug: initialEvent?.slug || '',
    description: initialEvent?.description || '',
    category: initialEvent?.category || 'conference',
    event_date: initialEvent?.event_date || '',
    start_time: initialEvent?.start_time?.slice(0, 5) || '09:00',
    end_time: initialEvent?.end_time?.slice(0, 5) || '17:00',
    max_capacity: initialEvent?.max_capacity ?? 100,
    registration_start: utcIsoToLocalInput(initialEvent?.registration_start),
    registration_end: utcIsoToLocalInput(initialEvent?.registration_end),
    mode: initialEvent?.mode || 'offline',
    venue_name: initialEvent?.venue_name || '',
    venue_address: initialEvent?.venue_address || '',
    meeting_link: initialEvent?.meeting_link || '',
    organizer_name: initialEvent?.organizer_name || organization?.name || '',
    organizer_email: initialEvent?.organizer_email || organization?.email || '',
    organizer_phone: initialEvent?.organizer_phone || organization?.phone || '',
    promo_video_url: initialEvent?.promo_video_url || '',
  });

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(initialEvent?.banner || '');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(initialEvent?.logo || '');
  const [errors, setErrors] = useState({});

  const mergedErrors = { ...errors, ...serverErrors };

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateStep = (targetStep) => {
    const next = {};
    const today = new Date().toISOString().split('T')[0];

    if (targetStep === 1) {
      if (form.title.trim().length < 3) next.title = 'Event title must be at least 3 characters.';
      if (!form.description.trim()) next.description = 'Event description is required.';
    }

    if (targetStep === 2) {
      if (!form.event_date) {
        next.event_date = 'Event date is required.';
      } else if (!isEdit && form.event_date < today) {
        next.event_date = 'Event date cannot be in the past.';
      }
      if (!form.start_time) next.start_time = 'Start time is required.';
      if (!form.end_time) next.end_time = 'End time is required.';
      if (form.start_time && form.end_time && form.end_time <= form.start_time) {
        next.end_time = 'End time must be after start time.';
      }
      if (!form.max_capacity || Number(form.max_capacity) < 1) {
        next.max_capacity = 'Maximum capacity must be at least 1.';
      }
      if (
        form.registration_start &&
        form.registration_end &&
        form.registration_end <= form.registration_start
      ) {
        next.registration_end = 'Registration end must be after registration start.';
      }
    }

    if (targetStep === 3) {
      if (
        (form.mode === 'offline' || form.mode === 'hybrid') &&
        !form.venue_name.trim() &&
        !form.venue_address.trim()
      ) {
        next.venue_name = 'Venue name or address is required for offline/hybrid events.';
      }
      if ((form.mode === 'online' || form.mode === 'hybrid') && !form.meeting_link.trim()) {
        next.meeting_link = 'Meeting link is required for online/hybrid events.';
      }
    }

    if (targetStep === 4) {
      if (!form.organizer_name.trim()) next.organizer_name = 'Organizer name is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.organizer_email.trim())) {
        next.organizer_email = 'Enter a valid organizer email.';
      }
      const digits = form.organizer_phone.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        next.organizer_phone = 'Enter a valid contact phone number (7–15 digits).';
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(s + 1, 6));
    }
  };

  const handleBack = () => setStep((s) => Math.max(s - 1, 1));

  const handleImagePick = (type, file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, [type]: 'File size must not exceed 5 MB.' }));
      return;
    }
    setErrors((prev) => ({ ...prev, [type]: '' }));
    const previewUrl = URL.createObjectURL(file);
    if (type === 'banner') {
      setBannerFile(file);
      setBannerPreview(previewUrl);
    } else {
      setLogoFile(file);
      setLogoPreview(previewUrl);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    for (let s = 1; s <= 4; s += 1) {
      if (!validateStep(s)) {
        setStep(s);
        return;
      }
    }

    const payload = new FormData();
    payload.append('title', form.title.trim());
    if (form.slug.trim()) payload.append('slug', form.slug.trim());
    payload.append('description', form.description.trim());
    payload.append('category', form.category);
    payload.append('event_date', form.event_date);
    payload.append('start_time', form.start_time.length === 5 ? `${form.start_time}:00` : form.start_time);
    payload.append('end_time', form.end_time.length === 5 ? `${form.end_time}:00` : form.end_time);
    payload.append('max_capacity', String(form.max_capacity));
    if (form.registration_start || isEdit) {
      payload.append('registration_start', localInputToUtcIso(form.registration_start));
    }
    if (form.registration_end || isEdit) {
      payload.append('registration_end', localInputToUtcIso(form.registration_end));
    }
    payload.append('mode', form.mode);
    payload.append('venue_name', form.venue_name.trim());
    payload.append('venue_address', form.venue_address.trim());
    payload.append('meeting_link', form.meeting_link.trim());
    payload.append('organizer_name', form.organizer_name.trim());
    payload.append('organizer_email', form.organizer_email.trim());
    payload.append('organizer_phone', form.organizer_phone.trim());
    payload.append('promo_video_url', form.promo_video_url.trim());
    if (bannerFile) payload.append('banner', bannerFile);
    if (logoFile) payload.append('logo', logoFile);

    onSubmit(payload);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <Card padding="p-4" className="lg:col-span-4">
        <p className="text-[11px] font-mono uppercase tracking-widest text-emerald-700 font-semibold px-2 mb-3">
          Setup Progress
        </p>
        <ol className="space-y-1.5">
          {STEPS.map((item) => {
            const completed = step > item.id;
            const current = step === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (item.id < step || isEdit) setStep(item.id);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    current
                      ? 'bg-zinc-900 text-white'
                      : completed
                      ? 'bg-emerald-50/70 text-zinc-900 hover:bg-emerald-50'
                      : 'text-zinc-500'
                  } ${item.id < step || isEdit ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <span
                    className={`h-7 w-7 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 ${
                      completed
                        ? 'bg-emerald-700 text-white'
                        : current
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-100 text-zinc-500 border border-stone-200'
                    }`}
                  >
                    {completed ? <Check className="h-3.5 w-3.5" /> : `0${item.id}`}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold leading-tight">{item.title}</p>
                    <p
                      className={`text-[11px] truncate ${
                        current ? 'text-zinc-300' : 'text-zinc-500'
                      }`}
                    >
                      {item.desc}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>
      </Card>

      <Card className="lg:col-span-8">
        <form onSubmit={handleSubmit} noValidate>
          {step === 1 && (
            <div className="space-y-4">
              <div className="border-b border-stone-100 pb-3">
                <p className="text-[11px] font-mono text-emerald-700 font-semibold">STEP 01 / 06</p>
                <h2 className="text-lg font-bold text-zinc-900">Basic Information</h2>
              </div>
              <Input
                label="Event Name"
                name="title"
                required
                placeholder="e.g. TechFest Innovation Summit 2027"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                error={mergedErrors.title}
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <Select
                  label="Category"
                  name="category"
                  required
                  options={CATEGORY_OPTIONS}
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  error={mergedErrors.category}
                />
                <Input
                  label="Custom Public URL Slug"
                  name="slug"
                  placeholder="auto-generated-from-title"
                  helperText="Public URL: /event/<slug>"
                  value={form.slug}
                  onChange={(e) => updateField('slug', e.target.value)}
                  error={mergedErrors.slug}
                />
              </div>
              <Textarea
                label="Event Description"
                name="description"
                required
                rows={4}
                placeholder="Describe what attendees can expect from this event..."
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                error={mergedErrors.description}
              />
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="border-b border-stone-100 pb-3">
                <p className="text-[11px] font-mono text-emerald-700 font-semibold">STEP 02 / 06</p>
                <h2 className="text-lg font-bold text-zinc-900">Schedule &amp; Capacity</h2>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <Input
                  label="Event Date"
                  name="event_date"
                  type="date"
                  required
                  value={form.event_date}
                  onChange={(e) => updateField('event_date', e.target.value)}
                  error={mergedErrors.event_date}
                />
                <Input
                  label="Start Time"
                  name="start_time"
                  type="time"
                  required
                  value={form.start_time}
                  onChange={(e) => updateField('start_time', e.target.value)}
                  error={mergedErrors.start_time}
                />
                <Input
                  label="End Time"
                  name="end_time"
                  type="time"
                  required
                  value={form.end_time}
                  onChange={(e) => updateField('end_time', e.target.value)}
                  error={mergedErrors.end_time}
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <Input
                  label="Max Capacity"
                  name="max_capacity"
                  type="number"
                  min={1}
                  required
                  value={form.max_capacity}
                  onChange={(e) => updateField('max_capacity', e.target.value)}
                  error={mergedErrors.max_capacity}
                />
                <Input
                  label="Registration Opens"
                  name="registration_start"
                  type="datetime-local"
                  value={form.registration_start}
                  onChange={(e) => updateField('registration_start', e.target.value)}
                  error={mergedErrors.registration_start}
                />
                <Input
                  label="Registration Closes"
                  name="registration_end"
                  type="datetime-local"
                  value={form.registration_end}
                  onChange={(e) => updateField('registration_end', e.target.value)}
                  error={mergedErrors.registration_end}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="border-b border-stone-100 pb-3">
                <p className="text-[11px] font-mono text-emerald-700 font-semibold">STEP 03 / 06</p>
                <h2 className="text-lg font-bold text-zinc-900">Location &amp; Mode</h2>
              </div>
              <Select
                label="Event Mode"
                name="mode"
                required
                options={MODE_OPTIONS}
                value={form.mode}
                onChange={(e) => updateField('mode', e.target.value)}
                error={mergedErrors.mode}
              />
              {(form.mode === 'offline' || form.mode === 'hybrid') && (
                <>
                  <Input
                    label="Venue Name"
                    name="venue_name"
                    required
                    placeholder="e.g. Grand Convention Hall"
                    value={form.venue_name}
                    onChange={(e) => updateField('venue_name', e.target.value)}
                    error={mergedErrors.venue_name}
                  />
                  <Textarea
                    label="Venue Address"
                    name="venue_address"
                    rows={2}
                    placeholder="Full street address, city, and directions..."
                    value={form.venue_address}
                    onChange={(e) => updateField('venue_address', e.target.value)}
                    error={mergedErrors.venue_address}
                  />
                </>
              )}
              {(form.mode === 'online' || form.mode === 'hybrid') && (
                <Input
                  label="Meeting / Stream Link"
                  name="meeting_link"
                  type="url"
                  required
                  placeholder="https://meet.example.com/techfest-2027"
                  value={form.meeting_link}
                  onChange={(e) => updateField('meeting_link', e.target.value)}
                  error={mergedErrors.meeting_link}
                />
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div className="border-b border-stone-100 pb-3">
                <p className="text-[11px] font-mono text-emerald-700 font-semibold">STEP 04 / 06</p>
                <h2 className="text-lg font-bold text-zinc-900">Organizer Contact</h2>
              </div>
              <Input
                label="Organizer Contact Name"
                name="organizer_name"
                required
                value={form.organizer_name}
                onChange={(e) => updateField('organizer_name', e.target.value)}
                error={mergedErrors.organizer_name}
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Contact Email"
                  name="organizer_email"
                  type="email"
                  required
                  value={form.organizer_email}
                  onChange={(e) => updateField('organizer_email', e.target.value)}
                  error={mergedErrors.organizer_email}
                />
                <Input
                  label="Contact Phone"
                  name="organizer_phone"
                  type="tel"
                  required
                  value={form.organizer_phone}
                  onChange={(e) => updateField('organizer_phone', e.target.value)}
                  error={mergedErrors.organizer_phone}
                />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div className="border-b border-stone-100 pb-3">
                <p className="text-[11px] font-mono text-emerald-700 font-semibold">STEP 05 / 06</p>
                <h2 className="text-lg font-bold text-zinc-900">Event Media &amp; Video</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    Event Banner
                  </label>
                  <div className="border border-dashed border-stone-300 rounded-2xl p-4 text-center bg-stone-50">
                    {bannerPreview ? (
                      <img
                        src={bannerPreview}
                        alt="Banner preview"
                        className="w-full h-36 object-cover rounded-xl mb-3"
                      />
                    ) : (
                      <div className="h-36 flex flex-col items-center justify-center text-zinc-400">
                        <Upload className="h-6 w-6 mb-1" />
                        <span className="text-xs">Recommended 1600&times;600 px</span>
                      </div>
                    )}
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50">
                      <span>{bannerPreview ? 'Replace Banner' : 'Upload Banner'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImagePick('banner', e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {mergedErrors.banner && <p className="text-xs text-rose-600">{mergedErrors.banner}</p>}
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                    Event Badge / Logo
                  </label>
                  <div className="border border-dashed border-stone-300 rounded-2xl p-4 text-center bg-stone-50">
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="h-36 w-36 mx-auto object-cover rounded-xl mb-3"
                      />
                    ) : (
                      <div className="h-36 flex flex-col items-center justify-center text-zinc-400">
                        <Upload className="h-6 w-6 mb-1" />
                        <span className="text-xs">Square image (512&times;512 px)</span>
                      </div>
                    )}
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-stone-50">
                      <span>{logoPreview ? 'Replace Logo' : 'Upload Logo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImagePick('logo', e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {mergedErrors.logo && <p className="text-xs text-rose-600">{mergedErrors.logo}</p>}
                </div>
              </div>

              <Input
                label="Promotional Video URL (Optional)"
                name="promo_video_url"
                type="url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={form.promo_video_url}
                onChange={(e) => updateField('promo_video_url', e.target.value)}
                error={mergedErrors.promo_video_url}
              />
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <div className="border-b border-stone-100 pb-3">
                <p className="text-[11px] font-mono text-emerald-700 font-semibold">STEP 06 / 06</p>
                <h2 className="text-lg font-bold text-zinc-900">Review &amp; Save</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 text-sm bg-stone-50 p-5 rounded-2xl border border-stone-200">
                <div>
                  <p className="text-xs text-zinc-500">Event Name</p>
                  <p className="font-bold text-zinc-900">{form.title}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Category &amp; Mode</p>
                  <p className="font-semibold text-zinc-800 capitalize">
                    {form.category} &middot; {form.mode}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Schedule</p>
                  <p className="font-mono font-medium text-zinc-800">
                    {form.event_date} ({form.start_time} &ndash; {form.end_time})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Max Capacity</p>
                  <p className="font-mono font-medium text-zinc-800">{form.max_capacity} seats</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Location / Stream</p>
                  <p className="font-medium text-zinc-800 truncate">
                    {form.venue_name || form.meeting_link || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Organizer Contact</p>
                  <p className="font-medium text-zinc-800">
                    {form.organizer_name} ({form.organizer_email})
                  </p>
                </div>
              </div>
              <p className="text-xs text-zinc-500">
                {isEdit
                  ? 'Saving updates the event immediately.'
                  : 'New events are created as drafts so you can design the landing page, form schema, and ticket tiers before publishing live.'}
              </p>
            </div>
          )}

          <div className="mt-8 pt-5 border-t border-stone-100 flex items-center justify-between">
            <Button variant="outline" onClick={handleBack} disabled={step === 1 || submitting}>
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            {step < 6 ? (
              <Button variant="primary" onClick={handleNext}>
                Continue
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="submit" variant="accent" loading={submitting}>
                {isEdit ? 'Save Event Changes' : 'Save Event as Draft'}
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
