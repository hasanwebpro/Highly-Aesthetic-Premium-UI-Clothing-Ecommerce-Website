"""
Production settings — hardened security, real email, no DEBUG.
"""
from .base import *  # noqa
from decouple import config

DEBUG = False

# ─────────────────────────────────────────────────────────────
# Error monitoring — opt-in. A no-op until SENTRY_DSN is set, so
# this doesn't require a Sentry account to deploy; add the DSN
# whenever one exists and errors start reporting with no other change.
# ─────────────────────────────────────────────────────────────
SENTRY_DSN = config('SENTRY_DSN', default='')
if SENTRY_DSN:
    import sentry_sdk
    from sentry_sdk.integrations.django import DjangoIntegration

    sentry_sdk.init(
        dsn=SENTRY_DSN,
        integrations=[DjangoIntegration()],
        traces_sample_rate=0.1,
        send_default_pii=False,
    )

ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='').split(',')

# Security headers
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
# Configurable (default True) rather than hardcoded: if TLS isn't terminated
# yet in front of this deployment, forcing HTTPS redirects would redirect-loop
# every request. Set SECURE_SSL_REDIRECT=False in .env only while TLS is
# still being set up — flip it back to True once a real certificate is live.
SECURE_SSL_REDIRECT = config('SECURE_SSL_REDIRECT', default=True, cast=bool)
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True

# If a reverse proxy (nginx, etc.) sits in front of this and terminates
# HTTPS, Django only sees the proxy's plain-HTTP request otherwise. Trust
# the proxy's X-Forwarded-Proto header instead, so
# SECURE_SSL_REDIRECT/SESSION_COOKIE_SECURE can tell a real HTTPS request
# from an internal proxy hop. (Not used by the self-host setup — see
# config/settings/selfhost.py, which has its own scheme handling.)
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# Static files served by WhiteNoise
STATICFILES_STORAGE = 'whitenoise.storage.CompressedManifestStaticFilesStorage'

# Production logging — to stdout, not a file. Containers aren't expected to
# manage their own log rotation; the hosting platform (Docker, systemd,
# whatever) captures stdout/stderr and handles rotation/retention itself.
# A FileHandler here would grow without bound and needs a volume no one set up.
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '[{levelname}] {asctime} {module} {process:d} {thread:d}: {message}',
            'style': '{',
        },
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'verbose',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'WARNING',
    },
    'loggers': {
        # Per-request access log (method, path, status, duration) — worth
        # keeping at INFO even in production; everything else stays WARNING
        # to avoid drowning it in framework/library chatter.
        'core.middleware': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
    },
}
