"""Idempotent management command to seed demo organization, admin, event, and registrations."""
from datetime import time, timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from events.models import Event, PageSection
from events.services import ensure_default_event_page
from organizations.models import Organization
from registrations.models import Registration, RegistrationField, TicketCategory
from registrations.services import (
    PREDEFINED_FIELD_CATALOG,
    ensure_default_registration_fields,
    generate_registration_code,
)


class Command(BaseCommand):
    help = 'Seed demonstration accounts, published event, dynamic form, tickets, and sample registrations.'

    @transaction.atomic
    def handle(self, *args, **options):
        admin_user, admin_created = User.objects.get_or_create(
            email='admin@eventflow.org',
            defaults={
                'full_name': 'Platform Administrator',
                'role': User.Role.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'is_active': True,
            },
        )
        if admin_created:
            admin_user.set_password('AdminPass#2027')
            admin_user.save()

        org_user, org_created = User.objects.get_or_create(
            email='demo@technova.org',
            defaults={
                'full_name': 'TechNova Society',
                'role': User.Role.ORGANIZATION,
                'is_active': True,
            },
        )
        if org_created:
            org_user.set_password('DemoOrg#2027')
            org_user.save()

        org, _ = Organization.objects.get_or_create(
            owner=org_user,
            defaults={
                'name': 'TechNova Society',
                'email': 'demo@technova.org',
                'phone': '+91 9876543210',
                'description': 'University technology collective hosting hackathons, conferences, and developer workshops.',
                'is_active': True,
            },
        )

        event, ev_created = Event.objects.get_or_create(
            slug='techfest-2027',
            defaults={
                'organization': org,
                'title': 'TechFest Innovation Summit 2027',
                'description': (
                    'A full-day flagship engineering conference featuring keynotes on AI systems, '
                    'cloud architecture, live product demos, and hands-on developer workshops.'
                ),
                'category': Event.Category.CONFERENCE,
                'event_date': timezone.localdate() + timedelta(days=30),
                'start_time': time(9, 30),
                'end_time': time(17, 30),
                'mode': Event.Mode.HYBRID,
                'venue_name': 'Grand Innovation Auditorium',
                'venue_address': '42 University Tech Park, Bengaluru',
                'meeting_link': 'https://stream.technova.example.com/techfest-2027',
                'organizer_name': 'Ananya Rao',
                'organizer_email': 'demo@technova.org',
                'organizer_phone': '+91 9876543210',
                'max_capacity': 200,
                'status': Event.Status.PUBLISHED,
                'registrations_open': True,
            },
        )

        ensure_default_event_page(event)
        if ev_created:
            speakers_sec = event.sections.filter(section_type=PageSection.SectionType.SPEAKERS).first()
            if speakers_sec:
                speakers_sec.content = {
                    'items': [
                        {
                            'name': 'Dr. Vikram Sethi',
                            'designation': 'Principal AI Architect',
                            'biography': 'Leads distributed inference research and open-source ML tooling.',
                            'profile_image': '',
                        },
                        {
                            'name': 'Meera Krishnan',
                            'designation': 'VP of Platform Engineering',
                            'biography': 'Builds resilient multi-region cloud platforms at scale.',
                            'profile_image': '',
                        },
                    ]
                }
                speakers_sec.save(update_fields=['content', 'updated_at'])

        ensure_default_registration_fields(event)
        college_preset = next(
            p for p in PREDEFINED_FIELD_CATALOG if p['field_key'] == 'college_university'
        )
        RegistrationField.objects.get_or_create(
            event=event,
            field_key='college_university',
            defaults={**college_preset, 'display_order': 3},
        )

        general, _ = TicketCategory.objects.get_or_create(
            event=event,
            name='General Pass',
            defaults={
                'description': 'Full access to all keynote sessions and expo booths.',
                'total_quantity': 120,
                'is_available': True,
                'display_order': 0,
            },
        )
        student, _ = TicketCategory.objects.get_or_create(
            event=event,
            name='Student Pass',
            defaults={
                'description': 'Complimentary student admission with workshop access.',
                'total_quantity': 60,
                'is_available': True,
                'display_order': 1,
            },
        )
        TicketCategory.objects.get_or_create(
            event=event,
            name='VIP Pass',
            defaults={
                'description': 'Reserved front-row seating and speaker lounge access.',
                'total_quantity': 20,
                'is_available': True,
                'display_order': 2,
            },
        )

        if not event.registrations.exists():
            sample_regs = [
                ('Riya Sharma', 'riya@example.com', '+91 9810011223', student, 'IIT Bombay'),
                ('Kabir Malhotra', 'kabir@example.com', '+91 9820033445', general, 'RV College'),
            ]
            for name, email, phone, ticket, college in sample_regs:
                Registration.objects.create(
                    registration_id=generate_registration_code(),
                    event=event,
                    ticket_category=ticket,
                    participant_name=name,
                    participant_email=email,
                    participant_phone=phone,
                    answers={
                        'full_name': name,
                        'email': email,
                        'phone': phone,
                        'college_university': college,
                    },
                    status=Registration.Status.CONFIRMED,
                    confirmation_email_sent=True,
                )
                ticket.sold_count += 1
                ticket.save(update_fields=['sold_count', 'updated_at'])

        self.stdout.write(self.style.SUCCESS('Demo data seeded successfully!'))
        self.stdout.write('Organization Login: demo@technova.org / DemoOrg#2027')
        self.stdout.write('Admin Login:        admin@eventflow.org / AdminPass#2027')
        self.stdout.write('Public Event URL:   /event/techfest-2027')
