import type { Metadata } from 'next';
import { flavors } from '../../../web/src/features/products/catalog';
import { BrandBookWorkspace } from './BrandBookWorkspace';
import './brand-book.css';

export const metadata: Metadata = { title: 'برند بوک' };

const packaging = flavors.map(({ mediaPrefix, label }) => ({ description: `${mediaPrefix}-lid-1k`, label }));

export default function BrandBookPage() {
  return <BrandBookWorkspace packaging={packaging} />;
}
