import { getFlavor } from './catalog';
import type { FlavorDefinition } from './types';

/**
 * Path segments under /tuna/ printed on packaging QR codes.
 * Internal flavor routes use shorter slugs (e.g. sunflower vs sunflower-oil).
 */
const PACKAGING_TO_FLAVOR: Record<string, string> = {
  brine: 'brine',
  'sunflower-oil': 'sunflower',
  'olive-oil': 'olive-oil',
  pepper: 'pepper',
  smoked: 'smoked',
  dill: 'dill',
};

export function resolvePackagingProduct(packagingSlug: string): FlavorDefinition | undefined {
  const flavorSlug = PACKAGING_TO_FLAVOR[packagingSlug] ?? packagingSlug;
  return getFlavor(flavorSlug);
}