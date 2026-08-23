"""
MVC ROLE: CONTROLLER — HTTP boundary for the site-wide customization singleton.
DESIGN PATTERN: RBAC, same as apps/pricing/views.py and apps/music/views.py.

TWO AUDIENCES, TWO ENDPOINTS:
------------------------------
Admin (IsAdmin):
  GET/PATCH /api/v1/settings/        → read/update the one settings row

Public (no auth):
  GET /api/v1/settings/public/       → what the storefront renders itself with

Both endpoints return the same shape (SiteSettingsSerializer) — nothing
here is sensitive, so there's no need for two different serializers.
"""
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsAdmin
from .models import SiteSettings, HomepageSection, HeroMedia
from .serializers import SiteSettingsSerializer, HomepageSectionSerializer, HeroMediaSerializer

MAX_HERO_IMAGE_BYTES = 15 * 1024 * 1024  # 15MB — covers large PNG/JPG/GIF banners
MAX_HERO_VIDEO_BYTES = 60 * 1024 * 1024  # 60MB — short looping hero video clips


class SiteSettingsAdminView(APIView):
    """GET/PATCH /api/v1/settings/ [Admin]"""
    permission_classes = [IsAdmin]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        settings_obj = SiteSettings.get_solo()
        return Response(SiteSettingsSerializer(settings_obj, context={'request': request}).data)

    def patch(self, request):
        settings_obj = SiteSettings.get_solo()
        serializer = SiteSettingsSerializer(
            settings_obj, data=request.data, partial=True, context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)


class PublicSiteSettingsView(APIView):
    """GET /api/v1/settings/public/ — public, no auth. What the storefront renders with."""
    permission_classes = [AllowAny]

    def get(self, request):
        settings_obj = SiteSettings.get_solo()
        return Response(SiteSettingsSerializer(settings_obj, context={'request': request}).data)


class HomepageSectionsAdminView(APIView):
    """
    GET/PATCH /api/v1/settings/homepage-sections/ [Admin]

    GET returns every section (visible + hidden) in order.
    PATCH takes the full reordered list in one shot — order is assigned
    from array position server-side, not from client-sent values, so a
    stale or tampered order value can't desync the sequence.
    """
    permission_classes = [IsAdmin]

    def get(self, request):
        sections = HomepageSection.get_ordered()
        return Response(HomepageSectionSerializer(sections, many=True).data)

    def patch(self, request):
        items = request.data.get('sections')
        if not isinstance(items, list) or not items:
            return Response({'message': 'sections must be a non-empty list'}, status=status.HTTP_400_BAD_REQUEST)

        by_key = {s.key: s for s in HomepageSection.get_ordered()}
        sent_keys = [item.get('key') for item in items]

        if len(sent_keys) != len(by_key) or set(sent_keys) != set(by_key.keys()):
            return Response(
                {'message': 'Reorder request must include every homepage section exactly once'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        updates = []
        for index, item in enumerate(items):
            section = by_key[item['key']]
            section.order = index
            section.is_visible = bool(item.get('is_visible', section.is_visible))
            updates.append(section)

        HomepageSection.objects.bulk_update(updates, ['order', 'is_visible'])
        return Response(HomepageSectionSerializer(HomepageSection.get_ordered(), many=True).data)


class PublicHomepageSectionsView(APIView):
    """
    GET /api/v1/settings/homepage-sections/public/ — public, no auth.
    Returns only the visible section keys, in order. Nothing customized
    yet? This is just the full default list, in registry order — the
    homepage renders exactly as it always has.
    """
    permission_classes = [AllowAny]

    def get(self, request):
        keys = list(
            HomepageSection.get_ordered().filter(is_visible=True).values_list('key', flat=True)
        )
        return Response({'sections': keys})


class HeroMediaListView(generics.ListAPIView):
    """GET /api/v1/settings/hero-media/ [Admin] — full upload history, newest first."""
    serializer_class = HeroMediaSerializer
    permission_classes = [IsAdmin]
    queryset = HeroMedia.objects.all()


class HeroMediaDetailView(generics.RetrieveDestroyAPIView):
    """GET/DELETE /api/v1/settings/hero-media/{id}/ [Admin]."""
    serializer_class = HeroMediaSerializer
    permission_classes = [IsAdmin]
    queryset = HeroMedia.objects.all()

    def delete(self, request, *args, **kwargs):
        media = self.get_object()
        if media.is_active:
            return Response(
                {'message': 'Cannot delete the active hero media. Activate a different one first.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        media.file.delete(save=False)
        return super().delete(request, *args, **kwargs)


class HeroMediaActivateView(APIView):
    """POST /api/v1/settings/hero-media/{id}/activate/ [Admin] — switch the
    hero background back to this item (history stays intact)."""
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        media = get_object_or_404(HeroMedia, pk=pk)
        media.is_active = True
        media.save()  # HeroMedia.save() unsets every other item's is_active
        return Response(HeroMediaSerializer(media, context={'request': request}).data)


class HeroMediaUploadView(APIView):
    """
    POST /api/v1/settings/hero-media/upload/ [Admin]
    Multipart 'file' — image, GIF, or video. Newly uploaded media
    auto-activates immediately, same behaviour as music track uploads.
    """
    permission_classes = [IsAdmin]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        upload = request.FILES.get('file')
        if not upload:
            return Response({'message': 'No file provided.'}, status=status.HTTP_400_BAD_REQUEST)

        content_type = getattr(upload, 'content_type', '') or ''
        if content_type.startswith('image/'):
            media_type, max_size = HeroMedia.MEDIA_IMAGE, MAX_HERO_IMAGE_BYTES
        elif content_type.startswith('video/'):
            media_type, max_size = HeroMedia.MEDIA_VIDEO, MAX_HERO_VIDEO_BYTES
        else:
            return Response({'message': 'File must be an image, GIF, or video.'}, status=status.HTTP_400_BAD_REQUEST)

        if upload.size > max_size:
            return Response(
                {'message': f'File too large. Max {max_size // (1024 * 1024)}MB for {media_type}s.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        media = HeroMedia.objects.create(
            file=upload,
            media_type=media_type,
            file_size_bytes=upload.size,
            uploaded_by=request.user,
            is_active=True,  # newly uploaded media auto-activates
        )
        return Response(
            HeroMediaSerializer(media, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class HeroMediaClearActiveView(APIView):
    """
    POST /api/v1/settings/hero-media/clear-active/ [Admin]
    Deactivates whichever hero media is currently active, reverting the
    storefront hero to its default gradient. This only clears the active
    flag — the file itself stays in history and can be reactivated later.
    """
    permission_classes = [IsAdmin]

    def post(self, request):
        HeroMedia.objects.filter(is_active=True).update(is_active=False)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PublicActiveHeroMediaView(APIView):
    """
    GET /api/v1/settings/hero-media/active/ — public, no auth. The hero's
    current background media, or 204 if the admin hasn't set one (the
    storefront then falls back to its default CSS gradient hero).
    """
    permission_classes = [AllowAny]

    def get(self, request):
        media = HeroMedia.objects.filter(is_active=True).first()
        if not media:
            return Response(status=status.HTTP_204_NO_CONTENT)
        return Response(HeroMediaSerializer(media, context={'request': request}).data)
