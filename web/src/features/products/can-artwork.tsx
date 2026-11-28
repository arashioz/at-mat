import type { BrineImage } from '@/features/brine/types';
import './can-artwork.css';

export function CanArtwork({ lid, className, loading }: {
  lid: BrineImage; className: string; loading?: 'lazy';
}) {
  return (
    <img className={`can-artwork ${className}`} src={lid.url} width={lid.width} height={lid.height}
      alt="" decoding="async" loading={loading} />
  );
}
