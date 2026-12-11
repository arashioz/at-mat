'use client';
import { useMemo, useState } from 'react';
import { LibraryCard } from '@/features/site/library-card';
import { articleCategories, type ArticleCardData } from './types';
import { normalizePersianSearch } from '@/lib/persian-search';
import { LibrarySearch } from '@/features/site/library-search';
import { LibraryFilters } from '@/features/site/library-filters';

const categoryOptions = articleCategories.map(category => ({ value: category, label: category }));

export function ArticleBrowser({ articles }: { articles: ArticleCardData[] }) {
  const [query, setQuery] = useState(''); const [category, setCategory] = useState('');
  const visible = useMemo(() => {
    const search = normalizePersianSearch(query);
    return articles.filter(article => (!category || article.category === category)
      && normalizePersianSearch(`${article.title} ${article.excerpt} ${article.tags.join(' ')}`).includes(search));
  }, [articles, category, query]);
  return <section className="at-library a-library" id="article-library" aria-labelledby="article-library-title">
    <h2 id="article-library-title">مقاله‌های ات‌مت</h2>
    <div className="at-library__grid at-library__search"><LibrarySearch label="جست‌وجو در مقاله‌ها" placeholder="نام یا موضوع مقاله" value={query} onChange={setQuery} /></div>
    <div className="at-library__filters"><LibraryFilters label="دسته‌بندی مقاله‌ها" allLabel="همه" options={categoryOptions} value={category} onChange={setCategory} /></div>
    {visible.length ? <div className="at-library__grid">{visible.map(article => (
      <LibraryCard key={article.slug} href={`/articles/${article.slug}`} title={article.title} excerpt={article.excerpt}
        category={article.category} detail={`${article.readingMinutes.toLocaleString('fa-IR')} دقیقه مطالعه`} photo={article.cover} />
    ))}</div> : <div className="a-empty"><h3>این موضوع رو پیدا نکردیم.</h3><p>موضوع دیگری بنویس یا دسته‌بندی را تغییر بده.</p><button type="button" onClick={() => { setQuery(''); setCategory(''); }}>همهٔ مقاله‌ها</button></div>}
  </section>;
}
