import test from 'node:test';
import assert from 'node:assert/strict';
import {CORE_FREE_FEATURES,PLUS_ADDITIONAL_FEATURES,SUBSCRIPTION_PLANS} from '../../lib/domain/subscription';
import {BILLING_ACTIVATED,currentMembership,currentFeatureAvailability,priceFor,annualSavingsCents} from '../../lib/domain/membership';
test('all core features remain included and future Plus features are not sold or granted',()=>{
 assert.equal(BILLING_ACTIVATED,false);
 assert.equal(currentMembership().tier,'free');
 assert.equal(currentMembership().checkoutAvailable,false);
 for(const f of CORE_FREE_FEATURES)assert.equal(currentFeatureAvailability(f),'included');
 for(const f of PLUS_ADDITIONAL_FEATURES)assert.equal(currentFeatureAvailability(f),'planned');
});
test('pricing uses integer cents and agrees with existing proposed catalog',()=>{
 assert.equal(priceFor('monthly'),399);
 assert.equal(priceFor('annual'),2499);
 assert.equal(annualSavingsCents(),2289);
 assert.equal(priceFor('monthly'),Math.round(SUBSCRIPTION_PLANS.plus.monthlyUsd*100));
 assert.equal(priceFor('annual'),Math.round(SUBSCRIPTION_PLANS.plus.annualUsd*100));
});
