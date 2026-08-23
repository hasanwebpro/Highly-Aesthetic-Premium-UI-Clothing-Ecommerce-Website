import { useEffect, Suspense, lazy } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import SupportChat from '../support/SupportChat';
import BackgroundMusicPlayer from './BackgroundMusicPlayer';
import TrackingScripts from './TrackingScripts';
import MaintenancePage from './MaintenancePage';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import { getFontPairing } from '../../constants/fontPairings';
import { useAuth } from '../../context/AuthContext';
import { useIsMobileStorefront } from '../../hooks/useIsMobileStorefront';

// Code-split: desktop visitors never download the mobile shell's JS, and
// vice versa — only whichever chrome actually renders gets fetched.
const MobileShell = lazy(() => import('./mobile/MobileShell'));

export default function PublicLayout() {
  const { favicon_url, font_pairing, maintenance_mode } = useSiteSettings();
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const isMobile = useIsMobileStorefront();

  // Global, not per-page (unlike useSEO's title/meta) — the favicon doesn't
  // vary by route, so it's set once here rather than duplicated per page.
  useEffect(() => {
    if (!favicon_url) return; // keep index.html's static default
    let link = document.querySelector('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = favicon_url;
  }, [favicon_url]);

  // Sets --font-heading/--font-body on <html>, which tailwind.config.js's
  // fontFamily.display/sans and index.css's base rules read via var(...).
  // Unset (or the default pairing) resolves to the exact original hardcoded
  // fonts, so this can never leave the site in a broken/blank state.
  useEffect(() => {
    const pairing = getFontPairing(font_pairing);
    document.documentElement.style.setProperty('--font-heading', pairing.heading);
    document.documentElement.style.setProperty('--font-body', pairing.body);
  }, [font_pairing]);

  // Frontend-only gate: hides the storefront UI behind MaintenancePage.
  // Deliberately does NOT block API access — that would need a backend
  // middleware that can tell JWT-authenticated admin requests apart from
  // anonymous ones, which risks locking admins out of their own toggle if
  // gotten wrong. Logged-in admins and /login itself always bypass, so
  // turning maintenance mode back off is never blocked.
  const isAdmin = isAuthenticated && user?.role === 'admin';
  const showMaintenance = maintenance_mode && !isAdmin && location.pathname !== '/login';

  if (showMaintenance) {
    return <MaintenancePage />;
  }

  // Adaptive, not responsive: a genuinely separate mobile UI (its own
  // top bar + bottom tab nav, not a shrunk Navbar/Footer), not a CSS
  // reflow of the desktop chrome. The desktop branch below is completely
  // untouched — same JSX as before this existed.
  if (isMobile) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-white" />}>
        <MobileShell>
          <Outlet />
        </MobileShell>
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <SupportChat />
      <BackgroundMusicPlayer />
      <TrackingScripts />
    </div>
  );
}
