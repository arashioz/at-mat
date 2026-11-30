'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useAdminWorkspace } from '../../components/AppShell';
import { API_URL, apiFetch } from '../../lib/api';
import './content-keys.css';

const scopeGroups = [
  { title: 'مقالات', entries: [
    ['articles:read', 'خواندن'], ['articles:create', 'ساخت پیش‌نویس'],
    ['articles:edit', 'ویرایش'], ['articles:publish', 'انتشار و بازگشت به پیش‌نویس'],
  ] },
  { title: 'رسپی‌ها', entries: [
    ['recipes:read', 'خواندن'], ['recipes:create', 'ساخت پیش‌نویس'],
    ['recipes:edit', 'ویرایش'], ['recipes:publish', 'انتشار و بازگشت به پیش‌نویس'],
  ] },
  { title: 'رسانه', entries: [['images:upload', 'بارگذاری تصویر']] },
] as const;

type Scope = typeof scopeGroups[number]['entries'][number][0];
type KeyDetails = {
  id: string; name: string; prefix: string; scopes: Scope[];
  createdAt: string; expiresAt: string; lastUsedAt: string | null;
};
type IssuedKey = KeyDetails & { token: string };

const dates = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' });
const expiryChoices = [30, 90, 365];
const endpoint = '/settings/content-keys';

