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

/**
 * User-facing snackbar text for a failed purchase or restore. The native
 * PlayBilling module rejects with these codes.
 */
export function purchaseErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  switch (code) {
    case 'E_PRODUCT_UNAVAILABLE':
      return 'Remove Ads isn\'t available in this copy of Snippy. Install Snippy from Google Play and try again.';
    case 'E_IN_PROGRESS':
      return 'A purchase is already in progress.';
    case 'E_NO_ACTIVITY':
      return 'Open Snippy and try again.';
    case 'E_BILLING_UNAVAILABLE':
      return 'Google Play Billing isn\'t available. Check that the Play Store is installed and signed in.';
    case 'E_QUERY_FAILED':
    case 'E_PURCHASE_FAILED':
    default:
      return 'Couldn\'t reach Google Play. Check your connection and try again.';
  }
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
