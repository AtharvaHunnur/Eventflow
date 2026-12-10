"""Registration form field models."""
from django.db import models
from events.models import Event


class RegistrationField(models.Model):
    """Configurable dynamic form field belonging to an Event."""

    class FieldType(models.TextChoices):
        SHORT_TEXT = 'short_text', 'Short Text'
        LONG_TEXT = 'long_text', 'Long Text'
        EMAIL = 'email', 'Email'
        PHONE = 'phone', 'Phone'
        NUMBER = 'number', 'Number'
        DROPDOWN = 'dropdown', 'Dropdown'
        RADIO = 'radio', 'Radio'
        CHECKBOX = 'checkbox', 'Checkbox'
        DATE = 'date', 'Date'
        FILE = 'file', 'File Upload'

    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='registration_fields',
    )
    field_key = models.CharField(max_length=100)
    label = models.CharField(max_length=200)
    field_type = models.CharField(max_length=20, choices=FieldType.choices)
    placeholder = models.CharField(max_length=255, blank=True)
    help_text = models.CharField(max_length=255, blank=True)
    is_required = models.BooleanField(default=False)
    is_predefined = models.BooleanField(default=False)
    options = models.JSONField(default=list)
    validation_rules = models.JSONField(default=dict)
    display_order = models.PositiveIntegerField(default=0, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', 'id']
        constraints = [
            models.UniqueConstraint(
                fields=['event', 'field_key'],
                name='unique_field_key_per_event',
            )
        ]

    def __str__(self):
        return f'{self.event.title}: {self.label} ({self.field_type})'


class TicketCategory(models.Model):
    """Free ticket tiers configured per Event."""

    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='ticket_categories',
    )
    name = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    total_quantity = models.PositiveIntegerField()
    sold_count = models.PositiveIntegerField(default=0)
    is_available = models.BooleanField(default=True)
    display_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', 'id']
        constraints = [
            models.UniqueConstraint(
                fields=['event', 'name'],
                name='unique_ticket_name_per_event',
            )
        ]

    @property
    def remaining_seats(self):
        return max(0, self.total_quantity - self.sold_count)

    def __str__(self):
        return f'{self.event.title} - {self.name} ({self.remaining_seats}/{self.total_quantity})'
