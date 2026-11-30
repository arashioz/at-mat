'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { AdminIcon } from '../../components/AdminIcon';
import { AdminSearch, CollectionState, faCount } from '../../components/AdminForms';
import { CommunityPager, useCommunityData } from '../../components/Community';
import { communityDate, type Page, type SiteMember } from '../../lib/community';
import '../community.css';
function Members() {
  const { token } = useAdminWorkspace();
  const [q, setQ] = useState(''), [kind, setKind] = useState('registered'), [status, setStatus] = useState('all'), [page, setPage] = useState(1);
  useEffect(() => { const params = new URLSearchParams(window.location.search), initialKind = params.get('kind'), initialStatus = params.get('status'); if (initialKind && ['registered', 'guest', 'all'].includes(initialKind)) setKind(initialKind); if (initialStatus && ['active', 'blocked', 'all'].includes(initialStatus)) setStatus(initialStatus); }, []);
  const query = new URLSearchParams({ q, kind, status, page: String(page) });
  const { data, loading, error, refresh } = useCommunityData<Page<SiteMember>>(`/site-users?${query}`, token);
  return <section className="admin-panel community-members"><div className="admin-panel-head"><div><h2>اعضا و مهمان‌ها</h2><p>کاربران سایت و آشپزخانهٔ ات‌مت</p></div><span className="admin-chip">{faCount(data?.total ?? 0)} کاربر</span></div>
    <div className="community-filters"><AdminSearch value={q} onChange={value => { setQ(value); setPage(1); }} label="جست‌وجوی کاربر" placeholder="نام، ایمیل، شماره یا شهر" /><label className="admin-field"><span className="sr-only">نوع حساب</span><select className="admin-input" value={kind} onChange={e => { setKind(e.target.value); setPage(1); }}><option value="registered">اعضای ثبت‌نام‌شده</option><option value="guest">مهمان‌ها</option><option value="all">همهٔ کاربران</option></select></label><label className="admin-field"><span className="sr-only">وضعیت حساب</span><select className="admin-input" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="all">همهٔ وضعیت‌ها</option><option value="active">فعال</option><option value="blocked">غیرفعال</option></select></label></div>
    <CollectionState loading={loading} error={error} empty={!data?.items.length ? 'کاربری با این مشخصات پیدا نشد.' : undefined} onRetry={refresh} />
    {!loading && data && <><div className="community-member-list">{data.items.map(member => <Link key={member.id} className="community-member-card" href={`/site-users/${member.id}`}><span className="admin-avatar" aria-hidden="true">{member.name[0]}</span><div><strong>{member.name} {member.isSample && <span className="admin-sample-badge">نمونه</span>}</strong><span><bdi>{member.email || member.phone || 'حساب مهمان'}</bdi></span><small>آخرین ورود: {communityDate(member.lastLoginAt)}</small></div><span className="community-status" data-status={member.isActive ? 'approved' : 'rejected'}>{member.isActive ? 'فعال' : 'غیرفعال'}</span><AdminIcon name="arrow" size={17} /></Link>)}</div><CommunityPager page={page} total={data.total} pageSize={data.pageSize} onPage={setPage} /></>}
  </section>;
}
export default function SiteUsersPage() { return <AppShell title="کاربران سایت" description="پروفایل، سابقهٔ گفتگو و رسپی‌های هر کاربر."><Members /></AppShell>; }
