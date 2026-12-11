'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { campaignStatusLabels, type CampaignRecord } from '../../../backend/src/common/campaigns';
import { AdminIcon } from '../../components/AdminIcon';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { CollectionState } from '../../components/AdminForms';
import { apiFetch } from '../../lib/api';
import { campaignBudget, campaignChannelsText, campaignNumber, campaignSchedule } from './campaign-format';
import { CampaignForm } from './CampaignForm';

function CampaignDetails({ item, onEdit }: { item: CampaignRecord; onEdit: () => void }) {
  return <div className="campaign-detail">
    <article className="admin-panel campaign-brief">
      <header className="admin-panel-head">
        <div>
          <span className="campaign-status" data-status={item.status}>{campaignStatusLabels[item.status]}</span>
          <h2>{item.title}</h2>
        </div>
        <button type="button" className="admin-button admin-button--secondary" onClick={onEdit}><AdminIcon name="edit" size={17} />ویرایش کمپین</button>
      </header>
      <dl className="campaign-detail-facts">
        <div><dt>هدف</dt><dd>{item.objective || 'تعیین نشده'}</dd></div>
        <div><dt>مخاطب</dt><dd>{item.audience || 'تعیین نشده'}</dd></div>
        {item.message && <div className="campaign-detail-wide"><dt>پیام یا پیشنهاد</dt><dd>{item.message}</dd></div>}
        {item.notes && <div className="campaign-detail-wide"><dt>یادداشت اجرا</dt><dd>{item.notes}</dd></div>}
      </dl>
    </article>
    <section className="admin-panel campaign-plan" aria-labelledby="campaign-plan-title">
      <h2 id="campaign-plan-title">برنامهٔ اجرا</h2>
      <dl className="campaign-detail-facts">
        <div><dt>زمان‌بندی</dt><dd>{campaignSchedule(item.startsOn, item.endsOn)}</dd></div>
        <div><dt>کانال‌ها</dt><dd>{campaignChannelsText(item.channels)}</dd></div>
        <div><dt>بودجه</dt><dd>{campaignBudget(item.budget)}</dd></div>
      </dl>
      {item.indicator && <section className="campaign-result" aria-labelledby="campaign-result-title">
        <h3 id="campaign-result-title">{item.indicator}</h3>
        <dl className="campaign-detail-facts">
          <div><dt>هدف شاخص</dt><dd>{campaignNumber(item.target)}</dd></div>
          <div><dt>نتیجهٔ ثبت‌شده</dt><dd>{campaignNumber(item.actual)}</dd></div>
        </dl>
      </section>}
    </section>
  </div>;
}

function EditCampaign({ id }: { id?: string }) {
  const { token } = useAdminWorkspace();
  const router = useRouter();
  const [item, setItem] = useState<CampaignRecord>();
  const [editing, setEditing] = useState(!id);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!id) return;
    const request = new AbortController();
    setLoading(true);
    setLoadError('');
    void apiFetch<CampaignRecord>('/campaigns/' + encodeURIComponent(id), token, {
      cache: 'no-store', signal: request.signal,
    }).then(next => {
      if (!request.signal.aborted) setItem(next);
    }).catch(problem => {
      if (!request.signal.aborted) setLoadError(problem instanceof Error ? problem.message : 'کمپین در دسترس نیست.');
    }).finally(() => {
      if (!request.signal.aborted) setLoading(false);
    });
    return () => request.abort();
  }, [id, token, attempt]);

  function onSaved(next: CampaignRecord) {
    if (!id) {
      router.replace('/campaigns/' + next._id);
      return;
    }
    setItem(next);
    setEditing(false);
    setSaved(true);
  }

  if (loading || loadError) return <div className="admin-panel">
    <CollectionState loading={loading} error={loadError} onRetry={() => setAttempt(current => current + 1)} />
  </div>;

  return <>
    {saved && <p className="campaign-notice" role="status">کمپین ذخیره شد.</p>}
    {editing && <CampaignForm key={item?.revision ?? 'new'} item={item} token={token}
      onSaved={onSaved} onCancel={() => item ? setEditing(false) : router.push('/campaigns')}
      reload={() => { setEditing(false); setAttempt(current => current + 1); }} />}
    {!editing && item && <CampaignDetails item={item} onEdit={() => { setSaved(false); setEditing(true); }} />}
  </>;
}

export function CampaignScreen({ id }: { id?: string }) {
  return <AppShell title={id ? 'جزئیات کمپین' : 'کمپین جدید'} actions={
    <Link href="/campaigns" className="admin-button admin-button--secondary">فهرست کمپین‌ها</Link>
  }>
    <EditCampaign key={id ?? 'new'} id={id} />
  </AppShell>;
}
