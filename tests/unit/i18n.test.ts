import test from 'node:test';
import assert from 'node:assert/strict';
import { dictionaries } from '../../lib/i18n/dictionaries';
import {
  getDirection,
  getLocalizedLocaleName,
  isSupportedLocale,
  SUPPORTED_LOCALES,
} from '../../lib/i18n/helpers';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

test('EN, AR, and FR dictionaries have 100% structural key parity and non-empty strings', () => {
  const enKeys = collectKeys(dictionaries.en as unknown as Record<string, unknown>);
  const arKeys = collectKeys(dictionaries.ar as unknown as Record<string, unknown>);
  const frKeys = collectKeys(dictionaries.fr as unknown as Record<string, unknown>);

  assert.deepEqual(arKeys, enKeys);
  assert.deepEqual(frKeys, enKeys);

  for (const locale of SUPPORTED_LOCALES) {
    assert.ok(dictionaries[locale].brand.name.length > 0);
    assert.ok(dictionaries[locale].nav.read.length > 0);
  }
});

test('Direction and locale guards resolve RTL for Arabic and LTR for English/French', () => {
  assert.equal(getDirection('ar'), 'rtl');
  assert.equal(getDirection('en'), 'ltr');
  assert.equal(getDirection('fr'), 'ltr');

  assert.equal(isSupportedLocale('en'), true);
  assert.equal(isSupportedLocale('ar'), true);
  assert.equal(isSupportedLocale('fr'), true);
  assert.equal(isSupportedLocale('de'), false);

  assert.equal(getLocalizedLocaleName('ar'), 'العربية');
  assert.equal(getLocalizedLocaleName('fr'), 'Français');
});
