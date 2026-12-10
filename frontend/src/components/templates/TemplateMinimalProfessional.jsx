import { Calendar, Clock, MapPin, Mail, Phone, ExternalLink } from 'lucide-react';

export default function TemplateMinimalProfessional({
  event,
  sections = [],
  theme = {},
  registrationSlot = null,
  isPreview = false,
}) {
  const primary = theme.primary_color || '#0D6E5B';
  const accent = theme.accent_color || '#18181B';
  const bg = theme.background_color || '#FFFFFF';
  const font = theme.font_family || 'Playfair Display';

  const visibleSections = sections.filter((s) => s.is_visible);

  const renderSection = (section) => {
    const c = section.content || {};

    if (section.section_type === 'hero') {
      const bannerUrl = c.banner_image || event?.banner;
      return (
        <section key={section.id} className="border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-6 py-14 sm:py-20">
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: primary }}
            >
              {event?.organization_name || event?.category || 'Official Event'}
            </p>
            <h1
              className="mt-3 text-3xl sm:text-5xl font-bold tracking-tight"
              style={{ color: accent }}
            >
              {c.headline || section.title || event?.title}
            </h1>
            {c.tagline && (
              <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                {c.tagline}
              </p>
            )}

            <div className="mt-6 flex flex-wrap gap-6 text-sm text-slate-700 border-y border-slate-200 py-4">
              {event?.event_date && (
                <span className="inline-flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  {event.event_date}
                </span>
              )}
              {event?.start_time && (
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-400" />
                  {event.start_time.slice(0, 5)} &ndash; {event.end_time?.slice(0, 5)}
                </span>
              )}
              {(event?.venue_name || event?.mode) && (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {event.venue_name || event.mode}
                </span>
              )}
            </div>

            {bannerUrl && (
              <img
                src={bannerUrl}
                alt={event?.title || section.title}
                className="mt-8 w-full h-64 sm:h-80 object-cover rounded-xl border border-slate-200"
              />
            )}

            <div className="mt-8">
              <a
                href={isPreview ? '#preview-register' : c.cta_target || '#register'}
                className="inline-flex items-center px-6 py-3 rounded-lg text-sm font-semibold text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: primary }}
              >
                {c.cta_text || 'Register Now'}
              </a>
            </div>
          </div>
        </section>
      );
    }

    if (section.section_type === 'about') {
      return (
        <section key={section.id} className="max-w-4xl mx-auto px-6 py-10 border-b border-slate-100">
          <div className="grid sm:grid-cols-3 gap-6">
            <h2 className="text-xl font-bold" style={{ color: accent }}>
              {section.title}
            </h2>
            <div className="sm:col-span-2 space-y-2">
              {c.highlight_note && (
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: primary }}>
                  {c.highlight_note}
                </p>
              )}
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {c.description || event?.description}
              </p>
            </div>
          </div>
        </section>
      );
    }

    if (section.section_type === 'highlights') {
      const items = c.items || [];
      return (
        <section key={section.id} className="max-w-4xl mx-auto px-6 py-10 border-b border-slate-100">
          <h2 className="text-xl font-bold mb-6" style={{ color: accent }}>
            {section.title}
          </h2>
          <div className="grid sm:grid-cols-3 gap-6">
            {items.map((item, idx) => (
              <div key={idx} className="border-l-2 pl-4" style={{ borderColor: primary }}>
                <h3 className="font-semibold text-slate-900 text-sm">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (section.section_type === 'schedule') {
      const items = c.items || [];
      return (
        <section key={section.id} className="max-w-4xl mx-auto px-6 py-10 border-b border-slate-100">
          <h2 className="text-xl font-bold mb-6" style={{ color: accent }}>
            {section.title}
          </h2>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {items.map((item, idx) => (
              <div key={idx} className="py-4 grid sm:grid-cols-4 gap-3">
                <div className="text-xs font-semibold" style={{ color: primary }}>
                  {item.time}
                </div>
                <div className="sm:col-span-3">
                  <p className="text-sm font-semibold text-slate-900">{item.session_title}</p>
                  {item.speaker && <p className="text-xs text-slate-500 mt-0.5">{item.speaker}</p>}
                  {item.description && <p className="text-xs text-slate-600 mt-1">{item.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (section.section_type === 'speakers') {
      const items = c.items || [];
      if (items.length === 0 && !isPreview) return null;
      return (
        <section key={section.id} className="max-w-4xl mx-auto px-6 py-10 border-b border-slate-100">
          <h2 className="text-xl font-bold mb-6" style={{ color: accent }}>
            {section.title}
          </h2>
          {items.length === 0 ? (
            <p className="text-sm text-slate-500 italic">No speakers added yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-6">
              {items.map((sp, idx) => (
                <div key={idx} className="flex items-start gap-4 p-4 rounded-lg border border-slate-200">
                  {sp.profile_image ? (
                    <img
                      src={sp.profile_image}
                      alt={sp.name}
                      className="h-14 w-14 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <div
                      className="h-14 w-14 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0"
                      style={{ backgroundColor: primary }}
                    >
                      {(sp.name || 'S').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{sp.name}</h3>
                    <p className="text-xs" style={{ color: primary }}>
                      {sp.designation}
                    </p>
                    {sp.biography && <p className="text-xs text-slate-600 mt-1.5">{sp.biography}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      );
    }

    if (section.section_type === 'sponsors') {
      const items = c.items || [];
      if (items.length === 0 && !isPreview) return null;
      return (
        <section key={section.id} className="max-w-4xl mx-auto px-6 py-10 border-b border-slate-100">
          <h2 className="text-xl font-bold mb-6" style={{ color: accent }}>
            {section.title}
          </h2>
          {items.length === 0 ? (
            <p className="text-sm text-slate-500 italic">No sponsors added yet.</p>
          ) : (
            <div className="flex flex-wrap gap-4">
              {items.map((sp, idx) => (
                <a
                  key={idx}
                  href={sp.website_url || '#'}
                  target={sp.website_url ? '_blank' : undefined}
                  rel="noreferrer"
                  className="px-4 py-3 rounded-lg border border-slate-200 flex items-center gap-3 hover:bg-slate-50"
                >
                  {sp.logo && <img src={sp.logo} alt={sp.sponsor_name} className="h-8 object-contain" />}
                  <span className="text-xs font-medium text-slate-700">{sp.sponsor_name}</span>
                </a>
              ))}
            </div>
          )}
        </section>
      );
    }

    if (section.section_type === 'venue') {
      return (
        <section key={section.id} className="max-w-4xl mx-auto px-6 py-10 border-b border-slate-100">
          <div className="grid sm:grid-cols-3 gap-6 items-start">
            <h2 className="text-xl font-bold" style={{ color: accent }}>
              {section.title}
            </h2>
            <div className="sm:col-span-2 space-y-2">
              <p className="font-semibold text-slate-900">{c.venue_name || event?.venue_name}</p>
              <p className="text-sm text-slate-600">{c.address || event?.venue_address}</p>
              {c.map_url && (
                <a
                  href={c.map_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                  style={{ color: primary }}
                >
                  View Directions <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </section>
      );
    }

    if (section.section_type === 'faq') {
      const items = c.items || [];
      return (
        <section key={section.id} className="max-w-4xl mx-auto px-6 py-10 border-b border-slate-100">
          <h2 className="text-xl font-bold mb-6" style={{ color: accent }}>
            {section.title}
          </h2>
          <div className="space-y-4">
            {items.map((item, idx) => (
              <div key={idx}>
                <h3 className="text-sm font-semibold text-slate-900">{item.question}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.answer}</p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (section.section_type === 'contact') {
      return (
        <section key={section.id} className="max-w-4xl mx-auto px-6 py-10">
          <h2 className="text-xl font-bold mb-4" style={{ color: accent }}>
            {section.title}
          </h2>
          <div className="flex flex-wrap gap-6 text-sm text-slate-600">
            {c.email && (
              <span className="inline-flex items-center gap-2">
                <Mail className="h-4 w-4 text-slate-400" /> {c.email}
              </span>
            )}
            {c.phone && (
              <span className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4 text-slate-400" /> {c.phone}
              </span>
            )}
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div style={{ backgroundColor: bg, fontFamily: `'${font}', serif` }} className="min-h-full pb-16">
      {visibleSections.map(renderSection)}

      {registrationSlot && (
        <section id="register" className="max-w-4xl mx-auto px-6 py-10">
          {registrationSlot}
        </section>
      )}
    </div>
  );
}

