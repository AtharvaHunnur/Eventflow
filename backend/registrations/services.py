"""Business logic for registration fields and dynamic answer validation."""
import datetime
import io
import logging
import re
import uuid
import qrcode
from PIL import Image, ImageDraw, ImageFont
from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db import transaction
from django.utils import timezone

from config.validators import validate_document_file
from .models import Registration, RegistrationField, TicketCategory

logger = logging.getLogger(__name__)

PREDEFINED_FIELD_CATALOG = [
    {
        'field_key': 'full_name',
        'label': 'Full Name',
        'field_type': RegistrationField.FieldType.SHORT_TEXT,
        'placeholder': 'Enter your full name',
        'is_required': True,
        'is_predefined': True,
        'options': [],
        'validation_rules': {'min_length': 2, 'max_length': 150},
    },
    {
        'field_key': 'email',
        'label': 'Email Address',
        'field_type': RegistrationField.FieldType.EMAIL,
        'placeholder': 'you@example.com',
        'is_required': True,
        'is_predefined': True,
        'options': [],
        'validation_rules': {},
    },
    {
        'field_key': 'phone',
        'label': 'Phone Number',
        'field_type': RegistrationField.FieldType.PHONE,
        'placeholder': '+91 9876543210',
        'is_required': True,
        'is_predefined': True,
        'options': [],
        'validation_rules': {},
    },
    {
        'field_key': 'college_university',
        'label': 'College / University',
        'field_type': RegistrationField.FieldType.SHORT_TEXT,
        'placeholder': 'Institution name',
        'is_required': False,
        'is_predefined': True,
        'options': [],
        'validation_rules': {},
    },
    {
        'field_key': 'course_branch',
        'label': 'Course / Branch',
        'field_type': RegistrationField.FieldType.SHORT_TEXT,
        'placeholder': 'e.g. B.Tech Computer Science',
        'is_required': False,
        'is_predefined': True,
        'options': [],
        'validation_rules': {},
    },
    {
        'field_key': 'year_of_study',
        'label': 'Year of Study',
        'field_type': RegistrationField.FieldType.DROPDOWN,
        'placeholder': '',
        'is_required': False,
        'is_predefined': True,
        'options': ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Other'],
        'validation_rules': {},
    },
    {
        'field_key': 'company',
        'label': 'Company / Organization',
        'field_type': RegistrationField.FieldType.SHORT_TEXT,
        'placeholder': 'Company name',
        'is_required': False,
        'is_predefined': True,
        'options': [],
        'validation_rules': {},
    },
    {
        'field_key': 'designation',
        'label': 'Designation / Role',
        'field_type': RegistrationField.FieldType.SHORT_TEXT,
        'placeholder': 'e.g. Software Engineer',
        'is_required': False,
        'is_predefined': True,
        'options': [],
        'validation_rules': {},
    },
    {
        'field_key': 'age',
        'label': 'Age',
        'field_type': RegistrationField.FieldType.NUMBER,
        'placeholder': 'e.g. 21',
        'is_required': False,
        'is_predefined': True,
        'options': [],
        'validation_rules': {'min_value': 5, 'max_value': 120},
    },
    {
        'field_key': 'gender',
        'label': 'Gender',
        'field_type': RegistrationField.FieldType.RADIO,
        'placeholder': '',
        'is_required': False,
        'is_predefined': True,
        'options': ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
        'validation_rules': {},
    },
    {
        'field_key': 'address',
        'label': 'Address',
        'field_type': RegistrationField.FieldType.LONG_TEXT,
        'placeholder': 'Street, City, State, Postal Code',
        'is_required': False,
        'is_predefined': True,
        'options': [],
        'validation_rules': {},
    },
]


@transaction.atomic
def ensure_default_registration_fields(event):
    """Initialize starter Full Name, Email, and Phone fields if none exist."""
    if event.registration_fields.exists():
        return
    starter_keys = ('full_name', 'email', 'phone')
    starter_defs = [item for item in PREDEFINED_FIELD_CATALOG if item['field_key'] in starter_keys]
    for idx, item in enumerate(starter_defs):
        RegistrationField.objects.create(
            event=event,
            display_order=idx,
            **item,
        )


