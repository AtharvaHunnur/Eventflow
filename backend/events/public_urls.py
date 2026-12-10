from django.urls import path
from .views import PublicEventDetailView, PublicEventListView, PublicEventReportView

urlpatterns = [
    path('events/', PublicEventListView.as_view(), name='public-event-list'),
    path('events/<slug:slug>/', PublicEventDetailView.as_view(), name='public-event-detail'),
    path('events/<slug:slug>/report/', PublicEventReportView.as_view(), name='public-event-report'),
]
