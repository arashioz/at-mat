import 'server-only';
import { getRecipeLogo } from '@/features/recipes/data';
import { flavors } from '@/features/products/catalog';
import { getUploadedImage } from '@/features/products/media';
import type { KitchenProduct } from './types';

export async function getKitchenChatAssets() {
  const [logo, entries] = await Promise.all([
    getRecipeLogo(),
    Promise.all(flavors.map(async ({ slug, copy, mediaPrefix }) => {
      const photo = await getUploadedImage(`${mediaPrefix}-lid-1k`, { width: 1024, height: 1022, alt: copy.name });
      const product: KitchenProduct = { name: copy.name, href: `/flavors/${slug}`, image: photo?.url };
      return [slug, product] as const;
    })),
  ]);
  return { logo, products: Object.fromEntries(entries) };
}
