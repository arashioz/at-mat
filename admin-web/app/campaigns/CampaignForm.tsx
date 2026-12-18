'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  campaignChannelLabels, campaignChannels, campaignStatusLabels, campaignStatuses,
  type CampaignBrief, type CampaignRecord, type CampaignStatus,
} from '../../../backend/src/common/campaigns';
import { toAsciiDigits } from '../../../backend/src/common/utils/phone.util';
import { ApiError, apiFetch } from '../../lib/api';

const discardMessage = 'تغییرات ذخیره نشده‌اند. از فرم خارج می‌شوید؟';
const maxAmount = 1_000_000_000_000_000;

function numericValue(value: string, label: string, isBudget = false): number | null {
  if (!value) return null;
  const input = toAsciiDigits(value).replace('٫', '.').replace('−', '-');
  if (!/^-?(?:\d+|\d{1,3}(?:[,٬]\d{3})+)(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(input)) {
    throw new Error(label + ' را به‌صورت عدد وارد کنید.');
  }
  const amount = Number(input.replace(/[,٬]/g, ''));
  if (Math.abs(amount) > maxAmount) throw new Error(label + ' از محدودهٔ مجاز بیشتر است.');
  if (isBudget && (!Number.isInteger(amount) || amount < 0)) throw new Error('بودجه باید عدد صحیح و نامنفی باشد.');
  return amount;
}

export function CampaignForm({ item, token, onSaved, onCancel, reload }: {
  item?: CampaignRecord;
  token: string;
  onSaved: (item: CampaignRecord) => void;
  onCancel: () => void;
  reload: () => void;
}) {
  const [status, setStatus] = useState<CampaignStatus>(item?.status ?? 'draft');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const pending = useRef(false);
  const lastAttempt = useRef<{ key: string; id: string } | null>(null);
  const needsPlan = status === 'planned' || status === 'active';

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ''; }
    function beforeLeave(event: Event) {
      if (pending.current || !window.confirm(discardMessage)) event.preventDefault();
    }
    function beforeLink(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const next = new URL(link.href);
      if (next.origin !== location.origin || (next.pathname === location.pathname && next.search === location.search)) return;
      beforeLeave(event);
      if (event.defaultPrevented) event.stopPropagation();
    }
    window.addEventListener('beforeunload', beforeUnload);
    window.addEventListener('atmat:before-leave', beforeLeave);
    document.addEventListener('click', beforeLink, true);
    return () => {
      window.removeEventListener('beforeunload', beforeUnload);
      window.removeEventListener('atmat:before-leave', beforeLeave);
      document.removeEventListener('click', beforeLink, true);
    };
  }, [dirty]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    setError('');
    setConflict(false);
    const form = new FormData(event.currentTarget);
    const field = (name: string) => String(form.get(name) ?? '').trim();
    try {
      const selectedChannels = form.getAll('channels');
      const brief: CampaignBrief = {
        title: field('title'), objective: field('objective'), audience: field('audience'), message: field('message'),
        notes: field('notes'), status, channels: campaignChannels.filter(channel => selectedChannels.includes(channel)),
        startsOn: field('startsOn') || null, endsOn: field('endsOn') || null, indicator: field('indicator'),
        budget: numericValue(field('budget'), 'بودجه', true), target: numericValue(field('target'), 'هدف شاخص'),
        actual: numericValue(field('actual'), 'نتیجهٔ شاخص'),
      };
      if (needsPlan && !brief.channels.length) throw new Error('حداقل یک کانال برای اجرای کمپین انتخاب کنید.');
      if (brief.startsOn && brief.endsOn && brief.startsOn > brief.endsOn) {
        throw new Error('تاریخ پایان کمپین باید هم‌زمان یا بعد از تاریخ شروع باشد.');
      }

      pending.current = true;
      setBusy(true);
      const key = JSON.stringify(brief);
      if (!item && lastAttempt.current?.key !== key) lastAttempt.current = { key, id: crypto.randomUUID() };
      const next = await apiFetch<CampaignRecord>(item ? '/campaigns/' + item._id : '/campaigns', token, {
        method: item ? 'PUT' : 'POST',
        body: JSON.stringify({ ...brief, ...(item ? { revision: item.revision } : { requestId: lastAttempt.current?.id }) }),
      });
      setDirty(false);
      onSaved(next);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'ذخیرهٔ کمپین انجام نشد.');
      setConflict(problem instanceof ApiError && problem.status === 409);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <form className="campaign-editor" onSubmit={submit} onChange={() => setDirty(true)} aria-busy={busy}>
    <fieldset className="admin-panel campaign-form-section" disabled={busy}>
      <legend>بریف کمپین</legend>
      <div className="campaign-form-grid">
        <label className="admin-field">نام کمپین<input className="admin-input" name="title" minLength={2} maxLength={120} required defaultValue={item?.title} /></label>
        <label className="admin-field">وضعیت
          <select className="admin-input" value={status} onChange={event => {
            const next = campaignStatuses.find(value => value === event.target.value);
            if (next) setStatus(next);
          }}>
            {campaignStatuses.map(value => <option value={value} key={value}>{campaignStatusLabels[value]}</option>)}
          </select>
        </label>
        <label className="admin-field">هدف کمپین<input className="admin-input" name="objective" maxLength={300} required={needsPlan} defaultValue={item?.objective} /></label>
        <label className="admin-field">مخاطب هدف<input className="admin-input" name="audience" maxLength={180} defaultValue={item?.audience} /></label>
        <label className="admin-field campaign-detail-wide">پیام یا پیشنهاد<textarea className="admin-input" name="message" rows={3} maxLength={1200} defaultValue={item?.message} /></label>
        <label className="admin-field campaign-detail-wide">یادداشت اجرا<textarea className="admin-input" name="notes" rows={3} maxLength={2000} defaultValue={item?.notes} /></label>
      </div>
    </fieldset>

    <fieldset className="admin-panel campaign-form-section" disabled={busy}>
      <legend>زمان‌بندی و توزیع</legend>
      <div className="campaign-form-grid">
        <label className="admin-field">تاریخ شروع<input className="admin-input" type="date" dir="ltr" name="startsOn" required={needsPlan} defaultValue={item?.startsOn ?? ''} /></label>
        <label className="admin-field">تاریخ پایان<input className="admin-input" type="date" dir="ltr" name="endsOn" required={needsPlan} defaultValue={item?.endsOn ?? ''} /></label>
        <fieldset className="campaign-channel-field campaign-detail-wide">
          <legend>کانال‌های اجرا</legend>
          <div>
            {campaignChannels.map(channel => <label key={channel}>
              <input type="checkbox" name="channels" value={channel} defaultChecked={item?.channels.includes(channel)} />
              {campaignChannelLabels[channel]}
            </label>)}
          </div>
        </fieldset>
        <label className="admin-field campaign-detail-wide">بودجه (ریال)<input className="admin-input" name="budget" inputMode="numeric" dir="ltr" maxLength={28} defaultValue={item?.budget ?? ''} /></label>
      </div>
    </fieldset>

    <fieldset className="admin-panel campaign-form-section" disabled={busy}>
      <legend>سنجش نتیجه</legend>
      <div className="campaign-form-grid">
        <label className="admin-field campaign-detail-wide">شاخص و واحد اندازه‌گیری
          <input className="admin-input" name="indicator" maxLength={100} defaultValue={item?.indicator} placeholder="مثلاً بازدید صفحهٔ محصول (نفر)" />
        </label>
        <label className="admin-field">مقدار هدف<input className="admin-input" name="target" inputMode="decimal" dir="ltr" maxLength={28} defaultValue={item?.target ?? ''} /></label>
        <label className="admin-field">نتیجهٔ ثبت‌شده<input className="admin-input" name="actual" inputMode="decimal" dir="ltr" maxLength={28} defaultValue={item?.actual ?? ''} /></label>
      </div>
    </fieldset>

    {error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}
    <div className="admin-actions">
      <button className="admin-button admin-button--primary" disabled={busy || (Boolean(item) && !dirty)} type="submit">{busy ? 'در حال ذخیره…' : 'ذخیرهٔ کمپین'}</button>
      <button className="admin-button admin-button--secondary" disabled={busy} type="button" onClick={() => {
        if (!dirty || window.confirm(discardMessage)) onCancel();
      }}>انصراف</button>
      {conflict && <button className="admin-button admin-button--secondary" type="button" disabled={busy} onClick={() => {
        if (!dirty || window.confirm(discardMessage)) reload();
      }}>دریافت نسخهٔ تازه</button>}
    </div>
  </form>;
}
