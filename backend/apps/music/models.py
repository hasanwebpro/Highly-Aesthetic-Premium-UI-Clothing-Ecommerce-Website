"""
MVC ROLE: MODEL — represents a background-music track for the public storefront.
DESIGN PATTERN: Rich Domain Model — "only one active track" is enforced on
save(), the same way Address.is_default is enforced in apps/users/models.py.

WHY NOT A SINGLETON TABLE?
--------------------------
The requirement is "keep history, switch back anytime" — that's a library of
tracks with an is_active flag, not a single-row settings table. Every track
that has ever been uploaded/converted stays in this table forever unless an
admin explicitly deletes it (and the currently active one can't be deleted).

SOURCE TYPES:
  'upload'  → admin uploaded an MP3 file directly
  'youtube' → admin pasted a YouTube URL, backend downloaded + converted it
"""
from django.db import models
from apps.users.models import User


class Track(models.Model):
    SOURCE_UPLOAD = 'upload'
    SOURCE_YOUTUBE = 'youtube'
    SOURCE_CHOICES = [
        (SOURCE_UPLOAD, 'Upload'),
        (SOURCE_YOUTUBE, 'YouTube'),
    ]

    title = models.CharField(max_length=255)
    source_type = models.CharField(max_length=10, choices=SOURCE_CHOICES)
    source_url = models.URLField(blank=True, null=True)
    file = models.FileField(upload_to='background_music/')
    duration_seconds = models.PositiveIntegerField(null=True, blank=True)
    file_size_bytes = models.PositiveIntegerField(null=True, blank=True)
    # Which portion of the file actually repeats on the storefront — lets an
    # admin skip a quiet intro/outro and loop just the best part instead of
    # the whole track. Both null (the default) means "loop the whole file",
    # exactly today's behavior. Set together or not at all — enforced in
    # apps.music.views.TrackLoopRangeView, the only place that writes these.
    loop_start_seconds = models.FloatField(null=True, blank=True)
    loop_end_seconds = models.FloatField(null=True, blank=True)
    uploaded_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, related_name='music_tracks'
    )
    is_active = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'music_tracks'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} ({self.source_type}){' [active]' if self.is_active else ''}"

    def save(self, *args, **kwargs):
        # Enforce "exactly one active track" the same way Address.is_default
        # is enforced in apps/users/models.py — a model-layer business rule
        # that holds regardless of which view/code path saves the track.
        if self.is_active:
            Track.objects.exclude(pk=self.pk).filter(is_active=True).update(is_active=False)
        super().save(*args, **kwargs)
