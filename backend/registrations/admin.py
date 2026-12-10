from django.contrib import admin
from .models import Registration, RegistrationField, RegistrationFile, TicketCategory


@admin.register(RegistrationField)
class RegistrationFieldAdmin(admin.ModelAdmin):
    list_display = ('event', 'label', 'field_key', 'field_type', 'is_required', 'display_order')
    list_filter = ('field_type', 'is_required', 'is_predefined')


@admin.register(TicketCategory)
class TicketCategoryAdmin(admin.ModelAdmin):
    list_display = ('event', 'name', 'total_quantity', 'sold_count', 'is_available')
    list_filter = ('is_available',)


@admin.register(Registration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display = ('registration_id', 'event', 'participant_name', 'participant_email', 'ticket_category', 'status', 'created_at')
    list_filter = ('status', 'confirmation_email_sent', 'created_at')
    search_fields = ('registration_id', 'participant_name', 'participant_email')


@admin.register(RegistrationFile)
class RegistrationFileAdmin(admin.ModelAdmin):
    list_display = ('registration', 'field_key', 'original_filename', 'file_size')
