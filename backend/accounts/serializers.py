"""Serializers for user and organization authentication."""
import re
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

from config.validators import validate_image_file
from organizations.models import Organization
from organizations.serializers import OrganizationSerializer
from .models import User


def build_token_pair(user):
    """Issue SimpleJWT refresh and access token strings for a user."""
    refresh = RefreshToken.for_user(user)
    refresh['role'] = user.role
    refresh['email'] = user.email
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


class UserSerializer(serializers.ModelSerializer):
    """Safe user representation without password or internal flags."""

    class Meta:
        model = User
        fields = ['id', 'email', 'full_name', 'role', 'is_active', 'created_at']
        read_only_fields = fields


class OrganizationSignupSerializer(serializers.Serializer):
    """Register a new organization account and its owner user atomically."""

    organization_name = serializers.CharField(max_length=200)
    email = serializers.EmailField(max_length=254)
    phone = serializers.CharField(max_length=30)
    password = serializers.CharField(write_only=True, min_length=8)
    logo = serializers.ImageField(required=False, allow_null=True)
    description = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_organization_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Organization name must be at least 2 characters.')
        return cleaned

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists() or Organization.objects.filter(
            email__iexact=normalized
        ).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate_phone(self, value):
        cleaned = value.strip()
        digits = re.sub(r'\D', '', cleaned)
        if len(digits) < 7 or len(digits) > 15:
            raise serializers.ValidationError('Enter a valid phone number (7–15 digits).')
        return cleaned

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_logo(self, value):
        if value is not None:
            validate_image_file(value)
        return value

    @transaction.atomic
    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            full_name=validated_data['organization_name'],
            role=User.Role.ORGANIZATION,
        )
        organization = Organization.objects.create(
            owner=user,
            name=validated_data['organization_name'],
            email=validated_data['email'],
            phone=validated_data['phone'],
            logo=validated_data.get('logo'),
            description=validated_data.get('description', '').strip(),
        )
        return {'user': user, 'organization': organization}


class LoginSerializer(serializers.Serializer):
    """Authenticate an organization user or platform administrator and verify status."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get('email', '').strip().lower()
        password = attrs.get('password', '')
        user = authenticate(request=self.context.get('request'), username=email, password=password)
        if not user:
            raise serializers.ValidationError({'detail': 'Invalid email or password.'})
        if not user.is_active:
            raise serializers.ValidationError({'detail': 'This user account has been deactivated.'})

        if user.role == User.Role.ADMIN:
            if not user.is_staff:
                raise serializers.ValidationError({'detail': 'Administrator privileges required.'})
            attrs['user'] = user
            attrs['organization'] = None
            return attrs

        org = getattr(user, 'organization', None)
        if org is None:
            raise serializers.ValidationError({'detail': 'Organization profile is missing for this account.'})
        if not org.is_active:
            raise serializers.ValidationError(
                {'detail': 'Your organization has been deactivated by a platform administrator.'}
            )
        attrs['user'] = user
        attrs['organization'] = org
        return attrs


class AdminLoginSerializer(serializers.Serializer):
    """Authenticate a platform administrator exclusively."""

    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get('email', '').strip().lower()
        password = attrs.get('password', '')
        user = authenticate(request=self.context.get('request'), username=email, password=password)
        if not user:
            raise serializers.ValidationError({'detail': 'Invalid administrator credentials.'})
        if not user.is_active or user.role != User.Role.ADMIN or not user.is_staff:
            raise serializers.ValidationError({'detail': 'Administrator access is required.'})
        attrs['user'] = user
        return attrs


class LogoutSerializer(serializers.Serializer):
    """Blacklist a refresh token on logout."""

    refresh = serializers.CharField()

    def validate_refresh(self, value):
        try:
            RefreshToken(value)
        except Exception as exc:
            raise serializers.ValidationError('Invalid or expired refresh token.') from exc
        return value

    def save(self, **kwargs):
        token = RefreshToken(self.validated_data['refresh'])
        token.blacklist()

