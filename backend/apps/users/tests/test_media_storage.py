"""
Uploads must go through Django's storage backend: on serverless hosts the
local disk is read-only, so anything written there directly is lost or fails.
"""
import pytest
from django.core.files.storage import default_storage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command

pytestmark = pytest.mark.django_db


@pytest.fixture
def memory_storage(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    settings.STORAGES = {
        'default': {'BACKEND': 'django.core.files.storage.InMemoryStorage'},
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    }
    return tmp_path


def test_admin_background_upload_uses_the_storage_backend(admin_client, admin_user, memory_storage):
    image = SimpleUploadedFile('bg.png', b'png-bytes', content_type='image/png')

    response = admin_client.post('/api/v1/auth/admin-bg/upload/', {'image': image}, format='multipart')

    assert response.status_code == 201
    name = f'admin_backgrounds/admin_bg_{admin_user.id}.png'
    assert default_storage.exists(name)
    assert response.data['bg_url'].endswith(f'/media/{name}')


def test_upload_media_copies_local_files_once(memory_storage, capsys):
    (memory_storage / 'products').mkdir()
    (memory_storage / 'products' / 'shirt.jpg').write_bytes(b'jpg')

    call_command('upload_media')
    call_command('upload_media')

    assert default_storage.listdir('products')[1] == ['shirt.jpg']
    assert 'Uploaded 0 file(s), skipped 1' in capsys.readouterr().out
