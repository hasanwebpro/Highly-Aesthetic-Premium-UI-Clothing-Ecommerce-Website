import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { useAdminTheme } from '../../components/layout/AdminLayout';
import { siteSettingsApi } from '../../api/siteSettings.api';
import { useSiteSettings } from '../../hooks/useSiteSettings';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';
import HeroSection from '../../components/sections/HeroSection';
import MaintenancePage from '../../components/layout/MaintenancePage';
import { SECTION_COMPONENTS } from '../../components/sections/homepageSectionRegistry';
import { FONT_PAIRINGS, DEFAULT_FONT_PAIRING, getFontPairing } from '../../constants/fontPairings';

// ── Tab icons (match AdminLayout's nav icon style: 24 viewBox, stroke) ──────
const ICONS = {
  brand: <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />,
  homepage: <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />,
  business: <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0" />,
  navigation: <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5" />,
  operations: <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28z" />,
  seo: <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m-3-3h6" />,
};

const TABS = [
  { key: 'brand',      label: 'Brand Identity' },
  { key: 'homepage',   label: 'Homepage' },
  { key: 'business',   label: 'Business & Policies' },
  { key: 'navigation', label: 'Navigation & Footer' },
  { key: 'operations', label: 'Operations' },
  { key: 'seo',        label: 'SEO & Tracking' },
];

function TabIcon({ tabKey, className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      {ICONS[tabKey]}
    </svg>
  );
}

// ── Modern drag-and-drop image upload zone with live preview ───────────────
function ImageDropzone({ HW, label, hint, shape, currentUrl, onSelect, onRemove }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const isCircle = shape === 'circle';

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onSelect(file);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="label-dark !mb-0">{label}</label>
        {currentUrl && (
          <button type="button" onClick={onRemove}
            className="text-[11px] font-medium cursor-pointer transition-colors"
            style={{ color: '#ef4444' }}>
            Remove
          </button>
        )}
      </div>
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`relative group cursor-pointer overflow-hidden transition-all duration-200 ${isCircle ? 'w-20 h-20 rounded-full' : 'w-full h-28 rounded-xl'}`}
        style={{
          background: HW.hover,
          border: `1.5px dashed ${dragOver ? HW.activeBorder : HW.cardBorder}`,
          boxShadow: dragOver ? `0 0 0 4px ${HW.accentBg}` : 'none',
        }}
      >
        <input ref={inputRef} type="file" accept="image/*" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onSelect(f); e.target.value = ''; }} />

        {currentUrl ? (
          <>
            <img src={currentUrl} alt={label} className={`w-full h-full ${isCircle ? 'object-cover' : 'object-contain p-3'}`} />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ background: 'rgba(0,0,0,0.55)' }}>
              <span className="text-[11px] font-semibold text-white">Click to replace</span>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke={HW.dimmed} strokeWidth={1.6}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l-3.75 3.75M12 9.75l3.75 3.75M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
            </svg>
            {!isCircle && <span className="text-[11px] font-medium" style={{ color: HW.dimmed }}>Drop image or click</span>}
          </div>
        )}
      </div>
      {hint && <p className="text-[11px] mt-1.5" style={{ color: HW.dimmed }}>{hint}</p>}
    </div>
  );
}

