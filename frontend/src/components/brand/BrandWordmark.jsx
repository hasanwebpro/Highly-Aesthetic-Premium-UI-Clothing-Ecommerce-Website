import { useSiteSettings } from '../../hooks/useSiteSettings';

/**
 * The store's wordmark: high-contrast Didone italic with the apostrophe picked
 * out in the accent colour. Follows the store name set in the admin panel, and
 * is replaced wherever an uploaded logo exists.
 */
export default function BrandWordmark({ name, className = '', style }) {
  const { store_name } = useSiteSettings();
  const parts = (name ?? store_name ?? '').split(/([’'])/);
  return (
    <span className={`brand-wordmark ${className}`} style={style}>
      {parts.map((part, i) => (/^[’']$/.test(part)
        // Parts are positional and never reorder, so the index is a safe key.
        ? <span key={i} className="brand-wordmark__mark">’</span>
        : part))}
    </span>
  );
}
