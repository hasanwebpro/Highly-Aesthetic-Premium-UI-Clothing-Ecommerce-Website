"""
MVC ROLE: CONTROLLER — HTTP boundary for background-music track management.
DESIGN PATTERNS APPLIED:
  • RBAC — TrackListView / TrackDetailView / TrackActivateView / TrackUploadView
           restricted to [IsAdmin], same as apps/pricing/views.py CouponListCreateView.
  • Rich Domain — "only one active track" logic lives on Track.save()
           (apps/music/models.py), not duplicated here.

TWO AUDIENCES, TWO ENDPOINT GROUPS:
------------------------------------
Admin endpoints (IsAdmin):
  GET    /music/tracks/              → full upload history, newest first
  GET    /music/tracks/{id}/         → one track's detail
  DELETE /music/tracks/{id}/         → remove a track (blocked if it's active)
  POST   /music/tracks/{id}/activate/→ switch the active track back to this one
  POST   /music/tracks/upload/       → add a track: multipart 'file' OR JSON 'youtube_url'

Customer endpoint (public, no auth):
  GET    /music/active/              → the single track currently playing on the storefront

UPLOAD FLOW:
  Every newly added track (upload or YouTube) auto-activates immediately —
  confirmed behaviour: "I just added music, play it now."

YOUTUBE FLOW (see _handle_youtube):
  Runs synchronously in-request (this repo has no Celery/task-queue infra).
  yt-dlp downloads best audio and its FFmpegExtractAudio postprocessor calls
  the ffmpeg binary directly to produce an MP3 — no extra conversion library
  needed. A metadata-only probe rejects long videos before spending time on
  the actual download. Windows has no signal.alarm, so a ThreadPoolExecutor
  timeout is used instead of POSIX alarm-based timeouts.
"""
import os
import re
import shutil
import tempfile
from concurrent.futures import ThreadPoolExecutor, TimeoutError as FutureTimeoutError

from django.core.files import File
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from core.permissions import IsAdmin
from .models import Track
from .serializers import TrackSerializer

MAX_UPLOAD_SIZE_BYTES = 20 * 1024 * 1024        # 20MB direct MP3 upload cap
YOUTUBE_MAX_DURATION_SECONDS = 600              # 10 minutes
YOUTUBE_MAX_FILESIZE_BYTES = 25 * 1024 * 1024   # 25MB
YOUTUBE_DOWNLOAD_TIMEOUT_SECONDS = 45
YOUTUBE_URL_RE = re.compile(r'^https?://(www\.)?(youtube\.com|youtu\.be|m\.youtube\.com)/', re.IGNORECASE)

# Portable ffmpeg build bundled in the repo (backend/bin/ffmpeg/bin/ffmpeg.exe)
# so YouTube conversion works without requiring ffmpeg on the system PATH.
# yt-dlp's FFmpegExtractAudio postprocessor uses ffmpeg_location to find it
# instead of falling back to a PATH lookup.
def _resolve_ffmpeg_location():
    # Windows dev: a portable ffmpeg build bundled in the repo, kept out of
    # PATH/system settings deliberately (project-local, not a system change).
    windows_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'bin', 'ffmpeg', 'bin')
    if os.path.exists(os.path.join(windows_dir, 'ffmpeg.exe')):
        return windows_dir
    # Linux/production: the backend Docker image installs ffmpeg via apt, so
    # it's already on PATH — yt-dlp finds it on its own, no location needed.
    return None


FFMPEG_LOCATION = _resolve_ffmpeg_location()
FFMPEG_AVAILABLE = FFMPEG_LOCATION is not None or shutil.which('ffmpeg') is not None


class TrackListView(generics.ListAPIView):
    """GET /api/v1/music/tracks/ [Admin] — full history, newest first."""
    serializer_class = TrackSerializer
    permission_classes = [IsAdmin]
    queryset = Track.objects.all()