@transaction.atomic
def ensure_default_ticket_category(event):
    """Initialize a default General Pass ticket category if none exist."""
    if not event.ticket_categories.exists():
        TicketCategory.objects.create(
            event=event,
            name='General Pass',
            description='Complimentary general admission ticket.',
            total_quantity=event.max_capacity,
            is_available=True,
            display_order=0,
        )


def compute_event_availability(event):
    """Evaluate registration eligibility and remaining capacity for an Event."""
    now = timezone.now()
    tickets = list(event.ticket_categories.all())
    total_registered = sum(t.sold_count for t in tickets)
    if hasattr(event, 'registrations'):
        total_registered = max(
            total_registered,
            event.registrations.filter(status='confirmed').count(),
        )
    overall_remaining = max(0, event.max_capacity - total_registered)

    if event.status != 'published' or not event.organization.is_active:
        return {
            'can_register': False,
            'reason': 'This event is not currently published.',
            'overall_remaining': overall_remaining,
            'total_registered': total_registered,
        }

    if not event.registrations_open:
        return {
            'can_register': False,
            'reason': 'Registrations have been closed by the organizer.',
            'overall_remaining': overall_remaining,
            'total_registered': total_registered,
        }

    if event.registration_start and now < event.registration_start:
        return {
            'can_register': False,
            'reason': 'Registrations have not opened yet.',
            'overall_remaining': overall_remaining,
            'total_registered': total_registered,
        }

    if event.registration_end and now > event.registration_end:
        return {
            'can_register': False,
            'reason': 'Registration deadline has passed.',
            'overall_remaining': overall_remaining,
            'total_registered': total_registered,
        }

    if overall_remaining <= 0:
        return {
            'can_register': False,
            'reason': 'This event has reached maximum capacity.',
            'overall_remaining': 0,
            'total_registered': total_registered,
        }

    any_ticket_open = any(t.is_available and t.remaining_seats > 0 for t in tickets)
    if not any_ticket_open:
        return {
            'can_register': False,
            'reason': 'All ticket categories are currently sold out or unavailable.',
            'overall_remaining': overall_remaining,
            'total_registered': total_registered,
        }

    return {
        'can_register': True,
        'reason': '',
        'overall_remaining': overall_remaining,
        'total_registered': total_registered,
    }


def generate_registration_code():
    """Generate a unique human-readable registration identifier."""
    year = timezone.localdate().year
    for _ in range(10):
        candidate = f'EVT-{year}-{uuid.uuid4().hex[:6].upper()}'
        if not Registration.objects.filter(registration_id=candidate).exists():
            return candidate
    return f'EVT-{year}-{uuid.uuid4().hex[:10].upper()}'


def extract_participant_identity(fields, cleaned_answers):
    """Extract canonical participant name, email, and phone from dynamic form answers."""
    name = (cleaned_answers.get('full_name') or cleaned_answers.get('name') or '').strip()
    email = (cleaned_answers.get('email') or '').strip().lower()
    phone = str(cleaned_answers.get('phone') or '').strip()

    for field in fields:
        val = cleaned_answers.get(field.field_key)
        if not val:
            continue
        if not email and field.field_type == RegistrationField.FieldType.EMAIL:
            email = str(val).strip().lower()
        elif not phone and field.field_type == RegistrationField.FieldType.PHONE:
            phone = str(val).strip()
        elif not name and field.field_type == RegistrationField.FieldType.SHORT_TEXT:
            name = str(val).strip()

    if not name:
        name = email.split('@')[0] if email else 'Participant'
    return name[:200], email[:254], phone[:40]


def send_registration_confirmation_email(registration):
    """Send confirmation email safely without failing completed registrations."""
    event = registration.event
    verify_url = f'{settings.FRONTEND_BASE_URL}/verify/{registration.verification_token}'
    confirmation_url = (
        f'{settings.FRONTEND_BASE_URL}/event/{event.slug}/confirmation/{registration.verification_token}'
    )
    location_line = (
        event.venue_name
        if event.mode in ('offline', 'hybrid') and event.venue_name
        else (event.meeting_link or 'Online Event')
    )
    subject = f'Registration Confirmed: {event.title} ({registration.registration_id})'
    body = (
        f'Hello {registration.participant_name},\n\n'
        f'Your registration for {event.title} is confirmed!\n\n'
        f'Registration ID: {registration.registration_id}\n'
        f'Ticket Category: {registration.ticket_category.name}\n'
        f'Event Date: {event.event_date} ({event.start_time.strftime("%H:%M")} - {event.end_time.strftime("%H:%M")})\n'
        f'Location: {location_line}\n\n'
        f'View & Download QR Ticket: {confirmation_url}\n'
        f'Verification Link: {verify_url}\n\n'
        f'Thank you,\n'
        f'{event.organization.name}'
    )

    try:
        send_mail(
            subject=subject,
            message=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[registration.participant_email],
            fail_silently=False,
        )
        registration.confirmation_email_sent = True
        registration.save(update_fields=['confirmation_email_sent', 'updated_at'])
        return True
    except Exception as exc:
        logger.warning(
            'Confirmation email failed for registration %s: %s',
            registration.registration_id,
            exc,
        )
        return False


