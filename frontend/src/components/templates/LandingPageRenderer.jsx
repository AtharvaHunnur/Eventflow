import TemplateModernConference from './TemplateModernConference';
import TemplateMinimalProfessional from './TemplateMinimalProfessional';

export default function LandingPageRenderer({
  event,
  page,
  sections = [],
  registrationSlot = null,
  isPreview = false,
}) {
  const templateKey = page?.template_key || 'modern_conference';
  const theme = page?.theme_config || {};

  if (templateKey === 'minimal_professional') {
    return (
      <TemplateMinimalProfessional
        event={event}
        sections={sections}
        theme={theme}
        registrationSlot={registrationSlot}
        isPreview={isPreview}
      />
    );
  }

  return (
    <TemplateModernConference
      event={event}
      sections={sections}
      theme={theme}
      registrationSlot={registrationSlot}
      isPreview={isPreview}
    />
  );
}

