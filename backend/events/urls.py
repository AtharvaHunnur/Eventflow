from django.urls import path
from dashboard.views import EventAnalyticsView
from .views import (
    BuilderImageUploadView,
    EventDetailView,
    EventGalleryDetailView,
    EventGalleryView,
    EventListCreateView,
    EventPageView,
    EventStatusActionView,
    PageSectionDetailView,
    PageSectionListCreateView,
    PageSectionReorderView,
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
    path('<int:pk>/page/', EventPageView.as_view(), name='event-page'),
    path('<int:pk>/sections/', PageSectionListCreateView.as_view(), name='event-sections'),
    path('<int:pk>/sections/reorder/', PageSectionReorderView.as_view(), name='event-sections-reorder'),
    path('<int:pk>/sections/<int:section_id>/', PageSectionDetailView.as_view(), name='event-section-detail'),
    path('<int:pk>/builder-upload/', BuilderImageUploadView.as_view(), name='event-builder-upload'),
    path('<int:pk>/stats/', EventAnalyticsView.as_view(), name='event-stats'),
]