def build_qr_png_bytes(verification_token):
    """Generate a QR code PNG encoding only the non-PII verification URL."""
    verify_url = f'{settings.FRONTEND_BASE_URL}/verify/{verification_token}'
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(verify_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color='#0F172A', back_color='#FFFFFF').convert('RGB')
    buf = io.BytesIO()
    img.save(buf, format='PNG')
    buf.seek(0)
    return buf.getvalue()


def build_ticket_card_png_bytes(registration):
    """Render a clean downloadable PNG event ticket pass with embedded QR code."""
    event = registration.event
    width, height = 900, 420
    card = Image.new('RGB', (width, height), '#FFFFFF')
    draw = ImageDraw.Draw(card)

    # Header band
    draw.rectangle([0, 0, width, 96], fill='#18181B')
    draw.rectangle([0, 92, width, 96], fill='#0D6E5B')

    font_title = ImageFont.load_default(size=26)
    font_sub = ImageFont.load_default(size=15)
    font_label = ImageFont.load_default(size=13)
    font_value = ImageFont.load_default(size=18)

    draw.text((36, 22), event.title[:48], fill='#FFFFFF', font=font_title)
    draw.text(
        (36, 58),
        f'Hosted by {event.organization.name}  |  OFFICIAL ENTRY PASS',
        fill='#CBD5E1',
        font=font_sub,
    )

    # Left metadata column
    y = 130
    rows = [
        ('PARTICIPANT', registration.participant_name),
        ('TICKET CATEGORY', f'{registration.ticket_category.name} (Free)'),
        ('EVENT DATE & TIME', f'{event.event_date}  |  {event.start_time.strftime("%H:%M")} - {event.end_time.strftime("%H:%M")}'),
        ('VENUE / MODE', event.venue_name or event.get_mode_display()),
        ('REGISTRATION ID', registration.registration_id),
    ]
    for label, val in rows:
        draw.text((36, y), label, fill='#64748B', font=font_label)
        draw.text((36, y + 16), str(val)[:52], fill='#0F172A', font=font_value)
        y += 52

    # Dashed divider
    for dot_y in range(114, height - 24, 14):
        draw.line([(610, dot_y), (610, dot_y + 7)], fill='#CBD5E1', width=2)

    # Embedded QR code on right side
    qr_bytes = build_qr_png_bytes(registration.verification_token)
    qr_img = Image.open(io.BytesIO(qr_bytes)).resize((220, 220))
    card.paste(qr_img, (645, 125))
    draw.text((668, 358), 'Scan to verify entry pass', fill='#475569', font=font_label)

    # Outer border
    draw.rectangle([0, 0, width - 1, height - 1], outline='#CBD5E1', width=2)

    out = io.BytesIO()
    card.save(out, format='PNG')
    out.seek(0)
    return out.getvalue()