class TrackDetailView(generics.RetrieveDestroyAPIView):
    """GET/DELETE /api/v1/music/tracks/{id}/ [Admin]. The file itself is
    immutable once uploaded — no re-upload/replace endpoint. Title and loop
    window can still be changed after the fact, via TrackRenameView and
    TrackLoopRangeView respectively, rather than a general PATCH here."""
    serializer_class = TrackSerializer
    permission_classes = [IsAdmin]
    queryset = Track.objects.all()

    def delete(self, request, *args, **kwargs):
        track = self.get_object()
        if track.is_active:
            return Response(
                {'message': 'Cannot delete the active track. Activate a different track first.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        track.file.delete(save=False)
        return super().delete(request, *args, **kwargs)


class TrackActivateView(APIView):
    """POST /api/v1/music/tracks/{id}/activate/ [Admin] — switch the active
    track back to this one (history stays intact)."""
    permission_classes = [IsAdmin]

    def post(self, request, pk):
        track = get_object_or_404(Track, pk=pk)
        track.is_active = True
        track.save()  # Track.save() unsets every other track's is_active
        return Response(TrackSerializer(track, context={'request': request}).data)


class TrackUploadView(APIView):
    """POST /api/v1/music/tracks/upload/ [Admin]
    Accepts EITHER a multipart file (field 'file', optional 'title') OR a
    JSON body {'youtube_url': '...', 'title': optional}.
    """
    permission_classes = [IsAdmin]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'track_upload'

    def post(self, request):
        if request.FILES.get('file'):
            return self._handle_upload(request)
        youtube_url = request.data.get('youtube_url')
        if youtube_url:
            return self._handle_youtube(request, youtube_url)
        return Response(
            {'message': 'Provide either "file" (multipart MP3) or "youtube_url".'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    def _handle_upload(self, request):
        audio_file = request.FILES['file']

        if audio_file.size > MAX_UPLOAD_SIZE_BYTES:
            return Response(
                {'message': f'File too large. Max {MAX_UPLOAD_SIZE_BYTES // (1024 * 1024)}MB.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        content_type = getattr(audio_file, 'content_type', '') or ''
        if not content_type.startswith('audio/'):
            return Response(
                {'message': 'File must be an audio file (MP3).'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        title = request.data.get('title') or os.path.splitext(audio_file.name)[0]
        track = Track.objects.create(
            title=title,
            source_type=Track.SOURCE_UPLOAD,
            file=audio_file,
            file_size_bytes=audio_file.size,
            uploaded_by=request.user,
            is_active=True,  # newly added tracks auto-activate
        )
        return Response(
            TrackSerializer(track, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    def _handle_youtube(self, request, youtube_url):
        import yt_dlp  # imported lazily so a missing package doesn't break unrelated views

        if not YOUTUBE_URL_RE.match(youtube_url.strip()):
            return Response({'message': 'That does not look like a YouTube URL.'}, status=status.HTTP_400_BAD_REQUEST)

        tmp_dir = tempfile.mkdtemp(prefix='ytmusic_')
        try:
            ydl_opts = {
                'format': 'bestaudio/best',
                'outtmpl': os.path.join(tmp_dir, '%(id)s.%(ext)s'),
                'postprocessors': [{
                    'key': 'FFmpegExtractAudio',
                    'preferredcodec': 'mp3',
                    'preferredquality': '192',
                }],
                'noplaylist': True,
                'max_filesize': YOUTUBE_MAX_FILESIZE_BYTES,
                'socket_timeout': 15,
                'quiet': True,
                'no_warnings': True,
            }
            if FFMPEG_LOCATION:
                ydl_opts['ffmpeg_location'] = FFMPEG_LOCATION

            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                # Metadata-only probe first — reject long videos before downloading anything.
                try:
                    info = ydl.extract_info(youtube_url, download=False)
                except yt_dlp.utils.DownloadError as e:
                    return Response({'message': f'Could not read that video: {e}'}, status=status.HTTP_400_BAD_REQUEST)

                duration = info.get('duration') or 0
                if duration > YOUTUBE_MAX_DURATION_SECONDS:
                    return Response(
                        {'message': f'Video too long (max {YOUTUBE_MAX_DURATION_SECONDS // 60} minutes).'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                def do_download():
                    return ydl.extract_info(youtube_url, download=True)

                try:
                    with ThreadPoolExecutor(max_workers=1) as executor:
                        future = executor.submit(do_download)
                        info = future.result(timeout=YOUTUBE_DOWNLOAD_TIMEOUT_SECONDS)
                except FutureTimeoutError:
                    return Response(
                        {'message': 'Conversion took too long. Try a shorter video.'},
                        status=status.HTTP_504_GATEWAY_TIMEOUT,
                    )
                except yt_dlp.utils.DownloadError as e:
                    if 'ffmpeg' in str(e).lower():
                        return Response(
                            {'message': 'Server is missing ffmpeg — YouTube conversion is unavailable until it is installed.'},
                            status=status.HTTP_503_SERVICE_UNAVAILABLE,
                        )
                    return Response({'message': f'Could not download that video: {e}'}, status=status.HTTP_400_BAD_REQUEST)

            mp3_path = os.path.join(tmp_dir, f"{info['id']}.mp3")
            if not os.path.exists(mp3_path):
                return Response(
                    {'message': 'Conversion did not produce an MP3 file. Is ffmpeg installed on the server?'},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

            title = request.data.get('title') or info.get('title') or 'YouTube track'
            with open(mp3_path, 'rb') as f:
                django_file = File(f, name=f"{info['id']}.mp3")
                track = Track.objects.create(
                    title=title,
                    source_type=Track.SOURCE_YOUTUBE,
                    source_url=youtube_url,
                    file=django_file,
                    duration_seconds=duration,
                    file_size_bytes=os.path.getsize(mp3_path),
                    uploaded_by=request.user,
                    is_active=True,  # newly added tracks auto-activate
                )

            return Response(
                TrackSerializer(track, context={'request': request}).data,
                status=status.HTTP_201_CREATED,
            )
        finally:
            shutil.rmtree(tmp_dir, ignore_errors=True)


class TrackRenameView(APIView):
    """
    PATCH /api/v1/music/tracks/{id}/rename/ [Admin]
    Renames a track after the fact — e.g. the auto-filled YouTube title
    wasn't what the admin wanted. The other mutable field on an otherwise
    immutable Track, alongside TrackLoopRangeView's loop window.
    """
    permission_classes = [IsAdmin]

    def patch(self, request, pk):
        track = get_object_or_404(Track, pk=pk)
        title = (request.data.get('title') or '').strip()
        if not title:
            return Response({'message': 'Title cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)
        if len(title) > 255:
            return Response({'message': 'Title is too long (max 255 characters).'}, status=status.HTTP_400_BAD_REQUEST)
        track.title = title
        track.save(update_fields=['title'])
        return Response(TrackSerializer(track, context={'request': request}).data)


class TrackLoopRangeView(APIView):
    """
    PATCH /api/v1/music/tracks/{id}/loop-range/ [Admin]
    Sets which portion of the track actually repeats on the storefront —
    e.g. skip a quiet intro and loop just the chorus. Body:
    {loop_start_seconds, loop_end_seconds} (numbers, in seconds). Send both
    as null/omit both to go back to looping the whole file. The only
    mutable fields on an otherwise immutable Track (see TrackDetailView's
    docstring) — deliberately its own endpoint rather than a general PATCH,
    so nothing else about a track can be edited after the fact.
    """
    permission_classes = [IsAdmin]

    def patch(self, request, pk):
        track = get_object_or_404(Track, pk=pk)

        def _clean(value):
            if value in (None, ''):
                return None
            try:
                return float(value)
            except (TypeError, ValueError):
                return 'invalid'

        start = _clean(request.data.get('loop_start_seconds'))
        end = _clean(request.data.get('loop_end_seconds'))

        if start == 'invalid' or end == 'invalid':
            return Response({'message': 'loop_start_seconds and loop_end_seconds must be numbers.'}, status=status.HTTP_400_BAD_REQUEST)
        if (start is None) != (end is None):
            return Response({'message': 'Provide both loop_start_seconds and loop_end_seconds, or neither.'}, status=status.HTTP_400_BAD_REQUEST)
        if start is not None and (start < 0 or end <= start):
            return Response({'message': 'loop_end_seconds must be greater than loop_start_seconds, and both must be 0 or more.'}, status=status.HTTP_400_BAD_REQUEST)

        track.loop_start_seconds = start
        track.loop_end_seconds = end
        track.save(update_fields=['loop_start_seconds', 'loop_end_seconds'])
        return Response(TrackSerializer(track, context={'request': request}).data)


class TrackClearActiveView(APIView):
    """
    POST /api/v1/music/tracks/clear-active/ [Admin]
    Deactivates whichever track is currently active — turns the storefront's
    background music off. This only clears the active flag; the file stays
    in history and can be reactivated later. Mirrors
    apps.site_settings.views.HeroMediaClearActiveView exactly.
    """
    permission_classes = [IsAdmin]

    def post(self, request):
        Track.objects.filter(is_active=True).update(is_active=False)
        return Response(status=status.HTTP_204_NO_CONTENT)


class ActiveTrackView(APIView):
    """GET /api/v1/music/active/ — PUBLIC, no auth. The one track currently
    playing on the storefront, or 204 if no track is active (never added
    one, or the admin turned music off)."""
    permission_classes = [AllowAny]

    def get(self, request):
        track = Track.objects.filter(is_active=True).first()
        if not track:
            return Response(status=status.HTTP_204_NO_CONTENT)
        return Response(TrackSerializer(track, context={'request': request}).data)
