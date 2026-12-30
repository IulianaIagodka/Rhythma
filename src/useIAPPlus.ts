import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import {
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  isTransactionVerifiedIOS,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
} from 'expo-iap';
import type { Purchase } from 'expo-iap';

import {
  hasLifetimePlusEntitlement,
  isLifetimePlusPurchase,
  isPlusSku,
  PLUS_SKU_LIFETIME,
  PLUS_PLAN_SKUS,
  PLUS_PRODUCT_TYPE,
  PLUS_SKUS,
  type PlusPlanId,
} from './iapPlus';

export {
  isPlusSku,
  PLUS_PLAN_SKUS,
  PLUS_PRODUCT_TYPE,
  PLUS_SKU,
  PLUS_SKU_MONTHLY,
  PLUS_SKU_YEARLY,
  PLUS_SKUS,
  plusPlanForSku,
  type PlusPlanId,
} from './iapPlus';

export type IAPStatus = 'idle' | 'loading' | 'purchasing' | 'restoring' | 'error';

export type PlusPlanPrices = Record<PlusPlanId, string | null>;

type UseIAPPlusOptions = {
  enabled: boolean;
  onUnlock: () => void;
};

function localizedPrice(product: unknown): string | null {
  if (!product || typeof product !== 'object') return null;
  const record = product as Record<string, unknown>;
  if (typeof record.localizedPrice === 'string' && record.localizedPrice) {
    return record.localizedPrice;
  }
  if (typeof record.displayPrice === 'string' && record.displayPrice) {
    return record.displayPrice;
  }
  if (typeof record.price === 'string' || typeof record.price === 'number') {
    const currency = typeof record.currencyCode === 'string' ? record.currencyCode : '';
    return currency ? `${record.price} ${currency}` : String(record.price);
  }
  return null;
}

function productIdOf(product: unknown): string | null {
  if (!product || typeof product !== 'object') return null;
  const record = product as Record<string, unknown>;
  if (typeof record.productId === 'string') return record.productId;
  if (typeof record.id === 'string') return record.id;
  return null;
}

function isPlusPurchase(purchase: Purchase): boolean {
  return isPlusSku(purchase.productId);
}

export function useIAPPlus({ enabled, onUnlock }: UseIAPPlusOptions) {
  const [status, setStatus] = useState<IAPStatus>('idle');
  const [prices, setPrices] = useState<PlusPlanPrices>({ monthly: null, yearly: null });
  const [error, setError] = useState<string | null>(null);
  const connected = useRef(false);
  const [lifetimeOwned, setLifetimeOwned] = useState(false);
  const onUnlockRef = useRef(onUnlock);
  onUnlockRef.current = onUnlock;
  const refreshLifetimeRef = useRef<(purchases?: Purchase[]) => Promise<boolean>>(async () => false);

  useEffect(() => {
    if (!enabled) {
      setLifetimeOwned(false);
      return;
    }
    let cancelled = false;
    let generation = 0;

    async function refreshLifetime(purchases?: Purchase[]): Promise<boolean> {
      const check = ++generation;
      if (Platform.OS !== 'ios') return false;
      const current = purchases ?? await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
      const verified = current.some(isLifetimePlusPurchase)
        && await isTransactionVerifiedIOS(PLUS_SKU_LIFETIME);
      const owned = hasLifetimePlusEntitlement(current, verified);
      if (!cancelled && check === generation) setLifetimeOwned(owned);
      return owned;
    }
    refreshLifetimeRef.current = refreshLifetime;

    async function connect() {
      try {
        await initConnection();
        if (cancelled) { await endConnection(); return; }
        connected.current = true;

        // Check Apple entitlements before loading subscription prices. External offer
        // redemptions must work even if subscription metadata is unavailable.
        try {
          const existing = await getAvailablePurchases({ onlyIncludeActiveItemsIOS: true });
          if (cancelled) return;
          if (existing.some(isPlusPurchase)) onUnlockRef.current();
          await refreshLifetime(existing);
        } catch {
          // A transient store error is not proof of ownership or revocation.
        }
        if (cancelled) return;

        const products = await fetchProducts({
          skus: [...PLUS_SKUS],
          type: PLUS_PRODUCT_TYPE,
        });
        if (cancelled) return;

        const next: PlusPlanPrices = { monthly: null, yearly: null };
        for (const product of products ?? []) {
          const id = productIdOf(product);
          if (id === PLUS_PLAN_SKUS.monthly) next.monthly = localizedPrice(product);
          if (id === PLUS_PLAN_SKUS.yearly) next.yearly = localizedPrice(product);
        }
        setPrices(next);
      } catch {
        // Ignore connection errors (e.g. simulator)
      }
    }

    connect();

    const purchaseSub = purchaseUpdatedListener(async (purchase: Purchase) => {
      if (purchase.productId === PLUS_SKU_LIFETIME && Platform.OS === 'ios') {
        try {
          // The event alone cannot grant access. Re-query current StoreKit ownership
          // and verify the transaction; revoked/pending transactions do not unlock.
          const owned = await refreshLifetime();
          if (owned && isLifetimePlusPurchase(purchase)) {
            await finishTransaction({ purchase, isConsumable: false });
          }
        } catch {
          // Another foreground/restore check can retry.
        }
        return;
      }
      if (!isPlusPurchase(purchase)) return;
      try {
        await finishTransaction({ purchase, isConsumable: false });
        if (!cancelled) onUnlockRef.current();
        setStatus('idle');
      } catch {
        setStatus('idle');
      }
    });

    const appStateSub = AppState.addEventListener('change', state => {
      if (state === 'active' && connected.current) {
        refreshLifetime().catch(() => {});
      }
    });

    const errorSub = purchaseErrorListener((err) => {
      if ((err as { code?: string }).code === 'E_USER_CANCELLED') {
        setStatus('idle');
        return;
      }
      setError(err.message ?? 'Purchase failed');
      setStatus('error');
    });

    return () => {
      cancelled = true;
      refreshLifetimeRef.current = async () => false;
      appStateSub.remove();
      purchaseSub.remove();
      errorSub.remove();
      if (connected.current) {
        endConnection();
        connected.current = false;
      }
    };
  }, [enabled]);

  async function purchase(plan: PlusPlanId) {
    const sku = PLUS_PLAN_SKUS[plan];
    setStatus('purchasing');
    setError(null);
    try {
      await requestPurchase({
        request: { apple: { sku }, google: { skus: [sku] } },
        type: PLUS_PRODUCT_TYPE,
      });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code !== 'E_USER_CANCELLED') {
        setError((err as Error).message ?? 'Purchase failed');
        setStatus('error');
      } else {
        setStatus('idle');
      }
    }
  }

  async function restore() {
    setStatus('restoring');
    setError(null);
    try {
      await restorePurchases();
      const purchases = await getAvailablePurchases();
      const subscription = purchases.some(isPlusPurchase);
      if (subscription) onUnlockRef.current();
      // A lifetime verification failure must not undo a successful subscription restore.
      const lifetime = await refreshLifetimeRef.current(purchases).catch(error => {
        if (!subscription) throw error;
        return false;
      });
      if (subscription || lifetime) {
        setStatus('idle');
      } else {
        setError('No previous purchase found');
        setStatus('error');
      }
    } catch (err: unknown) {
      setError((err as Error).message ?? 'Restore failed');
      setStatus('error');
    }
  }

  return { status, prices, error, purchase, restore, lifetimeOwned };
}
