"""
MVC ROLE: SERIALIZER — shapes SiteSettings for both the admin editor and
the public storefront read. Same serializer for both audiences: nothing on
this model is sensitive, and both need the same shape (absolute logo/favicon
URLs), so a single read/write serializer avoids duplicating field lists.
"""
from rest_framework import serializers
from .models import SiteSettings, HomepageSection, HeroMedia


class SiteSettingsSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()
    favicon_url = serializers.SerializerMethodField()
    hero_character_image_url = serializers.SerializerMethodField()
    maintenance_background_image_url = serializers.SerializerMethodField()
    # Built once here (rather than in two different frontend components)
    # so Footer's social icon and FAQSection's "WhatsApp Support" button
    # can't ever construct the wa.me URL differently from each other.
    support_whatsapp_link = serializers.SerializerMethodField()

    class Meta:
        model = SiteSettings
        fields = [
            'store_name', 'logo', 'logo_url', 'favicon', 'favicon_url',
            'tagline', 'hero_tagline',
            'hero_character_image', 'hero_character_image_url', 'hero_character_offset_x',
            'font_pairing',
            'support_email', 'support_phone', 'support_whatsapp', 'support_whatsapp_link',
            'business_address', 'business_hours',
            'free_delivery_threshold', 'delivery_fee', 'return_window_days',
            'social_instagram', 'social_facebook',
            'footer_privacy_url', 'footer_terms_url', 'footer_cookie_url',
            'maintenance_mode', 'maintenance_message',
            'maintenance_background_image', 'maintenance_background_image_url',
            'music_volume',
            'default_meta_description', 'ga_measurement_id', 'meta_pixel_id',
            'updated_at',
        ]
        read_only_fields = [
            'logo_url', 'favicon_url', 'hero_character_image_url',
            'maintenance_background_image_url', 'support_whatsapp_link', 'updated_at',
        ]
        extra_kwargs = {
            'logo': {'write_only': True, 'required': False},
            'favicon': {'write_only': True, 'required': False},
            'hero_character_image': {'write_only': True, 'required': False},
            'maintenance_background_image': {'write_only': True, 'required': False},
        }

    def get_support_whatsapp_link(self, obj):
        digits = ''.join(ch for ch in (obj.support_whatsapp or '') if ch.isdigit())
        return f'https://wa.me/{digits}' if digits else None

    def get_logo_url(self, obj):
        request = self.context.get('request')
        if obj.logo and request:
            return request.build_absolute_uri(obj.logo.url)
        return None

    def get_favicon_url(self, obj):
        request = self.context.get('request')
        if obj.favicon and request:
            return request.build_absolute_uri(obj.favicon.url)
        return None

    def get_hero_character_image_url(self, obj):
        request = self.context.get('request')
        if obj.hero_character_image and request:
            return request.build_absolute_uri(obj.hero_character_image.url)
        return None

    def get_maintenance_background_image_url(self, obj):
        request = self.context.get('request')
        if obj.maintenance_background_image and request:
            return request.build_absolute_uri(obj.maintenance_background_image.url)
        return None


class HomepageSectionSerializer(serializers.ModelSerializer):
    label = serializers.CharField(source='get_key_display', read_only=True)

    class Meta:
        model = HomepageSection
        fields = ['key', 'label', 'is_visible', 'order']
        read_only_fields = ['key', 'label', 'order']


class HeroMediaSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = HeroMedia
        fields = ['id', 'file_url', 'media_type', 'file_size_bytes', 'is_active', 'created_at']
        read_only_fields = fields

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return None
