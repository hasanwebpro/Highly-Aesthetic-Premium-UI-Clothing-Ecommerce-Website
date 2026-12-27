"""
Settings for Vercel (serverless).

Differences from a normal server:
  • The filesystem is read-only, so uploads must go to S3-compatible object
    storage (AWS S3, Cloudflare R2, Supabase Storage, ...).
  • The database must be a hosted MySQL reachable over the internet.
  • Caching is per-instance memory; logs go to the console.
"""
from decouple import config

from .base import *  # noqa

DEBUG = False

# Vercel puts the deployment behind its own domains; add custom domains via env.
ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='.vercel.app').split(',')
# Same-origin posts are already allowed; list only other origins that must post.
CSRF_TRUSTED_ORIGINS = [o for o in config('CSRF_TRUSTED_ORIGINS', default='').split(',') if o]

# TLS terminates at Vercel's edge.
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = 60 * 60 * 24 * 30

CACHES = {'default': {'BACKEND': 'django.core.cache.backends.locmem.LocMemCache'}}

# Serve django-admin's CSS/JS straight from the installed apps.
WHITENOISE_USE_FINDERS = True

STORAGES = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}

AWS_STORAGE_BUCKET_NAME = config('AWS_STORAGE_BUCKET_NAME', default='')
if AWS_STORAGE_BUCKET_NAME:
    STORAGES['default'] = {'BACKEND': 'storages.backends.s3.S3Storage'}
    AWS_ACCESS_KEY_ID = config('AWS_ACCESS_KEY_ID')
    AWS_SECRET_ACCESS_KEY = config('AWS_SECRET_ACCESS_KEY')
    AWS_S3_ENDPOINT_URL = config('AWS_S3_ENDPOINT_URL', default=None)
    AWS_S3_REGION_NAME = config('AWS_S3_REGION_NAME', default=None)
    AWS_S3_CUSTOM_DOMAIN = config('AWS_S3_CUSTOM_DOMAIN', default=None)
    AWS_QUERYSTRING_AUTH = False   # product photos are public
    AWS_S3_FILE_OVERWRITE = False

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {'console': {'class': 'logging.StreamHandler'}},
    'root': {'handlers': ['console'], 'level': 'WARNING'},
}
