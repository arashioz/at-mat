import type { Metadata } from 'next';
import { RecipeShell } from '@/features/recipes/recipe-shell';
import { getArticles, getArticleLogo, siteOrigin } from '@/features/articles/data';
import { ArticleBrowser } from '@/features/articles/article-browser';
import { CompactHero } from '@/features/site/compact-hero';
import '@/features/articles/articles.css';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'مجله ات‌مت؛ مقاله‌های تغذیه، سلامتی و ورزش', description: 'از خواندن برچسب کنسرو تن ماهی تا تغذیه روزمره، ورزش و دنیای آبزیان؛ مقاله‌های مجله ات‌مت با منابع و ایده‌های کاربردی.', alternates: { canonical: `${siteOrigin}/articles` } };
export default async function ArticlesPage() {
  const [articles, logo] = await Promise.all([getArticles(), getArticleLogo()]);
  return <RecipeShell logo={logo} section="articles"><main id="main-content" className="a-site" tabIndex={-1}>
    <CompactHero id="articles-index" lines={['مجلهٔ', 'ات‌مت']} intro={<>از برچسب تن ماهی تا تغذیه و سلامتی.<br />مطالبی برای انتخاب‌های هر روز.</>} />
    <ArticleBrowser articles={articles} />
  </main></RecipeShell>;
}
