/**
 * HomePage — The store's primary landing experience.
 *
 * Architecture: This page is a COMPOSITION of Section components.
 * The page itself contains NO business logic — it only assembles sections.
 * This is the SoC (Separation of Concerns) principle in action.
 *
 * Section Order (optimised for conversion funnel):
 * 1. Hero      — Awareness + first CTA
 * 2. Stats     — Immediate trust validation
 * 3. Categories — Discovery/navigation
 * 4. CTABanner  — Mid-funnel conversion push
 * 5. Featured Products — Primary purchase intent capture
 * 6. New In         — FOMO + recency
 * 7. Promo Banner   — Sale urgency
 * 8. Testimonials   — Social proof (addresses final doubts)
 * 9. FAQ        — Objection removal
 * 10. Newsletter    — Email capture before they leave
 * 11. Trust Badges  — Final reassurance
 *
 * Data Flow:
 *  - TanStack Query fetches products from Django API
 *  - All queries are cached for 5 minutes (configured in main.jsx)
 *  - Static section data (TESTIMONIALS, FAQS) is hardcoded here for
 *    performance — no API call needed for content that rarely changes.
 *
 * SEO:
 *  - useSEO hook sets <title> and Open Graph tags
 *  - Homepage title: "Bukhari’s — Premium Fashion Pakistan"
 *  - Structured data for FAQs (JSON-LD injected via useSEO)
 */
import { lazy, Suspense } from 'react';
import { useSEO } from '../../hooks/useSEO';
import { useHomepageSections } from '../../hooks/useHomepageSections';
import { useIsMobileStorefront } from '../../hooks/useIsMobileStorefront';
import HeroSection from '../../components/sections/HeroSection';
import { SECTION_COMPONENTS } from '../../components/sections/homepageSectionRegistry';

// Code-split: desktop never downloads the mobile carousel/card bundle.
const MobileHomePage = lazy(() => import('./mobile/MobileHomePage'));

export default function HomePage() {
  const isMobile = useIsMobileStorefront();

  // useSEO must run unconditionally either way — call it here once so
  // both branches below get it, rather than duplicating the hook call
  // (and its description string) inside MobileHomePage too.
  useSEO({
    title: null,
    description: 'Shop premium fashion for women, men & kids in Pakistan. Free delivery on orders over PKR 2,000. Easypaisa & COD accepted.',
  });

  const sectionKeys = useHomepageSections();

  if (isMobile) {
    return (
      <Suspense fallback={null}>
        <MobileHomePage />
      </Suspense>
    );
  }

  return (
    <div>
      {/* Hero — the first impression, always shown, always first */}
      <HeroSection />

      {sectionKeys.map((key) => {
        const section = SECTION_COMPONENTS[key];
        return section ? <div key={key}>{section}</div> : null;
      })}
    </div>
  );
}
