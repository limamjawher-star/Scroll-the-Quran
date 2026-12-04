import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Phase1PlaceholderQuranAdapter,
} from '../../lib/quran';

test('Phase 1 adapter explicitly identifies as placeholder with zero verified claims', () => {
  const adapter = new Phase1PlaceholderQuranAdapter();
  assert.ok(adapter instanceof Phase1PlaceholderQuranAdapter);
  assert.equal(adapter.verificationStatus, 'placeholder');
});

test('Every Phase 1 ayah slot is explicitly marked placeholder and non-fabricated', () => {
  const adapter = new Phase1PlaceholderQuranAdapter();
  const ayahs = adapter.getAllAyahs();
  assert.ok(ayahs.length >= 30, 'Expected at least 30 navigable placeholder slots');

  for (const ayah of ayahs) {
    assert.equal(ayah.verificationStatus, 'placeholder');
    assert.equal(ayah.tafsir.verificationStatus, 'placeholder');
    assert.ok(
      ayah.arabicText.includes('موضع النص القرآني الموثّق'),
      `Ayah ${ayah.id} must explicitly identify as Arabic development placeholder`
    );
    assert.ok(
      ayah.translation.en.includes('Development Placeholder'),
      `Ayah ${ayah.id} EN translation must explicitly identify as Development Placeholder`
    );
    assert.ok(
      ayah.translation.fr.includes('Espace réservé'),
      `Ayah ${ayah.id} FR translation must explicitly identify as Espace réservé`
    );
    assert.ok(ayah.words.length >= 3);
    for (const w of ayah.words) {
      assert.equal(w.verificationStatus, 'placeholder');
    }
  }
});

test('Content source registry tracks Tanzil, QuranEnc, and Quran.com primary references', () => {
  const adapter = new Phase1PlaceholderQuranAdapter();
  const registry = adapter.getSourceRegistry();
  const urls = registry.map((entry) => entry.providerUrl);

  assert.ok(urls.some((u) => u.includes('tanzil.net')));
  assert.ok(urls.some((u) => u.includes('quranenc.com')));
  assert.ok(urls.some((u) => u.includes('api-docs.quran.com')));
});

test('Surah listing, ayah lookup, and thematic search work deterministically', () => {
  const adapter = new Phase1PlaceholderQuranAdapter();
  const surahs = adapter.listSurahs();
  assert.ok(surahs.some((s) => s.number === 1 && s.transliteration === 'Al-Fatihah'));

  const firstAyah = adapter.getAyahById('1:1');
  assert.ok(firstAyah);
  assert.equal(firstAyah.surahNumber, 1);
  assert.equal(firstAyah.ayahNumber, 1);

  const mercyResults = adapter.searchAyahs('', 'mercy');
  assert.ok(mercyResults.length > 0);
  assert.ok(mercyResults.every((a) => a.themes.includes('mercy')));

  const queryResults = adapter.searchAyahs('112:1', 'all');
  assert.equal(queryResults.length, 1);
  assert.equal(queryResults[0]?.id, '112:1');
});
