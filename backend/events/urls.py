from django.urls import path
from .views import (
    EventDetailView,
    EventGalleryDetailView,
    EventGalleryView,
    EventListCreateView,
    EventStatusActionView,
)

urlpatterns = [
    path('', EventListCreateView.as_view(), name='event-list-create'),
    path('<int:pk>/', EventDetailView.as_view(), name='event-detail'),
    path('<int:pk>/publish/', EventStatusActionView.as_view(action='publish'), name='event-publish'),
    path('<int:pk>/unpublish/', EventStatusActionView.as_view(action='unpublish'), name='event-unpublish'),
    path(
        '<int:pk>/close-registrations/',
        EventStatusActionView.as_view(action='close_registrations'),
        name='event-close-registrations',
    ),
    path(
        '<int:pk>/reopen-registrations/',
        EventStatusActionView.as_view(action='reopen_registrations'),
        name='event-reopen-registrations',
    ),
    path('<int:pk>/cancel/', EventStatusActionView.as_view(action='cancel'), name='event-cancel'),
    path('<int:pk>/gallery/', EventGalleryView.as_view(), name='event-gallery'),
    path('<int:pk>/gallery/<int:image_id>/', EventGalleryDetailView.as_view(), name='event-gallery-detail'),
]

