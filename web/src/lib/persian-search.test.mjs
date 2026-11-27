import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizePersianSearch } from './persian-search.ts';

test('Persian search ignores vowel marks without splitting words', () => {
  assert.equal(normalizePersianSearch('تُن ماهی'), 'تن ماهی');
  assert.equal(normalizePersianSearch('تَنِ ماهی'), 'تن ماهی');
  assert.equal(normalizePersianSearch('ُٔ'), '');
});

test('Persian search retains normalized spacing and equivalent letter forms', () => {
  assert.equal(normalizePersianSearch('  ا\u0653ب‌نمك\tماهي '), 'آب نمک ماهی');
  assert.equal(normalizePersianSearch('آب‌نمک'), normalizePersianSearch('آب نمک'));
});
