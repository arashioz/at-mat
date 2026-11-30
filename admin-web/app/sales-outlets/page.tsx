'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AdminIcon } from '../../components/AdminIcon';
import { AdminSearch, CollectionState, faCount, normalizeQuery } from '../../components/AdminForms';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { OutletMap } from '../../components/OutletMap';
import { apiFetch } from '../../lib/api';
import { coordinate, validPoint, type MapPoint } from '../../lib/map-geometry';
import { CUSTOMER_EDITORS } from '../../lib/navigation';
import { OUTLET_KIND, type SalesOutlet, type SalesOutletFields, type SalesProduct } from '../../lib/sales-outlets';
import { useCollection } from '../../lib/use-collection';
import './sales-outlets.css';

function OutletEditor({ record, products, onClose, onSaved }: {
  record: SalesOutlet | null; products: SalesProduct[]; onClose: () => void; onSaved: (outlet: SalesOutlet) => void;
}) {
  const { token } = useAdminWorkspace();
  const dialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const initial = useRef({
    name: record?.name ?? '', kind: record?.kind ?? 'store', city: record?.city ?? 'تهران',
    address: record?.address ?? '', phone: record?.phone ?? '', description: record?.description ?? '',
    latitude: record ? String(record.latitude) : '', longitude: record ? String(record.longitude) : '',
    productSlugs: record?.productSlugs ?? [] as string[], isActive: record?.isActive ?? true, isSample: record?.isSample ?? false,
  });
  const [form, setForm] = useState(initial.current);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const dirty = JSON.stringify(form) !== JSON.stringify(initial.current);
  const latitude = coordinate(form.latitude), longitude = coordinate(form.longitude);
  const picked = validPoint(latitude, longitude) ? { latitude, longitude } : null;

  useEffect(() => {
    const root = document.documentElement, previous = root.style.overflow;
    root.style.overflow = 'hidden';
    dialog.current?.showModal();
    nameInput.current?.focus({ preventScroll: true });
    return () => { root.style.overflow = previous; };
  }, []);
  useEffect(() => {
    if (!dirty && !saving) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, saving]);

  function close() {
    if (saving || (dirty && !window.confirm('تغییرات ذخیره نشده است. از ویرایش خارج می‌شوید؟'))) return;
    dialog.current?.close();
  }
  function pick(point: MapPoint) {
    if (saving) return;
    setForm(previous => ({ ...previous, latitude: point.latitude.toFixed(6), longitude: point.longitude.toFixed(6) }));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!picked) { setError('موقعیت مرکز را روی نقشه انتخاب کنید یا مختصات معتبر وارد کنید.'); return; }
    setError(''); setSaving(true);
    const body: SalesOutletFields = { ...form, latitude, longitude, name: form.name.trim(), city: form.city.trim(), address: form.address.trim(), phone: form.phone.trim(), description: form.description.trim() };
    try {
      const outlet = await apiFetch<SalesOutlet>(record ? `/sales-outlets/${record._id}` : '/sales-outlets', token, { method: record ? 'PUT' : 'POST', body: JSON.stringify(body) });
      onSaved(outlet);
      dialog.current?.close();
    } catch (err) { setError(err instanceof Error ? err.message : 'ذخیره انجام نشد. دوباره تلاش کنید.'); }
    finally { setSaving(false); }
  }

  return <dialog ref={dialog} className="outlet-editor" aria-labelledby="outlet-editor-title" onClose={onClose} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <form onSubmit={save}>
      <header className="outlet-editor__head"><div><p className="admin-kicker">مراکز فروش</p><h2 id="outlet-editor-title">{record ? 'ویرایش مرکز' : 'مرکز جدید'}</h2></div><button type="button" className="admin-icon-button" onClick={close} disabled={saving} aria-label="بستن فرم مرکز فروش"><AdminIcon name="close" /></button></header>
      <fieldset className="outlet-editor__body" disabled={saving}>
        <div className="outlet-editor__fields">
          <label className="admin-field"><span>نام مرکز <small>الزامی</small></span><input ref={nameInput} className="admin-input" required maxLength={160} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="نام فروشگاه یا مرکز پخش" /></label>
          <div className="outlet-editor__pair">
            <label className="admin-field"><span>نوع مرکز</span><select className="admin-input" value={form.kind} onChange={e => setForm({ ...form, kind: e.target.value as SalesOutlet['kind'] })}><option value="store">فروشگاه</option><option value="distributor">مرکز پخش</option></select></label>
            <label className="admin-field"><span>شهر <small>الزامی</small></span><input className="admin-input" required maxLength={100} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></label>
          </div>
          <label className="admin-field"><span>آدرس <small>الزامی</small></span><textarea className="admin-input" required rows={2} maxLength={700} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="محله، خیابان، کوچه و پلاک" /></label>
          <label className="admin-field"><span>شماره تماس</span><input className="admin-input" type="tel" dir="ltr" autoComplete="tel" maxLength={30} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="021… یا 09…" /></label>
          <label className="admin-field"><span>توضیحات</span><textarea className="admin-input" rows={3} maxLength={4000} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="ساعت فعالیت، راه دسترسی یا نکات همکاری" /></label>
          <fieldset className="outlet-editor__products"><legend>محصولات قابل عرضه</legend><p>طعم‌هایی که در این مرکز عرضه می‌شوند را انتخاب کنید.</p><div>{products.map(product => <label key={product.slug}><input type="checkbox" checked={form.productSlugs.includes(product.slug)} onChange={event => setForm(previous => ({ ...previous, productSlugs: event.target.checked ? [...previous.productSlugs, product.slug] : previous.productSlugs.filter(slug => slug !== product.slug) }))} /><span>{product.label}</span></label>)}</div></fieldset>
          <label className="outlet-editor__check"><input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} /><span>مرکز فعال است</span></label>
          {record?.isSample && <label className="outlet-editor__check"><input type="checkbox" checked={form.isSample} onChange={e => setForm({ ...form, isSample: e.target.checked })} /><span>این اطلاعات، نمونهٔ آزمایشی است</span></label>}
        </div>
        <div className="outlet-editor__location"><div><h3><AdminIcon name="location" size={18} />موقعیت روی نقشه</h3><p>نشان را روی محل دقیق ورودی مرکز قرار دهید.</p></div><OutletMap markers={[]} picked={picked} onPick={pick} focus={record} />
          <div className="outlet-editor__pair">
            <label className="admin-field"><span>عرض جغرافیایی</span><input className="admin-input" required inputMode="decimal" dir="ltr" value={form.latitude} onChange={e => setForm({ ...form, latitude: e.target.value })} placeholder="35.721900" /></label>
            <label className="admin-field"><span>طول جغرافیایی</span><input className="admin-input" required inputMode="decimal" dir="ltr" value={form.longitude} onChange={e => setForm({ ...form, longitude: e.target.value })} placeholder="51.334700" /></label>
          </div>
          <span className={`outlet-editor__location-status${picked ? ' is-ready' : ''}`} role="status"><AdminIcon name={picked ? 'check' : 'location'} size={16} />{picked ? 'موقعیت انتخاب شده؛ با ذخیرهٔ فرم ثبت می‌شود.' : 'هنوز موقعیتی انتخاب نشده است.'}</span>
        </div>
      </fieldset>
      <footer className="outlet-editor__footer">{error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}<div><p className="admin-muted" role="status">{saving ? 'در حال ذخیره…' : dirty ? 'تغییرات ذخیره نشده' : record ? 'همهٔ تغییرات ذخیره شده' : 'مشخصات و موقعیت مرکز را وارد کنید.'}</p><div className="admin-actions"><button className="admin-button admin-button--secondary" type="button" onClick={close} disabled={saving}>انصراف</button><button className="admin-button admin-button--primary" type="submit" disabled={saving || (!!record && !dirty)}><AdminIcon name="check" size={17} />{saving ? 'در حال ذخیره…' : record ? 'ذخیرهٔ تغییرات' : 'ثبت مرکز'}</button></div></div></footer>
    </form>
  </dialog>;
}