// ── Shared: shrinks real page content to fit a preview panel using
// transform:scale — deliberately NOT CSS zoom. `zoom` doesn't establish a
// containing block for `position:fixed` descendants, so the real Navbar
// (which is fixed-positioned) would escape the frame and overlay the
// actual admin page; `transform` does contain it correctly. Scale is
// computed from the panel's live width via ResizeObserver, so the preview
// always fills the panel edge-to-edge instead of leaving blank space.
function ScaledPreviewFrame({ children, previewWidth = 1280, maxHeight = 640, cssVars }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const [scale, setScale] = useState(0.3);
  const [naturalHeight, setNaturalHeight] = useState(0);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const update = () => { if (outer.clientWidth > 0) setScale(outer.clientWidth / previewWidth); };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [previewWidth]);

  useEffect(() => {
    const inner = innerRef.current;
    if (!inner) return;
    const update = () => setNaturalHeight(inner.scrollHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={outerRef} style={{ maxHeight, overflowY: 'auto', overflowX: 'hidden', background: '#ffffff' }}>
      {/* The admin shell's own CSS (.admin-shell h1/h2/h3/h4 font-family,
          .admin-shell text-shadow) cascades into any real DOM nested inside
          it, including this preview — silently swapping the storefront's
          actual Cormorant/Montserrat fonts for the admin's Inter and adding
          an unwanted text-shadow. This scoped reset undoes exactly those two
          leaks so the preview's typography matches the real site, not the
          admin panel around it. */}
      <style>{`
        .real-preview-scope, .real-preview-scope * { text-shadow: none !important; }
        .real-preview-scope h1, .real-preview-scope h2, .real-preview-scope h3, .real-preview-scope h4 {
          font-family: var(--font-heading, 'Cormorant', 'Playfair Display', Georgia, serif) !important;
        }
        .real-preview-scope, .real-preview-scope input, .real-preview-scope select,
        .real-preview-scope textarea, .real-preview-scope button {
          font-family: var(--font-body, 'Montserrat', system-ui, sans-serif) !important;
        }
      `}</style>
      <div style={{ width: scale * previewWidth, height: naturalHeight * scale, overflow: 'hidden', ...cssVars }}>
        <div ref={innerRef} className="real-preview-scope"
          style={{ width: previewWidth, transform: `scale(${scale})`, transformOrigin: 'top left', pointerEvents: 'none' }}>
          {children}
        </div>
      </div>
    </div>
  );
}

// ── Real live preview — the ACTUAL Navbar + HeroSection + Footer
// components, fed the current DRAFT form values via settingsOverride so
// edits show instantly, without ever touching the shared query cache
// (see useSiteSettings' `override` param) — so a half-typed store name
// never leaks onto the real storefront elsewhere in the app.
function BrandPreview({ HW, override, fontPairingKey }) {
  const pairing = getFontPairing(fontPairingKey);
  const cssVars = { '--font-heading': pairing.heading, '--font-body': pairing.body };
  return (
    <div className="sticky top-5 rounded-2xl overflow-hidden" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
      <div className="flex items-center gap-1.5 px-3.5 py-2.5" style={{ borderBottom: `1px solid ${HW.cardBorder}`, background: HW.hover }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#ef4444' }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#f59e0b' }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#10b981' }} />
        <div className="ml-2.5 flex-1 flex items-center gap-1.5 px-2.5 py-1 rounded-md" style={{ background: HW.card }}>
          {override.favicon_url
            ? <img src={override.favicon_url} alt="" className="w-3 h-3 rounded-sm object-cover" />
            : <span className="w-3 h-3 rounded-sm" style={{ background: HW.dimmed }} />}
          <span className="text-[10px] truncate" style={{ color: HW.dimmed }}>yourstore.com — live</span>
        </div>
      </div>
      <ScaledPreviewFrame cssVars={cssVars}>
        <Navbar settingsOverride={override} />
        <HeroSection settingsOverride={override} />
        <Footer settingsOverride={override} />
      </ScaledPreviewFrame>
    </div>
  );
}

function BrandIdentityTab({ HW }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ store_name: '', tagline: '', hero_tagline: '', font_pairing: DEFAULT_FONT_PAIRING });
  const [logoFile, setLogoFile] = useState(null);
  const [faviconFile, setFaviconFile] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [removeFavicon, setRemoveFavicon] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: () => siteSettingsApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (data && !hydrated) {
      setForm({
        store_name: data.store_name || '',
        tagline: data.tagline || '',
        hero_tagline: data.hero_tagline || '',
        font_pairing: data.font_pairing || DEFAULT_FONT_PAIRING,
      });
      setHydrated(true);
    }
  }, [data, hydrated]);

  const isDirty = useMemo(() => {
    if (!data) return false;
    return (
      form.store_name !== (data.store_name || '') ||
      form.tagline !== (data.tagline || '') ||
      form.hero_tagline !== (data.hero_tagline || '') ||
      form.font_pairing !== (data.font_pairing || DEFAULT_FONT_PAIRING) ||
      !!logoFile || !!faviconFile || removeLogo || removeFavicon
    );
  }, [form, data, logoFile, faviconFile, removeLogo, removeFavicon]);

  const saveMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('Brand identity saved');
      setLogoFile(null);
      setFaviconFile(null);
      setRemoveLogo(false);
      setRemoveFavicon(false);
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save changes'),
  });

  const handleSave = (e) => {
    e.preventDefault();
    const payload = { ...form };
    if (logoFile) payload.logo = logoFile;
    if (faviconFile) payload.favicon = faviconFile;
    if (removeLogo) payload.logo = '';
    if (removeFavicon) payload.favicon = '';
    saveMutation.mutate(payload);
  };

  const logoPreviewUrl = logoFile ? URL.createObjectURL(logoFile) : (removeLogo ? null : data?.logo_url);
  const faviconPreviewUrl = faviconFile ? URL.createObjectURL(faviconFile) : (removeFavicon ? null : data?.favicon_url);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-2">
          {[...Array(3)].map((_, i) => <div key={i} className="h-16 rounded-2xl animate-pulse" style={{ background: HW.card }} />)}
        </div>
        <div className="lg:col-span-2 h-80 rounded-2xl animate-pulse" style={{ background: HW.card }} />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">

      {/* Form column */}
      <div className="lg:col-span-3 space-y-5">

        <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: HW.accentBg }}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 4.5a3 3 0 013-3h9a3 3 0 013 3v15l-7.5-3.75L4.5 19.5v-15z" />
              </svg>
            </div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Store Info</h2>
          </div>

          <div>
            <label className="label-dark">Store name</label>
            <input type="text" className="input-dark" placeholder="Bukhari’s"
              value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} />
          </div>

          <div>
            <label className="label-dark">Tagline</label>
            <input type="text" className="input-dark" placeholder="Premium Fashion Pakistan"
              value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
            <p className="text-[11px] mt-1.5" style={{ color: HW.dimmed }}>Shown in the footer, page titles, and search results</p>
          </div>

          <div>
            <label className="label-dark">Hero tagline</label>
            <input type="text" className="input-dark" placeholder="Dress to Express Yourself"
              value={form.hero_tagline} onChange={(e) => setForm({ ...form, hero_tagline: e.target.value })} />
            <p className="text-[11px] mt-1.5" style={{ color: HW.dimmed }}>Shown in the homepage hero banner</p>
          </div>
        </div>

        <div className="rounded-2xl p-6 space-y-4" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: HW.accentBg }}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12h15m-15 5.25h15M5.25 6.75h13.5" />
              </svg>
            </div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Typography</h2>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {Object.entries(FONT_PAIRINGS).map(([key, pairing]) => {
              const isActive = form.font_pairing === key;
              return (
                <button key={key} type="button" onClick={() => setForm({ ...form, font_pairing: key })}
                  className="text-left p-3.5 rounded-xl cursor-pointer transition-all duration-150"
                  style={{
                    background: isActive ? HW.accentBg : HW.hover,
                    border: `1.5px solid ${isActive ? HW.activeBorder : 'transparent'}`,
                  }}>
                  <p className="text-lg leading-none mb-1.5 truncate" style={{ fontFamily: pairing.heading, color: HW.text }}>Aa</p>
                  <p className="text-[11px] font-semibold" style={{ color: HW.text }}>{pairing.label}</p>
                  <p className="text-[10px] mt-0.5 leading-snug" style={{ color: HW.dimmed, fontFamily: pairing.body }}>{pairing.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: HW.accentBg }}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M18 10.5h.008v.008H18V10.5zm-12 9h12a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0018 4.5H6a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 006 19.5z" />
              </svg>
            </div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Brand Media</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <ImageDropzone HW={HW} label="Logo" shape="rect"
              hint="Replaces the text store name in the navbar & footer"
              currentUrl={logoPreviewUrl}
              onSelect={(f) => { setLogoFile(f); setRemoveLogo(false); }}
              onRemove={() => { setLogoFile(null); setRemoveLogo(true); }} />

            <ImageDropzone HW={HW} label="Favicon" shape="circle"
              hint="Browser tab icon"
              currentUrl={faviconPreviewUrl}
              onSelect={(f) => { setFaviconFile(f); setRemoveFavicon(false); }}
              onRemove={() => { setFaviconFile(null); setRemoveFavicon(true); }} />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={saveMutation.isLoading || !isDirty}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: HW.activeBorder, color: '#fff', boxShadow: isDirty ? `0 6px 20px -6px ${HW.activeBorder}` : 'none' }}>
            {saveMutation.isLoading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Saving…
              </>
            ) : justSaved ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                Saved
              </>
            ) : 'Save Changes'}
          </button>
          {isDirty && !saveMutation.isLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: HW.dimmed }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#f59e0b' }} />
              Unsaved changes
            </span>
          )}
        </div>
      </div>

      {/* Live preview column */}
      <div className="lg:col-span-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: HW.dimmed }}>Live preview — real page, real data</p>
        <BrandPreview HW={HW} override={{
          store_name: form.store_name,
          tagline: form.tagline,
          hero_tagline: form.hero_tagline,
          logo_url: logoPreviewUrl,
          favicon_url: faviconPreviewUrl,
        }} fontPairingKey={form.font_pairing} />
      </div>
    </form>
  );
}

