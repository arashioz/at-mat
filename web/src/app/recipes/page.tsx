import type { Metadata } from 'next';
import { getRecipeAssets, getRecipeLogo, toRecipeCard } from '@/features/recipes/data';
import { RecipeShell } from '@/features/recipes/recipe-shell';
import { RecipeBrowser } from '@/features/recipes/recipe-browser';
import { CompactHero } from '@/features/site/compact-hero';

export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const logo = await getRecipeLogo();
  return { title: 'آشپزخانهٔ ات‌مت؛ رسپی‌ها', description: 'ایده‌هایی برای آشپزی با تن ماهی ات‌مت؛ مواد لازم، مراحل تهیه و نکته‌های سرو.', icons: { icon: logo }, alternates: { canonical: '/recipes' } };
}

export default async function RecipesPage() {
  const { recipes, logo } = await getRecipeAssets();
  return (
    <RecipeShell logo={logo}>
      <main id="main-content" tabIndex={-1}>
        <CompactHero
          id="recipe-index"
          tone="yellow"
          lines={['آشپزخانهٔ', 'ات‌مت']}
          intro={<>با مواد تو، به سلیقهٔ تو.<br />از یک ایده شروع کن؛ با هم به رسپی برسیم.</>}
        />
        <RecipeBrowser recipes={recipes.map(toRecipeCard)} />
      </main>
    </RecipeShell>
  );
}
