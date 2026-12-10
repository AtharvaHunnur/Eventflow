"""Business logic helpers for Event landing page initialization."""
from django.db import transaction
from .models import EventPage, PageSection

DEFAULT_THEME_CONFIG = {
    'primary_color': '#0D6E5B',
    'accent_color': '#18181B',
    'background_color': '#F7F6F2',
    'font_family': 'Inter',
}


def default_section_content(event, section_type):
    """Build sensible starter content derived from the event record itself."""
    if section_type == PageSection.SectionType.HERO:
        return {
            'headline': event.title,
            'tagline': event.description[:160] if event.description else 'Join us for an unforgettable experience.',
            'banner_image': event.banner.url if event.banner else '',
            'cta_text': 'Register Now',
            'cta_target': '#register',
        }
    if section_type == PageSection.SectionType.ABOUT:
        return {
            'description': event.description or '',
            'highlight_note': f'{event.get_category_display()} hosted by {event.organization.name}',
        }
    if section_type == PageSection.SectionType.HIGHLIGHTS:
        return {
            'items': [
                {'title': 'Keynote Insights', 'description': 'Learn from practitioners and domain leaders.'},
                {'title': 'Interactive Sessions', 'description': 'Hands-on workshops and live Q&A.'},
                {'title': 'Community Networking', 'description': 'Connect with peers and speakers.'},
            ]
        }
    if section_type == PageSection.SectionType.SCHEDULE:
        start_str = (
            event.start_time[:5]
            if isinstance(event.start_time, str)
            else event.start_time.strftime('%H:%M')
        )
        end_str = (
            event.end_time[:5]
            if isinstance(event.end_time, str)
            else event.end_time.strftime('%H:%M')
        )
        return {
            'items': [
                {
                    'time': f'{start_str} - {end_str}',
                    'session_title': 'Main Event Program',
                    'description': event.description[:140] if event.description else '',
                    'speaker': event.organizer_name,
                }
            ]
        }
    if section_type == PageSection.SectionType.SPEAKERS:
        return {'items': []}
    if section_type == PageSection.SectionType.SPONSORS:
        return {'items': []}
    if section_type == PageSection.SectionType.VENUE:
        return {
            'venue_name': event.venue_name or ('Online Event' if event.mode == 'online' else ''),
            'address': event.venue_address or '',
            'map_url': '',
        }
    if section_type == PageSection.SectionType.FAQ:
        return {
            'items': [
                {
                    'question': 'Is registration free?',
                    'answer': 'Yes, all ticket categories for this event are free upon registration.',
                }
            ]
        }
    if section_type == PageSection.SectionType.CONTACT:
        return {
            'email': event.organizer_email,
            'phone': event.organizer_phone,
            'website': '',
            'twitter': '',
            'linkedin': '',
            'instagram': '',
        }
    return {}


@transaction.atomic
def ensure_default_event_page(event):
    """Ensure an Event has an EventPage and starter PageSection records."""
    page, created = EventPage.objects.get_or_create(
        event=event,
        defaults={
            'template_key': EventPage.TemplateKey.MODERN_CONFERENCE,
            'theme_config': dict(DEFAULT_THEME_CONFIG),
        },
    )
    if not page.theme_config:
        page.theme_config = dict(DEFAULT_THEME_CONFIG)
        page.save(update_fields=['theme_config', 'updated_at'])

    if created or not event.sections.exists():
        starter_sections = [
            (PageSection.SectionType.HERO, event.title),
            (PageSection.SectionType.ABOUT, 'About the Event'),
            (PageSection.SectionType.HIGHLIGHTS, 'Event Highlights'),
            (PageSection.SectionType.SCHEDULE, 'Event Schedule'),
            (PageSection.SectionType.SPEAKERS, 'Speakers & Guests'),
            (PageSection.SectionType.VENUE, 'Venue Details'),
            (PageSection.SectionType.FAQ, 'Frequently Asked Questions'),
            (PageSection.SectionType.CONTACT, 'Contact Organizer'),
        ]
        for idx, (sec_type, sec_title) in enumerate(starter_sections):
            PageSection.objects.create(
                event=event,
                section_type=sec_type,
                title=sec_title,
                content=default_section_content(event, sec_type),
                display_order=idx,
                is_visible=True,
            )

    return page

