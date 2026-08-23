import { productsApi } from '../../api/products.api';
import StatsSection from './StatsSection';
import TrendingCategoriesSection from './TrendingCategoriesSection';
import CTABannerSection from './CTABannerSection';
import FeaturedProductsSection from './FeaturedProductsSection';
import TestimonialsSection from './TestimonialsSection';
import FAQSection from './FAQSection';
import NewsletterSection from './NewsletterSection';
import TrustBadgesSection from './TrustBadgesSection';
import PromoBannerSection from './PromoBannerSection';

// Single source of truth for "which real component renders for which
// HomepageSection.key" — used by BOTH the storefront's HomePage and the
// admin's live preview, so the preview is never a stand-in mockup, it's
// the exact same components with the exact same data.
export const SECTION_COMPONENTS = {
  stats: <StatsSection />,
  trending_categories: <TrendingCategoriesSection />,
  cta_banner: <CTABannerSection />,
  featured_products: (
    <FeaturedProductsSection
      queryKey={['products', 'featured']}
      queryFn={() => productsApi.getFeatured().then((r) => r.data?.results || r.data)}
      title="Featured Picks"
      subtitle="Hand-Curated For You"
      seeAllLink="/products?is_featured=true"
      seeAllLabel="See all featured"
      fallbackKey="featured"
    />
  ),
  new_in: (
    <FeaturedProductsSection
      queryKey={['products', 'new-in']}
      queryFn={() => productsApi.getProducts({ ordering: '-created_at', page_size: 8 }).then((r) => r.data?.results || r.data)}
      title="New In"
      subtitle="Just Arrived"
      seeAllLink="/products?ordering=-created_at"
      seeAllLabel="View all new"
      fallbackKey="new"
    />
  ),
  trending_products: (
    <FeaturedProductsSection
      queryKey={['products', 'trending']}
      queryFn={() => productsApi.getProducts({ ordering: '-review_count', page_size: 8 }).then((r) => r.data?.results || r.data)}
      title="Trending Right Now"
      subtitle="Most Loved"
      seeAllLink="/products?ordering=-review_count"
      seeAllLabel="See what's trending"
      fallbackKey="featured"
    />
  ),
  promo_banner: <PromoBannerSection />,
  testimonials: <TestimonialsSection />,
  faq: <FAQSection />,
  newsletter: <NewsletterSection />,
  trust_badges: <TrustBadgesSection />,
};