// ── Tier 2: Hero banner background media (image / GIF / video, with history) ─
function HeroMediaSection({ HW }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const { data: history, isLoading } = useQuery({
    queryKey: ['admin-hero-media'],
    queryFn: () => siteSettingsApi.getHeroMediaHistory().then((r) => r.data?.results || r.data || []),
  });

  const uploadMutation = useMutation({
    mutationFn: (file) => siteSettingsApi.uploadHeroMedia(file),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-hero-media']);
      queryClient.invalidateQueries(['public-hero-media']);
      toast.success('Hero banner updated');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Upload failed'),
  });

  const activateMutation = useMutation({
    mutationFn: (id) => siteSettingsApi.activateHeroMedia(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-hero-media']);
      queryClient.invalidateQueries(['public-hero-media']);
      toast.success('Hero banner switched');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not switch'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => siteSettingsApi.deleteHeroMedia(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-hero-media']);
      toast.success('Removed from history');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not delete'),
  });

  const clearActiveMutation = useMutation({
    mutationFn: () => siteSettingsApi.clearActiveHeroMedia(),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-hero-media']);
      queryClient.invalidateQueries(['public-hero-media']);
      toast.success('Banner removed — back to the default gradient');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not remove banner'),
  });

  const handleFile = (file) => {
    if (file) uploadMutation.mutate(file);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const active = history?.find((m) => m.is_active);
  const historyRest = history?.filter((m) => !m.is_active) || [];
  const busy = uploadMutation.isLoading;

  return (
    <div className="rounded-2xl p-6" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M18 10.5h.008v.008H18V10.5zm-12 9h12a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0018 4.5H6a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 006 19.5z" />
          </svg>
        </div>
        <div>
          <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Hero Banner</h2>
          <p className="text-[11px]" style={{ color: HW.dimmed }}>Image, GIF, or video — the glow, grain & text stay exactly the same</p>
        </div>
      </div>

      {/* Upload / current media */}
      <div
        onClick={() => !busy && fileInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className="relative cursor-pointer overflow-hidden transition-all duration-200 rounded-xl mb-4"
        style={{
          height: 150,
          background: 'linear-gradient(135deg, #1a1625, #241a2e)',
          border: `1.5px dashed ${dragOver ? HW.activeBorder : HW.cardBorder}`,
          boxShadow: dragOver ? `0 0 0 4px ${HW.accentBg}` : 'none',
        }}>
        <input ref={fileInputRef} type="file" accept="image/*,video/*" className="hidden"
          onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }} />

        {active && (
          active.media_type === 'video' ? (
            <video src={active.file_url} className="absolute inset-0 w-full h-full object-cover opacity-70" autoPlay muted loop playsInline />
          ) : (
            <img src={active.file_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
          )
        )}

        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5" style={{ background: 'rgba(0,0,0,0.4)' }}>
          {busy ? (
            <>
              <svg className="w-5 h-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
              </svg>
              <span className="text-[11px] font-semibold text-white">Uploading…</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l-3.75 3.75M12 9.75l3.75 3.75M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z" />
              </svg>
              <span className="text-[11px] font-semibold text-white">{active ? 'Drop or click to replace' : 'Drop image, GIF, or video'}</span>
              <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.55)' }}>Images/GIFs up to 15MB · Video up to 60MB</span>
            </>
          )}
        </div>

        {!active && !busy && (
          <span className="absolute top-2.5 left-2.5 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full" style={{ background: 'rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.7)' }}>
            Using default gradient
          </span>
        )}

        {active && !busy && (
          <button type="button"
            onClick={(e) => { e.stopPropagation(); clearActiveMutation.mutate(); }}
            disabled={clearActiveMutation.isLoading}
            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full cursor-pointer transition-colors disabled:opacity-50"
            style={{ background: 'rgba(239,68,68,0.85)', color: '#fff' }}>
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
            {clearActiveMutation.isLoading ? 'Removing…' : 'Remove'}
          </button>
        )}
      </div>

      {/* History */}
      {isLoading ? (
        <div className="flex gap-2">
          {[...Array(4)].map((_, i) => <div key={i} className="w-16 h-16 rounded-lg animate-pulse flex-shrink-0" style={{ background: HW.hover }} />)}
        </div>
      ) : historyRest.length > 0 && (
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: HW.dimmed }}>Previously used — click to switch back</p>
          <div className="flex gap-2 flex-wrap">
            {historyRest.map((m) => (
              <div key={m.id}
                onClick={() => !activateMutation.isLoading && activateMutation.mutate(m.id)}
                className="relative group w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 cursor-pointer transition-transform hover:scale-105"
                style={{ border: `1px solid ${HW.cardBorder}` }}>
                {m.media_type === 'video' ? (
                  <video src={m.file_url} className="w-full h-full object-cover" muted />
                ) : (
                  <img src={m.file_url} alt="" className="w-full h-full object-cover" />
                )}
                {m.media_type === 'video' && (
                  <div className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}>
                    <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  </div>
                )}
                <div className="absolute inset-0 hidden group-hover:flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.55)' }}>
                  <span className="text-[9px] font-semibold text-white">Use this</span>
                </div>
                <button type="button" onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(m.id); }}
                  className="absolute top-1 left-1 w-4 h-4 rounded-full hidden group-hover:flex items-center justify-center cursor-pointer"
                  style={{ background: 'rgba(0,0,0,0.6)' }}>
                  <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tier 2: Hero character art (the glowing figure beside the headline) ─────
function HeroCharacterSection({ HW }) {
  const queryClient = useQueryClient();
  const [offsetX, setOffsetX] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: () => siteSettingsApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (data && !hydrated) {
      setOffsetX(data.hero_character_offset_x ?? 0);
      setHydrated(true);
    }
  }, [data, hydrated]);

  const isDirty = data ? offsetX !== (data.hero_character_offset_x ?? 0) : false;

  // Image upload/remove stays immediate (as before) — only the position
  // slider gets a draft-then-Save flow, since dragging fires many times a
  // second and shouldn't hit the API on every tick.
  const imageMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('Hero character art updated');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save changes'),
  });

  const positionMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('Position saved');
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save position'),
  });

  const currentUrl = data?.hero_character_image_url;

  return (
    <form onSubmit={(e) => { e.preventDefault(); positionMutation.mutate({ hero_character_offset_x: offsetX }); }}
      className="rounded-2xl p-6" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
      <div className="flex items-center gap-2 mb-4">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
          </svg>
        </div>
        <div>
          <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Hero Character Art</h2>
          <p className="text-[11px]" style={{ color: HW.dimmed }}>The glowing figure beside the headline — image or GIF. Same glow & entrance animation either way.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
        <div className="lg:col-span-3 space-y-5">
          <div className="max-w-[200px]">
            <ImageDropzone HW={HW} label="Artwork" shape="rect"
              hint={currentUrl ? 'Custom artwork — remove to go back to the default' : 'Using the default artwork'}
              currentUrl={currentUrl}
              onSelect={(f) => imageMutation.mutate({ hero_character_image: f })}
              onRemove={() => imageMutation.mutate({ hero_character_image: '' })} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="label-dark !mb-0">Position</label>
              <span className="text-[11px] font-mono" style={{ color: HW.dimmed }}>
                {offsetX === 0 ? 'Default' : offsetX > 0 ? `${offsetX}px right` : `${Math.abs(offsetX)}px left`}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-semibold flex-shrink-0" style={{ color: HW.dimmed }}>← Left</span>
              <input type="range" min={-300} max={300} step={10} value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="flex-1" style={{ accentColor: HW.activeBorder }} />
              <span className="text-[10px] font-semibold flex-shrink-0" style={{ color: HW.dimmed }}>Right →</span>
            </div>
            <p className="text-[11px] mt-1.5" style={{ color: HW.dimmed }}>Only visible on desktop widths (≥1024px) — same as the character art itself</p>
          </div>

          <div className="flex items-center gap-3">
            <SaveButton HW={HW} isLoading={positionMutation.isLoading} justSaved={justSaved} disabled={!isDirty} label="Save Position" />
            <UnsavedBadge HW={HW} show={isDirty && !positionMutation.isLoading} />
          </div>
        </div>

        <div className="lg:col-span-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: HW.dimmed }}>Live preview</p>
          <div className="sticky top-5 rounded-2xl overflow-hidden" style={{ border: `1px solid ${HW.cardBorder}` }}>
            <ScaledPreviewFrame maxHeight={420}>
              <HeroSection settingsOverride={{ hero_character_image_url: currentUrl, hero_character_offset_x: offsetX }} />
            </ScaledPreviewFrame>
          </div>
        </div>
      </div>
    </form>
  );
}