def validate_dynamic_answers(fields, raw_answers, uploaded_files=None):
    """
    Validate submitted participant form answers against configured RegistrationFields.
    Rejects unconfigured field keys and validates types, options, ranges, lengths, regex, and files.
    Returns (cleaned_answers_dict, errors_dict).
    """
    uploaded_files = uploaded_files or {}
    if not isinstance(raw_answers, dict):
        return {}, {'answers': 'Answers payload must be a JSON object.'}

    fields_by_key = {f.field_key: f for f in fields}
    errors = {}
    cleaned = {}

    # Reject unknown / unconfigured fields
    unknown_keys = (set(raw_answers.keys()) | set(uploaded_files.keys())) - set(fields_by_key.keys())
    if unknown_keys:
        errors['_unexpected'] = (
            f"Submission contains unconfigured fields: {', '.join(sorted(unknown_keys))}."
        )
        return {}, errors

    for field in fields:
        key = field.field_key
        rules = field.validation_rules or {}
        ftype = field.field_type

        if ftype == RegistrationField.FieldType.FILE:
            file_obj = uploaded_files.get(key)
            if field.is_required and not file_obj:
                errors[key] = f'{field.label} is required.'
                continue
            if file_obj:
                try:
                    validate_document_file(file_obj)
                    cleaned[key] = file_obj.name
                except DjangoValidationError as exc:
                    errors[key] = exc.message
            continue

        value = raw_answers.get(key)
        is_empty = value is None or (isinstance(value, str) and not value.strip()) or (
            isinstance(value, list) and len(value) == 0
        )

        if ftype == RegistrationField.FieldType.CHECKBOX and not field.options:
            # Single boolean consent checkbox
            bool_val = bool(value) if value not in ('false', 'False', '0', '') else False
            if field.is_required and not bool_val:
                errors[key] = f'{field.label} must be checked.'
            else:
                cleaned[key] = bool_val
            continue

        if is_empty:
            if field.is_required:
                errors[key] = f'{field.label} is required.'
            else:
                cleaned[key] = [] if ftype == RegistrationField.FieldType.CHECKBOX else ''
            continue

        if ftype in (
            RegistrationField.FieldType.SHORT_TEXT,
            RegistrationField.FieldType.LONG_TEXT,
            RegistrationField.FieldType.EMAIL,
            RegistrationField.FieldType.PHONE,
            RegistrationField.FieldType.DATE,
        ):
            text_val = str(value).strip()

            if ftype == RegistrationField.FieldType.EMAIL:
                try:
                    validate_email(text_val)
                    text_val = text_val.lower()
                except DjangoValidationError:
                    errors[key] = f'{field.label} must be a valid email address.'
                    continue

            elif ftype == RegistrationField.FieldType.PHONE:
                digits = re.sub(r'\D', '', text_val)
                if len(digits) < 7 or len(digits) > 15:
                    errors[key] = f'{field.label} must be a valid phone number (7–15 digits).'
                    continue

            elif ftype == RegistrationField.FieldType.DATE:
                try:
                    datetime.date.fromisoformat(text_val)
                except ValueError:
                    errors[key] = f'{field.label} must be a valid YYYY-MM-DD date.'
                    continue

            min_len = rules.get('min_length')
            max_len = rules.get('max_length')
            if min_len is not None and len(text_val) < int(min_len):
                errors[key] = f'{field.label} must be at least {min_len} characters.'
                continue
            if max_len is not None and len(text_val) > int(max_len):
                errors[key] = f'{field.label} must be at most {max_len} characters.'
                continue

            regex_pattern = rules.get('regex')
            if regex_pattern:
                if not re.match(regex_pattern, text_val):
                    errors[key] = rules.get('regex_message') or f'{field.label} format is invalid.'
                    continue

            cleaned[key] = text_val

        elif ftype == RegistrationField.FieldType.NUMBER:
            try:
                num_val = float(value)
                if num_val.is_integer():
                    num_val = int(num_val)
            except (TypeError, ValueError):
                errors[key] = f'{field.label} must be a valid number.'
                continue

            min_val = rules.get('min_value')
            max_val = rules.get('max_value')
            if min_val is not None and num_val < float(min_val):
                errors[key] = f'{field.label} must be at least {min_val}.'
                continue
            if max_val is not None and num_val > float(max_val):
                errors[key] = f'{field.label} must be at most {max_val}.'
                continue

            cleaned[key] = num_val

        elif ftype in (RegistrationField.FieldType.DROPDOWN, RegistrationField.FieldType.RADIO):
            str_val = str(value).strip()
            allowed = [str(opt) for opt in (field.options or [])]
            if str_val not in allowed:
                errors[key] = f'Invalid choice selected for {field.label}.'
                continue
            cleaned[key] = str_val

        elif ftype == RegistrationField.FieldType.CHECKBOX:
            selected = value if isinstance(value, list) else [value]
            selected = [str(item) for item in selected]
            allowed = {str(opt) for opt in (field.options or [])}
            if not set(selected).issubset(allowed):
                errors[key] = f'Invalid option selected for {field.label}.'
                continue
            cleaned[key] = selected

    return cleaned, errors
