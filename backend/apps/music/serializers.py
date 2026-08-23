"""
MVC ROLE: SERIALIZER — shapes Track JSON output for both the admin history
list and the public "active track" endpoint. Read-only: writes go through
dedicated action views (TrackUploadView, TrackActivateView), not through
this serializer, because uploading/converting involves file handling and
YouTube-download logic that doesn't belong in a serializer's validation step.
"""
from rest_framework import serializers
from .models import Track


class TrackSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    uploaded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Track
        fields = [
            'id', 'title', 'source_type', 'source_url', 'file_url',
            'duration_seconds', 'file_size_bytes', 'uploaded_by_name',
            'loop_start_seconds', 'loop_end_seconds',
            'is_active', 'created_at',
        ]
        read_only_fields = fields

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return obj.file.url if obj.file else None

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.get_full_name() if obj.uploaded_by else None
