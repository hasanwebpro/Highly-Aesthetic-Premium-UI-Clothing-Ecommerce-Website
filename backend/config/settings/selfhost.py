"""
Self-host settings — for running this app from your own machine and
exposing it publicly through a Cloudflare Tunnel, with no VPS/hosting cost
and no nginx/Docker in front of it.

DIFFERENT FROM production.py ON PURPOSE:
------------------------------------------
production.py assumes a real domain and a TLS-terminating reverse proxy
(nginx) sitting in front of Django with well-known headers. Here, gunicorn
is the only thing running and a Cloudflare Quick Tunnel gives a NEW random
`https://<random>.trycloudflare.com` hostname every time it starts — so:

  • ALLOWED_HOSTS can't be pinned to one domain (it changes on every open).
  • SECURE_SSL_REDIRECT / SESSION_COOKIE_SECURE stay at Django's normal
    defaults rather than production.py's hardened versions — the visitor's
    browser DOES see HTTPS (Cloudflare terminates it at the edge), but the
    hop from cloudflared to gunicorn on this machine is plain HTTP with no
    guarantee of a reliable X-Forwarded-Proto header, so forcing an HTTPS
    redirect or a Secure-only cookie here risks a redirect loop / broken
    login instead of adding real protection.
  • SERVE_MEDIA_LOCALLY and SERVE_FRONTEND_LOCALLY (below) turn on
    Django-served media files and a bundled-React-app catch-all — normally
    nginx's job, acceptable for personal-traffic self-hosting.

Uses the SAME local database as development (same DB_* vars in .env) —
this is meant to put your actual dev data on the internet, not a separate
production dataset.
"""
from .base import *  # noqa

DEBUG = False

# The tunnel hostname is random and changes every time you open the site —
# there's nothing stable to allow-list. Fine for a personal self-hosted
# instance; a real deployment (see production.py) should pin this down.
ALLOWED_HOSTS = ['*']

# See module docstring — deliberately NOT importing production.py's
# SECURE_SSL_REDIRECT / SESSION_COOKIE_SECURE / CSRF_COOKIE_SECURE here.

# Must run before anything reads request.is_secure() or builds an absolute
# URL (product image URLs, etc.) — see ForceHttpsSchemeMiddleware's own
# docstring for why cloudflared needs this instead of SECURE_PROXY_SSL_HEADER.
MIDDLEWARE = ['core.middleware.ForceHttpsSchemeMiddleware'] + MIDDLEWARE

# Static files (admin CSS/JS) served by WhiteNoise, same as production.
STATICFILES_STORAGE = 'whitenoise.storage.CompressedManifestStaticFilesStorage'

# Django serves /media/ directly (normally nginx's job) — fine at the
# traffic levels a home connection can handle anyway.
SERVE_MEDIA_LOCALLY = True

# Django also serves the built React app (frontend/dist) directly, with an
# index.html fallback for client-side routes — see core/spa.py. This is
# what lets a single `gunicorn` process on one port be the entire site,
# so the Cloudflare Tunnel only has to point at one place.
SERVE_FRONTEND_LOCALLY = True
FRONTEND_DIST_DIR = BASE_DIR.parent / 'frontend' / 'dist'

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {'format': '[{levelname}] {asctime} {module}: {message}', 'style': '{'},
    },
    'handlers': {
        'console': {'class': 'logging.StreamHandler', 'formatter': 'verbose'},
    },
    'root': {'handlers': ['console'], 'level': 'WARNING'},
    'loggers': {
        'core.middleware': {'handlers': ['console'], 'level': 'INFO', 'propagate': False},
    },
}
