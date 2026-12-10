"""Root URL configuration for EventFlow API."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.db import connection
from django.urls import include, path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    """Verify API availability and database connectivity."""
    with connection.cursor() as cursor:
        cursor.execute('SELECT 1')
        cursor.fetchone()
    return Response({
        'status': 'ok',
        'service': 'EventFlow API',
        'database': 'connected',
    })


urlpatterns = [
    path('django-admin/', admin.site.urls),
    path('api/health/', health_check, name='api-health'),
    path('api/auth/', include('accounts.urls')),
    path('api/organization/', include('organizations.urls')),
    path('api/events/', include('events.urls')),
    path('api/dashboard/', include('dashboard.urls')),
    path('api/admin/', include('dashboard.admin_urls')),
    path('api/public/', include('events.public_urls')),
    path('api/', include('registrations.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

