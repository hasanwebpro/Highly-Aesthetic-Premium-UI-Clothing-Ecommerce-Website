import { useState, useEffect } from 'react';

const QUERY = '(max-width: 767px)';

// Feature/capability detection (matchMedia), not user-agent sniffing — UA
// strings are fragile, spoofable, and expose less than they used to.
// Reactive to resize/rotation. This decides WHICH whole UI to load
// (adaptive, not responsive) — a separate axis from touch/hover capability,
// which individual mobile components can check on their own if needed via
// matchMedia('(pointer: coarse)').
export function useIsMobileStorefront() {
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(QUERY).matches
  );

  useEffect(() => {
    const mql = window.matchMedia(QUERY);
    const onChange = (e) => setIsMobile(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}
