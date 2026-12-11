'use client';

import { useEffect, useRef, useState } from 'react';
import { AdminIcon } from '../../components/AdminIcon';
import { CollectionState, faCount } from '../../components/AdminForms';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { apiFetch, ApiError } from '../../lib/api';
import { mediaHref, type MediaAsset } from '../../lib/media';
import { BrandAssets } from './BrandAssets';
import { BrandBookCover, BrandBookNavigation, bookHref } from './BrandBookIndex';
import { BrandChapterEditor } from './BrandChapterEditor';
import { BrandChat } from './BrandChat';
import { BrandIdentity } from './BrandIdentity';
import { BrandVoice } from './BrandVoice';
import { downloadSource, saveBook, type BrandBook, type Chapter, type SourceId } from './brand-book-api';

function focusBookSection(id: string) {
  const target = document.getElementById(bookHref(id).slice(1));
  if (!target) return;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start' });
}

const chapterImages: Record<string, { description: string; caption: string }> = {
  about: { description: 'atmat-showcase-brine-ink', caption: 'قوطی تن ماهی ات‌مت در آب‌نمک' },
  story: { description: 'atmat-home-shore-poster', caption: 'دریا، نقطهٔ آغاز روایت ات‌مت' },
  audience: { description: 'brand-book-tuna-salad-original', caption: 'سالاد تن ماهی برای یک وعدهٔ روزمره' },
};

type BrandBookProps = { packaging: readonly { description: string; label: string }[] };

export function BrandBookWorkspace({ packaging }: BrandBookProps) {
  return <AppShell title="برند بوک" hidePageHeading>
    <BrandBookContent packaging={packaging} />
  </AppShell>;
}

