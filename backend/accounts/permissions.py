"""Role-based and tenant-isolation DRF permission classes."""
from rest_framework.permissions import BasePermission


class IsOrganizationUser(BasePermission):
    """Allow access only to active users belonging to an active organization."""

    message = 'Active organization account required.'

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated or not user.is_active:
            return False
        if user.role != 'organization':
            return False
        org = getattr(user, 'organization', None)
        if org is None or not org.is_active:
            self.message = 'Your organization account is currently deactivated.'
            return False
        return True


class IsOrganizationOwner(BasePermission):
    """Ensure the requested resource belongs strictly to the requesting organization."""

    message = 'You do not have permission to access this organization resource.'

    def has_object_permission(self, request, view, obj):
        org = getattr(request.user, 'organization', None)
        if org is None:
            return False
        if hasattr(obj, 'organization_id'):
            return obj.organization_id == org.id
        if hasattr(obj, 'event') and hasattr(obj.event, 'organization_id'):
            return obj.event.organization_id == org.id
        if hasattr(obj, 'owner_id'):
            return obj.owner_id == request.user.id
        return False


class IsPlatformAdmin(BasePermission):
    """Allow access only to active platform administrators."""

    message = 'Platform administrator privileges required.'

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and user.is_active
            and user.role == 'admin'
            and user.is_staff
        )

