import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { resolvePackagingProduct } from '@/features/products/packaging-slugs';
import { ProductLanding } from '@/features/products/product-landing';
import { getFlavorMedia } from '@/features/products/media';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ packagingSlug: string }>;
  searchParams: Promise<{ motion?: string } & Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { packagingSlug } = await params;
  const product = resolvePackagingProduct(packagingSlug);
  if (!product) notFound();
  const media = await getFlavorMedia(product.mediaPrefix);
  return {
    title: product.metadataTitle,
    description: product.copy.description,
    alternates: { canonical: `/tuna/${packagingSlug}` },
    icons: { icon: media.logo.url, apple: media.logo.url },
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const product = resolvePackagingProduct((await params).packagingSlug);
  return { themeColor: product?.theme.heroColor ?? '#041e2d' };
}

export default async function PackagingProductPage({ params, searchParams }: Props) {
  const [route, query] = await Promise.all([params, searchParams]);
  const product = resolvePackagingProduct(route.packagingSlug);
  if (!product) notFound();
  return <ProductLanding product={product} staticMode={query.motion === 'off'} />;
}