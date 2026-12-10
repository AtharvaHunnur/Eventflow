"""Serializers and validation for events and event gallery images."""
import re
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import serializers

from config.validators import validate_image_file
from .models import Event, EventImage, EventPage, EventReport, PageSection


class EventPageSerializer(serializers.ModelSerializer):
    """Serializer for landing page template and theme customization."""

    class Meta:
        model = EventPage
        fields = ['id', 'template_key', 'theme_config', 'created_at', 'updated_at']
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_theme_config(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError('Theme configuration must be a JSON object.')
        allowed_fonts = {'Inter', 'Space Grotesk', 'Playfair Display'}
        font = value.get('font_family', 'Inter')
        if font not in allowed_fonts:
            raise serializers.ValidationError('Unsupported font family selected.')
        hex_pattern = re.compile(r'^#[0-9A-Fa-f]{6}$')
        for color_key in ('primary_color', 'accent_color', 'background_color'):
            if color_key in value and value[color_key] and not hex_pattern.match(str(value[color_key])):
                raise serializers.ValidationError(f'{color_key} must be a valid 6-digit hex color.')
        return value


class PageSectionSerializer(serializers.ModelSerializer):
    """Serializer for ordered landing page sections."""

    class Meta:
        model = PageSection
        fields = [
            'id',
            'section_type',
            'title',
            'content',
            'display_order',
            'is_visible',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate_content(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError('Section content must be a JSON object.')
        return value


class EventImageSerializer(serializers.ModelSerializer):
    """Serializer for Event gallery images."""

    class Meta:
        model = EventImage
        fields = ['id', 'image', 'caption', 'display_order', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_image(self, value):
        validate_image_file(value)
        return value


class PublicEventSummarySerializer(serializers.ModelSerializer):
    """Lightweight public card representation for the public event directory."""

    organization_name = serializers.CharField(source='organization.name', read_only=True)
    organization_logo = serializers.ImageField(source='organization.logo', read_only=True)
    registrations_count = serializers.SerializerMethodField()
    seats_remaining = serializers.SerializerMethodField()
    can_register = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            'id',
            'title',
            'slug',
            'description',
            'category',
            'event_date',
            'start_time',
            'end_time',
            'mode',
            'venue_name',
            'banner',
            'logo',
            'organization_name',
            'organization_logo',
            'max_capacity',
            'registrations_open',
            'registrations_count',
            'seats_remaining',
            'can_register',
        ]

    def _get_availability(self, obj):
        if not hasattr(obj, '_cached_availability'):
            from registrations.services import compute_event_availability

            obj._cached_availability = compute_event_availability(obj)
        return obj._cached_availability

    def get_registrations_count(self, obj):
        return self._get_availability(obj)['total_registered']

    def get_seats_remaining(self, obj):
        return self._get_availability(obj)['overall_remaining']

    def get_can_register(self, obj):
        return self._get_availability(obj)['can_register']


class PublicEventSerializer(serializers.ModelSerializer):
    """Public-safe event representation excluding private admin/org details."""

    gallery_images = EventImageSerializer(many=True, read_only=True)
    organization_name = serializers.CharField(source='organization.name', read_only=True)
    organization_logo = serializers.ImageField(source='organization.logo', read_only=True)

    class Meta:
        model = Event
        fields = [
            'id',
            'organization_name',
            'organization_logo',
            'title',
            'slug',
            'description',
            'category',
            'event_date',
            'start_time',
            'end_time',
            'mode',
            'venue_name',
            'venue_address',
            'meeting_link',
            'organizer_name',
            'organizer_email',
            'organizer_phone',
            'banner',
            'logo',
            'promo_video_url',
            'max_capacity',
            'registration_start',
            'registration_end',
            'registrations_open',
            'gallery_images',
        ]


class EventReportSerializer(serializers.ModelSerializer):
    """Serializer for public event abuse reports."""

    class Meta:
        model = EventReport
        fields = ['id', 'reporter_email', 'reason', 'details', 'status', 'created_at']
        read_only_fields = ['id', 'status', 'created_at']

    def validate_reason(self, value):
        cleaned = value.strip()
        if len(cleaned) < 4:
            raise serializers.ValidationError('Please provide a brief reason (at least 4 characters).')
        return cleaned


class EventSerializer(serializers.ModelSerializer):
    """Serializer for creating, updating, and reading organization events."""

    gallery_images = EventImageSerializer(many=True, read_only=True)
    organization_name = serializers.CharField(source='organization.name', read_only=True)
    registrations_count = serializers.SerializerMethodField()

    class Meta:
        model = Event
        fields = [
            'id',
            'organization',
            'organization_name',
            'title',
            'slug',
            'description',
            'category',
            'event_date',
            'start_time',
            'end_time',
            'mode',
            'venue_name',
            'venue_address',
            'meeting_link',
            'organizer_name',
            'organizer_email',
            'organizer_phone',
            'banner',
            'logo',
            'promo_video_url',
            'max_capacity',
            'registration_start',
            'registration_end',
            'status',
            'registrations_open',
            'takedown_reason',
            'registrations_count',
            'gallery_images',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'organization',
            'organization_name',
            'status',
            'takedown_reason',
            'registrations_count',
            'gallery_images',
            'created_at',
            'updated_at',
        ]
        extra_kwargs = {
            'slug': {'required': False, 'allow_blank': True},
        }

    def get_registrations_count(self, obj):
        if hasattr(obj, 'confirmed_registrations_count'):
            return obj.confirmed_registrations_count
        if hasattr(obj, 'registrations'):
            return obj.registrations.filter(status='confirmed').count()
        return 0

    def validate_title(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError('Event title must be at least 3 characters.')
        return cleaned

    def validate_slug(self, value):
        if not value:
            return ''
        cleaned = slugify(value)
        if not cleaned:
            raise serializers.ValidationError('Slug must contain valid URL characters.')
        qs = Event.objects.filter(slug=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError('This event URL slug is already taken.')
        return cleaned

    def validate_organizer_phone(self, value):
        cleaned = value.strip()
        digits = re.sub(r'\D', '', cleaned)
        if len(digits) < 7 or len(digits) > 15:
            raise serializers.ValidationError('Enter a valid contact phone number (7–15 digits).')
        return cleaned

    def validate_max_capacity(self, value):
        if value < 1:
            raise serializers.ValidationError('Maximum capacity must be at least 1.')
        return value

    def validate_banner(self, value):
        if value is not None:
            validate_image_file(value)
        return value

    def validate_logo(self, value):
        if value is not None:
            validate_image_file(value)
        return value

    def validate(self, attrs):
        event_date = attrs.get('event_date', getattr(self.instance, 'event_date', None))
        start_time = attrs.get('start_time', getattr(self.instance, 'start_time', None))
        end_time = attrs.get('end_time', getattr(self.instance, 'end_time', None))
        mode = attrs.get('mode', getattr(self.instance, 'mode', Event.Mode.OFFLINE))
        venue_name = attrs.get('venue_name', getattr(self.instance, 'venue_name', ''))
        venue_address = attrs.get('venue_address', getattr(self.instance, 'venue_address', ''))
        meeting_link = attrs.get('meeting_link', getattr(self.instance, 'meeting_link', ''))
        reg_start = attrs.get('registration_start', getattr(self.instance, 'registration_start', None))
        reg_end = attrs.get('registration_end', getattr(self.instance, 'registration_end', None))

        # Prevent creating brand-new events in the past
        if self.instance is None and event_date and event_date < timezone.localdate():
            raise serializers.ValidationError({'event_date': 'Event date cannot be in the past.'})

        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError({'end_time': 'End time must be after start time.'})

        if reg_start and reg_end and reg_end <= reg_start:
            raise serializers.ValidationError(
                {'registration_end': 'Registration end date/time must be after start date/time.'}
            )

        if mode in (Event.Mode.OFFLINE, Event.Mode.HYBRID) and not (
            (venue_name or '').strip() or (venue_address or '').strip()
        ):
            raise serializers.ValidationError(
                {'venue_name': 'Venue name or address is required for offline and hybrid events.'}
            )

        if mode in (Event.Mode.ONLINE, Event.Mode.HYBRID) and not (meeting_link or '').strip():
            raise serializers.ValidationError(
                {'meeting_link': 'Meeting link is required for online and hybrid events.'}
            )

        return attrs

