"""
MVC ROLE: URL Router — the single front-door that dispatches every incoming
          HTTP request to the correct app's Controller (View).
DESIGN PATTERN: Front Controller

WHAT IS THE FRONT CONTROLLER PATTERN?
---------------------------------------
All HTTP requests enter through one file (this file). The router examines
the URL path and delegates to the correct sub-router (each app's urls.py).
No request ever reaches a Controller without passing through here first.

This means:
  • ONE place to see every API endpoint in the project
  • ONE place to add global URL middleware or rate-limiting
  • URL changes affect ONLY this file and the relevant app's urls.py

URL VERSIONING (/api/v1/):
  The /api/v1/ prefix allows us to launch /api/v2/ later with breaking
  changes while the original v1 clients keep working. Mobile apps cached
  with an older version don't break on the day we refactor the API.

APP ROUTING STRUCTURE:
  /api/v1/auth/        → apps/users/urls.py         (authentication, profiles)
  /api/v1/products/    → apps/products/urls.py       (catalogue, search)
  /api/v1/inventory/   → apps/inventory/urls.py      (stock management)
  /api/v1/cart/        → apps/cart/urls.py           (shopping cart)
  /api/v1/orders/      → apps/orders/urls.py         (order lifecycle)
  /api/v1/payments/    → apps/payments/urls.py       (gateway integration)
  /api/v1/pricing/     → apps/pricing/urls.py        (coupons)
  /api/v1/notifications/ → apps/notifications/urls.py
  /api/v1/reviews/     → apps/reviews/urls.py        (product reviews)
  /api/v1/analytics/   → apps/analytics/urls.py      (dashboard data)
  /api/v1/newsletter/  → apps/newsletter/urls.py     (email subscriptions)
"""
import re
from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, re_path, include
from django.conf import settings
from django.conf.urls.static import static
from django.utils.cache import patch_cache_control
from django.views.static import serve as static_serve
from core.db_manager import DatabaseManager
from core.spa import serve_frontend


def health_check(request):
    """GET /health/ — for load balancers / uptime monitors. No auth, no
    app-level dependencies beyond the database itself being reachable."""
    healthy = DatabaseManager().is_healthy()
    return JsonResponse({'status': 'ok' if healthy else 'unhealthy'}, status=200 if healthy else 503)


def _serve_media_cached(request, path, document_root):
    # Self-host only (see below) — django.views.static.serve() sets no
    # Cache-Control at all, so every page view re-downloads every product
    # photo from scratch over the host's home upload bandwidth. Django's
    # storage renames a file rather than overwriting on a name collision,
    # so a given media URL only ever points at one piece of content —
    # caching it long-term is safe.
    response = static_serve(request, path, document_root=document_root)
    patch_cache_control(response, public=True, max_age=60 * 60 * 24 * 30)  # 30 days
    return response


urlpatterns = [
    path('health/', health_check, name='health-check'),
    # Django's own built-in admin site — deliberately NOT at /admin/.
    # The React app's own admin panel also lives at /admin/* client-side
    # routes, and Django admin ships a catch_all_view (4.1+) that intercepts
    # ANY unmatched path under /admin/ and redirects to ITS OWN login before
    # our SPA catch-all below ever runs. That only stayed invisible because
    # every /admin/* page was always reached via client-side React Router
    # navigation (which never hits the server) — a direct link, bookmark, or
    # hard refresh on any admin page would 302 to Django's login instead of
    # loading the app. django-admin/ avoids the prefix collision entirely.
    path('django-admin/', admin.site.urls),

    # API v1 — all app routes are namespaced under /api/v1/
    path('api/v1/auth/',          include('apps.users.urls')),
    path('api/v1/products/',      include('apps.products.urls')),
    path('api/v1/inventory/',     include('apps.inventory.urls')),
    path('api/v1/cart/',          include('apps.cart.urls')),
    path('api/v1/orders/',        include('apps.orders.urls')),
    path('api/v1/payments/',      include('apps.payments.urls')),
    path('api/v1/pricing/',       include('apps.pricing.urls')),
    path('api/v1/notifications/', include('apps.notifications.urls')),
    path('api/v1/reviews/',       include('apps.reviews.urls')),
    path('api/v1/analytics/',     include('apps.analytics.urls')),
    path('api/v1/newsletter/',    include('apps.newsletter.urls')),
    path('api/v1/wishlist/',      include('apps.users.wishlist_urls')),
    path('api/v1/support/',       include('apps.support.urls')),
    path('api/v1/music/',         include('apps.music.urls')),
    path('api/v1/settings/',      include('apps.site_settings.urls')),
]

# Serve media files in development.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Self-host only: same idea, but django.conf.urls.static.static() has its
# own internal `if not settings.DEBUG: return []` guard, so it silently
# no-ops here even with SERVE_MEDIA_LOCALLY set — build the pattern
# directly instead, the same way static() does internally.
elif getattr(settings, 'SERVE_MEDIA_LOCALLY', False):
    media_prefix = settings.MEDIA_URL.lstrip('/')
    urlpatterns += [
        re_path(r'^%s(?P<path>.*)$' % re.escape(media_prefix), _serve_media_cached, {'document_root': settings.MEDIA_ROOT}),
    ]

# Self-host only: serve the built React app for every route not already
# matched above. MUST stay last — it's a catch-all.
if getattr(settings, 'SERVE_FRONTEND_LOCALLY', False):
    urlpatterns += [re_path(r'^(?P<path>.*)$', serve_frontend)]
