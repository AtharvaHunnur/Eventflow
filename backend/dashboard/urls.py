from django.urls import path
from .views import OrganizationDashboardView

urlpatterns = [
    path('', OrganizationDashboardView.as_view(), name='organization-dashboard'),
]

