import { NativeModules, Platform } from 'react-native';

/** Play Console product ID for the one-time "Remove Ads" purchase. */
export const REMOVE_ADS_PRODUCT_ID = 'remove_ads';

export type PurchaseOutcome = 'purchased' | 'pending' | 'cancelled' | 'already_owned';

export interface StoreProduct {
  productId: string;
  title: string;
  /** Localized price string from Google Play, e.g. "$1.99" or "KWD 0.600". */
  price: string;
}

interface PlayBillingNative {
  getProduct(productId: string): Promise<StoreProduct | null>;
  purchase(productId: string): Promise<PurchaseOutcome>;
  isOwned(productId: string): Promise<boolean>;
}

const native: PlayBillingNative | undefined =
  Platform.OS === 'android' ? NativeModules.PlayBilling : undefined;

function requireNative(): PlayBillingNative {
  if (!native) throw new Error('Google Play Billing is not available on this device.');
  return native;
}

/** Thin wrapper over the native PlayBillingModule (Google Play Billing Library 8). */
export const PlayBilling = {
  isAvailable(): boolean {
    return native != null;
  },

  getProduct(productId: string): Promise<StoreProduct | null> {
    return requireNative().getProduct(productId);
  },

  purchase(productId: string): Promise<PurchaseOutcome> {
    return requireNative().purchase(productId);
  },

  isOwned(productId: string): Promise<boolean> {
    return requireNative().isOwned(productId);
  },
};
