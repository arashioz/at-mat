import type { CSSProperties } from 'react';
import type { FlavorTheme } from './types';
import './flavor-surface.css';

export function flavorHeroStyle(theme: FlavorTheme): CSSProperties {
  return {
    '--hero-color': theme.heroColor,
    '--hero-ink': theme.heroText,
  } as CSSProperties;
}
