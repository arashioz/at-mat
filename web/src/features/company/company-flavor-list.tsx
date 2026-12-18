'use client';

import type { ReactNode } from 'react';

export function CompanyFlavorList({ children, labelledBy }: {
  children: ReactNode;
  labelledBy: string;
}) {
  return (
    <ul className="company-flavors" aria-labelledby={labelledBy} onFocus={({ target }) => {
      if (target.matches(':focus-visible')) {
        target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }}>
      {children}
    </ul>
  );
}
