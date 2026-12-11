'use client';
import { useId, useState, type FormEvent } from 'react';
import { kitchenApi, errorText } from './api';
import type { Member } from './types';
import { CaptchaField } from '../security/captcha-field';

export function AuthForm({ onSuccess, dialogTitle }: { onSuccess: (member: Member) => void; dialogTitle?: string }) {
  const [register, setRegister] = useState(!dialogTitle);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [captchaRound, setCaptchaRound] = useState(0);
  const passwordHint = useId();
  function chooseMode(next: boolean) { setRegister(next); setError(''); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (register && form.get('password') !== form.get('confirmPassword')) { setError('تکرار رمز عبور با رمز اصلی یکسان نیست.'); return; }
    setBusy(true); setError('');
    try {
      const result = await kitchenApi<{ user: Member }>(register ? 'register' : 'login', 'POST', {
        ...(register && { name: form.get('name') }), email: form.get('email'), password: form.get('password'),
        captchaToken: form.get('captchaToken'), captchaAnswer: form.get('captchaAnswer'),
      });
      window.dispatchEvent(new Event('atmat-member-changed'));
      onSuccess(result.user);
    } catch (err) { setError(errorText(err)); setCaptchaRound(value => value + 1); } finally { setBusy(false); }
  }
  return <div className="k-auth">
    {dialogTitle ? <h2>{register ? 'ساخت حساب ات‌مت' : dialogTitle}</h2> : <>
      <p className="k-eyebrow">آشپزخانهٔ شخصی تو</p><h2>{register ? 'مزه‌های خوب را نگه دار.' : 'خوش برگشتی.'}</h2>
      <p>رسپی‌های ذخیره‌شده و گفتگوهایت، هر بار که وارد شوی در دسترس‌اند.</p>
    </>}
    {!dialogTitle && <div className="k-auth__tabs"><button type="button" disabled={busy} aria-pressed={register} onClick={() => chooseMode(true)}>ساخت حساب</button><button type="button" disabled={busy} aria-pressed={!register} onClick={() => chooseMode(false)}>ورود</button></div>}
    <form method="post" onSubmit={submit}>
      {register && <label>نام تو<input className="at-control" name="name" autoComplete="name" required minLength={2} maxLength={60} /></label>}
      <label>ایمیل<input className="at-control" type="email" name="email" autoComplete="email" dir="ltr" required maxLength={254} /></label>
      <label>رمز عبور<input className="at-control" type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} dir="ltr" required minLength={10} maxLength={72} aria-describedby={register ? passwordHint : undefined} /></label>
      {register && <small id={passwordHint}>حداقل ۱۰ کاراکتر؛ یک رمز منحصربه‌فرد انتخاب کن.</small>}
      {register && <label>تکرار رمز عبور<input className="at-control" type="password" name="confirmPassword" autoComplete="new-password" dir="ltr" required minLength={10} maxLength={72} /></label>}
      {register && <small>گفتگوها و رسپی‌های ذخیره‌شده به حسابت وصل می‌شوند و برای پشتیبانی در دسترس تیم ات‌مت هستند.</small>}
      <CaptchaField key={captchaRound} disabled={busy} />
      {error && <p className="k-error" role="alert">{error}</p>}
      <button className="k-button" disabled={busy}>{busy ? 'چند لحظه…' : register ? 'ساخت حساب و ادامه' : dialogTitle ? 'ورود و ادامه' : 'ورود به آشپزخانه'}</button>
    </form>
    {dialogTitle && <button className="k-auth__switch" type="button" disabled={busy} onClick={() => chooseMode(!register)}>{register ? 'ورود به حساب' : 'ساخت حساب'}</button>}
  </div>;
}
