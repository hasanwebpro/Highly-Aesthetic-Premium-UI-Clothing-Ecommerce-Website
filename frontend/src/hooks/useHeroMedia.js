import { useQuery } from '@tanstack/react-query';
import { siteSettingsApi } from '../api/siteSettings.api';

// Returns { file_url, media_type } for the active hero background, or null
// if the admin hasn't set one (a 204 response) — HeroSection then falls
// back to its existing CSS gradient, so this never breaks the hero.
export function useHeroMedia() {
  const { data } = useQuery({
    queryKey: ['public-hero-media'],
    queryFn: () => siteSettingsApi.getPublicActiveHeroMedia().then((r) => r.data || null),
    staleTime: 5 * 60_000,
  });

  return data || null;
}
