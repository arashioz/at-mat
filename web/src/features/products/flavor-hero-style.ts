import type { FlavorTheme } from './types';
import './flavor-surface.css';

export function flavorHeroStyle(theme: FlavorTheme): React.CSSProperties {
  return {
    '--hero-color': theme.heroColor,
    '--hero-ink': theme.heroText,
  } as React.CSSProperties;
}
