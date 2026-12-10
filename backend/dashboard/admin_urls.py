from django.urls import path
from .admin_views import (
    AdminEventDetailView,
    AdminEventListView,
    AdminOrganizationDetailView,
    AdminOrganizationListView,
    AdminOverviewView,
    AdminReportListView,
)

urlpatterns = [
    path('overview/', AdminOverviewView.as_view(), name='admin-overview'),
    path('organizations/', AdminOrganizationListView.as_view(), name='admin-organizations'),
    path('organizations/<int:pk>/', AdminOrganizationDetailView.as_view(), name='admin-organization-detail'),
    path('events/', AdminEventListView.as_view(), name='admin-events'),
    path('events/<int:pk>/', AdminEventDetailView.as_view(), name='admin-event-detail'),
    path('reports/', AdminReportListView.as_view(), name='admin-reports'),
]

