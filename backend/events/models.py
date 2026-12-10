"""Event and EventImage models for organization-owned events."""
import uuid
from django.db import models
from django.utils.text import slugify

from organizations.models import Organization


class Event(models.Model):
    """Core event created and managed by an Organization."""

    class Category(models.TextChoices):
        CONFERENCE = 'conference', 'Conference'
        WORKSHOP = 'workshop', 'Workshop'
        HACKATHON = 'hackathon', 'Hackathon'
        SEMINAR = 'seminar', 'Seminar'
        MEETUP = 'meetup', 'Meetup'
        CULTURAL = 'cultural', 'Cultural Fest'
        WEBINAR = 'webinar', 'Webinar'
        OTHER = 'other', 'Other'

    class Mode(models.TextChoices):
        OFFLINE = 'offline', 'In-Person (Offline)'
        ONLINE = 'online', 'Online (Virtual)'
        HYBRID = 'hybrid', 'Hybrid'

    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        PUBLISHED = 'published', 'Published'
        CANCELLED = 'cancelled', 'Cancelled'
        TAKEN_DOWN = 'taken_down', 'Taken Down'

    organization = models.ForeignKey(
        Organization,
        on_delete=models.CASCADE,
        related_name='events',
    )
    title = models.CharField(max_length=255)
    slug = models.SlugField(max_length=260, unique=True, db_index=True)
    description = models.TextField()
    category = models.CharField(
        max_length=40,
        choices=Category.choices,
        default=Category.CONFERENCE,
    )

    event_date = models.DateField(db_index=True)
    start_time = models.TimeField()
    end_time = models.TimeField()

    mode = models.CharField(max_length=20, choices=Mode.choices, default=Mode.OFFLINE)
    venue_name = models.CharField(max_length=255, blank=True)
    venue_address = models.TextField(blank=True)
    meeting_link = models.URLField(max_length=500, blank=True)

    organizer_name = models.CharField(max_length=200)
    organizer_email = models.EmailField(max_length=254)
    organizer_phone = models.CharField(max_length=30)

    banner = models.ImageField(upload_to='events/banners/', null=True, blank=True)
    logo = models.ImageField(upload_to='events/logos/', null=True, blank=True)
    promo_video_url = models.URLField(max_length=500, blank=True)

    max_capacity = models.PositiveIntegerField(default=100)
    registration_start = models.DateTimeField(null=True, blank=True)
    registration_end = models.DateTimeField(null=True, blank=True)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    registrations_open = models.BooleanField(default=True)
    takedown_reason = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['organization', 'status']),
            models.Index(fields=['organization', 'event_date']),
        ]

    def generate_unique_slug(self, source_text):
        base = slugify(source_text or self.title) or 'event'
        candidate = base[:240]
        while Event.objects.filter(slug=candidate).exclude(pk=self.pk).exists():
            suffix = uuid.uuid4().hex[:6]
            candidate = f'{base[:230]}-{suffix}'
        return candidate

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self.generate_unique_slug(self.title)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.title} ({self.organization.name})'


class EventImage(models.Model):
    """Additional promotional gallery images for an Event."""

    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='gallery_images',
    )
    image = models.ImageField(upload_to='events/gallery/')
    caption = models.CharField(max_length=255, blank=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', 'id']

    def __str__(self):
        return f'Image #{self.id} for {self.event.title}'


class EventPage(models.Model):
    """Landing page template and visual theme configuration for an Event."""

    class TemplateKey(models.TextChoices):
        MODERN_CONFERENCE = 'modern_conference', 'Modern Conference'
        MINIMAL_PROFESSIONAL = 'minimal_professional', 'Minimal Professional Event'

    event = models.OneToOneField(
        Event,
        on_delete=models.CASCADE,
        related_name='page',
    )
    template_key = models.CharField(
        max_length=40,
        choices=TemplateKey.choices,
        default=TemplateKey.MODERN_CONFERENCE,
    )
    theme_config = models.JSONField(default=dict)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'Page config for {self.event.title} ({self.template_key})'


class PageSection(models.Model):
    """Ordered, toggleable content section on an Event landing page."""

    class SectionType(models.TextChoices):
        HERO = 'hero', 'Hero Section'
        ABOUT = 'about', 'About the Event'
        HIGHLIGHTS = 'highlights', 'Event Highlights'
        SCHEDULE = 'schedule', 'Event Schedule'
        SPEAKERS = 'speakers', 'Speakers / Guests'
        SPONSORS = 'sponsors', 'Sponsors'
        VENUE = 'venue', 'Venue Details'
        FAQ = 'faq', 'FAQs'
        CONTACT = 'contact', 'Contact Information'

    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='sections',
    )
    section_type = models.CharField(max_length=30, choices=SectionType.choices)
    title = models.CharField(max_length=255)
    content = models.JSONField(default=dict)
    display_order = models.PositiveIntegerField(default=0, db_index=True)
    is_visible = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', 'id']
        indexes = [
            models.Index(fields=['event', 'display_order']),
        ]

    def __str__(self):
        return f'{self.event.title} - {self.section_type} ({self.display_order})'


class EventReport(models.Model):
    """Visitor-submitted moderation report for a published event."""

    class ReportStatus(models.TextChoices):
        OPEN = 'open', 'Open'
        REVIEWED = 'reviewed', 'Reviewed'
        DISMISSED = 'dismissed', 'Dismissed'

    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='reports',
    )
    reporter_email = models.EmailField(max_length=254, blank=True)
    reason = models.CharField(max_length=255)
    details = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=ReportStatus.choices, default=ReportStatus.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Report on {self.event.title}: {self.reason}'


