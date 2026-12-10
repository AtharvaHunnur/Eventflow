"""Shared upload and input validation utilities."""
import os
from django.conf import settings
from django.core.exceptions import ValidationError
from PIL import Image, UnidentifiedImageError


def validate_image_file(file_obj):
    """Validate uploaded image extension, size, and Pillow decodability."""
    if not file_obj:
        return

    ext = os.path.splitext(file_obj.name)[1].lower()
    if ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
        allowed = ', '.join(sorted(settings.ALLOWED_IMAGE_EXTENSIONS))
        raise ValidationError(f'Unsupported image format. Allowed formats: {allowed}.')

    if file_obj.size > settings.MAX_UPLOAD_SIZE_BYTES:
        max_mb = settings.MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)
        raise ValidationError(f'Image file size must not exceed {max_mb} MB.')

    # Verify the file is genuinely a valid image using Pillow
    pos = file_obj.tell() if hasattr(file_obj, 'tell') else 0
    try:
        img = Image.open(file_obj)
        img.verify()
    except (UnidentifiedImageError, Exception) as exc:
        raise ValidationError('Uploaded file is not a valid or readable image.') from exc
    finally:
        if hasattr(file_obj, 'seek'):
            file_obj.seek(pos)


def validate_document_file(file_obj):
    """Validate uploaded registration document extension and size."""
    if not file_obj:
        return

    ext = os.path.splitext(file_obj.name)[1].lower()
    if ext not in settings.ALLOWED_DOCUMENT_EXTENSIONS:
        allowed = ', '.join(sorted(settings.ALLOWED_DOCUMENT_EXTENSIONS))
        raise ValidationError(f'Unsupported file type. Allowed types: {allowed}.')

    if file_obj.size > settings.MAX_UPLOAD_SIZE_BYTES:
        max_mb = settings.MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)
        raise ValidationError(f'File size must not exceed {max_mb} MB.')

