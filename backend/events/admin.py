from django.contrib import admin
from .models import Event, EventImage, EventPage, PageSection


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ('title', 'organization', 'event_date', 'status', 'registrations_open', 'max_capacity')
    list_filter = ('status', 'mode', 'category', 'event_date')
    search_fields = ('title', 'slug', 'organization__name')


@admin.register(EventImage)
class EventImageAdmin(admin.ModelAdmin):
    list_display = ('event', 'caption', 'display_order', 'created_at')


@admin.register(EventPage)
class EventPageAdmin(admin.ModelAdmin):
    list_display = ('event', 'template_key', 'updated_at')


@admin.register(PageSection)
class PageSectionAdmin(admin.ModelAdmin):
    list_display = ('event', 'section_type', 'title', 'display_order', 'is_visible')
    list_filter = ('section_type', 'is_visible')

