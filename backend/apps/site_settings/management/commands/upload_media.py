"""
Copy everything under MEDIA_ROOT into the configured storage backend. Run once
after pointing the project at object storage, so existing images come along.
Files already there are left alone, so it is safe to run again.
"""
from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand


class Command(BaseCommand):
    help = 'Upload local media files to the configured storage backend.'

    def handle(self, *args, **options):
        root = Path(settings.MEDIA_ROOT)
        uploaded = skipped = 0
        for path in sorted(p for p in root.rglob('*') if p.is_file()):
            name = path.relative_to(root).as_posix()
            if default_storage.exists(name):
                skipped += 1
                continue
            with path.open('rb') as handle:
                default_storage.save(name, File(handle))
            uploaded += 1
        self.stdout.write(f'Uploaded {uploaded} file(s), skipped {skipped}.')
