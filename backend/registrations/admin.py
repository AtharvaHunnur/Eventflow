from django.contrib import admin
from .models import RegistrationField


@admin.register(RegistrationField)
class RegistrationFieldAdmin(admin.ModelAdmin):
    list_display = ('event', 'label', 'field_key', 'field_type', 'is_required', 'display_order')
    list_filter = ('field_type', 'is_required', 'is_predefined')
