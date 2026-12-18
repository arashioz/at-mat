import { inSelectionOrder } from '@/features/editorial/related';
import type { ArticleCardData } from './types';

export function relatedArticlesFor(articles: readonly ArticleCardData[], current: ArticleCardData) {
  const others = articles.filter(article => article.slug !== current.slug);
  const selected = inSelectionOrder(others, current.relatedArticleSlugs);
  const selectedSlugs = new Set(selected.map(article => article.slug));
  const remaining = others.filter(article => !selectedSlugs.has(article.slug));
  const sameCategory = remaining.filter(article => article.category === current.category);
  const otherCategories = remaining.filter(article => article.category !== current.category);
  return [...selected, ...sameCategory, ...otherCategories].slice(0, 4);
}
