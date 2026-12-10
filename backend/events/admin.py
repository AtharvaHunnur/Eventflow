from django.contrib import admin
from .models import Event, EventImage


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ('title', 'organization', 'event_date', 'status', 'registrations_open', 'max_capacity')
    list_filter = ('status', 'mode', 'category', 'event_date')
    search_fields = ('title', 'slug', 'organization__name')


@admin.register(EventImage)
class EventImageAdmin(admin.ModelAdmin):
    list_display = ('event', 'caption', 'display_order', 'created_at')

