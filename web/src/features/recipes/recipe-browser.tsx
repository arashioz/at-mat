'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { LibraryFilters } from '@/features/site/library-filters';
import { LibrarySearch } from '@/features/site/library-search';
import { normalizePersianSearch } from '@/lib/persian-search';
import type { RecipeCardData } from './data';
import { LibraryCard } from '@/features/site/library-card';

const pageSize = 7;

export function RecipeBrowser({ recipes }: { recipes: RecipeCardData[] }) {
  const [limit, setLimit] = useState(pageSize);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const grid = useRef<HTMLDivElement>(null);
  const previousLimit = useRef(limit);
  const categories = useMemo(() => Array.from(new Set(recipes.map(recipe => recipe.category)),
    value => ({ value, label: value })), [recipes]);
  const results = useMemo(() => {
    const search = normalizePersianSearch(query);
    return recipes.filter(recipe =>
      (!category || recipe.category === category) &&
      (!search || normalizePersianSearch(`${recipe.title} ${recipe.category} ${recipe.flavorLabel} ${recipe.intro}`).includes(search)),
    );
  }, [recipes, query, category]);

  useEffect(() => {
    if (previousLimit.current < limit) {
      grid.current?.children[previousLimit.current]?.querySelector('a')?.focus();
    }
    previousLimit.current = limit;
  }, [limit]);

  return (
    <section className="at-library r-library" id="recipe-library" aria-labelledby="library-title">
      <h2 id="library-title">رسپی‌های ات‌مت</h2>
      <div className="at-library__grid at-library__search">
        <LibrarySearch label="جست‌وجو در رسپی‌ها" placeholder="نام غذا یا طعم تن ماهی" value={query}
          onChange={value => { setQuery(value); setLimit(pageSize); }} />
      </div>
      {recipes.length > 0 && <div className="at-library__filters">
        <LibraryFilters label="نوع غذا" allLabel="همهٔ غذاها" options={categories} value={category}
          onChange={value => { setCategory(value); setLimit(pageSize); }} />
      </div>}
      {results.length ? (
        <div className="at-library__grid" id="recipe-grid" ref={grid}>
          {results.slice(0, limit).map(recipe => (
            <LibraryCard key={recipe.slug} href={`/recipes/${recipe.slug}`} title={recipe.title} excerpt={recipe.intro}
              category={recipe.category} detail={`${recipe.duration} · تن ${recipe.flavorLabel}`} photo={recipe.photos['cover-a']} />
          ))}
        </div>
      ) : <p className="r-empty" role="status">{
        !recipes.length ? 'هنوز رسپی‌ای منتشر نشده.' : 'رسپی‌ای با این انتخاب پیدا نشد.'
      }</p>}
      {limit < results.length && (
        <button className="r-library__more" type="button" aria-controls="recipe-grid"
          onClick={() => setLimit(current => current + pageSize)}>
          رسپی‌های بیشتر
        </button>
      )}
    </section>
  );
}
