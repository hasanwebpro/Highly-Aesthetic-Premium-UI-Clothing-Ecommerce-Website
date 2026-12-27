import os
from django.core.wsgi import get_wsgi_application

# This is the real production entrypoint (gunicorn/uwsgi load this module
# directly) — unlike manage.py, it must NEVER silently fall back to
# development settings. A missing env var here previously meant a
# production process could boot with DEBUG=True and ALLOWED_HOSTS=['*']
# without anyone noticing until it was already live.
# Vercel sets VERCEL=1, which identifies the target unambiguously.
if os.environ.get('VERCEL'):
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.vercel')

if not os.environ.get('DJANGO_SETTINGS_MODULE'):
    raise RuntimeError(
        'DJANGO_SETTINGS_MODULE is not set. Refusing to guess — set it '
        "explicitly (e.g. 'config.settings.production') before starting "
        'the WSGI server.'
    )

application = get_wsgi_application()
