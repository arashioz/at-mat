import type { ReactNode } from 'react';
import { BrandEdge } from '../brine/brand-edge';
import './compact-hero.css';

export function CompactHero({ id, lines, intro, tone = 'navy' }: {
  id: string;
  lines: readonly string[];
  intro: ReactNode;
  tone?: 'navy' | 'yellow' | 'green' | 'mint';
}) {
  return (
    <section className="compact-hero" data-tone={tone} aria-labelledby={`${id}-title`}>
      <h1 id={`${id}-title`}>
        {lines.map(line => <span className="compact-hero__line" key={line}><span data-recipe-line>{line}{' '}</span></span>)}
      </h1>
      <p className="compact-hero__intro">{intro}</p>
      <BrandEdge id={`${id}-edge`} className="compact-hero__edge" fillBelow />
    </section>
  );
}
