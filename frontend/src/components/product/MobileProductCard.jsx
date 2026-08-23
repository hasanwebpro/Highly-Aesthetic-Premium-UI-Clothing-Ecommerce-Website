/**
 * MobileProductCard — a separate card for the mobile storefront, not a
 * responsive variant of ProductCard.
 *
 * Why separate: ProductCard's "Quick Add" button and wishlist heart are
 * both `opacity-0 group-hover:opacity-100` — invisible until a real mouse
 * hover, which touch devices don't have. On a phone those controls would
 * be effectively unreachable (or only reachable via an inconsistent
 * tap-simulates-hover behavior that varies by browser). Rather than fight
 * that, this card makes the wishlist heart always-visible and drops the
 * hover Quick Add entirely — tapping the card goes to the product page,
 * same as most mobile shopping apps (Quick Add is a desktop-mouse
 * convenience, not something mobile commerce UX relies on).
 *
 * Sizing is the CALLER's job, not this component's: MobileProductCarousel
 * wraps each card in a fixed-width flex-row item, while ProductGrid (used
 * by ProductListPage/CategoryPage/SearchPage) places it directly in a CSS
 * grid cell — this card just fills `w-full` either way instead of baking
 * in a carousel-specific fixed width that would leave it misaligned inside
 * a grid cell.
 */
import { Link } from 'react-router-dom';
import { useState, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import toast from 'react-hot-toast';

function formatCurrency(amount) {
  return `PKR ${Number(amount).toLocaleString('en-PK')}`;
}

export default function MobileProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const [wishlisted, setWishlisted] = useState(product.is_wishlisted || false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  const price = product.sale_price || product.base_price;
  const hasDiscount = product.sale_price && product.sale_price < product.base_price;
  const discountPct = hasDiscount
    ? Math.round((1 - product.sale_price / product.base_price) * 100)
    : 0;

  const handleWishlist = useCallback(async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) { toast.error('Sign in to save items'); return; }
    setWishlistLoading(true);
    const prev = wishlisted;
    setWishlisted(!prev);
    try {
      if (prev) await apiClient.delete(`/wishlist/${product.id}/`);
      else await apiClient.post('/wishlist/', { product_id: product.id });
    } catch {
      setWishlisted(prev);
      toast.error('Could not update wishlist');
    } finally { setWishlistLoading(false); }
  }, [isAuthenticated, wishlisted, product.id]);

  return (
    <Link to={`/products/${product.slug}`}
      aria-label={`View ${product.name} — ${formatCurrency(price)}`}
      className="block w-full active:opacity-80 transition-opacity">
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-ink-50 to-brand-50 aspect-[3/4]">
        {product.primary_image ? (
          <img src={product.primary_image} alt={product.name} loading="lazy"
            className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-neutral-300">
            <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.8}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        {hasDiscount && (
          <span className="absolute top-2 left-2 bg-gradient-to-r from-red-500 to-rose-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow">
            -{discountPct}%
          </span>
        )}

        {/* Always visible — no hover dependency */}
        <button onClick={handleWishlist} disabled={wishlistLoading}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-md ${
            wishlisted ? 'bg-rose-50/95 text-rose-500' : 'bg-white/80 text-neutral-500'
          }`}>
          <svg className="w-3.5 h-3.5" fill={wishlisted ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
        </button>
      </div>

      <div className="pt-2 space-y-0.5">
        {product.category_name && (
          <p className="text-[9px] text-luxe-600 uppercase tracking-wider font-bold truncate">{product.category_name}</p>
        )}
        <h3 className="text-xs font-semibold text-ink-900 line-clamp-1">{product.name}</h3>
        <div className="flex items-baseline gap-1.5">
          <span className="text-sm font-bold text-ink-900">{formatCurrency(price)}</span>
          {hasDiscount && (
            <span className="text-[10px] text-neutral-400 line-through">{formatCurrency(product.base_price)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