// ── Tier 2: Homepage section visibility + order ─────────────────────────────

// One icon + one-line description per section — makes the editor list
// scannable at a glance instead of just a stack of identical rows.
const SECTION_META = {
  stats: {
    desc: 'Trust numbers — customers, brands, products, delivery rate',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />,
  },
  trending_categories: {
    desc: 'Shop-by-category tiles',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />,
  },
  cta_banner: {
    desc: 'Two promo banners — sale + new customer offer',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535" />,
  },
  featured_products: {
    desc: 'Hand-curated product carousel',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />,
  },
  new_in: {
    desc: 'Newest arrivals carousel',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />,
  },
  trending_products: {
    desc: 'Most-reviewed products carousel',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.306a11.95 11.95 0 015.814-5.518l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" />,
  },
  promo_banner: {
    desc: 'Countdown sale banner + brand marquee',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />,
  },
  testimonials: {
    desc: 'Customer review cards',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951" />,
  },
  faq: {
    desc: 'Frequently asked questions accordion',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />,
  },
  newsletter: {
    desc: 'Email signup capture',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />,
  },
  trust_badges: {
    desc: 'Security & delivery trust icons',
    icon: <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />,
  },
};

// Mirrors the backend's HomepageSection.SECTION_CHOICES registry order —
// used only by the "Reset to default" button below.
const CANONICAL_SECTION_ORDER = [
  'stats', 'trending_categories', 'cta_banner', 'featured_products',
  'new_in', 'trending_products', 'promo_banner', 'testimonials',
  'faq', 'newsletter', 'trust_badges',
];

function SectionIcon({ sectionKey, className, color }) {
  const meta = SECTION_META[sectionKey];
  if (!meta) return null;
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke={color} strokeWidth={1.8}>
      {meta.icon}
    </svg>
  );
}

