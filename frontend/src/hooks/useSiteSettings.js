import { useQuery } from '@tanstack/react-query';
import { siteSettingsApi } from '../api/siteSettings.api';

// Sensible defaults so the storefront never breaks or shows blanks while
// the settings row hasn't been customized yet (or is still loading).
const DEFAULTS = {
  store_name: 'Bukhari’s',
  logo_url: null,
  favicon_url: null,
  tagline: 'Premium Fashion Pakistan',
  hero_tagline: '',
  hero_character_image_url: null,
  hero_character_offset_x: 0,
  font_pairing: 'classic_luxe',
  support_email: 'support@bukharis.pk',
  support_phone: '+92 42 111 86483',
  support_whatsapp: '923001234567',
  support_whatsapp_link: 'https://wa.me/923001234567',
  business_address: 'Gulberg III, Lahore, Pakistan',
  business_hours: 'Mon–Sat, 9am – 9pm PKT',
  free_delivery_threshold: 2000,
  delivery_fee: 200,
  return_window_days: 30,
  social_instagram: '',
  social_facebook: '',
  footer_privacy_url: '/privacy',
  footer_terms_url: '/terms',
  footer_cookie_url: '/privacy',
  maintenance_mode: false,
  maintenance_message: "We're making things even more beautiful. Back shortly.",
  maintenance_background_image_url: null,
  music_volume: 35,
  default_meta_description: '',
  ga_measurement_id: '',
  meta_pixel_id: '',
};

// `override` lets a caller (the admin's live preview) merge in unsaved
// draft values without touching the shared query cache — so a half-typed
// store name never leaks into the real Navbar/Footer anywhere else in the
// app. Regular callers pass nothing and get real fetched data as before.
export function useSiteSettings(override) {
  const { data } = useQuery({
    queryKey: ['public-site-settings'],
    queryFn: () => siteSettingsApi.getPublicSettings().then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  return { ...DEFAULTS, ...data, ...override };
}
