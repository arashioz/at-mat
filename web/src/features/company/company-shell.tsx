import type { ReactNode } from 'react';
import { RecipeMotion } from '@/features/recipes/recipe-motion';
import { SiteFooter } from '@/features/site/site-footer';
import './company.css';

export function CompanyShell({ logo, children }: { logo: string; children: ReactNode }) {
  return (
    <RecipeMotion className="company-page">
      <main id="main-content" tabIndex={-1}>{children}</main>
      <SiteFooter logo={logo} />
    </RecipeMotion>
  );
}
