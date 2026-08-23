import { useState, useEffect, useRef, useCallback, createContext, useContext } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api/auth.api';

// ── Themes (5 only) ───────────────────────────────────────────────────────────
const THEMES = {
  bloody: {
    label: 'Bloody Red', swatch: '#dc2626',
    sidebarBg: 'rgba(8,3,3,0.16)', sidebarBorder: 'rgba(180,30,30,0.28)',
    footerBorder: 'rgba(180,30,30,0.16)', headerBg: 'rgba(6,3,3,0.20)', headerBorder: 'rgba(180,30,30,0.18)',
    nightBg: 'rgba(185,28,28,0.09)', nightBorder: 'rgba(185,28,28,0.20)', nightText: '#e88a8a', nightClock: '#c87070',
    activeBg: 'rgba(185,28,28,0.16)', activeBorder: '#dc2626', activeText: '#fb7185',
    card: 'rgba(255,255,255,0.042)', cardBorder: 'rgba(255,255,255,0.075)',
    muted: 'rgba(255,255,255,0.82)', dimmed: 'rgba(255,255,255,0.58)', text: '#ffffff', hover: 'rgba(255,255,255,0.06)',
    accent: '#fb7185', accentBg: 'rgba(220,38,38,0.12)', accentBorder: 'rgba(220,38,38,0.28)',
    modalBg: 'rgba(9,8,8,0.97)', ground: 'rgba(160,15,15,0.13)',
    fireC1: '#7f1d1d', fireC2: '#dc2626', fireC3: '#fbbf24',
    fireGlow1: 'rgba(220,38,38,0.50)', fireGlow2: 'rgba(249,115,22,0.25)',
  },
  pink: {
    label: 'Pink', swatch: '#ec4899',
    sidebarBg: 'rgba(8,3,7,0.16)', sidebarBorder: 'rgba(180,30,100,0.28)',
    footerBorder: 'rgba(180,30,100,0.16)', headerBg: 'rgba(6,2,5,0.20)', headerBorder: 'rgba(180,30,100,0.18)',
    nightBg: 'rgba(180,30,120,0.09)', nightBorder: 'rgba(180,30,120,0.20)', nightText: '#e88ab0', nightClock: '#c87090',
    activeBg: 'rgba(180,30,100,0.16)', activeBorder: '#ec4899', activeText: '#f9a8d4',
    card: 'rgba(255,255,255,0.042)', cardBorder: 'rgba(255,255,255,0.075)',
    muted: 'rgba(255,255,255,0.82)', dimmed: 'rgba(255,255,255,0.58)', text: '#ffffff', hover: 'rgba(255,255,255,0.06)',
    accent: '#f9a8d4', accentBg: 'rgba(236,72,153,0.12)', accentBorder: 'rgba(236,72,153,0.28)',
    modalBg: 'rgba(9,5,8,0.97)', ground: 'rgba(160,15,80,0.13)',
    fireC1: '#831843', fireC2: '#ec4899', fireC3: '#fbcfe8',
    fireGlow1: 'rgba(236,72,153,0.50)', fireGlow2: 'rgba(249,168,212,0.25)',
  },
  rain: {
    label: 'Rain', swatch: '#94a3b8',
    sidebarBg: 'rgba(5,7,10,0.16)', sidebarBorder: 'rgba(80,100,130,0.28)',
    footerBorder: 'rgba(80,100,130,0.16)', headerBg: 'rgba(4,5,8,0.20)', headerBorder: 'rgba(80,100,130,0.18)',
    nightBg: 'rgba(80,100,140,0.09)', nightBorder: 'rgba(80,100,140,0.20)', nightText: '#a0c0d8', nightClock: '#7aa0b8',
    activeBg: 'rgba(80,100,140,0.16)', activeBorder: '#94a3b8', activeText: '#cbd5e1',
    card: 'rgba(255,255,255,0.042)', cardBorder: 'rgba(255,255,255,0.075)',
    muted: 'rgba(255,255,255,0.82)', dimmed: 'rgba(255,255,255,0.58)', text: '#ffffff', hover: 'rgba(255,255,255,0.06)',
    accent: '#cbd5e1', accentBg: 'rgba(148,163,184,0.12)', accentBorder: 'rgba(148,163,184,0.28)',
    modalBg: 'rgba(6,7,10,0.97)', ground: 'rgba(60,80,120,0.10)',
    fireC1: '#1e293b', fireC2: '#64748b', fireC3: '#e2e8f0',
    fireGlow1: 'rgba(100,116,139,0.50)', fireGlow2: 'rgba(203,213,225,0.25)',
  },
  heavyrain: {
    label: 'Heavy Rain', swatch: '#3b82f6',
    sidebarBg: 'rgba(4,5,14,0.16)', sidebarBorder: 'rgba(30,60,180,0.28)',
    footerBorder: 'rgba(30,60,180,0.16)', headerBg: 'rgba(3,4,12,0.20)', headerBorder: 'rgba(30,60,180,0.18)',
    nightBg: 'rgba(30,60,180,0.09)', nightBorder: 'rgba(30,60,180,0.20)', nightText: '#8aaae0', nightClock: '#6a88c0',
    activeBg: 'rgba(30,60,180,0.16)', activeBorder: '#3b82f6', activeText: '#93c5fd',
    card: 'rgba(255,255,255,0.042)', cardBorder: 'rgba(255,255,255,0.075)',
    muted: 'rgba(255,255,255,0.82)', dimmed: 'rgba(255,255,255,0.58)', text: '#ffffff', hover: 'rgba(255,255,255,0.06)',
    accent: '#93c5fd', accentBg: 'rgba(59,130,246,0.12)', accentBorder: 'rgba(59,130,246,0.28)',
    modalBg: 'rgba(4,5,14,0.97)', ground: 'rgba(20,40,130,0.12)',
    fireC1: '#1e3a8a', fireC2: '#2563eb', fireC3: '#bfdbfe',
    fireGlow1: 'rgba(59,130,246,0.55)', fireGlow2: 'rgba(147,197,253,0.28)',
  },
  void: {
    label: 'Deep Void', swatch: '#7c3aed',
    sidebarBg: 'rgba(5,4,10,0.16)', sidebarBorder: 'rgba(100,40,200,0.25)',
    footerBorder: 'rgba(100,40,200,0.15)', headerBg: 'rgba(4,3,8,0.20)', headerBorder: 'rgba(100,40,200,0.16)',
    nightBg: 'rgba(100,40,200,0.08)', nightBorder: 'rgba(100,40,200,0.18)', nightText: '#b0a0e0', nightClock: '#9080c0',
    activeBg: 'rgba(100,40,200,0.14)', activeBorder: '#8b5cf6', activeText: '#c4b5fd',
    card: 'rgba(255,255,255,0.042)', cardBorder: 'rgba(255,255,255,0.075)',
    muted: 'rgba(255,255,255,0.82)', dimmed: 'rgba(255,255,255,0.58)', text: '#ffffff', hover: 'rgba(255,255,255,0.06)',
    accent: '#c4b5fd', accentBg: 'rgba(139,92,246,0.12)', accentBorder: 'rgba(139,92,246,0.28)',
    modalBg: 'rgba(5,4,10,0.97)', ground: 'rgba(80,30,160,0.10)',
    fireC1: '#2e1065', fireC2: '#7c3aed', fireC3: '#ede9fe',
    fireGlow1: 'rgba(139,92,246,0.50)', fireGlow2: 'rgba(196,181,253,0.25)',
  },
};

