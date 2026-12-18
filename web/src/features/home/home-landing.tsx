import Link from 'next/link';
import { ArticleCard } from '@/features/articles/article-card';
import { getArticles } from '@/features/articles/data';
import { SectionEdge } from '@/features/brine/brand-edge';
import { flavors } from '@/features/products/catalog';
import { flavorHeroStyle } from '@/features/products/flavor-hero-style';
import { getFlavorMedia, getUploadedImage } from '@/features/products/media';
import { RecipeCard } from '@/features/recipes/recipe-card';
import { getPublishedRecipes, toRecipeCard, type Recipe } from '@/features/recipes/data';
import { SiteFooter } from '@/features/site/site-footer';
import { brandProfileParagraphs } from '../../../../backend/src/brand-book/about-copy';
import { BRINE_POSITIONING } from '../../../../backend/src/common/brand-copy';
import { HomeHero } from './home-hero';
import '@/features/articles/articles.css';
import '@/features/recipes/recipes.css';
import './home.css';

const featuredRecipeSlugs = ['tuna-tomato-pasta', 'tuna-cucumber-salad', 'chili-tuna-corn-quesadilla'];

function selectRecipes(recipes: Recipe[]) {
  const featured = featuredRecipeSlugs.flatMap(slug => recipes.filter(recipe => recipe.slug === slug && recipe.photos['cover-a']));
  const ordered = [...featured, ...recipes.filter(recipe => recipe.photos['cover-a']), ...recipes];
  return [...new Map(ordered.map(recipe => [recipe.slug, recipe])).values()].slice(0, 3);
}

function SectionHeading({ id, label, title, description, link }: {
  id: string; label: string; title: string; description: string; link?: { href: string; label: string };
}) {
  return (
    <header className="home-section__head">
      <div>
        <p className="home-kicker">{label}</p>
        <h2 id={id}>{title}</h2>
        <p className="home-section__intro">{description}</p>
      </div>
      {link && <Link className="home-text-link" href={link.href}>{link.label}</Link>}
    </header>
  );
}

export async function HomeLanding({ staticMode }: { staticMode: boolean }) {
  const [products, coast, recipes, articles] = await Promise.all([
    Promise.all(flavors.map(async flavor => ({
      ...flavor, media: await getFlavorMedia(flavor.mediaPrefix),
    }))),
    getUploadedImage('atmat-home-shore-poster', { width: 1280, height: 720, alt: '' })
      .then(poster => poster ?? getUploadedImage('atmat-home-coast', { width: 1672, height: 941, alt: '' })),
    getPublishedRecipes().catch(() => []),
    getArticles().catch(() => []),
  ]);
  const { logo } = products[0].media;
  const featuredRecipes = selectRecipes(recipes);
  const featuredArticles = [...articles.filter(article => article.cover), ...articles.filter(article => !article.cover)].slice(0, 3);

  return (
    <div className="home-page" data-still={staticMode || undefined}>
      <main id="main-content" tabIndex={-1}>
        <HomeHero coast={coast} staticMode={staticMode} flavors={products.map(({ slug, label, copy, media, theme }) => ({
          slug, label, name: copy.name, note: slug === 'brine' ? BRINE_POSITIONING : undefined,
          lid: media.lid, heroStyle: flavorHeroStyle(theme),
        }))} />

        <section className="home-kitchen home-section" aria-labelledby="home-recipes-title">
          <div className="home-wrap">
            <SectionHeading id="home-recipes-title" label="آشپزخانهٔ ات‌مت" title="امروز چی درست کنیم؟"
              description="پاستای گرم می‌چسبه یا یه سالاد خنک؟ هر کدوم رو که دوست داری انتخاب کن تا قدم‌به‌قدم با هم درستش کنیم."
              link={{ href: '/recipes', label: 'همهٔ رسپی‌ها' }} />
            {featuredRecipes.length > 0 && <div className="home-kitchen__grid">
              {featuredRecipes.map(recipe => <RecipeCard key={recipe.slug} recipe={toRecipeCard(recipe)} />)}
            </div>}
          </div>
        </section>

        <section className="home-journal home-section" aria-labelledby="home-articles-title">
          <SectionEdge id="home-journal-edge" />
          <div className="home-wrap">
            <SectionHeading id="home-articles-title" label="مجلهٔ ات‌مت" title="قبل از باز کردن قوطی."
              description="از خواندن برچسب تا انتخاب طعم و نگهداری کنسرو، جواب سؤال‌های رایج را در مجله بخوان."
              link={{ href: '/articles', label: 'همهٔ مقاله‌ها' }} />
            {featuredArticles.length > 0 && <div className="home-journal__grid" role="region" aria-label="مقاله‌های منتخب" tabIndex={0}>
              {featuredArticles.map(article => <ArticleCard key={article.slug} article={article} />)}
            </div>}
          </div>
        </section>
        <section className="home-brand home-section" aria-labelledby="home-brand-title">
          <SectionEdge id="home-brand-edge" />
          <div className="home-wrap home-brand__layout">
            <h2 id="home-brand-title">ات‌مت، از دریا تا سفره</h2>
            <div className="home-brand__copy">
              {brandProfileParagraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
              <Link className="home-text-link" href="/about">دربارهٔ ات‌مت</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter logo={logo.url} />
    </div>
  );
}
