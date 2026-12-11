'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { collaborationKinds, collaborationLabels, employmentAreas, feedbackLabels, feedbackTypes, isApplicationKind, satisfactionRatings, type CollaborationKind } from '../../../../backend/src/common/collaboration';
import { SALES_PRODUCTS } from '../../../../backend/src/sales-outlets/sales-outlets.catalog';
import { CaptchaField } from '../security/captcha-field';

const options = {
  sales: { description: 'برای فروش و توزیع محصولات ات‌مت', details: 'سابقهٔ فروش و محدودهٔ پوشش' },
  employment: { description: 'برای پیوستن به تیم ات‌مت', details: 'خلاصهٔ تجربه و مهارت‌ها' },
  satisfaction: { description: 'به تجربه‌ات از محصولات ات‌مت امتیاز بده', details: 'دربارهٔ تجربه‌ات بنویس' },
  feedback: { description: 'به ما بگو چه چیزی را می‌توانیم بهتر کنیم', details: 'متن انتقاد یا پیشنهاد' },
} as const;
const ratingLabels = ['خیلی ناراضی', 'ناراضی', 'متوسط', 'راضی', 'خیلی راضی'];

function RequestForm({ kind }: { kind: CollaborationKind }) {
  const id = useId();
  const [ready, setReady] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [captchaRound, setCaptchaRound] = useState(0);
  const pending = useRef(false);
  const attempt = useRef<{ body: string; id: string } | null>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const sales = kind === 'sales';
  const application = isApplicationKind(kind);
  const satisfaction = kind === 'satisfaction';
  const title = application ? `درخواست ${collaborationLabels[kind]}` : collaborationLabels[kind];
  const submitLabel = application ? 'ثبت درخواست' : satisfaction ? 'ثبت امتیاز' : 'ارسال پیام';

  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (submitted) confirmation.current?.focus();
  }, [submitted]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim();
    const fields = {
      kind,
      name: text('name') || undefined,
      phone: text('phone') || undefined,
      details: text('details') || undefined,
      ...{
        sales: { city: text('city'), email: text('email') || undefined, company: text('company') || undefined },
        employment: { city: text('city'), email: text('email') || undefined, jobArea: text('jobArea'), resumeUrl: text('resumeUrl') || undefined },
        satisfaction: { productSlug: text('productSlug') || undefined, rating: Number(text('rating')) },
        feedback: { productSlug: text('productSlug') || undefined, feedbackType: text('feedbackType') },
      }[kind],
    };
    pending.current = true;
    setSending(true);
    setError('');
    try {
      const captchaToken = String(form.get('captchaToken') ?? '');
      const captchaAnswer = text('captchaAnswer');
      // The captcha is not part of the idempotency key: a retry with a new answer is still the same request.
      const body = JSON.stringify(fields);
      if (attempt.current?.body !== body) attempt.current = { body, id: crypto.randomUUID() };
      const response = await fetch('/api/collaboration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...fields, requestId: attempt.current.id, captchaToken, captchaAnswer }),
        signal: AbortSignal.timeout(15000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.accepted !== true) {
        const message = Array.isArray(result?.message) ? result.message.join(' ') : result?.message;
        setError(response.status === 400 && typeof message === 'string' ? message : 'ثبت فرم انجام نشد. دوباره تلاش کنید.');
        return;
      }
      attempt.current = null;
      setSubmitted(true);
    } catch {
      setError('ارتباط برقرار نشد. دوباره تلاش کنید.');
    } finally {
      pending.current = false;
      setCaptchaRound(round => round + 1);
      setSending(false);
    }
  }

  if (submitted) return (
    <div className="company-form-result" role="status">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
      <h3 ref={confirmation} tabIndex={-1}>{application ? 'درخواست' : satisfaction ? 'امتیاز' : 'پیام'} ثبت شد.</h3>
      <p>{application ? 'تیم ات‌مت درخواست را بررسی می‌کند و در صورت نیاز با شمارهٔ ثبت‌شده تماس می‌گیرد.' : 'ممنون که تجربه‌ات را با ات‌مت در میان گذاشتی.'}</p>
      <button className="company-button company-button--outline" type="button" onClick={() => setSubmitted(false)}>ثبت فرم دیگر</button>
    </div>
  );

  return (
    <form className="company-form" method="post" onSubmit={submit} aria-labelledby={`${id}-title`} aria-busy={sending}>
      <header className="company-form__heading">
        <h3 id={`${id}-title`}>{title}</h3>
        <p>{application ? 'شماره‌ای وارد کن که بتوانیم برای پیگیری با تو تماس بگیریم.' : 'اگر می‌خواهی برای پیگیری با تو تماس بگیریم، شمارهٔ موبایلت را وارد کن.'}</p>
      </header>
      <fieldset disabled={!ready || sending} className="company-form__fields">
        <legend className="sr-only">اطلاعات {collaborationLabels[kind]}</legend>
        {!application && <>
          <label className="company-field">
            <span>{satisfaction ? 'از تجربه‌ات چقدر راضی بودی؟' : 'نوع پیام'}</span>
            {satisfaction ? <select className="at-control" name="rating" required defaultValue="">
              <option value="" disabled>انتخاب امتیاز</option>
              {satisfactionRatings.map((rating, index) => <option key={rating} value={rating}>{rating.toLocaleString('fa-IR')} · {ratingLabels[index]}</option>)}
            </select> : <select className="at-control" name="feedbackType" required defaultValue="">
              <option value="" disabled>انتخاب نوع پیام</option>
              {feedbackTypes.map(value => <option key={value} value={value}>{feedbackLabels[value]}</option>)}
            </select>}
          </label>
          <label className="company-field">
            <span>محصول <small>اختیاری</small></span>
            <select className="at-control" name="productSlug" defaultValue="">
              <option value="">بدون انتخاب محصول</option>
              {SALES_PRODUCTS.map(product => <option key={product.slug} value={product.slug}>{product.label}</option>)}
            </select>
          </label>
        </>}
        <label className="company-field">
          <span>نام و نام خانوادگی {!application && <small>اختیاری</small>}</span>
          <input className="at-control" name="name" autoComplete="name" required={application} minLength={2} maxLength={100} />
        </label>
        <label className="company-field">
          <span>شمارهٔ موبایل {!application && <small>اختیاری</small>}</span>
          <input className="at-control" name="phone" type="tel" dir="ltr" autoComplete="tel" placeholder="09123456789" required={application} maxLength={30} />
        </label>
        {application && <>
          <label className="company-field">
            <span>{sales ? 'شهر و استان فعالیت' : 'شهر محل سکونت'}</span>
            <input className="at-control" name="city" required minLength={2} maxLength={100} />
          </label>
          <label className="company-field">
            <span>ایمیل <small>اختیاری</small></span>
            <input className="at-control" name="email" type="email" dir="ltr" autoComplete="email" maxLength={150} />
          </label>
        </>}
        {sales ? (
          <label className="company-field company-field--wide">
            <span>نام مجموعه <small>اختیاری</small></span>
            <input className="at-control" name="company" autoComplete="organization" maxLength={120} />
          </label>
        ) : kind === 'employment' && (
          <>
            <label className="company-field">
              <span>حوزهٔ کاری موردنظر</span>
              <select className="at-control" name="jobArea" required defaultValue="">
                <option value="" disabled>انتخاب حوزهٔ کاری</option>
                {employmentAreas.map(area => <option key={area}>{area}</option>)}
              </select>
            </label>
            <label className="company-field">
              <span>لینک رزومه <small>اختیاری</small></span>
              <input className="at-control" name="resumeUrl" type="url" dir="ltr" placeholder="https://…" maxLength={800} />
            </label>
          </>
        )}
        <label className="company-field company-field--wide">
          <span>{options[kind].details} {satisfaction && <small>اختیاری</small>}</span>
          <textarea className="at-control" name="details" rows={4} required={!satisfaction} minLength={10} maxLength={1600} />
        </label>
        <div className="company-field company-field--wide"><CaptchaField key={captchaRound} disabled={!ready || sending} /></div>
      </fieldset>
      {error && <p className="company-form__error" role="alert">{error}</p>}
      <div className="company-form__actions">
        <button className="company-button" type="submit" disabled={!ready || sending}>{sending ? 'در حال ثبت…' : submitLabel}</button>
        <p>اطلاعات تماس برای پیگیری همین فرم استفاده می‌شود.</p>
      </div>
    </form>
  );
}

export function CollaborationForm({ initialKind }: { initialKind: CollaborationKind }) {
  const [activeKind, setActiveKind] = useState(initialKind);
  const [openedKinds, setOpenedKinds] = useState([initialKind]);
  return (
    <div className="company-application" id="application">
      <div className="company-options" role="group" aria-label="نوع فرم">
        {collaborationKinds.map(kind => (
          <button className="company-option" key={kind} type="button" aria-pressed={activeKind === kind}
            aria-controls={`application-${kind}`} onClick={() => {
              setActiveKind(kind);
              setOpenedKinds(kinds => kinds.includes(kind) ? kinds : [...kinds, kind]);
            }}>
            <span><strong>{collaborationLabels[kind]}</strong><small>{options[kind].description}</small></span>
            <span className="company-option__mark" aria-hidden="true" />
          </button>
        ))}
      </div>
      {collaborationKinds.map(kind => (
        <div key={kind} id={`application-${kind}`} hidden={activeKind !== kind}>
          {openedKinds.includes(kind) && <RequestForm kind={kind} />}
        </div>
      ))}
    </div>
  );
}
