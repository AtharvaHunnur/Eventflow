from django.urls import path
from .views import (
    RegistrationFieldCatalogView,
    RegistrationFieldDetailView,
    RegistrationFieldListCreateView,
    RegistrationFieldReorderView,
)

urlpatterns = [
    path('events/<int:pk>/fields/', RegistrationFieldListCreateView.as_view(), name='event-fields'),
    path(
        'events/<int:pk>/fields/catalog/',
        RegistrationFieldCatalogView.as_view(),
        name='event-fields-catalog',
    ),
    path(
        'events/<int:pk>/fields/reorder/',
        RegistrationFieldReorderView.as_view(),
        name='event-fields-reorder',
    ),
    path(
        'events/<int:pk>/fields/<int:field_id>/',
        RegistrationFieldDetailView.as_view(),
        name='event-field-detail',
    ),
]
