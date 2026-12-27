/**
 * MobileShell — the storefront's mobile-native chrome: a compact top bar
 * (logo + search + menu) and a fixed bottom tab bar (Home / Shop / Cart /
 * Account), the pattern real shopping apps use — not a shrunk desktop
 * Navbar. Deliberately separate from Navbar/Footer (which stay untouched
 * for desktop) rather than a responsive variant of them, per the adaptive-
 * design decision: same data hooks, own presentation.
 *
 * SupportChat and the WhatsApp button render here too, with `mobile` set so
 * they sit above the tab bar instead of at the screen edge (see SupportChat's
 * own `mobile` prop). BackgroundMusicPlayer has no visible UI at all — it's
 * just an <audio> element — so it needs no positioning, only mounting.
 */
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useCart } from '../../../context/CartContext';
import { useSiteSettings } from '../../../hooks/useSiteSettings';
import CartDrawer from '../../cart/CartDrawer';
import TrackingScripts from '../TrackingScripts';
import SupportChat from '../../support/SupportChat';
import BackgroundMusicPlayer from '../BackgroundMusicPlayer';
import BrandWordmark from '../../brand/BrandWordmark';

const MENU_LINKS = [
  { label: "Women's Fashion", to: '/category/women' },
  { label: "Men's Fashion", to: '/category/men' },
  { label: "Kids' Wear", to: '/category/kids' },
  { label: 'Accessories', to: '/category/accessories' },
  { label: 'Sale', to: '/category/sale' },
  { label: 'New In', to: '/products?ordering=-created_at' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

function TabIcon({ d, className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export default function MobileShell({ children }) {
  const { store_name, logo_url } = useSiteSettings();
  const { isAuthenticated, user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* ── Top bar ─────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 flex items-center justify-between h-14 px-4 bg-white/90 backdrop-blur-md border-b border-neutral-100">
        <Link to="/" className="flex-shrink-0">
          {logo_url ? (
            <img src={logo_url} alt={store_name} className="h-7 w-auto object-contain" />
          ) : (
            <span className="font-display text-xl font-bold text-ink-900">
              <BrandWordmark name={store_name} />
            </span>
          )}
        </Link>
        <div className="flex items-center gap-1">
          <Link to="/search" aria-label="Search"
            className="w-10 h-10 flex items-center justify-center rounded-full text-ink-700 active:bg-neutral-100">
            <TabIcon className="w-5 h-5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </Link>
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu"
            className="w-10 h-10 flex items-center justify-center rounded-full text-ink-700 active:bg-neutral-100">
            <TabIcon className="w-5 h-5" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />
          </button>
        </div>
      </header>

      {/* ── Content ─────────────────────────────────────────────── */}
      <main className="flex-1 pb-16">
        {children}
      </main>

      {/* ── Bottom tab bar ──────────────────────────────────────── */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-stretch bg-white border-t border-neutral-100"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <NavLink to="/" end
          className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium ${isActive ? 'text-brand-600' : 'text-neutral-400'}`}>
          <TabIcon className="w-5 h-5" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          Home
        </NavLink>
        <NavLink to="/products"
          className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium ${isActive ? 'text-brand-600' : 'text-neutral-400'}`}>
          <TabIcon className="w-5 h-5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          Shop
        </NavLink>
        <button type="button" onClick={() => setCartOpen(true)}
          className="flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium text-neutral-400 relative">
          <span className="relative">
            <TabIcon className="w-5 h-5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            {itemCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-brand-500 text-white text-[9px] font-bold flex items-center justify-center">
                {itemCount > 9 ? '9+' : itemCount}
              </span>
            )}
          </span>
          Cart
        </button>
        <NavLink to={isAuthenticated ? '/account/orders' : '/login'}
          className={({ isActive }) => `flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium ${isActive ? 'text-brand-600' : 'text-neutral-400'}`}>
          <TabIcon className="w-5 h-5" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
          Account
        </NavLink>
      </nav>

      {/* ── Menu sheet ──────────────────────────────────────────── */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-white animate-fade-in">
          <div className="flex items-center justify-between h-14 px-4 border-b border-neutral-100 flex-shrink-0">
            <span className="font-display text-lg font-bold text-ink-900">Menu</span>
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu"
              className="w-10 h-10 flex items-center justify-center rounded-full text-ink-700 active:bg-neutral-100">
              <TabIcon className="w-5 h-5" d="M6 18L18 6M6 6l12 12" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {MENU_LINKS.map((item) => (
              <Link key={item.label} to={item.to} onClick={() => setMenuOpen(false)}
                className="block py-3.5 text-base font-medium text-ink-900 border-b border-neutral-50">
                {item.label}
              </Link>
            ))}
            <div className="mt-4 pt-4">
              {isAuthenticated ? (
                <>
                  <p className="text-xs text-neutral-400 mb-3">Signed in as {user?.email}</p>
                  <button type="button" onClick={handleLogout}
                    className="w-full text-left py-3 text-base font-medium text-red-600">
                    Sign out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link to="/login" onClick={() => setMenuOpen(false)}
                    className="w-full text-center py-3 rounded-xl border border-neutral-200 font-semibold text-ink-900">
                    Sign in
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)}
                    className="w-full text-center py-3 rounded-xl bg-ink-900 text-white font-semibold">
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
      <TrackingScripts />
      <SupportChat mobile />
      <BackgroundMusicPlayer />
    </div>
  );
}
