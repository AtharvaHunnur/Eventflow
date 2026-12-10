"""Serializers for dynamic registration form fields."""
import re
import uuid
from django.utils.text import slugify
from rest_framework import serializers

from .models import RegistrationField, TicketCategory


class TicketCategorySerializer(serializers.ModelSerializer):
    """Serializer for TicketCategory management and public seat display."""

    remaining_seats = serializers.IntegerField(read_only=True)

    class Meta:
        model = TicketCategory
        fields = [
            'id',
            'name',
            'description',
            'total_quantity',
            'sold_count',
            'remaining_seats',
            'is_available',
            'display_order',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'sold_count', 'remaining_seats', 'created_at', 'updated_at']

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Ticket category name cannot be empty.')
        event = self.context.get('event')
        if event is not None:
            qs = TicketCategory.objects.filter(event=event, name__iexact=cleaned)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError('A ticket category with this name already exists.')
        return cleaned

    def validate_total_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError('Total quantity must be at least 1.')
        if self.instance and value < self.instance.sold_count:
            raise serializers.ValidationError(
                f'Quantity cannot be lower than already issued tickets ({self.instance.sold_count}).'
            )
        return value


class RegistrationFieldSerializer(serializers.ModelSerializer):
    """Serializer for creating, updating, and reading RegistrationField definitions."""

    class Meta:
        model = RegistrationField
        fields = [
            'id',
            'field_key',
            'label',
            'field_type',
            'placeholder',
            'help_text',
            'is_required',
            'is_predefined',
            'options',
            'validation_rules',
            'display_order',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {
            'field_key': {'required': False, 'allow_blank': True},
        }

    def validate_label(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError('Field label cannot be empty.')
        return cleaned

    def validate_options(self, value):
        if not isinstance(value, list):
            raise serializers.ValidationError('Options must be a list of strings.')
        return [str(item).strip() for item in value if str(item).strip()]

    def validate_validation_rules(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError('Validation rules must be a JSON object.')
        regex = value.get('regex')
        if regex:
            try:
                re.compile(regex)
            except re.error as exc:
                raise serializers.ValidationError(f'Invalid regex pattern: {exc}') from exc
        min_len = value.get('min_length')
        max_len = value.get('max_length')
        if min_len is not None and max_len is not None and int(min_len) > int(max_len):
            raise serializers.ValidationError('Minimum length cannot exceed maximum length.')
        min_val = value.get('min_value')
        max_val = value.get('max_value')
        if min_val is not None and max_val is not None and float(min_val) > float(max_val):
            raise serializers.ValidationError('Minimum value cannot exceed maximum value.')
        return value

    def validate(self, attrs):
        ftype = attrs.get('field_type', getattr(self.instance, 'field_type', None))
        options = attrs.get('options', getattr(self.instance, 'options', []))

        if ftype in (
            RegistrationField.FieldType.DROPDOWN,
            RegistrationField.FieldType.RADIO,
        ) and len(options) == 0:
            raise serializers.ValidationError(
                {'options': f'At least one option is required for {ftype} fields.'}
            )

        event = self.context.get('event')
        if self.instance is None and event is not None:
            raw_key = attrs.get('field_key', '').strip()
            base_key = slugify(raw_key or attrs['label']).replace('-', '_')[:75] or 'field'
            candidate = base_key
            while RegistrationField.objects.filter(event=event, field_key=candidate).exists():
                candidate = f'{base_key[:65]}_{uuid.uuid4().hex[:6]}'
            attrs['field_key'] = candidate

        return attrs
