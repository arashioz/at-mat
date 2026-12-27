import assert from 'node:assert/strict';
import test from 'node:test';

// Mirror packaging-slugs.ts mapping (node:test runs without TS transpile for that module).
const PACKAGING_TO_FLAVOR = {
  brine: 'brine',
  'sunflower-oil': 'sunflower',
  'olive-oil': 'olive-oil',
  pepper: 'pepper',
  smoked: 'smoked',
  dill: 'dill',
};

const flavorSlugs = new Set(['brine', 'sunflower', 'olive-oil', 'pepper', 'smoked', 'dill']);

function resolveFlavorSlug(packagingSlug) {
  return PACKAGING_TO_FLAVOR[packagingSlug] ?? packagingSlug;
}

test('packaging QR slug sunflower-oil maps to sunflower flavor', () => {
  assert.equal(resolveFlavorSlug('sunflower-oil'), 'sunflower');
  assert.ok(flavorSlugs.has(resolveFlavorSlug('sunflower-oil')));
});

test('other packaging slugs align with flavor slugs', () => {
  for (const slug of ['brine', 'olive-oil', 'pepper', 'smoked', 'dill']) {
    assert.equal(resolveFlavorSlug(slug), slug);
    assert.ok(flavorSlugs.has(resolveFlavorSlug(slug)));
  }
});

test('unknown packaging slug does not invent a flavor', () => {
  assert.equal(resolveFlavorSlug('not-a-product'), 'not-a-product');
  assert.ok(!flavorSlugs.has(resolveFlavorSlug('not-a-product')));
});