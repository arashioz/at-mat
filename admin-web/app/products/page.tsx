'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AdminIcon } from '../../components/AdminIcon';
import { AdminCreateButton } from '../../components/AdminCreate';
import { AdminSearch, CollectionState, faCount, normalizeQuery } from '../../components/AdminForms';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { CmsMediaPicker } from '../../components/CmsMediaPicker';
import { apiFetch, type Product } from '../../lib/api';
import { ADMIN_ROLES } from '../../lib/navigation';
import { useCollection } from '../../lib/use-collection';
import { mediaHref, SITE_URL } from '../../lib/media';
import { RECIPE_FLAVORS } from '../../lib/recipes';
import { getFlavor } from '../../../web/src/features/products/catalog';
import { flavorHeroStyle } from '../../../web/src/features/products/flavor-hero-style';
import './products.css';

function ProductEditor({ product, onClose, onSaved }: { product: Product | null; onClose: () => void; onSaved: (product: Product) => void }) {
  const { token } = useAdminWorkspace();
  const dialog = useRef<HTMLDialogElement>(null), name = useRef<HTMLInputElement>(null);
  const initial = useRef({ name: product?.name ?? '', sku: product?.sku ?? '', category: product?.category ?? 'تن ماهی', unit: product?.unit ?? 'قوطی', price: product?.price == null ? '' : String(product.price), stock: product?.stockQuantity == null ? '' : String(product.stockQuantity), shelf: product?.shelfLifeDays == null ? '' : String(product.shelfLifeDays), weight: String(product?.netWeightGrams ?? 180), flavor: product?.flavor ?? '', description: product?.description ?? '', imageKey: product?.imageKey ?? '', isActive: product?.isActive ?? true });
  const [form, setForm] = useState(initial.current), [busy, setBusy] = useState(false), [error, setError] = useState(''), [picker, setPicker] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial.current);
  useEffect(() => { const root = document.documentElement, previous = root.style.overflow; root.style.overflow = 'hidden'; dialog.current?.showModal(); name.current?.focus({ preventScroll: true }); return () => { root.style.overflow = previous; }; }, []);
  useEffect(() => { if (!dirty) return; const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);
  function close() { if (!busy && (!dirty || window.confirm('تغییرات ذخیره نشده است. از ویرایش خارج می‌شوید؟'))) dialog.current?.close(); }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy) return; setBusy(true); setError('');
    try {
      const result = await apiFetch<Product>(product ? `/products/${product._id}` : '/products', token, { method: product ? 'PUT' : 'POST', body: JSON.stringify({ name: form.name.trim(), sku: form.sku.trim(), category: form.category.trim(), unit: form.unit.trim(), price: form.price === '' ? null : Number(form.price), stockQuantity: form.stock === '' ? null : Number(form.stock), shelfLifeDays: form.shelf ? Number(form.shelf) : null, netWeightGrams: Number(form.weight), flavor: form.flavor, description: form.description.trim(), imageKey: form.imageKey, isActive: form.isActive }) });
      onSaved(result); dialog.current?.close();
    } catch (err) { setError(err instanceof Error ? err.message : 'ذخیرهٔ محصول انجام نشد.'); } finally { setBusy(false); }
  }
  return <><dialog ref={dialog} className="admin-dialog product-editor" aria-labelledby="product-editor-title" onClose={onClose} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}><form onSubmit={submit}><header className="product-editor__head"><h2 id="product-editor-title">{product ? 'ویرایش محصول' : 'محصول جدید'}</h2><button className="admin-icon-button" aria-label="بستن فرم محصول" type="button" disabled={busy} onClick={close}><AdminIcon name="close" /></button></header><div className="product-editor__body"><div className="product-editor__media"><div>{form.imageKey ? <img src={mediaHref(form.imageKey)} alt="تصویر انتخاب‌شدهٔ محصول" width={220} height={220} /> : <AdminIcon name="products" size={52} />}</div><button className="admin-button admin-button--secondary" type="button" disabled={busy} onClick={() => setPicker(true)}><AdminIcon name="media" size={16} />انتخاب تصویر</button>{form.imageKey && <button type="button" className="product-text-action" disabled={busy} onClick={() => setForm({ ...form, imageKey: '' })}>برداشتن تصویر</button>}</div><fieldset className="admin-form-grid product-editor__fields" disabled={busy}>
      <label className="admin-field admin-form-wide"><span>نام محصول</span><input ref={name} className="admin-input" required maxLength={180} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
      <label className="admin-field"><span>شناسهٔ کالا (SKU)</span><input className="admin-input" required dir="ltr" pattern="[A-Za-z0-9][A-Za-z0-9_-]{1,59}" maxLength={60} value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value.toUpperCase() })} /></label>
      <label className="admin-field"><span>طعم مرتبط</span><select className="admin-input" value={form.flavor} onChange={e => setForm({ ...form, flavor: e.target.value })}><option value="">بدون طعم مرتبط</option>{RECIPE_FLAVORS.map(([slug, label]) => <option value={slug} key={slug}>{label}</option>)}</select></label>
      <label className="admin-field"><span>قیمت (ریال) <small>اختیاری</small></span><input className="admin-input" type="number" min={0} step="any" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="هنوز ثبت نشده" /></label>
      <label className="admin-field"><span>موجودی <small>اختیاری</small></span><input className="admin-input" type="number" min={0} step="any" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} placeholder="هنوز ثبت نشده" /></label>
      <label className="admin-field"><span>وزن خالص (گرم)</span><input className="admin-input" type="number" min={1} required value={form.weight} onChange={e => setForm({ ...form, weight: e.target.value })} /></label>
      <label className="admin-field"><span>ماندگاری (روز) <small>اختیاری</small></span><input className="admin-input" type="number" min={0} value={form.shelf} onChange={e => setForm({ ...form, shelf: e.target.value })} placeholder="هنوز ثبت نشده" /></label>
      <label className="admin-field"><span>دسته‌بندی</span><input className="admin-input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></label><label className="admin-field"><span>واحد</span><input className="admin-input" required value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} /></label>
      <label className="admin-field admin-form-wide"><span>توضیحات محصول</span><textarea className="admin-input" rows={3} maxLength={2000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label><label className="product-editor__check"><input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />محصول فعال است</label>
    </fieldset></div><footer className="product-editor__footer">{error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}<div>{dirty && <p>تغییرات ذخیره نشده</p>}<div className="admin-actions"><button type="button" className="admin-button admin-button--secondary" disabled={busy} onClick={close}>انصراف</button><button className="admin-button admin-button--primary" disabled={busy || (!!product && !dirty)}>{busy ? 'در حال ذخیره…' : product ? 'ذخیرهٔ تغییرات' : 'ثبت محصول'}</button></div></div></footer></form></dialog>{picker && <CmsMediaPicker label="تصویر محصول" selectedKey={form.imageKey} onChoose={asset => setForm(previous => ({ ...previous, imageKey: asset.key }))} onClose={() => setPicker(false)} />}</>;
}
function Products() {
  const { token, user } = useAdminWorkspace(), result = useCollection<Product>('/products', token);
  const [query, setQuery] = useState(''), [status, setStatus] = useState('all'), [editor, setEditor] = useState<{ product: Product | null } | null>(null), [notice, setNotice] = useState('');
  const handled = useRef(false), trigger = useRef<HTMLElement | null>(null), add = useRef<HTMLButtonElement>(null);
  const canEdit = ADMIN_ROLES.includes(user.role);
  useEffect(() => { if (handled.current) return; handled.current = true; const url = new URL(window.location.href); if (url.searchParams.get('status') === 'incomplete') setStatus('incomplete'); if (url.searchParams.get('new') === '1' && canEdit) { setEditor({ product: null }); url.searchParams.delete('new'); window.history.replaceState(window.history.state, '', url.pathname + url.search); } }, [canEdit]);
  const visible = result.items.filter(item => normalizeQuery([item.name, item.sku, item.category].join(' ')).includes(normalizeQuery(query)) && (status === 'all' || (status === 'incomplete' ? item.price == null || item.stockQuantity == null : item.isActive === (status === 'active'))));
  const filters = [['all', 'همه'], ['active', 'فعال'], ['inactive', 'غیرفعال'], ['incomplete', 'اطلاعات ناقص']] as const;
  return <div className="admin-section-stack">
    <section className="product-library" aria-label="کاتالوگ محصولات">
      <div className="product-filters">
        <AdminSearch value={query} onChange={setQuery} label="جست‌وجوی محصول" placeholder="نام یا شناسهٔ محصول" />
        {canEdit && <AdminCreateButton ref={add} label="محصول جدید" onClick={event => { trigger.current = event.currentTarget; setEditor({ product: null }); }} />}
      </div>
      <div className="product-library__status">
        <div className="admin-tag-strip" role="group" aria-label="وضعیت محصول">
          {filters.map(([value, label]) => <button key={value} className="admin-tag" type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>{label}</button>)}
        </div>
        {!result.loading && !result.error && <span role="status">{faCount(visible.length)} محصول</span>}
      </div>
      {notice && <p className="admin-alert" role="status">{notice}</p>}
      <CollectionState loading={result.loading} error={result.error} empty={!visible.length ? 'محصولی با این مشخصات پیدا نشد.' : undefined} onRetry={result.refresh} />
    </section>
    {!result.loading && !result.error && <div className="product-grid">
      {visible.map(item => {
        const flavor = getFlavor(item.flavor ?? '');
        return <article className="product-card" key={item._id} data-flavor={flavor?.slug}>
          <div className="product-card__visual flavor-surface" style={flavor ? flavorHeroStyle(flavor.theme) : undefined}>
            <div className="product-card__identity">
              <span className="product-card__status" data-active={item.isActive}>{item.isActive ? 'فعال' : 'غیرفعال'}</span>
              <h2>{item.name}</h2>
              {Boolean(item.netWeightGrams) && <span className="product-card__weight">{faCount(item.netWeightGrams!)} گرم</span>}
            </div>
            {item.imageKey ? <img src={mediaHref(item.imageKey)} alt="" width={190} height={190} loading="lazy" /> : <AdminIcon name="products" size={46} />}
          </div>
          <div className="product-card__body">
            <dl>
              <div><dt>شناسهٔ کالا</dt><dd><bdi>{item.sku}</bdi></dd></div>
              <div><dt>قیمت / ریال</dt><dd data-missing={item.price == null || undefined}>{item.price == null ? 'ثبت نشده' : faCount(item.price)}</dd></div>
              <div><dt>موجودی</dt><dd data-missing={item.stockQuantity == null || undefined}>{item.stockQuantity == null ? 'ثبت نشده' : `${faCount(item.stockQuantity)} ${item.unit === 'piece' ? 'عدد' : item.unit}`}</dd></div>
            </dl>
            {(canEdit || flavor) && <footer>
              {canEdit && <button className="admin-button admin-button--secondary" type="button" onClick={event => { trigger.current = event.currentTarget; setEditor({ product: item }); }}><AdminIcon name="edit" size={16} />ویرایش</button>}
              {flavor && <Link className="product-card__distribution" href={`/sales-outlets?product=${flavor.slug}`}>مراکز عرضه <AdminIcon name="arrow" size={15} /></Link>}
              {flavor && <a className="admin-icon-button" href={`${SITE_URL}/flavors/${flavor.slug}`} target="_blank" rel="noreferrer" aria-label={`مشاهدهٔ ${item.name} در سایت`} title="مشاهده در سایت"><AdminIcon name="external" size={17} /></a>}
            </footer>}
          </div>
        </article>;
      })}
    </div>}
    {editor && <ProductEditor product={editor.product} onClose={() => { setEditor(null); requestAnimationFrame(() => (trigger.current?.isConnected ? trigger.current : add.current)?.focus({ preventScroll: true })); }} onSaved={product => { result.setItems(previous => [product, ...previous.filter(item => item._id !== product._id)]); setNotice('اطلاعات محصول ذخیره شد.'); }} />}
  </div>;
}
export default function ProductsPage() { return <AppShell title="محصولات"><Products /></AppShell>; }