// Real live preview — renders the ACTUAL homepage components (same ones
// HomePage.jsx uses, same live product/testimonial data, same styling),
// filtered/ordered by the current draft state, shrunk to fit the panel
// with CSS zoom. This is not a mockup: it is the real DOM, just smaller.
// Non-interactive (pointer-events disabled) since it's a preview, not a
// live page — clicking a product or CTA here shouldn't navigate away.
function LiveHomepagePreview({ HW, sections }) {
  const visible = sections.filter((s) => s.is_visible);
  // Nothing on /admin/* routes mounts PublicLayout, so its font-pairing
  // effect never runs here — without this, --font-heading/--font-body
  // would stay unset and the preview would always show the default pairing
  // regardless of what's actually saved. Fetch the real (saved) settings
  // directly so this preview matches the live site.
  const { font_pairing } = useSiteSettings();
  const pairing = getFontPairing(font_pairing);

  return (
    <div className="sticky top-5 rounded-2xl overflow-hidden" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
      <div className="flex items-center gap-1.5 px-3.5 py-2.5" style={{ borderBottom: `1px solid ${HW.cardBorder}`, background: HW.hover }}>
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#ef4444' }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#f59e0b' }} />
        <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#10b981' }} />
        <div className="ml-2.5 flex-1 px-2.5 py-1 rounded-md" style={{ background: HW.card }}>
          <span className="text-[10px]" style={{ color: HW.dimmed }}>yourstore.com — live</span>
        </div>
      </div>

      <ScaledPreviewFrame cssVars={{ '--font-heading': pairing.heading, '--font-body': pairing.body }}>
        <HeroSection />
        {visible.map((s) => {
          const Component = SECTION_COMPONENTS[s.key];
          return Component ? <div key={s.key}>{Component}</div> : null;
        })}
      </ScaledPreviewFrame>
    </div>
  );
}

function HomepageSectionsTab({ HW }) {
  const queryClient = useQueryClient();
  const [sections, setSections] = useState([]);
  const [hydrated, setHydrated] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-homepage-sections'],
    queryFn: () => siteSettingsApi.getHomepageSections().then((r) => r.data),
  });

  useEffect(() => {
    if (data && !hydrated) {
      setSections(data);
      setHydrated(true);
    }
  }, [data, hydrated]);

  const isDirty = useMemo(() => {
    if (!data || data.length !== sections.length) return false;
    return data.some((orig, i) => orig.key !== sections[i]?.key || orig.is_visible !== sections[i]?.is_visible);
  }, [data, sections]);

  const saveMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateHomepageSections(payload),
    onSuccess: (res) => {
      setSections(res.data);
      queryClient.invalidateQueries(['admin-homepage-sections']);
      queryClient.invalidateQueries(['public-homepage-sections']);
      toast.success('Homepage layout saved');
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save changes'),
  });

  const toggleVisible = (index) => {
    const next = [...sections];
    next[index] = { ...next[index], is_visible: !next[index].is_visible };
    setSections(next);
  };

  const reorderTo = (from, to) => {
    if (from === to) return;
    const next = [...sections];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setSections(next);
  };

  const handleDragStart = (index) => (e) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleDragOver = (index) => (e) => {
    e.preventDefault();
    if (index !== overIndex) setOverIndex(index);
  };
  const handleDrop = (index) => (e) => {
    e.preventDefault();
    if (dragIndex !== null) reorderTo(dragIndex, index);
    setDragIndex(null);
    setOverIndex(null);
  };
  const handleDragEnd = () => { setDragIndex(null); setOverIndex(null); };

  const handleSave = () => {
    saveMutation.mutate(sections.map((s) => ({ key: s.key, is_visible: s.is_visible })));
  };

  const handleResetDefault = () => {
    const byKey = Object.fromEntries(sections.map((s) => [s.key, s]));
    setSections(CANONICAL_SECTION_ORDER.map((key) => ({ ...byKey[key], is_visible: true })));
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-2">
          {[...Array(6)].map((_, i) => <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: HW.card }} />)}
        </div>
        <div className="lg:col-span-2 h-96 rounded-2xl animate-pulse" style={{ background: HW.card }} />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">

      {/* List column */}
      <div className="lg:col-span-3 space-y-5">
        <div className="rounded-2xl p-6" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                </svg>
              </div>
              <div>
                <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Homepage Sections</h2>
                <p className="text-[11px]" style={{ color: HW.dimmed }}>Drag to reorder, flip the switch to hide — hero always stays first</p>
              </div>
            </div>
            <button type="button" onClick={handleResetDefault}
              className="text-[11px] font-medium cursor-pointer transition-colors flex-shrink-0"
              style={{ color: HW.dimmed }}>
              Reset to default
            </button>
          </div>

          {sections.map((section, i) => {
            const isDragging = dragIndex === i;
            const isOver = overIndex === i && dragIndex !== null && dragIndex !== i;
            const meta = SECTION_META[section.key];
            return (
              <div key={section.key}
                draggable
                onDragStart={handleDragStart(i)}
                onDragOver={handleDragOver(i)}
                onDrop={handleDrop(i)}
                onDragEnd={handleDragEnd}
                className="flex items-center gap-3 px-3 py-3 rounded-xl mb-1.5 cursor-grab active:cursor-grabbing transition-all duration-150"
                style={{
                  background: isOver ? HW.accentBg : HW.hover,
                  border: `1px solid ${isOver ? HW.activeBorder : 'transparent'}`,
                  opacity: isDragging ? 0.35 : section.is_visible ? 1 : 0.55,
                }}>

                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke={HW.dimmed} strokeWidth={2}>
                  <path strokeLinecap="round" d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01" />
                </svg>

                <span className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold flex-shrink-0" style={{ background: HW.accentBg, color: HW.accent }}>
                  {i + 1}
                </span>

                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.card }}>
                  <SectionIcon sectionKey={section.key} className="w-3.5 h-3.5" color={HW.accent} />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: HW.text }}>{section.label}</p>
                  <p className="text-[11px] truncate" style={{ color: HW.dimmed }}>{meta?.desc}</p>
                </div>

                {!section.is_visible && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: HW.hover, color: HW.dimmed }}>
                    Hidden
                  </span>
                )}

                <button type="button" onClick={() => toggleVisible(i)}
                  className="relative w-9 h-5 rounded-full transition-colors flex-shrink-0 cursor-pointer"
                  style={{ background: section.is_visible ? '#10b981' : HW.dimmed }}>
                  <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all"
                    style={{ left: section.is_visible ? '18px' : '2px' }} />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <button type="button" onClick={handleSave} disabled={saveMutation.isLoading || !isDirty}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: HW.activeBorder, color: '#fff', boxShadow: isDirty ? `0 6px 20px -6px ${HW.activeBorder}` : 'none' }}>
            {saveMutation.isLoading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                Saving…
              </>
            ) : justSaved ? (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
                Saved
              </>
            ) : 'Save Layout'}
          </button>
          {isDirty && !saveMutation.isLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: HW.dimmed }}>
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#f59e0b' }} />
              Unsaved changes
            </span>
          )}
        </div>
      </div>

      {/* Live preview column */}
      <div className="lg:col-span-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: HW.dimmed }}>Live preview — real page, real data</p>
        <LiveHomepagePreview HW={HW} sections={sections} />
      </div>
    </div>
  );
}

