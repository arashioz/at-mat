'use client';

import { useMemo, useState } from 'react';
import type { RecipeCardData } from './data';
import { RecipeCard } from './recipe-card';
import { normalizePersianSearch } from '@/lib/persian-search';
import { LibrarySearch } from '@/features/site/library-search';
import { LibraryFilters } from '@/features/site/library-filters';

const categoryOptions = [
  { value: 'سالاد', label: 'سالاد' },
  { value: 'ساندویچ', label: 'ساندویچ' },
  { value: 'پاستا و نودل', label: 'پاستا و نودل' },
  { value: 'غذاهای گرم', label: 'غذاهای گرم' },
] as const;

const flavors = [
  ['brine', 'آب‌نمک'],
  ['olive-oil', 'روغن زیتون'],
  ['sunflower', 'آفتابگردان'],
  ['pepper', 'فلفلی'],
  ['smoked', 'دودی'],
  ['dill', 'شویدی'],
] as const;

function recipeGroup(category: string) {
  if (category.includes('سالاد')) return 'سالاد';
  if (category === 'ساندویچ') return 'ساندویچ';
  if (category === 'پاستا' || category === 'نودل') return 'پاستا و نودل';
  return 'غذاهای گرم';
}

export function RecipeBrowser({ recipes }: { recipes: RecipeCardData[] }) {
  const [category, setCategory] = useState('');
  const [flavor, setFlavor] = useState('all');
  const [query, setQuery] = useState('');
  const visible = useMemo(() => {
    const search = normalizePersianSearch(query);
    return recipes.filter(recipe => {
      const group = recipeGroup(recipe.category);
      return (!category || group === category)
        && (flavor === 'all' || flavor === recipe.flavor)
        && normalizePersianSearch(`${recipe.title} ${recipe.intro} ${recipe.flavorLabel}`).includes(search);
    });
  }, [recipes, category, flavor, query]);
  const reset = () => { setCategory(''); setFlavor('all'); setQuery(''); };

  return (
    <section className="r-library" id="recipe-library" aria-labelledby="library-title">
      <header className="r-library__head" data-recipe-reveal>
        <div className="r-library__head-main">
          <p className="r-section-label">آشپزخانهٔ ات‌مت</p>
          <h1 id="library-title">
            با مواد تو،
            <br />
            <span>به سلیقهٔ تو.</span>
          </h1>
        </div>
        <p className="r-library__lede">از یک ایده شروع کن؛ با هم به رسپی برسیم.</p>
      </header>

      <div className="r-library__controls">
        <div className="r-library__search-row">
          <LibrarySearch
            label="جست‌وجو میان رسپی‌های آماده"
            placeholder="امروز هوس چی کردی؟"
            value={query}
            onChange={setQuery}
          />
          <label className="r-flavor-select">
            <span className="r-flavor-select__label">طعم تن</span>
            <select value={flavor} onChange={event => setFlavor(event.target.value)}>
              <option value="all">همهٔ طعم‌ها</option>
              {flavors.map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="r-library__filter-bar">
          <LibraryFilters
            label="دسته‌بندی رسپی‌ها"
            allLabel="همه"
            options={categoryOptions}
            value={category}
            onChange={setCategory}
          />
          <p className="r-count" role="status" aria-live="polite">
            {visible.length.toLocaleString('fa-IR')} رسپی
          </p>
        </div>
      </div>

      {visible.length ? (
        <div className="r-grid">{visible.map(recipe => <RecipeCard key={recipe.slug} recipe={recipe} />)}</div>
      ) : (
        <div className="r-empty">
          <h3>این ترکیب را پیدا نکردیم.</h3>
          <p>نام غذا یا طعم دیگری را امتحان کن.</p>
          <button type="button" onClick={reset}>نمایش همهٔ رسپی‌ها</button>
        </div>
      )}
      <p className="r-library__footnote">زمان‌های رسپی از تنِ آماده حساب شده‌اند؛</p>
    </section>
  );
}