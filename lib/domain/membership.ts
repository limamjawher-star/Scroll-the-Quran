import { CORE_FREE_FEATURES, PLUS_ADDITIONAL_FEATURES, SUBSCRIPTION_PLANS, type AyatiFeatureKey } from './subscription';

// Existing reader and personal-library workflows remain free. Future Plus
// capabilities are distinct from today's basic reading and memorization tools.
// This module is a billing readiness contract, not a live authorization service.
export const BILLING_ACTIVATED=false;
export const PLUS_PRICING={currency:'USD',monthlyCents:399,annualCents:2499} as const;
export type BillingInterval='monthly'|'annual';
export function priceFor(interval:BillingInterval){
 return interval==='monthly'?PLUS_PRICING.monthlyCents:PLUS_PRICING.annualCents;
}
export function annualSavingsCents(){return PLUS_PRICING.monthlyCents*12-PLUS_PRICING.annualCents;}
export function formatPrice(cents:number,locale='en-US'){
 return new Intl.NumberFormat(locale,{style:'currency',currency:'USD',currencyDisplay:'code'}).format(cents/100);
}
export type FeatureAvailability='included'|'planned'|'unavailable';
export function currentFeatureAvailability(feature:AyatiFeatureKey):FeatureAvailability{
 if(CORE_FREE_FEATURES.includes(feature))return 'included';
 if(PLUS_ADDITIONAL_FEATURES.includes(feature))return 'planned';
 return 'unavailable';
}
// No paid feature may be enabled by a browser flag, URL, local snapshot, or
// provider-shaped object supplied by an untrusted client.
export function currentMembership(){
 return {tier:'free' as const,billingEnabled:BILLING_ACTIVATED,checkoutAvailable:false,plusPrice:SUBSCRIPTION_PLANS.plus};
}
