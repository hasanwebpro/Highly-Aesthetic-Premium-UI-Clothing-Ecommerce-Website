/**
 * MobileProductCarousel — horizontal scroll-snap row of products, the
 * mobile-native replacement for FeaturedProductsSection's grid. Same
 * queryKey/queryFn contract as the desktop section (same React Query
 * cache), just a different container: swipeable row instead of a grid,
 * which fits a phone's width and thumb-scroll motion better than a
 * reflowed multi-column grid would.
 */
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import MobileProductCard from '../../product/MobileProductCard';

export default function MobileProductCarousel({ queryKey, queryFn, title, subtitle, seeAllLink, seeAllLabel }) {
  const { data: products, isLoading } = useQuery({ queryKey, queryFn });

  if (!isLoading && (!products || products.length === 0)) return null;

  return (
    <section className="py-6">
      <div className="flex items-end justify-between px-4 mb-3">
        <div>
          <p className="text-[10px] font-bold text-brand-600 uppercase tracking-widest">{subtitle}</p>
          <h2 className="font-display text-lg font-bold text-ink-900 leading-tight">{title}</h2>
        </div>
        {seeAllLink && (
          <Link to={seeAllLink} className="text-xs font-semibold text-brand-600 flex-shrink-0 flex items-center gap-1">
            {seeAllLabel || 'See all'}
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        )}
      </div>

      <div className="flex gap-3 overflow-x-auto px-4 pb-1" style={{ scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch' }}>
        {isLoading
          ? [...Array(4)].map((_, i) => (
              <div key={i} className="w-36 flex-shrink-0" style={{ scrollSnapAlign: 'start' }}>
                <div className="aspect-[3/4] rounded-xl bg-neutral-100 animate-pulse" />
                <div className="h-3 w-3/4 bg-neutral-100 rounded mt-2 animate-pulse" />
                <div className="h-3 w-1/2 bg-neutral-100 rounded mt-1.5 animate-pulse" />
              </div>
            ))
          : products.map((product) => (
              <div key={product.id} className="w-36 flex-shrink-0" style={{ scrollSnapAlign: 'start' }}>
                <MobileProductCard product={product} />
              </div>
            ))
        }
      </div>
    </section>
  );
}