function SalesOutlets() {
  const { token, user } = useAdminWorkspace();
  const { items, setItems, loading, error, refresh } = useCollection<SalesOutlet>('/sales-outlets', token);
  const catalog = useCollection<SalesProduct>('/sales-outlets/catalog', token);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('');
  const [product, setProduct] = useState('');
  const [status, setStatus] = useState('active');
  const [selectedId, setSelectedId] = useState('');
  const [editor, setEditor] = useState<{ record: SalesOutlet | null } | null>(null);
  const [notice, setNotice] = useState('');
  const addButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const canEdit = CUSTOMER_EDITORS.includes(user.role);
  const initialProduct = useRef(false);
  useEffect(() => { if (initialProduct.current || catalog.loading) return; initialProduct.current = true; const slug = new URLSearchParams(window.location.search).get('product'); if (catalog.items.some(item => item.slug === slug)) setProduct(slug!); }, [catalog.items, catalog.loading]);
  const visible = items.filter(item => (!kind || item.kind === kind) && (!product || item.productSlugs.includes(product))
    && (status === 'all' || item.isActive === (status === 'active'))
    && normalizeQuery([item.name, item.city, item.address, item.phone].join(' ')).includes(normalizeQuery(query)));
  const selected = visible.find(item => item._id === selectedId);
  const active = items.filter(item => item.isActive);
  const names = new Map(catalog.items.map(item => [item.slug, item.label]));
  const markers = visible.map(item => ({ ...item, id: item._id }));
  const hasFilter = query || kind || product || status !== 'active';

  function saved(outlet: SalesOutlet) {
    setItems(previous => [outlet, ...previous.filter(item => item._id !== outlet._id)]);
    setSelectedId(outlet._id);
    setQuery(''); setKind(''); setProduct(''); setStatus(outlet.isActive ? 'active' : 'all');
    setNotice(editor?.record ? 'تغییرات مرکز ذخیره شد.' : 'مرکز جدید ثبت شد.');
  }

  return <div className="admin-section-stack sales-outlets">
    <div className="outlet-overview">{canEdit && <button ref={addButton} className="admin-button admin-button--primary" type="button" onClick={event => { returnFocus.current = event.currentTarget; setNotice(''); setEditor({ record: null }); }} disabled={catalog.loading || !!catalog.error}><AdminIcon name="plus" size={18} />مرکز جدید</button>}</div>
    {notice && <p className="admin-alert" role="status">{notice}</p>}
    {items.some(item => item.isSample) && <p className="outlet-sample-note"><span>نمونهٔ آزمایشی</span>نقاط دارای این برچسب، فروشگاه واقعی یا محل عرضهٔ تأییدشده نیستند.</p>}
    {catalog.error && <div className="admin-alert admin-alert--error" role="alert">فهرست محصولات دریافت نشد. <button type="button" onClick={catalog.refresh}>تلاش دوباره</button></div>}
    <div className="outlet-filters"><AdminSearch value={query} onChange={setQuery} label="جست‌وجوی مرکز فروش" placeholder="نام، آدرس یا شماره تماس" /><label className="admin-field"><span className="sr-only">محصول</span><select className="admin-input" value={product} onChange={e => { setProduct(e.target.value); setSelectedId(''); }}><option value="">همهٔ محصولات</option>{catalog.items.map(item => <option key={item.slug} value={item.slug}>{item.label}</option>)}</select></label><label className="admin-field"><span className="sr-only">نوع مرکز</span><select className="admin-input" value={kind} onChange={e => setKind(e.target.value)}><option value="">همهٔ مراکز</option><option value="store">فروشگاه‌ها</option><option value="distributor">مراکز پخش</option></select></label><label className="admin-field"><span className="sr-only">وضعیت مرکز</span><select className="admin-input" value={status} onChange={e => setStatus(e.target.value)}><option value="active">فعال</option><option value="all">همهٔ وضعیت‌ها</option><option value="inactive">غیرفعال</option></select></label></div>
    <CollectionState loading={loading} error={error} onRetry={refresh} />
    {!loading && !error && <div className="outlet-layout">
      <section className="outlet-list admin-panel" aria-label="فهرست مراکز فروش"><div className="outlet-list__head"><h2>مراکز {product ? `عرضهٔ ${names.get(product) ?? ''}` : 'فروش و پخش'}</h2><span role="status">{faCount(visible.length)} مرکز</span></div>
        <div className="outlet-list__items">{visible.map((item, index) => <button className="outlet-card" key={item._id} type="button" aria-pressed={item._id === selectedId} onClick={() => setSelectedId(item._id)}><span className="outlet-card__number" data-kind={item.kind}>{faCount(index + 1)}</span><span className="outlet-card__content"><span className="outlet-card__tags">{OUTLET_KIND[item.kind]}{item.isSample && <small>نمونه</small>}{!item.isActive && <small>غیرفعال</small>}</span><strong>{item.name}</strong><span>{item.city} · {item.address}</span><span className="outlet-card__products">{faCount(item.productSlugs.length)} محصول تعریف‌شده</span></span><AdminIcon name="arrow" size={16} /></button>)}</div>
        {!visible.length && <div className="admin-empty"><AdminIcon name="location" size={27} /><h3>{items.length ? 'مرکزی با این فیلتر پیدا نشد.' : 'اولین مرکز را ثبت کنید.'}</h3><p>{items.length ? 'محصول یا نوع مرکز را تغییر دهید.' : 'مشخصات و محصولات را وارد کنید و محل مرکز را روی نقشه بزنید.'}</p>{hasFilter && <button type="button" className="admin-button admin-button--secondary" onClick={() => { setQuery(''); setProduct(''); setKind(''); setStatus('active'); }}>پاک‌کردن فیلترها</button>}</div>}
      </section>
      <section className="outlet-map-panel admin-panel" aria-label="نقشه و مشخصات مرکز"><div className="outlet-map-heading"><h2><AdminIcon name="map" size={19} />نقشهٔ مراکز</h2><div className="outlet-legend"><span data-kind="store">فروشگاه</span><span data-kind="distributor">مرکز پخش</span></div></div><OutletMap markers={markers} selectedId={selectedId} onSelect={setSelectedId} focus={selected} />
        {selected ? <div className="outlet-detail" aria-live="polite"><div className="outlet-detail__head"><div><p className="admin-kicker">{OUTLET_KIND[selected.kind]}{selected.isSample && ' · نمونهٔ آزمایشی'}</p><h3>{selected.name}</h3></div>{canEdit && <button className="admin-button admin-button--secondary" type="button" disabled={catalog.loading || !!catalog.error} onClick={event => { returnFocus.current = event.currentTarget; setNotice(''); setEditor({ record: selected }); }}><AdminIcon name="edit" size={16} />ویرایش</button>}</div><p className="outlet-detail__address"><AdminIcon name="location" size={17} />{selected.city}، {selected.address}</p>{selected.phone ? <a className="outlet-detail__phone" href={`tel:${selected.phone}`}><AdminIcon name="phone" size={16} /><bdi>{selected.phone}</bdi></a> : <p className="admin-muted">شماره تماس ثبت نشده</p>}{selected.description && <p className="outlet-detail__description">{selected.description}</p>}<div className="outlet-detail__products" aria-label="محصولات این مرکز">{selected.productSlugs.length ? selected.productSlugs.map(slug => <span key={slug}>{names.get(slug) ?? slug}</span>) : <p className="admin-muted">هنوز محصولی برای این مرکز تعریف نشده است.</p>}</div><a className="outlet-detail__external" href={`https://www.openstreetmap.org/?mlat=${selected.latitude}&mlon=${selected.longitude}#map=17/${selected.latitude}/${selected.longitude}`} target="_blank" rel="noreferrer">باز کردن موقعیت در نقشه <AdminIcon name="external" size={14} /></a></div> : <div className="outlet-map-panel__empty"><AdminIcon name="location" size={20} /><p>یک مرکز را از روی نقشه یا فهرست انتخاب کنید.</p></div>}
      </section>
    </div>}
    {editor && <OutletEditor record={editor.record} products={catalog.items} onClose={() => { setEditor(null); requestAnimationFrame(() => (returnFocus.current?.isConnected ? returnFocus.current : addButton.current)?.focus({ preventScroll: true })); }} onSaved={saved} />}
  </div>;
}

export default function SalesOutletsPage() {
  return <AppShell title="مراکز فروش" description="فروشگاه‌ها، مراکز پخش و محصولات قابل عرضه در هر نقطه."><SalesOutlets /></AppShell>;
}
