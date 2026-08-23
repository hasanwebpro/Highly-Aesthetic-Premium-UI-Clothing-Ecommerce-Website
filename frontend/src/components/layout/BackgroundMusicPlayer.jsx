import { useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { musicApi } from '../../api/music.api';
import { useSiteSettings } from '../../hooks/useSiteSettings';

// Storefront background-music widget. Separate and unrelated to the admin
// panel's own decorative ambiance track in AdminLayout.jsx.
//
// Deliberately no visible UI — no button, no volume/mute control for
// visitors. Volume is set admin-side only (Site Music page in the admin
// panel, backed by SiteSettings.music_volume); to silence it entirely the
// admin uses "Turn Off Music" there, which deactivates the track itself.
export default function BackgroundMusicPlayer() {
  const audioRef = useRef(null);
  const { music_volume } = useSiteSettings();

  const { data } = useQuery({
    queryKey: ['active-track'],
    // 204 (no active track) resolves with no body — normalize to null.
    queryFn: () => musicApi.getActiveTrack().then((r) => r.data || null),
    refetchOnWindowFocus: true,
    staleTime: 60_000,
  });

  const src = data?.file_url;
  const loopStart = data?.loop_start_seconds;
  const loopEnd = data?.loop_end_seconds;
  // Both null (the default — admin hasn't trimmed this track) means loop
  // the whole file, same as before this feature existed.
  const hasLoopRange = loopStart != null && loopEnd != null;

  // Same try-immediately / fallback-to-first-click mechanic as the admin
  // panel's ambiance track (AdminLayout.jsx), but keyed on `src` so it
  // re-runs if the admin switches the active track mid-session. When a loop
  // range is set, playback starts AT loop_start rather than the beginning
  // of the file — the point is to skip straight to the part the admin chose.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !src) return;
    audio.volume = music_volume / 100;

    // Setting currentTime before the browser has parsed metadata (readyState
    // HAVE_NOTHING) is unreliable — some browsers silently drop the seek and
    // just start at 0. On localhost this rarely shows up (the file's already
    // cached/near-instant), but over a real connection the visitor's first
    // click routinely lands before metadata has arrived, so EVERY call here
    // — not just the initial mount-time one — has to check readiness itself
    // rather than assuming a one-time check up front covers every case.
    const startPlayback = () => {
      if (hasLoopRange && audio.readyState === 0) {
        audio.addEventListener('loadedmetadata', () => {
          audio.currentTime = loopStart;
          audio.play().catch(() => {});
        }, { once: true });
        return;
      }
      if (hasLoopRange) audio.currentTime = loopStart;
      audio.play().catch(() => {});
    };

    startPlayback();
    const onFirst = () => {
      startPlayback();
      document.removeEventListener('click', onFirst);
    };
    document.addEventListener('click', onFirst);
    return () => document.removeEventListener('click', onFirst);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, hasLoopRange]);

  // Keeps the live <audio> volume in sync if the admin changes it while a
  // visitor already has the page open — without re-triggering the
  // autoplay/first-click wiring above.
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = music_volume / 100;
  }, [music_volume]);

  // Manual loop-window enforcement — native `loop` always replays the whole
  // file, so a trimmed range needs its own "jump back to start" logic here.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !hasLoopRange) return;
    const onTimeUpdate = () => {
      if (audio.currentTime >= loopEnd) audio.currentTime = loopStart;
    };
    audio.addEventListener('timeupdate', onTimeUpdate);
    return () => audio.removeEventListener('timeupdate', onTimeUpdate);
  }, [hasLoopRange, loopStart, loopEnd]);

  if (!src) return null;

  return <audio ref={audioRef} src={src} loop={!hasLoopRange} preload="auto" />;
}