// ── Context ───────────────────────────────────────────────────────────────────
const AdminThemeContext = createContext(THEMES.bloody);
export function useAdminTheme() { return useContext(AdminThemeContext); }

// ── Navigation ────────────────────────────────────────────────────────────────
const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard',
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg> },
  { to: '/admin/orders',   label: 'Orders',
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg> },
  { to: '/admin/products', label: 'Products',
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg> },
  { to: '/admin/users',    label: 'Users',
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg> },
  { to: '/admin/reviews',  label: 'Reviews',
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg> },
  { to: '/admin/coupons',  label: 'Coupons',
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg> },
  { to: '/admin/music',    label: 'Site Music',
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-2v13M9 19a3 3 0 11-6 0 3 3 0 016 0zm12-2a3 3 0 11-6 0 3 3 0 016 0z" /></svg> },
  { to: '/admin/customization', label: 'Website Customization',
    icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M4 21v-7m0 0V3m0 11h4m6 7v-3m0 0V3m0 8h4m-16 5h4m6 0h4M4 14a2 2 0 100-4 2 2 0 000 4zm14-4a2 2 0 100-4 2 2 0 000 4z" /></svg> },
];

// ── Deterministic particle arrays ─────────────────────────────────────────────
const STARS = Array.from({ length: 90 }, (_, i) => ({
  id: i, x: ((i * 37.7 + 11) % 100).toFixed(2), y: ((i * 19.3 + 5) % 58).toFixed(2),
  size: 0.8 + (i % 3) * 0.6, delay: ((i * 0.41) % 5).toFixed(2), dur: (2.2 + (i % 4) * 0.7).toFixed(1),
}));
const SMOKE = Array.from({ length: 7 }, (_, i) => ({
  id: i, left: ((i * 15.5 + 4) % 90).toFixed(1), bottom: (i * 6) % 28,
  size: 200 + (i % 3) * 130, delay: ((i * 3.7) % 18).toFixed(1), dur: 24 + (i % 4) * 9,
  drift: ((i % 2 === 0) ? 1 : -1) * (45 + (i % 3) * 35),
}));

// ── Layout ────────────────────────────────────────────────────────────────────
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const audioRef  = useRef(null);
  const fileRef   = useRef(null);

  const [mobileOpen,   setMobileOpen]   = useState(false);
  const [musicOn,      setMusicOn]      = useState(false);
  const [clockFull,    setClockFull]    = useState('');
  const [clockMin,     setClockMin]     = useState('');
  const [sessionLabel, setSessionLabel] = useState('Daylight session');
  const [fadeState,    setFadeState]    = useState('idle');
  const [bgPickerOpen, setBgPickerOpen] = useState(false);
  const [bgUrl,        setBgUrl]        = useState(null);
  const [bgInputVal,   setBgInputVal]   = useState('');
  const [bgSaving,     setBgSaving]     = useState(false);
  const [bgPreview,    setBgPreview]    = useState(null);

  // Persisted state
  const [themeKey, setThemeKey] = useState(() => localStorage.getItem('adm-theme') || 'bloody');

  const theme     = THEMES[themeKey] || THEMES.bloody;
  const pageTitle = NAV.find(n => location.pathname.startsWith(n.to))?.label || 'Admin';

  // Load background from DB
  useEffect(() => {
    authApi.getAdminBg().then(r => { if (r.data?.bg_url) setBgUrl(r.data.bg_url); }).catch(() => {});
  }, []);

  // Also hydrate from auth profile (available immediately from cached session)
  useEffect(() => {
    if (user?.admin_bg_url && !bgUrl) setBgUrl(user.admin_bg_url);
  }, [user]);

  // Live clock
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClockFull(d.toLocaleTimeString('en-PK', { hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:true }));
      setClockMin( d.toLocaleTimeString('en-PK', { hour:'2-digit', minute:'2-digit', hour12:true }));
      const hour = d.getHours();
      setSessionLabel(
        hour >= 0  && hour < 5  ? 'Late night session' :
        hour >= 5  && hour < 18 ? 'Daylight session' :
        'Night session'
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Audio
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.4;
    audio.play().then(() => setMusicOn(true)).catch(() => {});
    const onFirst = () => { audio.play().then(() => { setMusicOn(true); document.removeEventListener('click', onFirst); }).catch(() => {}); };
    document.addEventListener('click', onFirst);
    return () => document.removeEventListener('click', onFirst);
  }, []);

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (musicOn) { audio.pause(); setMusicOn(false); }
    else { audio.play().then(() => setMusicOn(true)).catch(() => {}); }
  };

  const switchTheme = (key) => {
    if (key === themeKey || fadeState !== 'idle') return;
    localStorage.setItem('adm-theme', key);
    setFadeState('in');
    setTimeout(() => { setThemeKey(key); setFadeState('out'); setTimeout(() => setFadeState('idle'), 300); }, 200);
  };

  // Background actions
  const applyBgUrl = useCallback(async (url) => {
    setBgSaving(true);
    try {
      const r = await authApi.setAdminBgUrl(url);
      setBgUrl(r.data.bg_url);
      setBgPreview(null);
      setBgPickerOpen(false);
    } catch { } finally { setBgSaving(false); }
  }, []);

  const handleFileUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBgPreview(URL.createObjectURL(file));
    setBgSaving(true);
    try {
      const r = await authApi.uploadAdminBg(file);
      setBgUrl(r.data.bg_url);
      setBgPreview(null);
      setBgPickerOpen(false);
    } catch { setBgPreview(null); } finally { setBgSaving(false); }
    e.target.value = '';
  }, []);

  const removeBg = useCallback(async () => {
    setBgSaving(true);
    try {
      await authApi.clearAdminBg();
      setBgUrl(null);
      setBgPreview(null);
    } catch { } finally { setBgSaving(false); }
  }, []);

  const cssVars = {
    '--hw-active-bg':     theme.activeBg,
    '--hw-active-border': theme.activeBorder,
    '--hw-active-text':   theme.activeText,
    '--fire-c1':    theme.fireC1,
    '--fire-c2':    theme.fireC2,
    '--fire-c3':    theme.fireC3,
    '--fire-glow1': theme.fireGlow1,
    '--fire-glow2': theme.fireGlow2,
  };

  const activeBgSrc = bgPreview || bgUrl;
  const isVideoBg   = (src) => src && /\.(webm|mp4)(\?|$)/i.test(src);

  return (
    <AdminThemeContext.Provider value={theme}>
      <div className="admin-shell" style={{ display:'flex', minHeight:'100vh', background:'#06070a', ...cssVars }}>

        <audio ref={audioRef} src="/halloween-ambient.mp3" loop preload="auto" />
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/webm,video/mp4"
          style={{ display:'none' }} onChange={handleFileUpload} />

        {/* ── Inline keyframes ── */}
        <style>{`
          @keyframes hw-twinkle   { 0%,100%{opacity:.15}50%{opacity:1} }
          @keyframes hw-fog1      { 0%{transform:translateX(-4%)}100%{transform:translateX(4%)} }
          @keyframes hw-fog2      { 0%{transform:translateX(3%)}100%{transform:translateX(-3%)} }
          @keyframes hw-windmill  { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
          @keyframes hw-candle    { 0%,100%{box-shadow:0 0 6px 2px rgba(185,28,28,.4)}50%{box-shadow:0 0 16px 6px rgba(185,28,28,.62)} }
          @keyframes hw-smoke     { 0%{transform:translate(0,0) scale(.8);opacity:0}18%{opacity:.20}65%{opacity:.12}100%{transform:translate(var(--sdrift),-180px) scale(1.6);opacity:0} }
          @keyframes hw-fade-in   { from{opacity:0}to{opacity:1} }
          @keyframes hw-fade-out  { from{opacity:1}to{opacity:0} }
          @keyframes hw-panel-in  { from{transform:translateX(100%);opacity:0}to{transform:translateX(0);opacity:1} }
          @keyframes hw-spin      { from{transform:rotate(0deg)}to{transform:rotate(360deg)} }
        `}</style>

        {/* Theme fade */}
        {fadeState !== 'idle' && (
          <div style={{ position:'fixed', inset:0, zIndex:9998, background:'#020202', pointerEvents:'none',
            animation: fadeState==='in' ? 'hw-fade-in .2s ease forwards' : 'hw-fade-out .3s ease forwards' }} />
        )}

        {/* ══ FIXED BACKGROUND ══ */}
        <div style={{ position:'fixed', inset:0, zIndex:0, overflow:'hidden',
          background:'linear-gradient(180deg,#050507 0%,#08080b 45%,#0a0a0d 100%)' }}>

          {/* Custom background */}
          {activeBgSrc && (
            <>
              {isVideoBg(activeBgSrc) ? (
                <video autoPlay loop muted playsInline
                  style={{ position:'absolute', inset:0, width:'100%', height:'100%',
                    objectFit:'cover', objectPosition:'center',
                    opacity: bgSaving ? 0.5 : 1, transition:'opacity .4s ease' }}>
                  <source src={activeBgSrc} type={/\.mp4(\?|$)/i.test(activeBgSrc) ? 'video/mp4' : 'video/webm'} />
                </video>
              ) : (
                <div style={{ position:'absolute', inset:0,
                  backgroundImage:`url(${activeBgSrc})`,
                  backgroundSize:'cover', backgroundPosition:'center', backgroundRepeat:'no-repeat',
                  opacity: bgSaving ? 0.5 : 1, transition:'opacity .4s ease' }} />
              )}
              <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,0.52)' }} />
            </>
          )}

          {/* Stars */}
          {STARS.map(s => (
            <div key={s.id} style={{ position:'absolute', left:`${s.x}%`, top:`${s.y}%`,
              width:`${s.size}px`, height:`${s.size}px`, borderRadius:'50%', background:'#cfcdc8',
              opacity:.5,
              animation:`hw-twinkle ${s.dur}s ${s.delay}s ease-in-out infinite` }} />
          ))}

          {/* Trees */}
          <div style={{ position:'absolute', bottom:0, left:'1%', width:130, height:300, opacity:.82 }}>
            <svg viewBox="0 0 130 300" fill="none"><path d="M60 300L63 190L55 135L58 90L52 55L58 20L63 8L68 20L74 55L68 90L71 135L65 190L68 300Z" fill="#090a0c"/><path d="M63 160L18 115L10 100L20 104L63 148Z" fill="#090a0c"/><path d="M65 160L108 110L116 95L106 100L65 148Z" fill="#090a0c"/><path d="M60 100L12 65L4 50L15 55L60 90Z" fill="#090a0c"/><path d="M68 100L116 62L124 47L113 53L68 90Z" fill="#090a0c"/></svg>
          </div>
          <div style={{ position:'absolute', bottom:0, right:'1%', width:110, height:260, opacity:.78 }}>
            <svg viewBox="0 0 110 260" fill="none"><path d="M50 260L53 165L45 118L49 78L43 45L49 15L54 4L59 15L65 45L59 78L63 118L57 165L60 260Z" fill="#090a0c"/><path d="M53 140L12 100L4 86L14 91L53 130Z" fill="#090a0c"/><path d="M57 140L96 96L104 82L94 88L57 130Z" fill="#090a0c"/></svg>
          </div>

          {/* Windmill */}
          <div style={{ position:'absolute', bottom:0, right:'22%', width:100, height:200, opacity:.75 }}>
            <svg viewBox="0 0 100 200" fill="none">
              <path d="M35 200L38 85L62 85L65 200Z" fill="#070809"/>
              <ellipse cx="50" cy="88" rx="20" ry="6" fill="#0c0d10"/>
              <g style={{ transformOrigin:'50px 82px', transformBox:'fill-box', animation:'hw-windmill 22s linear infinite' }}>
                <path d="M48 82L44 28L50 18L56 28L52 82Z" fill="#0c0d10"/>
                <path d="M50 80L96 76L104 82L96 88L50 84Z" fill="#0c0d10"/>
                <path d="M52 82L56 136L50 146L44 136L48 82Z" fill="#0c0d10"/>
                <path d="M50 84L4 88L-4 82L4 76L50 80Z" fill="#0c0d10"/>
              </g>
              <circle cx="50" cy="82" r="4" fill="#1c1e22"/>
            </svg>
          </div>

          {/* Smoke */}
          {SMOKE.map(s => (
            <div key={`sm${s.id}`} style={{ position:'absolute', bottom:`${s.bottom}%`, left:`${s.left}%`,
              width:s.size, height:s.size, borderRadius:'50%',
              background:'radial-gradient(circle,rgba(66,68,74,.5)0%,rgba(28,29,34,.26)42%,transparent 70%)',
              filter:'blur(34px)', animation:`hw-smoke ${s.dur}s ${s.delay}s ease-in-out infinite`,
              '--sdrift':`${s.drift}px`, opacity:0, pointerEvents:'none' }} />
          ))}

          {/* Fog */}
          <div style={{ position:'absolute', bottom:0, left:'-12%', right:'-12%', height:'22%',
            background:'linear-gradient(0deg,rgba(15,16,20,.68)0%,rgba(10,11,14,.32)55%,transparent 100%)',
            filter:'blur(10px)', animation:'hw-fog1 14s ease-in-out infinite alternate' }} />
          <div style={{ position:'absolute', bottom:0, left:'-8%', right:'-8%', height:'13%',
            background:'linear-gradient(0deg,rgba(20,21,26,.52)0%,transparent 100%)',
            filter:'blur(18px)', animation:'hw-fog2 20s ease-in-out infinite alternate' }} />
          <div style={{ position:'absolute', bottom:0, left:'-5%', right:'-5%', height:'7%', background:'rgba(12,13,17,.55)', filter:'blur(6px)' }} />

          {/* Ground glow */}
          <div style={{ position:'absolute', bottom:'-20px', left:'50%', transform:'translateX(-50%)',
            width:'60%', height:'64px',
            background: theme.ground,
            filter:'blur(38px)', borderRadius:'50%' }} />

          {/* Vignette */}
          <div style={{ position:'absolute', inset:0,
            background:'radial-gradient(ellipse at center,transparent 28%,rgba(1,1,2,.62)100%)', pointerEvents:'none' }} />
        </div>

        {/* Mobile overlay */}
        {mobileOpen && (
          <div style={{ position:'fixed', inset:0, zIndex:40, background:'rgba(0,0,0,.65)' }}
            className="lg:hidden" onClick={() => setMobileOpen(false)} />
        )}

        {/* ══ BACKGROUND PICKER (right-side drawer) ══ */}
        {bgPickerOpen && (
          <>
            <div style={{ position:'fixed', inset:0, zIndex:200, background:'rgba(0,0,0,.48)',
              backdropFilter:'blur(4px)', WebkitBackdropFilter:'blur(4px)' }}
              onClick={() => setBgPickerOpen(false)} />
            <div style={{ position:'fixed', top:0, right:0, bottom:0, width:320, zIndex:201,
              background:theme.modalBg,
              backdropFilter:'blur(30px) saturate(130%)', WebkitBackdropFilter:'blur(30px) saturate(130%)',
              borderLeft:`1px solid ${theme.cardBorder}`,
              display:'flex', flexDirection:'column',
              animation:'hw-panel-in .28s cubic-bezier(.4,0,.2,1) both' }}>

              {/* Panel header */}
              <div style={{ padding:'20px 20px 14px', borderBottom:`1px solid ${theme.cardBorder}`,
                flexShrink:0, display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div>
                  <p style={{ color:theme.text, fontWeight:700, fontSize:15 }}>Background</p>
                  <p style={{ color:theme.muted, fontSize:11, marginTop:2 }}>Synced to your account across devices</p>
                </div>
                <button onClick={() => setBgPickerOpen(false)}
                  style={{ width:28, height:28, borderRadius:7, border:`1px solid ${theme.cardBorder}`,
                    background:theme.hover, color:theme.muted, cursor:'pointer',
                    display:'flex', alignItems:'center', justifyContent:'center', transition:'all .18s ease' }}
                  onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,.09)'; e.currentTarget.style.color=theme.text; }}
                  onMouseLeave={e => { e.currentTarget.style.background=theme.hover; e.currentTarget.style.color=theme.muted; }}>
                  <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div style={{ flex:1, overflowY:'auto', padding:'16px 20px', display:'flex', flexDirection:'column', gap:16 }}>

                {/* Current preview */}
                {activeBgSrc && (
                  <div>
                    <p style={{ color:theme.dimmed, fontSize:10, textTransform:'uppercase', letterSpacing:'.12em', marginBottom:8 }}>Current</p>
                    <div style={{ borderRadius:10, overflow:'hidden', border:`1px solid ${theme.cardBorder}`, position:'relative', height:120 }}>
                      {isVideoBg(activeBgSrc)
                        ? <video src={activeBgSrc} autoPlay loop muted playsInline style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                        : <img src={activeBgSrc} alt="bg preview" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                      }
                      {bgSaving && (
                        <div style={{ position:'absolute', inset:0, background:'rgba(0,0,0,.55)',
                          display:'flex', alignItems:'center', justifyContent:'center' }}>
                          <svg style={{ width:20, height:20, color:'#fff', animation:'hw-spin .9s linear infinite' }}
                            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Upload */}
                <div>
                  <p style={{ color:theme.dimmed, fontSize:10, textTransform:'uppercase', letterSpacing:'.12em', marginBottom:8 }}>Upload image</p>
                  <button onClick={() => fileRef.current?.click()} disabled={bgSaving}
                    style={{ width:'100%', padding:'11px 14px', borderRadius:8, cursor:'pointer',
                      background:theme.accentBg, border:`1px solid ${theme.accentBorder}`,
                      color:theme.accent, fontSize:12, fontWeight:600,
                      display:'flex', alignItems:'center', gap:8, justifyContent:'center',
                      transition:'all .2s ease', opacity:bgSaving?.5:1 }}
                    onMouseEnter={e => { if(!bgSaving) e.currentTarget.style.opacity='.8'; }}
                    onMouseLeave={e => { e.currentTarget.style.opacity='1'; }}>
                    <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                    </svg>
                    {bgSaving ? 'Saving…' : 'Upload from device'}
                  </button>
                  <p style={{ color:theme.dimmed, fontSize:10, marginTop:5, textAlign:'center' }}>JPEG, PNG, WebP, GIF, WebM, MP4 · max 50 MB</p>
                </div>

                {/* URL input */}
                <div>
                  <p style={{ color:theme.dimmed, fontSize:10, textTransform:'uppercase', letterSpacing:'.12em', marginBottom:8 }}>Paste image or video URL</p>
                  <div style={{ display:'flex', gap:6 }}>
                    <input value={bgInputVal} onChange={e => setBgInputVal(e.target.value)}
                      onKeyDown={e => e.key==='Enter' && bgInputVal.trim() && applyBgUrl(bgInputVal.trim())}
                      placeholder="https://…/image.jpg or video.mp4"
                      style={{ flex:1, padding:'8px 10px', borderRadius:7, fontSize:11, outline:'none',
                        background:'rgba(255,255,255,.05)', border:`1px solid ${theme.cardBorder}`,
                        color:theme.text, transition:'border-color .18s ease' }}
                      onFocus={e => { e.target.style.borderColor=theme.activeBorder; }}
                      onBlur={e => { e.target.style.borderColor=theme.cardBorder; }} />
                    <button onClick={() => bgInputVal.trim() && applyBgUrl(bgInputVal.trim())}
                      disabled={!bgInputVal.trim() || bgSaving}
                      style={{ padding:'8px 12px', borderRadius:7, fontSize:11, fontWeight:600, cursor:'pointer',
                        background:theme.activeBg, border:`1px solid ${theme.activeBorder}`, color:theme.activeText,
                        transition:'all .2s ease', whiteSpace:'nowrap',
                        opacity:(!bgInputVal.trim()||bgSaving)?.4:1 }}>
                      Apply
                    </button>
                  </div>
                </div>

                <div style={{ height:1, background:theme.cardBorder }} />

                {/* Action buttons */}
                {bgUrl && (
                  <button onClick={removeBg} disabled={bgSaving}
                    style={{ width:'100%', padding:'9px 14px', borderRadius:8, cursor:'pointer',
                      background:'rgba(239,68,68,.10)', border:'1px solid rgba(239,68,68,.25)',
                      color:'#ef4444', fontSize:12, fontWeight:600,
                      display:'flex', alignItems:'center', gap:8, justifyContent:'center',
                      transition:'all .2s ease', opacity:bgSaving?.5:1 }}
                    onMouseEnter={e => { e.currentTarget.style.background='rgba(239,68,68,.18)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background='rgba(239,68,68,.10)'; }}>
                    <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Remove background
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {/* ══ SIDEBAR ══ */}
        <aside
          className={`fixed top-0 left-0 h-full z-50 flex flex-col w-60 overflow-y-auto lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
          style={{
            background: theme.sidebarBg,
            backdropFilter: 'blur(42px) saturate(180%)',
            WebkitBackdropFilter: 'blur(42px) saturate(180%)',
            borderRight: `1px solid ${theme.sidebarBorder}`,
            transition: 'transform 0.30s cubic-bezier(0.4,0,0.2,1)',
            willChange: 'transform',
          }}
        >
          {/* Brand */}
          <div style={{ padding:'24px 20px 18px', borderBottom:`1px solid ${theme.footerBorder}`, flexShrink:0 }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <div style={{ width:34, height:34, borderRadius:9,
                background:'linear-gradient(135deg,#b91c1c,#7c1d6f)',
                display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
                animation:'hw-candle 4s ease-in-out infinite' }}>
                <span style={{ fontWeight:700, fontSize:14, color:'#fff' }}>V</span>
              </div>
              <div>
                <p className="fire-text" style={{ fontWeight:800, fontSize:16, lineHeight:1, letterSpacing:'.08em' }}>VOGUE</p>
                <p style={{ color:'rgba(255,255,255,0.58)', fontSize:9, marginTop:3, textTransform:'uppercase', letterSpacing:'.18em' }}>Admin Panel</p>
              </div>
            </div>
          </div>

          {/* Night indicator */}
          <div style={{ margin:'12px 12px 4px', padding:'7px 12px', borderRadius:8,
            background:theme.nightBg, border:`1px solid ${theme.nightBorder}`,
            display:'flex', alignItems:'center', gap:8 }}>
            <span style={{ fontSize:12 }}>{sessionLabel === 'Daylight session' ? '☀️' : '🌙'}</span>
            <span style={{ fontSize:11, color:theme.nightText }}>{sessionLabel}</span>
            <span style={{ marginLeft:'auto', fontSize:11, color:theme.nightClock, fontVariantNumeric:'tabular-nums' }}>{clockMin}</span>
          </div>

          {/* Nav */}
          <nav style={{ flex:1, padding:'10px 12px', display:'flex', flexDirection:'column', gap:2 }}>
            {NAV.map(item => (
              <NavLink key={item.to} to={item.to}
                className={({ isActive }) => `hw-nav-item${isActive ? ' hw-active' : ''}`}>
                {item.icon}{item.label}
              </NavLink>
            ))}
          </nav>

          {/* Footer controls */}
          <div style={{ flexShrink:0, padding:'8px 12px 14px', borderTop:`1px solid ${theme.footerBorder}`, display:'flex', flexDirection:'column', gap:4 }}>

            {/* Theme */}
            <div style={{ padding:'8px 0 6px' }}>
              <p style={{ fontSize:9, color:theme.dimmed, textTransform:'uppercase', letterSpacing:'.14em', marginBottom:7 }}>Theme</p>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                {Object.entries(THEMES).map(([key, t]) => (
                  <button key={key} title={t.label} onClick={() => switchTheme(key)}
                    style={{ width:18, height:18, borderRadius:'50%', background:t.swatch,
                      border: themeKey===key ? '2px solid rgba(255,255,255,.9)' : '2px solid transparent',
                      cursor:'pointer', outline:'none',
                      boxShadow: themeKey===key ? `0 0 10px ${t.swatch}cc,0 0 20px ${t.swatch}55` : 'none',
                      transition:'all .22s ease',
                      transform: themeKey===key ? 'scale(1.28)' : 'scale(1)' }} />
                ))}
              </div>
            </div>

            {/* Background */}
            <button onClick={() => setBgPickerOpen(true)}
              style={{ width:'100%', display:'flex', alignItems:'center', gap:10,
                padding:'8px 12px', borderRadius:8, cursor:'pointer',
                background: bgUrl ? theme.accentBg : 'transparent',
                border:`1px solid ${bgUrl ? theme.accentBorder : 'rgba(255,255,255,.14)'}`,
                color: bgUrl ? theme.accent : 'rgba(255,255,255,0.55)',
                fontSize:11, fontWeight:500, transition:'all .2s ease' }}>
              <svg style={{width:14,height:14,flexShrink:0}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {bgUrl ? 'Background · custom' : 'Set background'}
            </button>

            {/* Music */}
            <button onClick={toggleMusic}
              style={{ width:'100%', display:'flex', alignItems:'center', gap:10,
                padding:'8px 12px', borderRadius:8, cursor:'pointer',
                background: musicOn ? theme.nightBg : 'transparent',
                border:`1px solid ${musicOn ? theme.nightBorder : 'rgba(255,255,255,.14)'}`,
                color: musicOn ? theme.nightText : 'rgba(255,255,255,0.55)',
                fontSize:11, fontWeight:500, transition:'all .2s ease' }}>
              {musicOn
                ? <svg style={{width:14,height:14,flexShrink:0}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2z"/></svg>
                : <svg style={{width:14,height:14,flexShrink:0}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15zM17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"/></svg>
              }
              {musicOn ? 'Night sounds · on' : 'Night sounds · off'}
              {musicOn && <span style={{ marginLeft:'auto', fontSize:10, color:theme.nightClock }}>40%</span>}
            </button>

            {/* User */}
            <div style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 12px' }}>
              <div style={{ width:28, height:28, borderRadius:'50%',
                background:'linear-gradient(135deg,#b91c1c,#7c1d6f)',
                display:'flex', alignItems:'center', justifyContent:'center',
                color:'#fff', fontSize:11, fontWeight:700, flexShrink:0 }}>
                {user?.first_name?.[0]?.toUpperCase()}
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <p style={{ color:'#ffffff', fontSize:12, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                  {user?.first_name} {user?.last_name}
                </p>
                <p style={{ color:'rgba(255,255,255,0.62)', fontSize:9, marginTop:1, textTransform:'uppercase', letterSpacing:'.1em' }}>Administrator</p>
              </div>
            </div>

            <NavLink to="/"
              style={{ display:'flex', alignItems:'center', gap:10, padding:'7px 12px', borderRadius:8, color:'rgba(255,255,255,0.82)', fontSize:12, textDecoration:'none', transition:'all .18s ease' }}
              onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,.06)'; e.currentTarget.style.color='#ffffff'; }}
              onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.color='rgba(255,255,255,0.65)'; }}>
              <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"/>
              </svg>
              View Store
            </NavLink>

            <button onClick={() => logout().then(() => navigate('/admin/login'))}
              style={{ width:'100%', display:'flex', alignItems:'center', gap:10,
                padding:'7px 12px', borderRadius:8, cursor:'pointer',
                color:'#ef4444', fontSize:12, background:'transparent', border:'none', textAlign:'left', transition:'background .18s ease' }}
              onMouseEnter={e => e.currentTarget.style.background='rgba(239,68,68,.08)'}
              onMouseLeave={e => e.currentTarget.style.background='transparent'}>
              <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
              </svg>
              Sign Out
            </button>
          </div>
        </aside>

        {/* ══ MAIN ══ */}
        <div className="lg:ml-60" style={{ flex:1, display:'flex', flexDirection:'column', minHeight:'100vh', position:'relative', zIndex:10 }}>

          {/* Topbar */}
          <header style={{ position:'sticky', top:0, zIndex:30,
            display:'flex', alignItems:'center', justifyContent:'space-between',
            padding:'0 24px', height:56, flexShrink:0,
            background:theme.headerBg,
            backdropFilter:'blur(42px) saturate(180%)', WebkitBackdropFilter:'blur(42px) saturate(180%)',
            borderBottom:`1px solid ${theme.headerBorder}` }}>
            <div style={{ display:'flex', alignItems:'center', gap:12 }}>
              <button onClick={() => setMobileOpen(v => !v)} className="lg:hidden"
                style={{ width:32, height:32, display:'flex', alignItems:'center', justifyContent:'center',
                  borderRadius:8, cursor:'pointer', color:'rgba(255,255,255,0.78)', background:'transparent', border:'none', transition:'all .18s ease' }}>
                <svg style={{width:20,height:20}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={mobileOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
                </svg>
              </button>
              <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:13 }}>
                <span style={{ color:'rgba(255,255,255,0.72)' }}>Admin</span>
                <svg style={{width:14,height:14,color:'rgba(255,255,255,0.22)'}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/>
                </svg>
                <span className="fire-label" style={{ fontWeight:700, fontSize:14 }}>{pageTitle}</span>
              </div>
            </div>

            <div style={{ display:'flex', alignItems:'center', gap:12 }}>
              <span style={{ fontSize:11, color:theme.nightClock, fontVariantNumeric:'tabular-nums', letterSpacing:'.04em', fontFamily:'monospace' }}>{clockFull}</span>
              <button onClick={() => setBgPickerOpen(true)} title="Set background"
                style={{ width:28, height:28, borderRadius:7, display:'flex', alignItems:'center', justifyContent:'center',
                  cursor:'pointer', background:bgUrl?theme.accentBg:'rgba(255,255,255,.04)',
                  border:`1px solid ${bgUrl?theme.accentBorder:'rgba(255,255,255,.08)'}`,
                  color:bgUrl?theme.accent:theme.muted, transition:'all .2s ease' }}
                onMouseEnter={e => { e.currentTarget.style.background='rgba(255,255,255,.10)'; e.currentTarget.style.color=theme.text; }}
                onMouseLeave={e => { e.currentTarget.style.background=bgUrl?theme.accentBg:'rgba(255,255,255,.04)'; e.currentTarget.style.color=bgUrl?theme.accent:theme.muted; }}>
                <svg style={{width:14,height:14}} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </button>
              {musicOn && (
                <span style={{ display:'flex', alignItems:'center', gap:5, fontSize:10, color:theme.nightClock }}>
                  <span style={{ width:5, height:5, borderRadius:'50%', background:theme.activeText, display:'inline-block', animation:'hw-twinkle 1.5s ease-in-out infinite' }} />
                  night sounds
                </span>
              )}
              <div style={{ width:28, height:28, borderRadius:'50%',
                background:'linear-gradient(135deg,#b91c1c,#7c1d6f)',
                display:'flex', alignItems:'center', justifyContent:'center',
                color:'#fff', fontSize:11, fontWeight:700 }}>
                {user?.first_name?.[0]?.toUpperCase()}
              </div>
            </div>
          </header>

          <main style={{ flex:1, padding:'20px 24px', overflowY:'auto' }}>
            <div key={location.pathname} className="hw-page">
              <Outlet />
            </div>
          </main>
        </div>

      </div>
    </AdminThemeContext.Provider>
  );
}
