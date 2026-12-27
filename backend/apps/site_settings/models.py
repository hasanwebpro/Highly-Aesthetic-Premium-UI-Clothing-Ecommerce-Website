"""
MVC ROLE: MODEL — a single global row of storefront customization settings.
DESIGN PATTERN: Singleton (row-level) — enforced by always saving to pk=1
and providing get_solo() as the one way callers should fetch it.

WHY A SINGLETON ROW INSTEAD OF PER-KEY SETTINGS TABLE:
--------------------------------------------------------
This isn't per-user or per-tenant config — it's ONE set of values that
controls the whole public storefront (store name, theme, hero copy, etc.).
A single row with real typed columns lets each setting have its own
default, validation, and (for images) proper FileField handling — exactly
like every other model in this codebase (Product, Track) rather than a
schemaless key/value blob that would need custom validation per key.

WHY THIS STAYS EXTENSIBLE WITHOUT "RESTRUCTURING":
-----------------------------------------------------
Each customization tier (Brand Identity, Homepage, Business & Policies,
Navigation & Footer, Operations, SEO & Tracking) adds its OWN fields to
this model via its own migration when that tier is built — the model, the
serializer, the admin view, and the public read endpoint never change
shape, only grow. Fields are grouped by tier below so the model stays
readable as it grows. List-like customization (multiple hero banners, nav
menu items, footer columns, homepage section ordering) will live in their
own related models pointing back here, not as JSON blobs on this row.

CURRENTLY IMPLEMENTED: all six tiers.
"""
from django.db import models
from apps.users.models import User


