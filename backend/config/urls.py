"""Root URL configuration for EventFlow API."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.db import connection
from django.urls import path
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
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