export function ContentKeysSettings() {
  const { token } = useAdminWorkspace();
  const [keys, setKeys] = useState<KeyDetails[] | null>(null);
  const [name, setName] = useState('');
  const [expiresInDays, setExpiresInDays] = useState(90);
  const [scopes, setScopes] = useState<Scope[]>([]);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [mutation, setMutation] = useState('');
  const [issued, setIssued] = useState<IssuedKey | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copyMessage, setCopyMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    apiFetch<KeyDetails[]>(endpoint, token, { signal: controller.signal, cache: 'no-store' })
      .then(rows => { if (!controller.signal.aborted) setKeys(rows); })
      .catch(() => { if (!controller.signal.aborted) setError('دریافت فهرست کلیدها انجام نشد.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, reload]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mutation || issued || !name.trim() || !scopes.length) return;
    setMutation('create');
    setError('');
    setNotice('');
    setCopyMessage('');
    try {
      const { token: secret, ...details } = await apiFetch<IssuedKey>(endpoint, token, {
        method: 'POST',
        cache: 'no-store',
        body: JSON.stringify({ name, expiresInDays, scopes }),
      });
      setIssued({ ...details, token: secret });
      setKeys(rows => [details, ...(rows ?? [])]);
      setName('');
      setScopes([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ساخت کلید انجام نشد.');
    } finally {
      setMutation('');
    }
  }

  async function revoke(key: KeyDetails) {
    if (mutation || !window.confirm(`کلید «${key.name}» حذف شود؟ اتصال‌های وابسته بلافاصله دسترسی‌شان را از دست می‌دهند.`)) return;
    setMutation(key.id);
    setError('');
    setNotice('');
    try {
      await apiFetch(`${endpoint}/${encodeURIComponent(key.id)}`, token, { method: 'DELETE' });
      setKeys(rows => rows?.filter(row => row.id !== key.id) ?? []);
      if (issued?.id === key.id) setIssued(null);
      setNotice('کلید حذف شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حذف کلید انجام نشد.');
    } finally {
      setMutation('');
    }
  }

  async function copy() {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.token);
      setCopyMessage('کلید کپی شد.');
    } catch {
      setCopyMessage('متن کلید را انتخاب و دستی کپی کنید.');
    }
  }

  return <section className="admin-panel content-keys" id="api-keys" aria-labelledby="content-keys-title">
    <header className="admin-panel-head">
      <div><h2 id="content-keys-title">کلیدهای API محتوا</h2><p>دسترسی به مقالات، رسپی‌ها و تصاویر را برای هر ابزار جداگانه تعیین کنید.</p></div>
      <a className="admin-button admin-button--secondary" href={`${API_URL}/content/v1/openapi.json`} target="_blank" rel="noreferrer">قرارداد GPT Actions</a>
    </header>
    <form className="admin-form-grid" onSubmit={create}>
      <label className="admin-field"><span>نام کلید</span><input className="admin-input" value={name} onChange={event => setName(event.target.value)} placeholder="مثلاً دستیار تحریریه" maxLength={80} required /></label>
      <label className="admin-field"><span>مدت اعتبار</span><select className="admin-input" value={expiresInDays} onChange={event => setExpiresInDays(Number(event.target.value))}>
        {expiryChoices.map(days => <option key={days} value={days}>{days.toLocaleString('fa-IR')} روز</option>)}
      </select></label>
      <div className="admin-form-wide content-keys-scopes">
        {scopeGroups.map(group => <fieldset key={group.title}>
          <legend>{group.title}</legend>
          {group.entries.map(([scope, label]) => <label key={scope}>
            <input type="checkbox" checked={scopes.includes(scope)} onChange={event => {
              const checked = event.target.checked;
              setScopes(values => checked ? [...values, scope] : values.filter(value => value !== scope));
            }} />
            <span>{label}</span>
          </label>)}
        </fieldset>)}
      </div>
      <div className="admin-form-footer"><button className="admin-button admin-button--primary" disabled={loading || !keys || Boolean(mutation) || Boolean(issued) || !name.trim() || !scopes.length}>
        {mutation === 'create' ? 'در حال ساخت…' : 'ساخت کلید'}
      </button></div>
    </form>
    {issued && <div className="content-keys-secret">
      <h3>کلید ساخته شد</h3>
      <p>کلید کامل فقط همین یک بار نمایش داده می‌شود. آن را در تنظیمات احراز هویت ابزار وارد کنید.</p>
      <input className="admin-input" aria-label="کلید کامل API" readOnly autoComplete="off" spellCheck={false} dir="ltr" value={issued.token} onFocus={event => event.currentTarget.select()} />
      <div className="content-keys-actions">
        <button type="button" className="admin-button admin-button--primary" onClick={copy}>کپی کلید</button>
        <button type="button" className="admin-button admin-button--secondary" onClick={() => { setIssued(null); setCopyMessage(''); }}>بستن نمایش کلید</button>
        <span role="status">{copyMessage}</span>
      </div>
    </div>}
    {error && <p className="admin-alert admin-alert--error content-keys-feedback" role="alert">{error}</p>}
    {notice && <p className="admin-alert content-keys-feedback" role="status">{notice}</p>}
    <div className="content-keys-list">
      <h3>کلیدهای من</h3>
      {loading && <p role="status">در حال دریافت کلیدها…</p>}
      {!loading && !keys && <button type="button" className="admin-button admin-button--secondary" onClick={() => setReload(value => value + 1)}>تلاش دوباره</button>}
      {!loading && keys?.length === 0 && <p>هنوز کلیدی نساخته‌اید.</p>}
      {!!keys?.length && <ul>{keys.map(key => <li key={key.id}>
        <div>
          <p className="content-key-name"><strong><bdi>{key.name}</bdi></strong><code dir="ltr">{key.prefix}</code>
            {Date.parse(key.expiresAt) <= Date.now() && <span>منقضی‌شده</span>}
          </p>
          <p>{scopeGroups.flatMap(group => group.entries.filter(([scope]) => key.scopes.includes(scope))
            .map(([, label]) => `${group.title}، ${label}`)).join(' · ')}</p>
          <p>اعتبار تا {dates.format(new Date(key.expiresAt))} · آخرین استفاده {key.lastUsedAt ? dates.format(new Date(key.lastUsedAt)) : 'ثبت نشده'}</p>
        </div>
        <button type="button" className="admin-button admin-button--danger" aria-label={`حذف کلید ${key.name}`}
          disabled={Boolean(mutation)} onClick={() => revoke(key)}>{mutation === key.id ? 'در حال حذف…' : 'حذف کلید'}</button>
      </li>)}</ul>}
    </div>
  </section>;
}
