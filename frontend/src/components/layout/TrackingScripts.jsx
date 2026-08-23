import { useEffect } from 'react';
import { useSiteSettings } from '../../hooks/useSiteSettings';

// Injects Google Analytics 4 / Meta Pixel only when the admin has set an ID
// — renders nothing itself, mounted once in PublicLayout. Guards against
// double-injection (React StrictMode double-invokes effects in dev, and this
// could otherwise re-run if the settings query refetches).
export default function TrackingScripts() {
  const { ga_measurement_id, meta_pixel_id } = useSiteSettings();

  useEffect(() => {
    if (!ga_measurement_id || document.getElementById('ga4-script')) return;

    const loader = document.createElement('script');
    loader.id = 'ga4-script';
    loader.async = true;
    loader.src = `https://www.googletagmanager.com/gtag/js?id=${ga_measurement_id}`;
    document.head.appendChild(loader);

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', ga_measurement_id);
  }, [ga_measurement_id]);

  useEffect(() => {
    if (!meta_pixel_id || window.fbq) return;

    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
    n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
    document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */

    window.fbq('init', meta_pixel_id);
    window.fbq('track', 'PageView');
  }, [meta_pixel_id]);

  return null;
}
