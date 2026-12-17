import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatInteger,
  formatPercent,
  formatUsd,
  resolveLocale,
  SUPPORTED_LOCALES,
  TRANSLATIONS,
} from '../src/core/i18n.js';

test('all 8 supported languages have identical translation keys and non-empty values', () => {
  assert.deepEqual([...SUPPORTED_LOCALES].sort(), ['de', 'en', 'es', 'fr', 'ja', 'pt', 'ru', 'zh']);
  const baseKeys = Object.keys(TRANSLATIONS.en).sort();

  for (const locale of SUPPORTED_LOCALES) {
    const keys = Object.keys(TRANSLATIONS[locale]).sort();
    assert.deepEqual(keys, baseKeys, `Key mismatch in locale ${locale}`);
    for (const key of keys) {
      const val = TRANSLATIONS[locale][key as keyof typeof TRANSLATIONS.en];
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Empty key ${key} in ${locale}`);
    }
    assert.equal(TRANSLATIONS[locale].brandCredit, 'Designed by VisionGaiaTechnology');
  }
});

test('resolveLocale maps host locales and falls back to en', () => {
  assert.equal(resolveLocale('de-DE'), 'de');
  assert.equal(resolveLocale('zh_CN'), 'zh');
  assert.equal(resolveLocale('pt-BR'), 'pt');
  assert.equal(resolveLocale('ko-KR'), 'en');
  assert.equal(resolveLocale(undefined), 'en');
});

test('Intl formatters produce non-empty locale-aware outputs', () => {
  assert.ok(formatUsd(1.2345, 'de').includes('$') || formatUsd(1.2345, 'de').includes('US'));
  assert.ok(formatInteger('1234567', 'en').includes(','));
  assert.ok(formatPercent(66.7, 'en').includes('%'));
});
