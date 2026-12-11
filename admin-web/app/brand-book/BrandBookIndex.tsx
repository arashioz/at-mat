'use client';

import { useEffect, useRef, useState } from 'react';
import { AdminIcon } from '../../components/AdminIcon';
import { AdminSearch, normalizeQuery, revealTag } from '../../components/AdminForms';
import { mediaHref, type MediaAsset } from '../../lib/media';
import type { BrandBook, Chapter } from './brand-book-api';

export function bookHref(id: string) {
  return id ? `#book-${id}` : '#book';
}

export function BrandBookCover({ cover, poster, logo }: {
  cover: BrandBook['cover']; poster?: MediaAsset; logo?: MediaAsset;
}) {
  return (
    <section className="brand-hero" data-book-reveal data-poster={Boolean(poster)} aria-labelledby="brand-cover-title">
      {poster && <img className="brand-hero-image" src={mediaHref(poster.key)} alt="" fetchPriority="high" />}
      <div className="brand-hero-copy">
        {logo && <img className="brand-hero-logo" src={mediaHref(logo.key)} width={700} height={447} alt="ات‌مت" />}
        <h2 id="brand-cover-title">{cover.title}</h2>
        <p>{cover.tagline}</p>
      </div>
    </section>
  );
}

export function BrandBookNavigation({ chapters, active }: { chapters: Chapter[]; active: string }) {
  const [query, setQuery] = useState('');
  const strip = useRef<HTMLElement>(null);
  const search = useRef<HTMLDetailsElement>(null);
  const chaptersById = chapters.map(({ id, title, summary, sections }) => ({
    id, title,
    text: [title, summary, ...sections.flatMap(section => [section.title, section.body])].join(' '),
  }));
  const items = [
    { id: '', title: 'جلد برندبوک', text: 'جلد برندبوک' },
    ...chaptersById,
    { id: 'assets', title: 'دارایی‌های برند', text: 'دارایی‌های برند بسته‌بندی تصویر لوگو' },
    { id: 'sources', title: 'اسناد مرجع', text: 'اسناد مرجع منابع فایل' },
  ];
  const terms = normalizeQuery(query).split(' ').filter(Boolean);
  const links = terms.length ? items.filter(item => {
    const text = normalizeQuery(item.text);
    return terms.every(term => text.includes(term));
  }) : items;

  useEffect(() => {
    revealTag(strip.current, '[aria-current="location"]');
  }, [active, query]);

  return <>
    <nav ref={strip} className="admin-tag-strip brand-chapter-tags" aria-label="فصل‌ها و منابع برندبوک">
      {links.length ? links.map(item => <a key={item.id} className="admin-tag" href={bookHref(item.id)}
        aria-current={active === item.id ? 'location' : undefined} onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          if (search.current) search.current.open = false;
          setQuery('');
        }}>{item.title}</a>) : <p className="admin-muted" role="status">فصلی پیدا نشد.</p>}
    </nav>
    <details ref={search} className="brand-chapter-search" onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.preventDefault();
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
      setQuery('');
    }}>
      <summary className="admin-icon-button" aria-label="جست‌وجوی فصل‌ها" title="جست‌وجوی فصل‌ها"><AdminIcon name="search" size={17} /></summary>
      <div className="brand-chapter-search__panel">
        <AdminSearch value={query} onChange={setQuery} label="جست‌وجو در متن فصل‌ها" placeholder="جست‌وجوی فصل…" />
      </div>
    </details>
  </>;
}
