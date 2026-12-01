import { useBilling } from '../context/BillingContext';
import type { PurchaseOutcome } from '../services/PlayBilling';

/**
 * Exposes billing state and purchase actions through a stable hook interface.
 * All heavy lifting lives in BillingContext; this hook is the public surface
 * components import so the internal context shape can change without touching
 * call sites.
 */
export function useInAppBilling() {
  const { isAdsRemoved, removeAdsPrice, purchaseAdsRemoval, restorePurchases } = useBilling();

  return {
    isAdsRemoved,
    removeAdsPrice,
    purchaseAdsRemoval,
    restorePurchases,
  };
}

/** User-facing snackbar text for each purchase result. */
export function purchaseOutcomeMessage(outcome: PurchaseOutcome): {
  text: string;
  kind: 'success' | 'info';
} {
  switch (outcome) {
    case 'purchased':
      return { text: 'Ads removed. Thank you!', kind: 'success' };
    case 'already_owned':
      return { text: 'You already own Remove Ads. Ads are now off.', kind: 'success' };
    case 'pending':
      return {
        text: 'Payment pending. Ads will be removed once Google Play confirms it.',
        kind: 'info',
      };
    case 'cancelled':
    default:
      return { text: 'Purchase cancelled.', kind: 'info' };
  }
}
