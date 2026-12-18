'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export function setBrandEdgeOffset(pattern: Element, offset: number) {
  const transform = `translate(${offset.toFixed(2)} 0)`;
  if (pattern.getAttribute('patternTransform') !== transform) pattern.setAttribute('patternTransform', transform);
}

export function BrandEdgeMotion() {
  const pathname = usePathname();
  const motionOff = useSearchParams().get('motion') === 'off';

  useEffect(() => {
    if (motionOff) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    // The live collection also includes dividers mounted after a streamed navigation.
    const patterns = document.getElementsByClassName('b-brand-edge__pattern');
    let frame = 0;

    function draw() {
      frame = 0;
      // One 80px crest per 560px of travel. Moving the pattern keeps the SVG edges sealed.
      const shift = -(Math.max(0, window.scrollY) / 7 % 80);
      for (const pattern of patterns) {
        if (pattern.getAttribute('data-motion') !== 'section') setBrandEdgeOffset(pattern, shift);
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function stop() {
      window.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      frame = 0;
      for (const pattern of patterns) {
        if (pattern.getAttribute('data-motion') !== 'section') pattern.removeAttribute('patternTransform');
      }
    }

    function sync() {
      if (preference.matches) return stop();
      window.addEventListener('scroll', schedule, { passive: true });
      schedule();
    }

    sync();
    preference.addEventListener('change', sync);
    return () => {
      preference.removeEventListener('change', sync);
      stop();
    };
  }, [pathname, motionOff]);

  return null;
}