class SiteSettings(models.Model):
    # ── Tier 1: Brand Identity ────────────────────────────────────────────
    FONT_PAIRING_CHOICES = [
        ('classic_luxe', 'Classic Luxe'),
        ('modern_editorial', 'Modern Editorial'),
        ('bold_statement', 'Bold Statement'),
        ('soft_romance', 'Soft Romance'),
    ]

    store_name = models.CharField(max_length=100, default='Bukhari’s')
    logo = models.ImageField(upload_to='site_settings/', blank=True, null=True)
    favicon = models.ImageField(upload_to='site_settings/', blank=True, null=True)
    tagline = models.CharField(max_length=200, blank=True, default='')
    hero_tagline = models.CharField(max_length=200, blank=True, default='')
    # The decorative figure beside the hero headline (default: /tommy.png,
    # a static frontend asset). Blank/null means "use the default" — never
    # a broken image, same fallback pattern as logo/favicon above.
    hero_character_image = models.ImageField(upload_to='site_settings/', blank=True, null=True)
    # Horizontal nudge applied via CSS transform: translateX() on top of the
    # character's existing position — 0 means "exactly where it's always
    # been". Positive moves it right, negative left. Deliberately a
    # transform on the <img> itself, not a change to the wrapper's
    # `right: -240px` positioning, so it can't fight the wrapper's
    # entrance-slide animation (see HeroSection.jsx).
    hero_character_offset_x = models.IntegerField(default=0)
    # Which curated heading+body font combo the storefront uses. The actual
    # font-family stacks live in the frontend registry (constants/fontPairings.js)
    # — this just stores the chosen key, same separation as HomepageSection
    # storing keys while React owns the display metadata.
    font_pairing = models.CharField(max_length=30, choices=FONT_PAIRING_CHOICES, default='classic_luxe')

    # ── Tier 3: Business & Policies ───────────────────────────────────────
    # Defaults match what's currently hardcoded across FAQSection, HeroSection
    # trust badges, and Footer — so before any customization, or if a field
    # is cleared, behavior is identical to today.
    support_email = models.EmailField(default='support@bukharis.pk')
    support_phone = models.CharField(max_length=40, blank=True, default='+92 42 111 86483')
    support_whatsapp = models.CharField(
        max_length=20, default='923001234567',
        help_text='Digits only, country code first, no +, spaces, or dashes (e.g. 923001234567).',
    )
    business_address = models.CharField(max_length=200, blank=True, default='Gulberg III, Lahore, Pakistan')
    business_hours = models.CharField(max_length=100, blank=True, default='Mon–Sat, 9am – 9pm PKT')
    free_delivery_threshold = models.PositiveIntegerField(default=2000, help_text='PKR — orders at or above this ship free.')
    delivery_fee = models.PositiveIntegerField(default=200, help_text='PKR — charged on orders below the free-delivery threshold.')
    return_window_days = models.PositiveSmallIntegerField(default=30)

    # ── Tier 4: Navigation & Footer ───────────────────────────────────────
    # WhatsApp reuses support_whatsapp above (single source of truth) rather
    # than a second field — Footer's social icon and FAQ's "WhatsApp Support"
    # button both point at the same number.
    social_instagram = models.URLField(blank=True, default='')
    social_facebook = models.URLField(blank=True, default='')
    footer_privacy_url = models.CharField(max_length=300, blank=True, default='/privacy')
    footer_terms_url = models.CharField(max_length=300, blank=True, default='/terms')
    footer_cookie_url = models.CharField(max_length=300, blank=True, default='/privacy')

    # ── Tier 5: Operations ────────────────────────────────────────────────
    maintenance_mode = models.BooleanField(default=False)
    maintenance_message = models.CharField(
        max_length=300, blank=True,
        default="We're making things even more beautiful. Back shortly.",
    )
    # Optional photo shown behind the maintenance message. Blank/null means
    # "use the existing dark gradient" — MaintenancePage.jsx never changes
    # the gradient's colors, it only layers a translucent version of them
    # over this image when one is set, so text stays legible and removing
    # the image always returns to exactly today's look.
    maintenance_background_image = models.ImageField(upload_to='site_settings/', blank=True, null=True)
    # Storefront background-music playback volume — admin-controlled only.
    # BackgroundMusicPlayer.jsx has no customer-facing volume/mute control by
    # design; visitors just hear whatever the admin sets here (or nothing,
    # if the admin turns music off entirely via apps.music's clear-active).
    music_volume = models.PositiveSmallIntegerField(default=35, help_text='0-100 — storefront background music volume.')

    # ── Tier 6: SEO & Tracking ────────────────────────────────────────────
    # Blank means "use the hardcoded default" (useSEO.js) / "not installed"
    # (tracking IDs) — never a broken <meta> tag or a script tag with an
    # empty src.
    default_meta_description = models.CharField(max_length=300, blank=True, default='')
    ga_measurement_id = models.CharField(max_length=20, blank=True, default='', help_text='Google Analytics 4 — e.g. G-XXXXXXXXXX')
    meta_pixel_id = models.CharField(max_length=20, blank=True, default='', help_text='Meta/Facebook Pixel ID — numeric.')

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'site_settings'
        verbose_name = 'Site Settings'
        verbose_name_plural = 'Site Settings'

    def __str__(self):
        return f'Site Settings ({self.store_name})'

    def save(self, *args, **kwargs):
        self.pk = 1  # enforce singleton — there is only ever row 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        pass  # singleton — deleting would just force a re-create with defaults

    def delivery_fee_for(self, amount):
        """Delivery charge for a basket worth `amount` PKR after discounts."""
        return 0 if amount >= self.free_delivery_threshold else self.delivery_fee

    @classmethod
    def get_solo(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class HomepageSection(models.Model):
    """
    List-like customization (see note above): which homepage sections are
    shown, and in what order. Its own table, not a JSON blob on SiteSettings
    — each row is one section slot with its own visibility + position.

    Hero is intentionally NOT a row here: it's the storefront's first
    impression and always renders first, unmanaged — keeps this feature
    from ever being able to produce a blank/broken homepage.
    """
    SECTION_CHOICES = [
        ('stats', 'Stats Bar'),
        ('trending_categories', 'Trending Categories'),
        ('cta_banner', 'CTA Banners'),
        ('featured_products', 'Featured Picks'),
        ('new_in', 'New In'),
        ('trending_products', 'Trending Right Now'),
        ('promo_banner', 'Promo Banner'),
        ('testimonials', 'Testimonials'),
        ('faq', 'FAQ'),
        ('newsletter', 'Newsletter'),
        ('trust_badges', 'Trust Badges'),
    ]

    key = models.CharField(max_length=30, choices=SECTION_CHOICES, unique=True)
    is_visible = models.BooleanField(default=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = 'homepage_sections'
        ordering = ['order']

    def __str__(self):
        return self.get_key_display()

    @classmethod
    def get_ordered(cls):
        """All sections in order, auto-creating any SECTION_CHOICES key
        that doesn't have a row yet (fresh install, or a new section added
        to the registry later) — same lazy-default idea as get_solo()."""
        existing = set(cls.objects.values_list('key', flat=True))
        missing = [key for key, _ in cls.SECTION_CHOICES if key not in existing]
        if missing:
            start = cls.objects.count()
            cls.objects.bulk_create(
                cls(key=key, order=start + i) for i, key in enumerate(missing)
            )
        return cls.objects.all()


class HeroMedia(models.Model):
    """
    Library of hero-banner background media (image, GIF, or video) — same
    "history + exactly one active" shape as apps.music.Track. Admin can
    swap the hero's background and switch back to any earlier upload
    without re-uploading it.

    The hero's visual treatment (gradient fallback, teal glow, grain
    texture, text/CTA styling, section sizing) never changes — this model
    only supplies the background LAYER those effects render on top of.
    HeroSection falls back to its existing CSS gradient when no row here
    is active, so this feature can never leave the hero blank or broken.
    """
    MEDIA_IMAGE = 'image'
    MEDIA_VIDEO = 'video'
    MEDIA_TYPE_CHOICES = [
        (MEDIA_IMAGE, 'Image'),
        (MEDIA_VIDEO, 'Video'),
    ]

    file = models.FileField(upload_to='hero_media/')
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPE_CHOICES)
    file_size_bytes = models.PositiveIntegerField(null=True, blank=True)
    uploaded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='hero_media')
    is_active = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'hero_media'
        ordering = ['-created_at']
        verbose_name_plural = 'Hero media'

    def __str__(self):
        return f"{self.get_media_type_display()} #{self.pk}{' [active]' if self.is_active else ''}"

    def save(self, *args, **kwargs):
        if self.is_active:
            HeroMedia.objects.exclude(pk=self.pk).filter(is_active=True).update(is_active=False)
        super().save(*args, **kwargs)
