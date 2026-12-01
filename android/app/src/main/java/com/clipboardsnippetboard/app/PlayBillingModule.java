package com.clipboardsnippetboard.app;

import android.app.Activity;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Minimal Google Play Billing (Library 8) bridge for one-time, non-consumable
 * products such as "remove_ads".
 *
 * JS API (NativeModules.PlayBilling):
 *  - getProduct(productId)  -> { productId, title, price } or null when the product isn't set up
 *  - purchase(productId)    -> "purchased" | "pending" | "cancelled" | "already_owned"
 *  - isOwned(productId)     -> true/false; also acknowledges any unacknowledged purchase
 *
 * Purchases must be acknowledged within 3 days or Google refunds them, so every
 * path that sees a PURCHASED item acknowledges it.
 */
public class PlayBillingModule extends ReactContextBaseJavaModule implements PurchasesUpdatedListener {

    private final BillingClient billingClient;
    private final List<Waiter> pendingConnections = new ArrayList<>();
    private boolean connecting = false;

    @Nullable private Promise purchasePromise;
    @Nullable private String purchaseProductId;

    public PlayBillingModule(ReactApplicationContext reactContext) {
        super(reactContext);
        billingClient = BillingClient.newBuilder(reactContext)
                .setListener(this)
                .enablePendingPurchases(
                        PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
    }

    @NonNull
    @Override
    public String getName() {
        return "PlayBilling";
    }

    // ── Connection ──────────────────────────────────────────────────────────

    private interface Ready {
        void run();
    }

    private void withConnection(Promise promise, Ready ready) {
        if (billingClient.isReady()) {
            ready.run();
            return;
        }
        synchronized (pendingConnections) {
            pendingConnections.add(new Waiter(promise, ready));
            if (connecting) return;
            connecting = true;
        }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(@NonNull BillingResult result) {
                List<Waiter> waiting;
                synchronized (pendingConnections) {
                    connecting = false;
                    waiting = new ArrayList<>(pendingConnections);
                    pendingConnections.clear();
                }
                boolean ok = result.getResponseCode() == BillingClient.BillingResponseCode.OK;
                for (Waiter w : waiting) {
                    if (ok) w.ready.run();
                    else w.promise.reject("E_BILLING_UNAVAILABLE", describe(result));
                }
            }

            @Override
            public void onBillingServiceDisconnected() {
                synchronized (pendingConnections) {
                    connecting = false;
                }
            }
        });
    }

    /** Pairs a waiting promise with the work to run once connected. */
    private static final class Waiter {
        final Promise promise;
        final Ready ready;

        Waiter(Promise promise, Ready ready) {
            this.promise = promise;
            this.ready = ready;
        }
    }

    private static String describe(BillingResult result) {
        String msg = result.getDebugMessage();
        return "Billing error " + result.getResponseCode() + (msg == null || msg.isEmpty() ? "" : ": " + msg);
    }

    // ── Product details ─────────────────────────────────────────────────────

    private interface DetailsCallback {
        void onDetails(@Nullable ProductDetails details, BillingResult result);
    }

    private void queryDetails(String productId, DetailsCallback callback) {
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(
                        QueryProductDetailsParams.Product.newBuilder()
                                .setProductId(productId)
                                .setProductType(BillingClient.ProductType.INAPP)
                                .build()))
                .build();
        billingClient.queryProductDetailsAsync(params, (result, queryResult) -> {
            ProductDetails found = null;
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                for (ProductDetails d : queryResult.getProductDetailsList()) {
                    if (productId.equals(d.getProductId())) found = d;
                }
            }
            callback.onDetails(found, result);
        });
    }

    @ReactMethod
    public void getProduct(String productId, Promise promise) {
        withConnection(promise, () -> queryDetails(productId, (details, result) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                promise.reject("E_QUERY_FAILED", describe(result));
                return;
            }
            if (details == null || details.getOneTimePurchaseOfferDetails() == null) {
                promise.resolve(null);
                return;
            }
            WritableMap map = Arguments.createMap();
            map.putString("productId", details.getProductId());
            map.putString("title", details.getName());
            map.putString("price", details.getOneTimePurchaseOfferDetails().getFormattedPrice());
            promise.resolve(map);
        }));
    }

    // ── Purchase ────────────────────────────────────────────────────────────

    @ReactMethod
    public void purchase(String productId, Promise promise) {
        if (purchasePromise != null) {
            promise.reject("E_IN_PROGRESS", "A purchase is already in progress.");
            return;
        }
        withConnection(promise, () -> queryDetails(productId, (details, result) -> {
            if (details == null) {
                promise.reject("E_PRODUCT_UNAVAILABLE",
                        result.getResponseCode() == BillingClient.BillingResponseCode.OK
                                ? "This item isn't available on Google Play yet."
                                : describe(result));
                return;
            }
            Activity activity = getCurrentActivity();
            if (activity == null) {
                promise.reject("E_NO_ACTIVITY", "The app isn't in the foreground.");
                return;
            }
            BillingFlowParams flowParams = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(Collections.singletonList(
                            BillingFlowParams.ProductDetailsParams.newBuilder()
                                    .setProductDetails(details)
                                    .build()))
                    .build();
            purchasePromise = promise;
            purchaseProductId = productId;
            activity.runOnUiThread(() -> {
                BillingResult launch = billingClient.launchBillingFlow(activity, flowParams);
                int code = launch.getResponseCode();
                if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
                    finishPurchase("already_owned", null);
                } else if (code != BillingClient.BillingResponseCode.OK) {
                    finishPurchase(null, describe(launch));
                }
                // On OK, the result arrives in onPurchasesUpdated.
            });
        }));
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, @Nullable List<Purchase> purchases) {
        int code = result.getResponseCode();
        if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            finishPurchase("cancelled", null);
            return;
        }
        if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            finishPurchase("already_owned", null);
            return;
        }
        if (code != BillingClient.BillingResponseCode.OK || purchases == null) {
            finishPurchase(null, describe(result));
            return;
        }
        String outcome = null;
        for (Purchase p : purchases) {
            if (purchaseProductId != null && !p.getProducts().contains(purchaseProductId)) continue;
            if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                acknowledge(p);
                outcome = "purchased";
            } else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING && outcome == null) {
                outcome = "pending";
            }
        }
        if (outcome != null) finishPurchase(outcome, null);
        else if (purchasePromise != null) finishPurchase(null, "Google Play didn't return the purchase.");
    }

    private void finishPurchase(@Nullable String outcome, @Nullable String error) {
        Promise p = purchasePromise;
        purchasePromise = null;
        purchaseProductId = null;
        if (p == null) return;
        if (outcome != null) p.resolve(outcome);
        else p.reject("E_PURCHASE_FAILED", error);
    }

    private void acknowledge(Purchase purchase) {
        if (purchase.isAcknowledged()) return;
        billingClient.acknowledgePurchase(
                AcknowledgePurchaseParams.newBuilder()
                        .setPurchaseToken(purchase.getPurchaseToken())
                        .build(),
                ackResult -> { /* Retried on next isOwned() if it failed. */ });
    }

    // ── Ownership / restore ─────────────────────────────────────────────────

    @ReactMethod
    public void isOwned(String productId, Promise promise) {
        withConnection(promise, () -> billingClient.queryPurchasesAsync(
                QueryPurchasesParams.newBuilder()
                        .setProductType(BillingClient.ProductType.INAPP)
                        .build(),
                (result, purchases) -> {
                    if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        promise.reject("E_QUERY_FAILED", describe(result));
                        return;
                    }
                    boolean owned = false;
                    for (Purchase p : purchases) {
                        if (p.getProducts().contains(productId)
                                && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                            acknowledge(p);
                            owned = true;
                        }
                    }
                    promise.resolve(owned);
                }));
    }
}
