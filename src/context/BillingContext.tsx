import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { BillingStorage } from '../storage/BillingStorage';
import AdScheduler from '../services/AdScheduler';
import {
  PlayBilling,
  PurchaseOutcome,
  REMOVE_ADS_PRODUCT_ID,
} from '../services/PlayBilling';

interface BillingContextValue {
  isAdsRemoved: boolean;
  /** Localized Remove Ads price from Google Play, or null until it loads / if unavailable. */
  removeAdsPrice: string | null;
  /** Opens the Google Play purchase sheet. Rejects if Play billing fails. */
  purchaseAdsRemoval: () => Promise<PurchaseOutcome>;
  /** Re-checks Google Play for an earlier purchase. Resolves true if ads are now removed. */
  restorePurchases: () => Promise<boolean>;
}

const BillingContext = createContext<BillingContextValue | null>(null);

export function BillingProvider({ children }: { children: React.ReactNode }) {
  const [isAdsRemoved, setIsAdsRemoved] = useState(false);
  const [removeAdsPrice, setRemoveAdsPrice] = useState<string | null>(null);

  const grant = useCallback(() => {
    BillingStorage.setIsAdsRemoved(true);
    setIsAdsRemoved(true);
    // Hard-abort all AdMob engine lifecycles immediately to preserve battery
    // and prevent background network calls for ad data.
    AdScheduler.getInstance().disable();
  }, []);

  const revoke = useCallback(() => {
    BillingStorage.setIsAdsRemoved(false);
    setIsAdsRemoved(false);
    AdScheduler.getInstance().initialize();
  }, []);

  useEffect(() => {
    const stored = BillingStorage.getIsAdsRemoved();
    setIsAdsRemoved(stored);

    if (stored) {
      AdScheduler.getInstance().disable();
    } else {
      AdScheduler.getInstance().initialize();
    }

    let cancelled = false;
    if (PlayBilling.isAvailable()) {
      // Sync with Google Play: picks up purchases made on another install and
      // drops ad-free if the purchase was refunded. Failures (offline, Play
      // unavailable) keep the stored value.
      PlayBilling.isOwned(REMOVE_ADS_PRODUCT_ID)
        .then((owned) => {
          if (cancelled) return;
          if (owned && !stored) grant();
          else if (!owned && stored) revoke();
        })
        .catch(() => {});

      PlayBilling.getProduct(REMOVE_ADS_PRODUCT_ID)
        .then((product) => {
          if (!cancelled && product) setRemoveAdsPrice(product.price);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      AdScheduler.getInstance().destroy();
    };
  }, [grant, revoke]);

  const purchaseAdsRemoval = useCallback(async (): Promise<PurchaseOutcome> => {
    const outcome = await PlayBilling.purchase(REMOVE_ADS_PRODUCT_ID);
    if (outcome === 'purchased' || outcome === 'already_owned') grant();
    return outcome;
  }, [grant]);

  const restorePurchases = useCallback(async (): Promise<boolean> => {
    const owned = await PlayBilling.isOwned(REMOVE_ADS_PRODUCT_ID);
    if (owned) grant();
    return owned;
  }, [grant]);

  const value = useMemo<BillingContextValue>(
    () => ({ isAdsRemoved, removeAdsPrice, purchaseAdsRemoval, restorePurchases }),
    [isAdsRemoved, removeAdsPrice, purchaseAdsRemoval, restorePurchases],
  );

  return (
    <BillingContext.Provider value={value}>{children}</BillingContext.Provider>
  );
}

export function useBilling(): BillingContextValue {
  const ctx = useContext(BillingContext);
  if (!ctx) throw new Error('useBilling must be used within BillingProvider');
  return ctx;
}
