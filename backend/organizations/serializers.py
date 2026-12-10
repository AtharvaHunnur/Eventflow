"""Serializers for organizations."""
import re
from rest_framework import serializers
from config.validators import validate_image_file
from .models import Organization


class OrganizationSerializer(serializers.ModelSerializer):
    """Public/private representation of an organization profile."""

    class Meta:
        model = Organization
        fields = [
            'id',
            'name',
            'slug',
            'email',
            'phone',
            'logo',
            'description',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'slug', 'email', 'is_active', 'created_at', 'updated_at']


class OrganizationProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating organization profile details."""

    class Meta:
        model = Organization
        fields = ['name', 'phone', 'logo', 'description']

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Organization name must be at least 2 characters.')
        return cleaned

    def validate_phone(self, value):
        cleaned = value.strip()
        digits = re.sub(r'\D', '', cleaned)
        if len(digits) < 7 or len(digits) > 15:
            raise serializers.ValidationError('Enter a valid phone number (7–15 digits).')
        return cleaned

    def validate_logo(self, value):
        if value is not None:
            validate_image_file(value)
        return value

