"""
Test settings — isolated, but on the real database engine.

Reuses the same MySQL connection as development (from .env) rather than
SQLite: this schema has real MySQL-specific migrations (e.g. a trigger in
apps/cart/migrations for stock reservation) that SQLite's dialect can't
execute at all. Django's test runner creates/drops a separate
`test_<DB_NAME>` database on that same server automatically, so this never
touches real dev data — it just needs the same local MySQL server (already
running for local dev via start.bat) reachable, and CREATE DATABASE
privileges on the configured DB_USER.
"""
import os

# Provide a safe fallback so this module doesn't hard-require a .env either —
# base.py's config('SECRET_KEY') has no default and would otherwise fail.
os.environ.setdefault('SECRET_KEY', 'test-secret-key-not-for-production')

from .base import *  # noqa

DEBUG = False
ALLOWED_HOSTS = ['testserver']

# MD5 is much faster than the default hasher — irrelevant for test security,
# meaningful for suite runtime when many users are created.
PASSWORD_HASHERS = ['django.contrib.auth.hashers.MD5PasswordHasher']

EMAIL_BACKEND = 'django.core.mail.backends.locmem.EmailBackend'

# Real filesystem cache would leave stray files under .cache/ from test runs.
CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
    }
}