// ── Shared save-button pieces (used by all the simple settings-form tabs) ──
function SaveButton({ HW, isLoading, justSaved, disabled, label = 'Save Changes' }) {
  return (
    <button type="submit" disabled={isLoading || disabled}
      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ background: HW.activeBorder, color: '#fff', boxShadow: !disabled ? `0 6px 20px -6px ${HW.activeBorder}` : 'none' }}>
      {isLoading ? (
        <>
          <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          Saving…
        </>
      ) : justSaved ? (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          Saved
        </>
      ) : label}
    </button>
  );
}

function UnsavedBadge({ HW, show }) {
  if (!show) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: HW.dimmed }}>
      <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#f59e0b' }} />
      Unsaved changes
    </span>
  );
}

// ── Tier 3: Business & Policies ──────────────────────────────────────────
function BusinessPoliciesTab({ HW }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    support_email: '', support_phone: '', support_whatsapp: '',
    business_address: '', business_hours: '',
    free_delivery_threshold: 2000, delivery_fee: 200, return_window_days: 30,
  });
  const [hydrated, setHydrated] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: () => siteSettingsApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (data && !hydrated) {
      setForm({
        support_email: data.support_email || '',
        support_phone: data.support_phone || '',
        support_whatsapp: data.support_whatsapp || '',
        business_address: data.business_address || '',
        business_hours: data.business_hours || '',
        free_delivery_threshold: data.free_delivery_threshold ?? 2000,
        delivery_fee: data.delivery_fee ?? 200,
        return_window_days: data.return_window_days ?? 30,
      });
      setHydrated(true);
    }
  }, [data, hydrated]);

  const isDirty = useMemo(() => {
    if (!data) return false;
    return (
      form.support_email !== (data.support_email || '') ||
      form.support_phone !== (data.support_phone || '') ||
      form.support_whatsapp !== (data.support_whatsapp || '') ||
      form.business_address !== (data.business_address || '') ||
      form.business_hours !== (data.business_hours || '') ||
      Number(form.free_delivery_threshold) !== (data.free_delivery_threshold ?? 2000) ||
      Number(form.delivery_fee) !== (data.delivery_fee ?? 200) ||
      Number(form.return_window_days) !== (data.return_window_days ?? 30)
    );
  }, [form, data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('Business & policies saved');
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save changes'),
  });

  if (isLoading) {
    return (
      <div className="space-y-2 max-w-3xl">
        {[...Array(3)].map((_, i) => <div key={i} className="h-16 rounded-2xl animate-pulse" style={{ background: HW.card }} />)}
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form); }} className="space-y-5 max-w-3xl">
      <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>{ICONS.business}</svg>
          </div>
          <div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Contact & Location</h2>
            <p className="text-[11px]" style={{ color: HW.dimmed }}>Shown on the Contact page, FAQ, and footer</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="label-dark">Support email</label>
            <input type="email" className="input-dark" placeholder="support@bukharis.pk"
              value={form.support_email} onChange={(e) => setForm({ ...form, support_email: e.target.value })} />
          </div>
          <div>
            <label className="label-dark">Support phone</label>
            <input type="text" className="input-dark" placeholder="+92 42 111 86483"
              value={form.support_phone} onChange={(e) => setForm({ ...form, support_phone: e.target.value })} />
          </div>
          <div>
            <label className="label-dark">WhatsApp number</label>
            <input type="text" className="input-dark" placeholder="923001234567"
              value={form.support_whatsapp} onChange={(e) => setForm({ ...form, support_whatsapp: e.target.value })} />
            <p className="text-[11px] mt-1.5" style={{ color: HW.dimmed }}>Digits only, country code first — no +, spaces, or dashes</p>
          </div>
          <div>
            <label className="label-dark">Business hours</label>
            <input type="text" className="input-dark" placeholder="Mon–Sat, 9am – 9pm PKT"
              value={form.business_hours} onChange={(e) => setForm({ ...form, business_hours: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label-dark">Store address</label>
            <input type="text" className="input-dark" placeholder="Gulberg III, Lahore, Pakistan"
              value={form.business_address} onChange={(e) => setForm({ ...form, business_address: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.25h5.25a2.25 2.25 0 012.25 2.25v.75" />
            </svg>
          </div>
          <div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Delivery & Returns</h2>
            <p className="text-[11px]" style={{ color: HW.dimmed }}>Used by the cart, checkout and the order total, and shown on the policy pages.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="label-dark">Free delivery threshold (PKR)</label>
            <input type="number" min="0" className="input-dark" placeholder="2000"
              value={form.free_delivery_threshold} onChange={(e) => setForm({ ...form, free_delivery_threshold: e.target.value })} />
          </div>
          <div>
            <label className="label-dark">Delivery fee (PKR)</label>
            <input type="number" min="0" className="input-dark" placeholder="200"
              value={form.delivery_fee} onChange={(e) => setForm({ ...form, delivery_fee: e.target.value })} />
          </div>
          <div>
            <label className="label-dark">Return window (days)</label>
            <input type="number" min="0" className="input-dark" placeholder="30"
              value={form.return_window_days} onChange={(e) => setForm({ ...form, return_window_days: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SaveButton HW={HW} isLoading={saveMutation.isLoading} justSaved={justSaved} disabled={!isDirty} />
        <UnsavedBadge HW={HW} show={isDirty && !saveMutation.isLoading} />
      </div>
    </form>
  );
}

// ── Tier 4: Navigation & Footer ──────────────────────────────────────────
function NavigationFooterTab({ HW }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    social_instagram: '', social_facebook: '',
    footer_privacy_url: '', footer_terms_url: '', footer_cookie_url: '',
  });
  const [hydrated, setHydrated] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: () => siteSettingsApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (data && !hydrated) {
      setForm({
        social_instagram: data.social_instagram || '',
        social_facebook: data.social_facebook || '',
        footer_privacy_url: data.footer_privacy_url || '',
        footer_terms_url: data.footer_terms_url || '',
        footer_cookie_url: data.footer_cookie_url || '',
      });
      setHydrated(true);
    }
  }, [data, hydrated]);

  const isDirty = useMemo(() => {
    if (!data) return false;
    return (
      form.social_instagram !== (data.social_instagram || '') ||
      form.social_facebook !== (data.social_facebook || '') ||
      form.footer_privacy_url !== (data.footer_privacy_url || '') ||
      form.footer_terms_url !== (data.footer_terms_url || '') ||
      form.footer_cookie_url !== (data.footer_cookie_url || '')
    );
  }, [form, data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('Navigation & footer saved');
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save changes'),
  });

  if (isLoading) {
    return (
      <div className="space-y-2 max-w-3xl">
        {[...Array(2)].map((_, i) => <div key={i} className="h-16 rounded-2xl animate-pulse" style={{ background: HW.card }} />)}
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form); }} className="space-y-5 max-w-3xl">
      <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>{ICONS.navigation}</svg>
          </div>
          <div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Social Links</h2>
            <p className="text-[11px]" style={{ color: HW.dimmed }}>Shown as icons in the footer. Leave blank to hide that icon — WhatsApp is set under Business & Policies.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="label-dark">Instagram URL</label>
            <input type="url" className="input-dark" placeholder="https://instagram.com/yourstore"
              value={form.social_instagram} onChange={(e) => setForm({ ...form, social_instagram: e.target.value })} />
          </div>
          <div>
            <label className="label-dark">Facebook URL</label>
            <input type="url" className="input-dark" placeholder="https://facebook.com/yourstore"
              value={form.social_facebook} onChange={(e) => setForm({ ...form, social_facebook: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09M18.75 4.97A2.25 2.25 0 0121 7.22v9.56a2.25 2.25 0 01-2.25 2.25h-1.5M4.5 12h15" />
            </svg>
          </div>
          <div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Footer Legal Links</h2>
            <p className="text-[11px]" style={{ color: HW.dimmed }}>Where these three footer links point — paste a full URL, or leave as # if the page doesn't exist yet</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5">
          <div>
            <label className="label-dark">Privacy Policy URL</label>
            <input type="text" className="input-dark" placeholder="#"
              value={form.footer_privacy_url} onChange={(e) => setForm({ ...form, footer_privacy_url: e.target.value })} />
          </div>
          <div>
            <label className="label-dark">Terms of Service URL</label>
            <input type="text" className="input-dark" placeholder="#"
              value={form.footer_terms_url} onChange={(e) => setForm({ ...form, footer_terms_url: e.target.value })} />
          </div>
          <div>
            <label className="label-dark">Cookie Policy URL</label>
            <input type="text" className="input-dark" placeholder="#"
              value={form.footer_cookie_url} onChange={(e) => setForm({ ...form, footer_cookie_url: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SaveButton HW={HW} isLoading={saveMutation.isLoading} justSaved={justSaved} disabled={!isDirty} />
        <UnsavedBadge HW={HW} show={isDirty && !saveMutation.isLoading} />
      </div>
    </form>
  );
}

// ── Tier 5: Operations ───────────────────────────────────────────────────
function OperationsTab({ HW }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ maintenance_mode: false, maintenance_message: '' });
  const [hydrated, setHydrated] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: () => siteSettingsApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (data && !hydrated) {
      setForm({
        maintenance_mode: !!data.maintenance_mode,
        maintenance_message: data.maintenance_message || '',
      });
      setHydrated(true);
    }
  }, [data, hydrated]);

  const isDirty = useMemo(() => {
    if (!data) return false;
    return (
      form.maintenance_mode !== !!data.maintenance_mode ||
      form.maintenance_message !== (data.maintenance_message || '')
    );
  }, [form, data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('Operations settings saved');
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save changes'),
  });

  // Background image stays immediate (same pattern as Hero Character Art's
  // artwork) — only the toggle/message go through the draft-then-Save flow.
  const imageMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('Maintenance background updated');
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save changes'),
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 h-64 rounded-2xl animate-pulse" style={{ background: HW.card }} />
        <div className="lg:col-span-2 h-64 rounded-2xl animate-pulse" style={{ background: HW.card }} />
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form); }} className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
      <div className="lg:col-span-3 space-y-5">
        <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>{ICONS.operations}</svg>
            </div>
            <div>
              <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Maintenance Mode</h2>
              <p className="text-[11px]" style={{ color: HW.dimmed }}>Replaces the storefront with a "back shortly" page for everyone except signed-in admins</p>
            </div>
          </div>

          <button type="button" onClick={() => setForm({ ...form, maintenance_mode: !form.maintenance_mode })}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl cursor-pointer transition-colors"
            style={{ background: HW.hover, border: `1px solid ${form.maintenance_mode ? '#ef4444' : HW.cardBorder}` }}>
            <span className="text-sm font-semibold" style={{ color: form.maintenance_mode ? '#ef4444' : HW.text }}>
              {form.maintenance_mode ? 'Storefront is OFFLINE' : 'Storefront is live'}
            </span>
            <div className="relative w-9 h-5 rounded-full transition-colors flex-shrink-0" style={{ background: form.maintenance_mode ? '#ef4444' : HW.dimmed }}>
              <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all" style={{ left: form.maintenance_mode ? '18px' : '2px' }} />
            </div>
          </button>

          <div>
            <label className="label-dark">Maintenance message</label>
            <textarea className="input-dark" rows={3} placeholder="We're making things even more beautiful. Back shortly."
              value={form.maintenance_message} onChange={(e) => setForm({ ...form, maintenance_message: e.target.value })} />
          </div>

          <div className="max-w-[220px]">
            <ImageDropzone HW={HW} label="Background image" shape="rect"
              hint={data?.maintenance_background_image_url
                ? 'Shown behind the message — remove to go back to the default gradient'
                : 'Optional — defaults to the current gradient background'}
              currentUrl={data?.maintenance_background_image_url}
              onSelect={(f) => imageMutation.mutate({ maintenance_background_image: f })}
              onRemove={() => imageMutation.mutate({ maintenance_background_image: '' })} />
          </div>

          {form.maintenance_mode && (
            <p className="text-[11px] leading-relaxed px-3 py-2.5 rounded-lg" style={{ background: 'rgba(239,68,68,0.08)', color: '#ef4444' }}>
              This hides the storefront's pages for visitors — it doesn't block the API directly, so it's a fit for "we're redesigning," not for taking payments fully offline.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <SaveButton HW={HW} isLoading={saveMutation.isLoading} justSaved={justSaved} disabled={!isDirty} />
          <UnsavedBadge HW={HW} show={isDirty && !saveMutation.isLoading} />
        </div>
      </div>

      <div className="lg:col-span-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={{ color: HW.dimmed }}>Preview — what visitors would see</p>
        <div className="sticky top-5 rounded-2xl overflow-hidden" style={{ border: `1px solid ${HW.cardBorder}` }}>
          <ScaledPreviewFrame maxHeight={420}>
            <MaintenancePage settingsOverride={{
              maintenance_message: form.maintenance_message || "We're making things even more beautiful. Back shortly.",
              maintenance_background_image_url: data?.maintenance_background_image_url,
            }} />
          </ScaledPreviewFrame>
        </div>
      </div>
    </form>
  );
}

// ── Tier 6: SEO & Tracking ────────────────────────────────────────────────
function SeoTrackingTab({ HW }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ default_meta_description: '', ga_measurement_id: '', meta_pixel_id: '' });
  const [hydrated, setHydrated] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-site-settings'],
    queryFn: () => siteSettingsApi.getSettings().then((r) => r.data),
  });

  useEffect(() => {
    if (data && !hydrated) {
      setForm({
        default_meta_description: data.default_meta_description || '',
        ga_measurement_id: data.ga_measurement_id || '',
        meta_pixel_id: data.meta_pixel_id || '',
      });
      setHydrated(true);
    }
  }, [data, hydrated]);

  const isDirty = useMemo(() => {
    if (!data) return false;
    return (
      form.default_meta_description !== (data.default_meta_description || '') ||
      form.ga_measurement_id !== (data.ga_measurement_id || '') ||
      form.meta_pixel_id !== (data.meta_pixel_id || '')
    );
  }, [form, data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => siteSettingsApi.updateSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-site-settings']);
      queryClient.invalidateQueries(['public-site-settings']);
      toast.success('SEO & tracking saved');
      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 2000);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Could not save changes'),
  });

  if (isLoading) {
    return (
      <div className="space-y-2 max-w-3xl">
        {[...Array(2)].map((_, i) => <div key={i} className="h-16 rounded-2xl animate-pulse" style={{ background: HW.card }} />)}
      </div>
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(form); }} className="space-y-5 max-w-3xl">
      <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>{ICONS.seo}</svg>
          </div>
          <div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Default Meta Description</h2>
            <p className="text-[11px]" style={{ color: HW.dimmed }}>Used for search results & social share previews on any page that doesn't set its own</p>
          </div>
        </div>
        <div>
          <textarea className="input-dark" rows={3} maxLength={300}
            placeholder="Premium fashion for every occasion. Shop the latest trends with free delivery..."
            value={form.default_meta_description} onChange={(e) => setForm({ ...form, default_meta_description: e.target.value })} />
          <p className="text-[11px] mt-1.5" style={{ color: HW.dimmed }}>{form.default_meta_description.length}/300 — aim for 150–160 characters</p>
        </div>
      </div>

      <div className="rounded-2xl p-6 space-y-5" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: HW.accentBg }}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke={HW.accent} strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
            </svg>
          </div>
          <div>
            <h2 className="font-semibold text-sm" style={{ color: HW.text }}>Tracking & Analytics</h2>
            <p className="text-[11px]" style={{ color: HW.dimmed }}>Leave blank to skip — nothing is injected into the page until an ID is set</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="label-dark">Google Analytics 4 ID</label>
            <input type="text" className="input-dark" placeholder="G-XXXXXXXXXX"
              value={form.ga_measurement_id} onChange={(e) => setForm({ ...form, ga_measurement_id: e.target.value })} />
          </div>
          <div>
            <label className="label-dark">Meta / Facebook Pixel ID</label>
            <input type="text" className="input-dark" placeholder="123456789012345"
              value={form.meta_pixel_id} onChange={(e) => setForm({ ...form, meta_pixel_id: e.target.value })} />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SaveButton HW={HW} isLoading={saveMutation.isLoading} justSaved={justSaved} disabled={!isDirty} />
        <UnsavedBadge HW={HW} show={isDirty && !saveMutation.isLoading} />
      </div>
    </form>
  );
}

