'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { campaignChannelLabels, campaignChannels, campaignStatusLabels, campaignStatuses, type CampaignList } from '../../../backend/src/common/campaigns';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { AdminIcon } from '../../components/AdminIcon';
import { AdminCreateLink } from '../../components/AdminCreate';
import { CollectionState, faCount, revealTag } from '../../components/AdminForms';
import { apiFetch } from '../../lib/api';
import { campaignBudget, campaignChannelsText, campaignSchedule, campaignUrl, type CampaignFilters } from './campaign-format';

function CampaignInventory({ filters }: { filters: CampaignFilters }) {
  const { token } = useAdminWorkspace();
  const router = useRouter();
  const url = campaignUrl(filters);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ url: string; attempt: number; data?: CampaignList; error?: string }>();
  const stages = useRef<HTMLElement>(null);
  const current = result?.url === url && result.attempt === attempt ? result : undefined;
  const loading = !current;
  const data = current?.data;
  const error = current?.error ?? '';
  const counts = data?.counts;

  useEffect(() => {
    const request = new AbortController();
    void apiFetch<CampaignList>(url, token, { signal: request.signal, cache: 'no-store' }).then(result => {
      if (!request.signal.aborted) setResult({ url, attempt, data: result });
    }).catch(problem => {
      if (!request.signal.aborted) setResult({ url, attempt, error: problem instanceof Error ? problem.message : 'فهرست کمپین‌ها در دسترس نیست.' });
    });
    return () => request.abort();
  }, [url, token, attempt]);

  useEffect(() => {
    revealTag(stages.current, '[aria-current="true"]');
  }, [filters.status, counts]);

  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const channel = campaignChannels.find(value => value === values.get('channel'));
    router.push(campaignUrl({ ...filters, q: String(values.get('q') ?? '').trim(), channel, page: 1 }), { scroll: false });
  }

  const filtered = Boolean(filters.q || filters.status || filters.channel);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  return <div className="campaign-workspace">
    <nav ref={stages} className="admin-tag-strip" aria-label="وضعیت کمپین">
      <Link className="admin-tag" href={campaignUrl({ ...filters, status: undefined, page: 1 })} scroll={false} aria-current={!filters.status ? 'true' : undefined}>
        همه {counts && <span className="admin-tag__count">{faCount(Object.values(counts).reduce((sum, count) => sum + count, 0))}</span>}
      </Link>
      {campaignStatuses.map(status => <Link className="admin-tag" key={status} href={campaignUrl({ ...filters, status, page: 1 })} scroll={false}
        aria-current={filters.status === status ? 'true' : undefined}>
        {campaignStatusLabels[status]} {counts && <span className="admin-tag__count">{faCount(counts[status])}</span>}
      </Link>)}
    </nav>

    <section className="campaign-inventory admin-panel" aria-label="فهرست کمپین‌ها" aria-busy={loading}>
      <form className="admin-filter-toolbar" key={url} action="/campaigns" onSubmit={filter}>
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        <label className="admin-field" data-wide>
          نام یا هدف کمپین
          <input className="admin-input" name="q" type="search" maxLength={120} defaultValue={filters.q} />
        </label>
        <label className="admin-field">
          کانال
          <select className="admin-input" name="channel" defaultValue={filters.channel ?? ''}>
            <option value="">همهٔ کانال‌ها</option>
            {campaignChannels.map(channel => <option value={channel} key={channel}>{campaignChannelLabels[channel]}</option>)}
          </select>
        </label>
        <button className="admin-button admin-button--secondary" type="submit"><AdminIcon name="search" size={16} />جست‌وجو</button>
        {filtered && <Link className="admin-button admin-button--secondary" href="/campaigns">پاک کردن فیلتر</Link>}
      </form>

      <CollectionState loading={loading} error={error} onRetry={() => setAttempt(current => current + 1)}
        empty={data?.items.length === 0 ? (filtered ? 'کمپینی با این فیلترها پیدا نشد.' : 'هنوز کمپینی ثبت نشده است.') : undefined} />

      {data && !loading && !error && <>
        {data.items.length > 0 && <ul className="campaign-rows" role="list">
          {data.items.map(item => <li key={item._id}>
            <Link className="campaign-row" href={'/campaigns/' + item._id}>
              <div className="campaign-row-title">
                <h2>{item.title}</h2>
                {item.objective && <p>{item.objective}</p>}
              </div>
              <dl className="campaign-row-facts">
                <div><dt>زمان‌بندی</dt><dd>{campaignSchedule(item.startsOn, item.endsOn)}</dd></div>
                <div><dt>کانال‌ها</dt><dd>{campaignChannelsText(item.channels)}</dd></div>
                <div><dt>بودجه</dt><dd>{campaignBudget(item.budget)}</dd></div>
              </dl>
              <span className="campaign-status" data-status={item.status}>{campaignStatusLabels[item.status]}</span>
              <AdminIcon name="arrow" size={17} />
            </Link>
          </li>)}
        </ul>}
        {(pages > 1 || data.page > 1) && <nav className="campaign-pagination" aria-label="صفحات کمپین‌ها">
            {data.page > 1 && <Link className="admin-button admin-button--secondary" href={campaignUrl({ ...filters, page: Math.min(pages, data.page - 1) })}>صفحهٔ قبل</Link>}
            <span>صفحهٔ {faCount(data.page)} از {faCount(pages)}</span>
            {data.page < pages && <Link className="admin-button admin-button--secondary" href={campaignUrl({ ...filters, page: data.page + 1 })}>صفحهٔ بعد</Link>}
        </nav>}
      </>}
    </section>
  </div>;
}

export function CampaignWorkspace({ filters }: { filters: CampaignFilters }) {
  return <AppShell title="کمپین‌ها" actions={
    <AdminCreateLink href="/campaigns/new" label="کمپین جدید" />
  }>
    <CampaignInventory filters={filters} />
  </AppShell>;
}
