'use client';
import { useState, type FormEvent } from 'react';
import { kitchenApi, errorText } from './api';
import type { Member } from './types';
export function ProfileForm({ member, onSaved }: { member: Member; onSaved: (member: Member) => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); setBusy(true); setError(''); setNotice('');
    try { const saved = await kitchenApi<Member>('profile', 'PUT', Object.fromEntries(['name', 'phone', 'city', 'bio'].map(key => [key, form.get(key)]))); onSaved(saved); setNotice('پروفایل به‌روز شد.'); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }
  return <details className="k-profile"><summary>پروفایل من <span>نام، شهر و اطلاعات تماس</span></summary><form onSubmit={submit}><fieldset disabled={busy}>
    <label>نام نمایشی<input className="at-control" name="name" defaultValue={member.name} required minLength={2} maxLength={60} autoComplete="name" /></label>
    <label>ایمیل ورود<input className="at-control" value={member.email} readOnly dir="ltr" /></label>
    <label>شماره تماس <small>اختیاری</small><input className="at-control" name="phone" defaultValue={member.phone} type="tel" dir="ltr" autoComplete="tel" maxLength={30} /></label>
    <label>شهر <small>اختیاری</small><input className="at-control" name="city" defaultValue={member.city} autoComplete="address-level2" maxLength={100} /></label>
    <label className="k-profile__wide">دربارهٔ من <small>اختیاری</small><textarea className="at-control" name="bio" defaultValue={member.bio} rows={3} maxLength={600} placeholder="سلیقه‌ها و علاقه‌های آشپزی‌ات" /></label>
    </fieldset><button className="k-button" disabled={busy}>{busy ? 'در حال ذخیره…' : 'ذخیرهٔ پروفایل'}</button>{error && <p className="k-error" role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}</form></details>;
}
