/**
 * useSEO — Sets <title> and <meta> tags dynamically per page.
 *
 * SDA Note: SOLID Single Responsibility — SEO concerns are isolated
 * here. Every page imports this hook once; the logic never repeats.
 *
 * SEO Strategy:
 *  - Title pattern: "Page Name | Bukhari’s — Premium Fashion Pakistan"
 *  - Open Graph tags for social sharing (WhatsApp, Facebook previews)
 *  - Canonical URL to prevent duplicate content penalties
 *  - Description: 150-160 chars, keyword-rich, conversion-focused
 */
import { useEffect } from 'react';
import { useSiteSettings } from './useSiteSettings';

const SITE_DESC = 'Premium fashion for every occasion. Shop the latest trends with free delivery on orders over PKR 2,000. Women, Men, Kids & Accessories.';

export function useSEO({ title, description, image, type = 'website' } = {}) {
  const { store_name, tagline, default_meta_description } = useSiteSettings();

  useEffect(() => {
    const suffix = `${store_name} — ${tagline || 'Premium Fashion Pakistan'}`;
    const fullTitle = title ? `${title} | ${suffix}` : suffix;
    // Priority: this page's own description > admin's site-wide default > hardcoded fallback.
    const metaDesc = description || default_meta_description || SITE_DESC;

    document.title = fullTitle;

    const setMeta = (name, content, property = false) => {
      const attr = property ? 'property' : 'name';
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('description', metaDesc);
    setMeta('og:title', fullTitle, true);
    setMeta('og:description', metaDesc, true);
    setMeta('og:type', type, true);
    setMeta('og:site_name', store_name, true);
    if (image) setMeta('og:image', image, true);
    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', fullTitle);
    setMeta('twitter:description', metaDesc);
  }, [title, description, image, type, store_name, tagline, default_meta_description]);
}
