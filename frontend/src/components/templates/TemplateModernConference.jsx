import { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  ChevronDown,
  Mail,
  Phone,
  Globe,
  ExternalLink,
  Video,
} from 'lucide-react';

function FaqAccordionItem({ item }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-medium text-slate-900 hover:bg-slate-50"
      >
        <span>{item.question}</span>
        <ChevronDown
          className={`h-4 w-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
          {item.answer}
        </div>
      )}
    </div>
  );
}

export default function TemplateModernConference({
  event,
  sections = [],
  theme = {},
  registrationSlot = null,
  isPreview = false,
}) {
  const primary = theme.primary_color || '#4F46E5';
  const accent = theme.accent_color || '#0F172A';
  const bg = theme.background_color || '#F8FAFC';
  const font = theme.font_family || 'Inter';

  const visibleSections = sections.filter((s) => s.is_visible);

  const renderSection = (section) => {
    const c = section.content || {};

    if (section.section_type === 'hero') {
      const bannerUrl = c.banner_image || event?.banner;
      return (
        <section
          key={section.id}
          className="relative overflow-hidden text-white"
          style={{
            background: bannerUrl
              ? `linear-gradient(135deg, ${accent}E6 0%, ${primary}CC 100%)`
              : `linear-gradient(135deg, ${accent} 0%, ${primary} 100%)`,
          }}
        >
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt={event?.title || section.title}
              className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-overlay"
            />
          )}
          <div className="relative max-w-5xl mx-auto px-6 py-16 sm:py-24">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold uppercase tracking-wider mb-5">
              <span>{event?.category || 'Event'}</span>
              <span>&middot;</span>
              <span>{event?.mode || 'offline'}</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              {c.headline || section.title || event?.title}
            </h1>
            {c.tagline && (
              <p className="mt-4 text-base sm:text-lg text-white/90 max-w-2xl leading-relaxed">
                {c.tagline}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-white/90">
              {event?.event_date && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  {event.event_date}
                </span>
              )}
              {event?.start_time && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {event.start_time.slice(0, 5)} &ndash; {event.end_time?.slice(0, 5)}
                </span>
              )}
              {(event?.venue_name || event?.mode === 'online') && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  {event.venue_name || 'Online Virtual Event'}
                </span>
              )}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={isPreview ? '#preview-register' : c.cta_target || '#register'}
                className="inline-flex items-center px-6 py-3 rounded-xl font-semibold text-sm bg-white text-slate-900 shadow-lg hover:bg-slate-100 transition-colors"
              >
                {c.cta_text || 'Register Now'}
              </a>
              {event?.promo_video_url && (
                <a
                  href={event.promo_video_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm bg-white/15 text-white hover:bg-white/25 transition-colors"
                >
                  <Video className="h-4 w-4" />
                  Watch Promo
                </a>
              )}
            </div>
          </div>
        </section>
      );
    }

    if (section.section_type === 'about') {
      return (
        <section key={section.id} className="max-w-5xl mx-auto px-6 py-12">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
            <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
            {c.highlight_note && (
              <p className="mt-1 text-sm font-medium" style={{ color: primary }}>
                {c.highlight_note}
              </p>
            )}
            <p className="mt-4 text-slate-600 leading-relaxed whitespace-pre-line">
              {c.description || event?.description}
            </p>
          </div>
        </section>
      );
    }

    if (section.section_type === 'highlights') {
      const items = c.items || [];
      return (
        <section key={section.id} className="max-w-5xl mx-auto px-6 py-10">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">{section.title}</h2>
          <div className="grid sm:grid-cols-3 gap-5">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs"
              >
                <div
                  className="h-10 w-10 rounded-xl flex items-center justify-center text-white mb-4"
                  style={{ backgroundColor: primary }}
                >
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (section.section_type === 'schedule') {
      const items = c.items || [];
      return (
        <section key={section.id} className="max-w-5xl mx-auto px-6 py-10">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">{section.title}</h2>
          <div className="space-y-4">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-start gap-4"
              >
                <span
                  className="inline-flex px-3 py-1 rounded-lg text-xs font-semibold text-white shrink-0 w-fit"
                  style={{ backgroundColor: primary }}
                >
                  {item.time}
                </span>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-900">{item.session_title}</h3>
                  {item.speaker && (
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      Speaker: {item.speaker}
                    </p>
                  )}
                  {item.description && (
                    <p className="text-sm text-slate-600 mt-1.5">{item.description}</p>
                  )}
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
        <section key={section.id} className="max-w-5xl mx-auto px-6 py-10">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">{section.title}</h2>
          {items.length === 0 ? (
            <p className="text-sm text-slate-500 italic">No speakers added yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5">
              {items.map((sp, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-slate-200 p-6 text-center shadow-xs"
                >
                  {sp.profile_image ? (
                    <img
                      src={sp.profile_image}
                      alt={sp.name}
                      className="h-20 w-20 rounded-full object-cover mx-auto border-2 border-slate-100"
                    />
                  ) : (
                    <div
                      className="h-20 w-20 rounded-full mx-auto flex items-center justify-center text-white font-bold text-lg"
                      style={{ backgroundColor: accent }}
                    >
                      {(sp.name || 'S').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <h3 className="mt-4 font-semibold text-slate-900">{sp.name}</h3>
                  <p className="text-xs font-medium mt-0.5" style={{ color: primary }}>
                    {sp.designation}
                  </p>
                  {sp.biography && <p className="mt-2 text-xs text-slate-600">{sp.biography}</p>}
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
        <section key={section.id} className="max-w-5xl mx-auto px-6 py-10">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">{section.title}</h2>
          {items.length === 0 ? (
            <p className="text-sm text-slate-500 italic">No sponsors added yet.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {items.map((sp, idx) => (
                <a
                  key={idx}
                  href={sp.website_url || '#'}
                  target={sp.website_url ? '_blank' : undefined}
                  rel="noreferrer"
                  className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col items-center justify-center gap-2 hover:border-slate-300 transition-colors"
                >
                  {sp.logo ? (
                    <img src={sp.logo} alt={sp.sponsor_name} className="h-12 object-contain" />
                  ) : (
                    <span className="text-sm font-semibold text-slate-800">{sp.sponsor_name}</span>
                  )}
                  <span className="text-xs text-slate-500">{sp.sponsor_name}</span>
                </a>
              ))}
            </div>
          )}
        </section>
      );
    }

    if (section.section_type === 'venue') {
      return (
        <section key={section.id} className="max-w-5xl mx-auto px-6 py-10">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{section.title}</h2>
              <p className="mt-2 font-semibold text-slate-800">{c.venue_name || event?.venue_name}</p>
              <p className="mt-1 text-sm text-slate-600">{c.address || event?.venue_address}</p>
            </div>
            {c.map_url && (
              <a
                href={c.map_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white shrink-0"
                style={{ backgroundColor: primary }}
              >
                <MapPin className="h-4 w-4" />
                Open Map
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </section>
      );
    }

    if (section.section_type === 'faq') {
      const items = c.items || [];
      return (
        <section key={section.id} className="max-w-5xl mx-auto px-6 py-10">
          <h2 className="text-2xl font-bold text-slate-900 mb-6">{section.title}</h2>
          <div className="space-y-3">
            {items.map((item, idx) => (
              <FaqAccordionItem key={idx} item={item} />
            ))}
          </div>
        </section>
      );
    }

    if (section.section_type === 'contact') {
      return (
        <section key={section.id} className="max-w-5xl mx-auto px-6 py-10">
          <div
            className="rounded-2xl p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6"
            style={{ backgroundColor: accent }}
          >
            <div>
              <h2 className="text-xl font-bold">{section.title}</h2>
              <div className="mt-3 space-y-1.5 text-sm text-white/85">
                {c.email && (
                  <p className="flex items-center gap-2">
                    <Mail className="h-4 w-4" /> {c.email}
                  </p>
                )}
                {c.phone && (
                  <p className="flex items-center gap-2">
                    <Phone className="h-4 w-4" /> {c.phone}
                  </p>
                )}
                {c.website && (
                  <p className="flex items-center gap-2">
                    <Globe className="h-4 w-4" /> {c.website}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-medium">
              {c.twitter && (
                <a
                  href={c.twitter}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                >
                  Twitter / X
                </a>
              )}
              {c.linkedin && (
                <a
                  href={c.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                >
                  LinkedIn
                </a>
              )}
              {c.instagram && (
                <a
                  href={c.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20"
                >
                  Instagram
                </a>
              )}
            </div>
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div style={{ backgroundColor: bg, fontFamily: `'${font}', sans-serif` }} className="min-h-full pb-16">
      {visibleSections.map(renderSection)}

      {event?.gallery_images?.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 py-10">
          <h2 className="text-2xl font-bold text-slate-900 mb-5">Event Gallery</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {event.gallery_images.map((img) => (
              <div key={img.id} className="rounded-xl overflow-hidden border border-slate-200 bg-white">
                <img src={img.image} alt={img.caption || event.title} className="w-full h-40 object-cover" />
                {img.caption && <p className="px-3 py-2 text-xs text-slate-600">{img.caption}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {registrationSlot && (
        <section id="register" className="max-w-5xl mx-auto px-6 py-10">
          {registrationSlot}
        </section>
      )}
    </div>
  );
}

