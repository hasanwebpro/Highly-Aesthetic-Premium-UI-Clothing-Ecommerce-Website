import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { musicApi } from '../../api/music.api';

// Storefront background-music widget. Separate and unrelated to the admin
// panel's own decorative ambiance track in AdminLayout.jsx.
export default function BackgroundMusicPlayer() {
  const audioRef = useRef(null);
  const [muted, setMuted] = useState(false);

  const { data } = useQuery({
    queryKey: ['active-track'],
    // 204 (no active track) resolves with no body — normalize to null.
    queryFn: () => musicApi.getActiveTrack().then((r) => r.data || null),
    refetchOnWindowFocus: true,
    staleTime: 60_000,
  });

  const src = data?.file_url;

  // Same try-immediately / fallback-to-first-click mechanic as the admin
  // panel's ambiance track (AdminLayout.jsx), but keyed on `src` so it
  // re-runs if the admin switches the active track mid-session.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    audio.volume = 0.35;
    audio.play().catch(() => {});
    const onFirst = () => {
      audio.play().then(() => document.removeEventListener('click', onFirst)).catch(() => {});
    };
    document.addEventListener('click', onFirst);
    return () => document.removeEventListener('click', onFirst);
  }, [src]);

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setMuted(audio.muted);
  };

  if (!src) return null;

  return (
    <>
      <audio ref={audioRef} src={src} loop preload="auto" />
      <button
        onClick={toggleMute}
        aria-label={muted ? 'Unmute background music' : 'Mute background music'}
        className="fixed bottom-4 left-4 z-40 w-10 h-10 rounded-full bg-ink-900/80 text-white flex items-center justify-center shadow-lg hover:bg-ink-900 transition-colors cursor-pointer"
      >
        {muted ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M9.5 12H5a1 1 0 01-1-1V9a1 1 0 011-1h4.5l4.5-4v14l-4.5-4z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M5 9v6h4l5 5V4L9 9H5z" />
          </svg>
        )}
      </button>
    </>
  );
}
