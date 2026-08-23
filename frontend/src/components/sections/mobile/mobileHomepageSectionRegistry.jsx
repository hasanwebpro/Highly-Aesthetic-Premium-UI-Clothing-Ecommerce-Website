import { productsApi } from '../../../api/products.api';
import StatsSection from '../StatsSection';
import TrendingCategoriesSection from '../TrendingCategoriesSection';
import CTABannerSection from '../CTABannerSection';
import TestimonialsSection from '../TestimonialsSection';
import FAQSection from '../FAQSection';
import NewsletterSection from '../NewsletterSection';
import TrustBadgesSection from '../TrustBadgesSection';
import PromoBannerSection from '../PromoBannerSection';
import MobileProductCarousel from './MobileProductCarousel';

// Mirrors homepageSectionRegistry.jsx's key set exactly (same admin-driven
// visibility/order applies to both), but only the three product sections
// get a mobile-specific component — everything else already verified fine
// at 375px (no overflow, sections already use responsive classes), so
// they're reused as-is rather than rebuilt for the sake of rebuilding.
export const MOBILE_SECTION_COMPONENTS = {
  stats: <StatsSection />,
  trending_categories: <TrendingCategoriesSection />,
  cta_banner: <CTABannerSection />,
  featured_products: (
    <MobileProductCarousel
      queryKey={['products', 'featured']}
      queryFn={() => productsApi.getFeatured().then((r) => r.data?.results || r.data)}
      title="Featured Picks"
      subtitle="Hand-Curated For You"
      seeAllLink="/products?is_featured=true"
      seeAllLabel="See all"
    />
  ),
  new_in: (
    <MobileProductCarousel
      queryKey={['products', 'new-in']}
      queryFn={() => productsApi.getProducts({ ordering: '-created_at', page_size: 8 }).then((r) => r.data?.results || r.data)}
      title="New In"
      subtitle="Just Arrived"
      seeAllLink="/products?ordering=-created_at"
      seeAllLabel="View all"
    />
  ),
  trending_products: (
    <MobileProductCarousel
      queryKey={['products', 'trending']}
      queryFn={() => productsApi.getProducts({ ordering: '-review_count', page_size: 8 }).then((r) => r.data?.results || r.data)}
      title="Trending Right Now"
      subtitle="Most Loved"
      seeAllLink="/products?ordering=-review_count"
      seeAllLabel="See all"
    />
  ),
  promo_banner: <PromoBannerSection />,
  testimonials: <TestimonialsSection />,
  faq: <FAQSection />,
  newsletter: <NewsletterSection />,
  trust_badges: <TrustBadgesSection />,
};
