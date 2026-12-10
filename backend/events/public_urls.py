from django.urls import path
from .views import PublicEventDetailView, PublicEventReportView

urlpatterns = [
    path('events/<slug:slug>/', PublicEventDetailView.as_view(), name='public-event-detail'),
    path('events/<slug:slug>/report/', PublicEventReportView.as_view(), name='public-event-report'),
]

