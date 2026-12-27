import { useQuery } from '@tanstack/react-query';
import { productsApi } from '../../api/products.api';
import ProductGrid from './ProductGrid';

/** Up to four other products from the same category. Hidden when there are none. */
export default function RelatedProducts({ categorySlug, currentId }) {
  const { data } = useQuery({
    queryKey: ['related-products', categorySlug],
    queryFn: () => productsApi.getCategoryProducts(categorySlug, { page_size: 5 })
      .then((r) => r.data?.results || r.data || []),
    enabled: Boolean(categorySlug),
  });

  const related = (data || []).filter((p) => p.id !== currentId).slice(0, 4);
  if (related.length === 0) return null;

  return (
    <section className="mt-16" aria-labelledby="related-heading">
      <h2 id="related-heading" className="font-display text-2xl font-bold text-ink-900 mb-6">You may also like</h2>
      <ProductGrid products={related} />
    </section>
  );
}
