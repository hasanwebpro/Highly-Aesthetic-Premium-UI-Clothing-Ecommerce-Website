import { useSiteSettings } from '../../hooks/useSiteSettings';
import BrandWordmark from '../brand/BrandWordmark';

// Shown to non-admin visitors when maintenance_mode is on. Note: this is a
// FRONTEND-only gate — it hides the storefront UI, it does not block direct
// API access. That's an intentional, disclosed scope boundary (see
// PublicLayout.jsx), not an oversight.
export default function MaintenancePage({ settingsOverride } = {}) {
  const { store_name, logo_url, maintenance_message, maintenance_background_image_url } = useSiteSettings(settingsOverride);

  // No image (or removed) → the exact same gradient this page has always
  // used. With an image, the same gradient colors are layered on top of it
  // at reduced opacity, purely so the white text/message stays legible over
  // an arbitrary photo — the default look never changes.
  const backgroundStyle = maintenance_background_image_url
    ? {
        backgroundImage: `linear-gradient(135deg, rgba(7,1,26,0.82) 0%, rgba(26,4,48,0.82) 45%, rgba(10,26,46,0.82) 100%), url(${maintenance_background_image_url})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : { background: 'linear-gradient(135deg, #07011a 0%, #1a0430 45%, #0a1a2e 100%)' };

  return (
    <div
      className="min-h-screen flex items-center justify-center text-center px-6 relative isolate overflow-hidden text-white"
      style={backgroundStyle}
    >
      <div className="absolute inset-0 -z-10 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 50% 45% at 50% 15%, rgba(0,210,210,0.16) 0%, transparent 65%)' }} />
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")` }} />

      <div className="max-w-lg animate-fade-in-up">
        {logo_url ? (
          <img src={logo_url} alt={store_name} className="h-10 w-auto object-contain mx-auto mb-10" />
        ) : (
          <span className="font-display text-3xl font-bold tracking-tight">
            <BrandWordmark name={store_name} />
          </span>
        )}

        <div className="mt-10 mb-6 flex items-center justify-center gap-2.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
          </span>
          <span className="text-xs font-semibold tracking-[0.25em] uppercase" style={{ color: 'rgba(255,255,255,0.6)' }}>
            Under Maintenance
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-snug" style={{ color: 'rgba(255,255,255,0.95)' }}>
          {maintenance_message}
        </h1>

        <p className="mt-6 text-sm" style={{ color: 'rgba(255,255,255,0.45)' }}>
          Thanks for your patience.
        </p>
      </div>
    </div>
  );
}
