"""
Serves the built React app (frontend/dist) directly from Django — normally
nginx's job, but the self-host setup (see config/settings/selfhost.py) runs
no reverse proxy, just gunicorn, so this is what makes one process the
whole site.

Reuses Django's own static-file serving view (django.views.static.serve) —
the same code that already powers MEDIA_URL in local dev — rather than
hand-rolling file reads. It's explicitly documented as unfit for
high-traffic production, which is exactly the tradeoff selfhost.py accepts.

CACHING MATTERS A LOT HERE:
----------------------------
static.serve() sets no Cache-Control at all by default — every request
re-downloads the file from scratch. In a self-host setup that traffic goes
out over the HOST'S OWN HOME UPLOAD BANDWIDTH (there's no CDN in front of
this), so re-downloading the same JS bundle / product photos on every page
view is the single biggest thing making the site feel slow. Vite's hashed
filenames (index-<hash>.js) make this safe: the URL only ever points at one
immutable file, so it's fine to cache it essentially forever. index.html
itself is the one exception — it's what references those hashed filenames,
so it must always be revalidated or a rebuild's new bundle never gets picked
up by returning visitors.
"""
from django.conf import settings
from django.http import Http404
from django.utils.cache import patch_cache_control
from django.views.static import serve as static_serve

# Vite's content-hashed filenames never change meaning — safe to cache for a
# long time. index.html has no hash and must always be revalidated so a
# rebuild's new asset references actually reach returning visitors.
_IMMUTABLE_MAX_AGE = 60 * 60 * 24 * 365  # 1 year


def serve_frontend(request, path=''):
    dist_dir = settings.FRONTEND_DIST_DIR
    requested = dist_dir / path if path else None

    # Serve the real file if the build actually has one at this path
    # (JS/CSS bundles, favicon, images copied from frontend/public/).
    if requested and requested.is_file():
        response = static_serve(request, path, document_root=str(dist_dir))
        if path != 'index.html':
            patch_cache_control(response, public=True, max_age=_IMMUTABLE_MAX_AGE, immutable=True)
        else:
            patch_cache_control(response, no_cache=True)
        return response

    # Anything else (client-side routes like /products/some-slug, or the
    # bare "/") falls back to index.html so React Router can take over —
    # the same job nginx's `try_files $uri /index.html` does in production.
    if not (dist_dir / 'index.html').exists():
        raise Http404(
            'Frontend build not found. Run `npm run build` in frontend/ first.'
        )
    response = static_serve(request, 'index.html', document_root=str(dist_dir))
    patch_cache_control(response, no_cache=True)
    return response