export default function AdminWebsiteCustomizationPage() {
  const HW = useAdminTheme();
  const [activeTab, setActiveTab] = useState('brand');

  return (
    <div className="space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-3xl fire-text tracking-tight">Website Customization</h1>
        <p className="text-sm mt-0.5" style={{ color: HW.muted }}>Control how the storefront looks and feels — no code required</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl w-fit" style={{ background: HW.card, border: `1px solid ${HW.cardBorder}` }}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all duration-200"
              style={isActive
                ? { background: HW.activeBorder, color: '#fff', boxShadow: `0 4px 14px -4px ${HW.activeBorder}` }
                : { background: 'transparent', color: HW.muted }}>
              <TabIcon tabKey={tab.key} className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'brand' && <BrandIdentityTab HW={HW} />}
      {activeTab === 'homepage' && (
        <div className="space-y-5">
          <HomepageSectionsTab HW={HW} />
          <HeroMediaSection HW={HW} />
          <HeroCharacterSection HW={HW} />
        </div>
      )}
      {activeTab === 'business' && <BusinessPoliciesTab HW={HW} />}
      {activeTab === 'navigation' && <NavigationFooterTab HW={HW} />}
      {activeTab === 'operations' && <OperationsTab HW={HW} />}
      {activeTab === 'seo' && <SeoTrackingTab HW={HW} />}

    </div>
  );
}
