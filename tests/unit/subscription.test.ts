import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_FREE_FEATURES,
  hasFeatureAccess,
  SUBSCRIPTION_PLANS,
} from '../../lib/domain/subscription';

test('Core Quran reading and essential study features are always free and never paywalled', () => {
  for (const feature of CORE_FREE_FEATURES) {
    assert.equal(
      hasFeatureAccess('free', feature),
      true,
      `Feature ${feature} must never be paywalled`
    );
    assert.equal(hasFeatureAccess('plus', feature), true);
  }
});

test('Phase 1 keeps payments disabled while defining proposed AYATI Plus pricing', () => {
  assert.equal(SUBSCRIPTION_PLANS.free.paymentsEnabled, false);
  assert.equal(SUBSCRIPTION_PLANS.plus.paymentsEnabled, false);
  assert.equal(SUBSCRIPTION_PLANS.plus.monthlyUsd, 3.99);
  assert.equal(SUBSCRIPTION_PLANS.plus.annualUsd, 24.99);
  assert.equal(hasFeatureAccess('free', 'advanced_memorization'), false);
  assert.equal(hasFeatureAccess('plus', 'advanced_memorization'), true);
});
