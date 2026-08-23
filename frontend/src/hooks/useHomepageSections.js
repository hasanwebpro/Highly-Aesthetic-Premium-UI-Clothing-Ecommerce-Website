import { useQuery } from '@tanstack/react-query';
import { siteSettingsApi } from '../api/siteSettings.api';

// Mirrors the backend's HomepageSection.SECTION_CHOICES default order.
// Used while loading and if the request ever fails, so the homepage
// renders exactly as it always has rather than going blank.
const DEFAULT_SECTIONS = [
  'stats', 'trending_categories', 'cta_banner', 'featured_products',
  'new_in', 'trending_products', 'promo_banner', 'testimonials',
  'faq', 'newsletter', 'trust_badges',
];

export function useHomepageSections() {
  const { data } = useQuery({
    queryKey: ['public-homepage-sections'],
    queryFn: () => siteSettingsApi.getPublicHomepageSections().then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  return data?.sections || DEFAULT_SECTIONS;
}
