import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  isPlusSku,
  PLUS_SKU_LIFETIME,
  hasLifetimePlusEntitlement,
  isLifetimePlusPurchase,
  tierWithLifetime,
  PLUS_PLAN_SKUS,
  PLUS_PRODUCT_TYPE,
  PLUS_SKU_MONTHLY,
  PLUS_SKU_YEARLY,
  PLUS_SKUS,
  plusPlanForSku,
} from './iapPlus';

describe('iapPlus', () => {
  it('defines monthly and yearly subscription product ids', () => {
    assert.equal(PLUS_SKU_MONTHLY, 'app.rhythma.cycle.plus.monthly');
    assert.equal(PLUS_SKU_YEARLY, 'app.rhythma.cycle.plus.yearly');
    assert.deepEqual([...PLUS_SKUS], [PLUS_SKU_MONTHLY, PLUS_SKU_YEARLY]);
    assert.equal(PLUS_PLAN_SKUS.monthly, PLUS_SKU_MONTHLY);
    assert.equal(PLUS_PLAN_SKUS.yearly, PLUS_SKU_YEARLY);
  });

  it('purchases Plus as an auto-renewable subscription', () => {
    assert.equal(PLUS_PRODUCT_TYPE, 'subs');
  });

  it('maps product ids to plans', () => {
    assert.equal(plusPlanForSku(PLUS_SKU_MONTHLY), 'monthly');
    assert.equal(plusPlanForSku(PLUS_SKU_YEARLY), 'yearly');
    assert.equal(plusPlanForSku('unknown'), null);
    assert.equal(isPlusSku(PLUS_SKU_MONTHLY), true);
    assert.equal(isPlusSku(PLUS_SKU_YEARLY), true);
    assert.equal(isPlusSku('app.rhythma.cycle.plus'), false);
  });
});


describe('lifetime Plus entitlement', () => {
  const applePurchase = { productId: PLUS_SKU_LIFETIME, store: 'apple', purchaseState: 'purchased' };

  it('is separate from every subscription and retired product', () => {
    assert.equal(PLUS_SKU_LIFETIME, 'app.rhythma.cycle.plus.lifetime');
    assert.equal(isPlusSku(PLUS_SKU_LIFETIME), false);
    assert.equal(plusPlanForSku(PLUS_SKU_LIFETIME), null);
    assert.equal(PLUS_SKUS.some(sku => String(sku) === PLUS_SKU_LIFETIME), false);
    assert.equal(isLifetimePlusPurchase({ ...applePurchase, productId: 'app.rhythma.cycle.plus' }), false);
    assert.equal(isLifetimePlusPurchase({ ...applePurchase, productId: PLUS_SKU_YEARLY }), false);
  });

  it('requires a current purchased Apple transaction and explicit StoreKit verification', () => {
    assert.equal(hasLifetimePlusEntitlement([applePurchase], true), true);
    assert.equal(hasLifetimePlusEntitlement([applePurchase], false), false);
    assert.equal(hasLifetimePlusEntitlement([], true), false);
    assert.equal(hasLifetimePlusEntitlement([{ ...applePurchase, purchaseState: 'pending' }], true), false);
    assert.equal(hasLifetimePlusEntitlement([{ ...applePurchase, revocationDateIOS: 12345 }], true), false);
    assert.equal(hasLifetimePlusEntitlement([{ ...applePurchase, store: 'google' }], true), false);
  });

  it('unlocks only while owned, without mutating the stored subscription tier', () => {
    assert.equal(tierWithLifetime('free', true), 'pro');
    assert.equal(tierWithLifetime('free', false), 'free');
    assert.equal(tierWithLifetime('pro', false), 'pro');
  });
});
