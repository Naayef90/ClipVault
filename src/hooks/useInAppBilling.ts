import i18n from 'i18next';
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
      return i18n.t('billing.errProductUnavailable');
    case 'E_IN_PROGRESS':
      return i18n.t('billing.errInProgress');
    case 'E_NO_ACTIVITY':
      return i18n.t('billing.errNoActivity');
    case 'E_BILLING_UNAVAILABLE':
      return i18n.t('billing.errBillingUnavailable');
    case 'E_QUERY_FAILED':
    case 'E_PURCHASE_FAILED':
    default:
      return i18n.t('billing.errGeneric');
  }
}

/** User-facing snackbar text for each purchase result. */
export function purchaseOutcomeMessage(outcome: PurchaseOutcome): {
  text: string;
  kind: 'success' | 'info';
} {
  switch (outcome) {
    case 'purchased':
      return { text: i18n.t('billing.purchased'), kind: 'success' };
    case 'already_owned':
      return { text: i18n.t('billing.alreadyOwned'), kind: 'success' };
    case 'pending':
      return { text: i18n.t('billing.pending'), kind: 'info' };
    case 'cancelled':
    default:
      return { text: i18n.t('billing.cancelled'), kind: 'info' };
  }
}
