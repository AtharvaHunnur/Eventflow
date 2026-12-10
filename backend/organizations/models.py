"""Organization model representing event-organizing tenants."""
import uuid
from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Organization(models.Model):
    """Multi-tenant organization profile owned by a single User."""

    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='organization',
    )
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, db_index=True)
    email = models.EmailField(max_length=254, unique=True, db_index=True)
    phone = models.CharField(max_length=30)
    logo = models.ImageField(upload_to='organizations/logos/', null=True, blank=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if self.email:
            self.email = self.email.strip().lower()
        if not self.slug:
            base = slugify(self.name) or 'organization'
            candidate = base[:200]
            while Organization.objects.filter(slug=candidate).exclude(pk=self.pk).exists():
                suffix = uuid.uuid4().hex[:6]
                candidate = f'{base[:190]}-{suffix}'
            self.slug = candidate
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

