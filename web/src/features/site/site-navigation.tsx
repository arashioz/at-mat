import { flavors } from '@/features/products/catalog';
import { getFlavorMedia } from '@/features/products/media';
import { BottomNavigation } from './bottom-navigation';
import './site-chrome.css';

export async function SiteNavigation() {
  const media = await Promise.all(flavors.map(product => getFlavorMedia(product.mediaPrefix)));
  const products = flavors.map(({ slug, label }, index) => ({
    slug, label, lid: media[index].lid,
  }));
  return <BottomNavigation logo={media[0].logo.url} products={products} />;
}