function BrandBookContent({ packaging }: BrandBookProps) {
  const { token } = useAdminWorkspace();
  const [book, setBook] = useState<BrandBook | null>(null);
  const [draft, setDraft] = useState<BrandBook | null>(null);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(true);
  const [assetError, setAssetError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [conflict, setConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [assetAttempt, setAssetAttempt] = useState(0);
  const [downloading, setDownloading] = useState<SourceId | null>(null);
  const [sourceError, setSourceError] = useState('');
  const [active, setActive] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const reader = useRef<HTMLDivElement>(null);
  const dirty = Boolean(draft && draft !== book);
  const current = draft ?? book;
  const ready = Boolean(book && !loading && !loadError);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    void apiFetch<BrandBook>('/brand-book', token, { signal: controller.signal }).then(value => {
      if (!controller.signal.aborted) setBook(value);
    }).catch(problem => {
      if (!controller.signal.aborted) setLoadError(problem instanceof Error ? problem.message : 'برند بوک در دسترس نیست.');
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    setAssetError('');
    setAssetsLoading(true);
    void apiFetch<MediaAsset[]>('/brand-book/assets', token, { signal: controller.signal }).then(value => {
      if (!controller.signal.aborted) setAssets(value);
    }).catch(problem => {
      if (!controller.signal.aborted) setAssetError(problem instanceof Error ? problem.message : 'کتابخانه در دسترس نیست.');
    }).finally(() => { if (!controller.signal.aborted) setAssetsLoading(false); });
    return () => controller.abort();
  }, [token, assetAttempt]);

  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    const leave = (event: Event) => { if (!window.confirm('تغییرات ذخیره نشده‌اند. از صفحه خارج می‌شوید؟')) event.preventDefault(); };
    const navigate = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      const href = link?.getAttribute('href');
      if (!href?.startsWith('/') || href.startsWith('/brand-book') || link?.hasAttribute('target') || link?.hasAttribute('download') || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!window.dispatchEvent(new Event('atmat:before-leave', { cancelable: true }))) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', unload);
    window.addEventListener('atmat:before-leave', leave);
    document.addEventListener('click', navigate, true);
    return () => {
      window.removeEventListener('beforeunload', unload);
      window.removeEventListener('atmat:before-leave', leave);
      document.removeEventListener('click', navigate, true);
    };
  }, [dirty]);

  useEffect(() => {
    const root = reader.current;
    if (!ready || !root) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-book-section]'));
    const toolbar = root.querySelector('.brand-toolbar');
    let frame = 0;
    let initialJump = 0;
    function updateActive() {
      const marker = Math.max((toolbar?.getBoundingClientRect().bottom ?? 0) + 32, window.innerHeight * .24);
      let section = '';
      for (const element of sections) {
        if (element.getBoundingClientRect().top > marker) break;
        section = element.dataset.bookSection ?? '';
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
        section = sections[sections.length - 1]?.dataset.bookSection ?? section;
      }
      setActive(section);
    }
    function queueUpdate() {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; updateActive(); });
    }
    function visitHash() {
      const hash = window.location.hash;
      if (hash === '#brand-chapter-index') {
        document.getElementById('brand-chapter-index')?.scrollIntoView({ block: 'start' });
      } else if (hash === '#book' || hash.startsWith('#book-')) {
        focusBookSection(hash.slice(6));
      }
    }
    updateActive();
    initialJump = requestAnimationFrame(visitHash);
    window.addEventListener('hashchange', visitHash);
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    const reveal = window.matchMedia('(prefers-reduced-motion: no-preference)').matches
      ? new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.bookEntered = 'true';
          reveal?.unobserve(entry.target);
        }
      }, { threshold: .12 }) : null;
    root.querySelectorAll('[data-book-reveal]').forEach(element => reveal?.observe(element));

    return () => {
      window.removeEventListener('hashchange', visitHash);
      window.removeEventListener('scroll', queueUpdate);
      window.removeEventListener('resize', queueUpdate);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(initialJump);
      reveal?.disconnect();
    };
  }, [ready, book?.revision]);

  function onChapter(id: string) {
    if (window.location.hash === bookHref(id)) focusBookSection(id);
    else window.location.hash = bookHref(id);
  }

  if (!current || loading || loadError) return <div className="admin-panel">
    <CollectionState loading={loading} error={loadError} onRetry={() => setAttempt(value => value + 1)} />
  </div>;

  const captions = new Map(current.assetCaptions.map(item => [item.key, item.caption]));
  const assetByDescription = new Map(assets.map(asset => [asset.description, asset]));
  const poster = assetByDescription.get('brand-book-coastal-water-web') ?? assetByDescription.get('atmat-home-shore-poster');

  function updateChapter(updated: Chapter) {
    setDraft(value => value && ({ ...value, chapters: value.chapters.map(item => item.id === updated.id ? updated : item) }));
  }

  function updateCaption(key: string, caption: string) {
    setDraft(value => value && ({ ...value, assetCaptions: [...value.assetCaptions.filter(item => item.key !== key), { key, caption }] }));
  }

  function endEdit(reload = false) {
    if (dirty && !window.confirm('تغییرات ذخیره‌نشده کنار گذاشته شوند؟')) return;
    setDraft(null);
    setError('');
    setConflict(false);
    if (reload) setAttempt(value => value + 1);
  }

  async function save() {
    if (!draft || saving || conflict) return;
    if (!draft.cover.title.trim() || !draft.cover.tagline.trim()) {
      onChapter('');
      setError('عنوان و پیام روی جلد را کامل کنید.');
      return;
    }
    const incomplete = draft.chapters.find(item => !item.title.trim() || !item.summary.trim() ||
      item.sections.some(section => !section.title.trim() || !section.body.trim()) || item.references.some(reference => !reference.location.trim()));
    if (incomplete) {
      onChapter(incomplete.id);
      setError('عنوان، خلاصه، متن بخش‌ها و شمارهٔ صفحه یا فصل را کامل کنید.');
      return;
    }
    setSaving(true);
    setError('');
    const content = {
      ...draft,
      cover: { title: draft.cover.title.trim(), tagline: draft.cover.tagline.trim() },
      chapters: draft.chapters.map(item => ({
        ...item, title: item.title.trim(), summary: item.summary.trim(),
        sections: item.sections.map(section => ({ title: section.title.trim(), body: section.body.trim() })),
        references: item.references.map(reference => ({ ...reference, location: reference.location.trim() })),
      })),
      assetCaptions: draft.assetCaptions.filter(item => item.caption.trim()).map(item => ({ ...item, caption: item.caption.trim() })),
    };
    try {
      const version = await saveBook(token, content);
      setBook({ ...content, ...version });
      setDraft(null);
      setNotice('تغییرات برند بوک ذخیره شد.');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'ذخیره انجام نشد.');
      setConflict(problem instanceof ApiError && problem.status === 409);
    } finally {
      setSaving(false);
    }
  }

  async function download(id: SourceId) {
    setSourceError('');
    setDownloading(id);
    try { await downloadSource(token, id); }
    catch (problem) { setSourceError(problem instanceof Error ? problem.message : 'دریافت فایل انجام نشد.'); }
    finally { setDownloading(null); }
  }

  return <div ref={reader} className="brand-book" data-editing={Boolean(draft)}>
    <div className="brand-toolbar" data-editing={Boolean(draft)}>
      <div className="brand-toolbar-context">
        <BrandBookNavigation chapters={current.chapters} active={active} />
        {draft && <p className="brand-toolbar-status" role="status">{dirty ? 'تغییرات ذخیره‌نشده' : 'حالت ویرایش'}</p>}
      </div>
      <div className="admin-actions">
        {draft ? <>
          <button className="admin-button admin-button--secondary" type="button" disabled={saving} onClick={() => endEdit(conflict)}>{conflict ? 'باز کردن نسخهٔ تازه' : 'لغو ویرایش'}</button>
          <button className="admin-button admin-button--primary" type="button" disabled={!dirty || saving || conflict} onClick={() => void save()}><AdminIcon name="check" size={17} />{saving ? 'در حال ذخیره…' : 'ذخیرهٔ تغییرات'}</button>
        </> : <button className="admin-button admin-button--secondary brand-toolbar-action" aria-label="ویرایش برند بوک" title="ویرایش برند بوک" type="button" onClick={() => { setDraft(book); setNotice(''); }}><AdminIcon name="edit" size={17} /><span>ویرایش</span></button>}
        <button className="admin-button admin-button--secondary brand-toolbar-action" type="button" aria-label="دستیار برند" title="دستیار برند" aria-haspopup="dialog" onClick={() => setChatOpen(true)}><AdminIcon name="spark" size={18} /><span>دستیار برند</span></button>
      </div>
    </div>
    {notice && <p className="admin-alert" role="status">{notice}</p>}
    {error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}

    <div id="book" className="brand-overview" data-book-section="" tabIndex={-1}>
      {draft && <fieldset className="admin-panel brand-cover-edit admin-form-grid" disabled={saving}>
        <legend className="sr-only">ویرایش جلد برند بوک</legend>
        <label className="admin-field">عنوان روی جلد<input className="admin-input" maxLength={100} value={draft.cover.title} onChange={event => setDraft({ ...draft, cover: { ...draft.cover, title: event.target.value } })} /></label>
        <label className="admin-field">پیام روی جلد<input className="admin-input" maxLength={150} value={draft.cover.tagline} onChange={event => setDraft({ ...draft, cover: { ...draft.cover, tagline: event.target.value } })} /></label>
      </fieldset>}
      <BrandBookCover cover={current.cover} poster={poster} logo={assetByDescription.get('atmat-logo-fa')} />
    </div>
    <div className="brand-stream" id="brand-chapter-index">
      {current.chapters.map((chapter, index) => {
        const art = chapterImages[chapter.id];
        const picture = art && assetByDescription.get(art.description);
        return <article key={chapter.id} id={`book-${chapter.id}`} tabIndex={-1} data-book-section={chapter.id}
          aria-labelledby={`book-title-${chapter.id}`} className="brand-chapter">
          <header className="brand-chapter-head" data-chapter={chapter.id} data-picture={Boolean(picture)} data-book-reveal>
            <div className="brand-chapter-copy">
              <p className="brand-chapter-number">فصل {faCount(index + 1)}</p>
              <h2 id={`book-title-${chapter.id}`}>{chapter.title || 'فصل تازه'}</h2>
              <p>{chapter.summary}</p>
            </div>
            {picture && <figure className="brand-chapter-art">
              <img src={mediaHref(picture.key)} alt={art.caption} loading="lazy" decoding="async" />
            </figure>}
          </header>
          {!draft && chapter.id === 'voice' && <BrandVoice />}
          {draft ? <fieldset disabled={saving}><BrandChapterEditor chapter={chapter} sources={current.sources} onChange={updateChapter} /></fieldset> : <>
            {chapter.id === 'identity' && (assetsLoading || assetError
              ? <CollectionState loading={assetsLoading} error={assetError} onRetry={() => setAssetAttempt(value => value + 1)} />
              : <BrandIdentity assets={assets} />)}
            {chapter.id === 'retail' && <ul className="brand-package-gallery" role="list" aria-label="بسته‌بندی محصولات ات‌مت" tabIndex={0} data-book-reveal>
              {packaging.map(({ description, label }) => {
                const asset = assetByDescription.get(description);
                return <li key={description}>
                  <figure>
                    {asset
                      ? <img src={mediaHref(asset.key)} alt="" width={128} height={128} loading="lazy" decoding="async" />
                      : <span className="brand-package-placeholder" aria-hidden="true"><AdminIcon name="products" size={28} /></span>}
                    <figcaption>{label}</figcaption>
                  </figure>
                </li>;
              })}
            </ul>}
            <div className="brand-chapter-sections" data-chapter={chapter.id}>
              {chapter.sections.map((section, sectionIndex) => <section key={sectionIndex}><h3>{section.title}</h3><p>{section.body}</p></section>)}
            </div>
            {chapter.references.length > 0 && <footer className="brand-references">
              <h3><AdminIcon name="article" size={16} />ارجاع‌ها</h3><ul>{chapter.references.map((reference, index) => <li key={index}><button className="brand-download" type="button" onClick={() => onChapter('sources')}>{current.sources.find(source => source.id === reference.source)?.label}<span>{reference.location}</span></button></li>)}</ul>
            </footer>}
          </>}
        </article>;
      })}
      <section id="book-assets" tabIndex={-1} data-book-section="assets" aria-labelledby="brand-assets-title" className="brand-chapter brand-asset-section">
        {assetsLoading || assetError ? <>
          <h2 id="brand-assets-title">کتابخانهٔ دارایی‌های برند</h2>
          <CollectionState loading={assetsLoading} error={assetError} onRetry={() => setAssetAttempt(value => value + 1)} />
        </> : <BrandAssets token={token} assets={assets} captions={captions} editing={Boolean(draft)} disabled={saving} onCaption={updateCaption} onUpload={asset => setAssets(items => [asset, ...items])} />}
      </section>
      <section id="book-sources" tabIndex={-1} data-book-section="sources" aria-labelledby="brand-sources-title" className="brand-chapter brand-sources">
        <header className="admin-panel-head"><div><h2 id="brand-sources-title">اسناد مرجع</h2><p>فایل‌های اصلی مورد استفاده برای تدوین برند بوک</p></div></header>
        {sourceError && <p className="admin-alert admin-alert--error" role="alert">{sourceError}</p>}
        <ul>{current.sources.map(source => <li key={source.id}>
          <span className="brand-source-icon" aria-hidden="true"><AdminIcon name="article" size={22} /><small>{source.id === 'story' ? 'DOCX' : 'PDF'}</small></span>
          <div><h3 dir="auto">{source.title}</h3><p className="admin-muted">{source.detail}</p></div>
          <button type="button" className="admin-button admin-button--secondary" disabled={downloading !== null} onClick={() => void download(source.id)}><AdminIcon name="download" size={17} />{downloading === source.id ? 'در حال دریافت…' : 'دانلود سند'}</button>
        </li>)}</ul>
      </section>
    </div>
    <BrandChat open={chatOpen} token={token} sources={current.sources} onClose={() => setChatOpen(false)} onChapter={onChapter} />
  </div>;
}
