import { useSiteSettings } from './useSiteSettings';

/**
 * Delivery charge for a basket, from the same settings the backend uses when it
 * places the order (SiteSettings.delivery_fee_for).
 */
export function useDelivery(amount) {
  const { free_delivery_threshold: threshold, delivery_fee: fee } = useSiteSettings();
  const isFree = amount >= threshold;
  return {
    threshold,
    fee: isFree ? 0 : fee,
    isFree,
    remaining: Math.max(0, threshold - amount),
    progress: threshold > 0 ? Math.min(100, Math.round((amount / threshold) * 100)) : 100,
  };
}
