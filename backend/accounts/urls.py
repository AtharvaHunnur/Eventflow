from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    AdminLoginView,
    CurrentUserView,
    LogoutView,
    OrganizationLoginView,
    OrganizationSignupView,
)

urlpatterns = [
    path('signup/', OrganizationSignupView.as_view(), name='auth-signup'),
    path('login/', OrganizationLoginView.as_view(), name='auth-login'),
    path('admin-login/', AdminLoginView.as_view(), name='auth-admin-login'),
    path('refresh/', TokenRefreshView.as_view(), name='auth-refresh'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
    path('me/', CurrentUserView.as_view(), name='auth-me'),
]

