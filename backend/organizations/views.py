"""Views for organization profile management."""
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsOrganizationUser
from .serializers import OrganizationProfileUpdateSerializer, OrganizationSerializer


class OrganizationProfileView(APIView):
    """Retrieve or update the authenticated organization's own profile."""

    permission_classes = [IsOrganizationUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        serializer = OrganizationSerializer(
            request.user.organization,
            context={'request': request},
        )
        return Response(serializer.data)

    def patch(self, request):
        org = request.user.organization
        serializer = OrganizationProfileUpdateSerializer(
            org,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            OrganizationSerializer(org, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

