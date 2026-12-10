"""Authentication views for organizations and platform admins."""
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from organizations.serializers import OrganizationSerializer
from .serializers import (
    AdminLoginSerializer,
    LoginSerializer,
    LogoutSerializer,
    OrganizationSignupSerializer,
    UserSerializer,
    build_token_pair,
)


class OrganizationSignupView(APIView):
    """POST /api/auth/signup/ — Register a new organization."""

    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = OrganizationSignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = serializer.save()
        user = result['user']
        organization = result['organization']
        return Response(
            {
                'user': UserSerializer(user).data,
                'organization': OrganizationSerializer(organization, context={'request': request}).data,
                'tokens': build_token_pair(user),
            },
            status=status.HTTP_201_CREATED,
        )


class OrganizationLoginView(APIView):
    """POST /api/auth/login/ — Unified login returning role & optional organization."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        organization = serializer.validated_data['organization']
        return Response(
            {
                'user': UserSerializer(user).data,
                'organization': (
                    OrganizationSerializer(organization, context={'request': request}).data
                    if organization
                    else None
                ),
                'tokens': build_token_pair(user),
            },
            status=status.HTTP_200_OK,
        )


class AdminLoginView(APIView):
    """POST /api/auth/admin-login/ — Authenticate a platform administrator."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = AdminLoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        return Response(
            {
                'user': UserSerializer(user).data,
                'organization': None,
                'tokens': build_token_pair(user),
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    """POST /api/auth/logout/ — Blacklist refresh token."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'detail': 'Logged out successfully.'}, status=status.HTTP_200_OK)


class CurrentUserView(APIView):
    """GET /api/auth/me/ — Return current authenticated user and organization."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        org = getattr(user, 'organization', None) if user.role == 'organization' else None
        if user.role == 'organization' and (org is None or not org.is_active):
            return Response(
                {'detail': 'Your organization account is deactivated.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return Response(
            {
                'user': UserSerializer(user).data,
                'organization': (
                    OrganizationSerializer(org, context={'request': request}).data if org else None
                ),
            }
        )

