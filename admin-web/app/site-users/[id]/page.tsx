'use client';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import { AppShell, useAdminWorkspace } from '../../../components/AppShell';
import { CollectionState, faCount } from '../../../components/AdminForms';
import { AdminPersonalRecipe, CommunityPager, useCommunityData } from '../../../components/Community';
import { apiFetch } from '../../../lib/api';
import { SITE_URL } from '../../../lib/media';
import { communityDate, type MemberDetail, type MemberConversation, type MemberFavorite, type MemberSaved, type Page, type SiteMember } from '../../../lib/community';
import '../../community.css';

function Profile({ member, onSaved }: { member: SiteMember; onSaved: () => void }) {
  const { token } = useAdminWorkspace();
  const initial = { name: member.name, email: member.email, phone: member.phone, city: member.city, bio: member.bio, adminNote: member.adminNote, isActive: member.isActive };
  const [form, setForm] = useState(initial), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  useEffect(() => { if (!dirty) return; const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn); }, [dirty]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try { await apiFetch(`/site-users/${member.id}`, token, { method: 'PUT', body: JSON.stringify({ ...form, ...(member.guest && { email: undefined }) }) }); setNotice('پروفایل ذخیره شد.'); onSaved(); }
    catch (err) { setError(err instanceof Error ? err.message : 'ذخیره انجام نشد.'); } finally { setBusy(false); }
  }
  return <section className="admin-panel"><div className="admin-panel-head"><h2>پروفایل کاربر</h2><span className="community-status" data-status={member.isActive ? 'approved' : 'rejected'}>{member.guest ? 'مهمان' : 'عضو'} · {member.isActive ? 'فعال' : 'غیرفعال'}</span></div><form onSubmit={submit}><fieldset className="admin-form-grid community-profile-form" disabled={busy}>
    <label className="admin-field"><span>نام نمایشی</span><input className="admin-input" required minLength={2} maxLength={60} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
    {!member.guest && <label className="admin-field"><span>ایمیل ورود</span><input className="admin-input" type="email" required dir="ltr" maxLength={254} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>}
    <label className="admin-field"><span>شماره تماس</span><input className="admin-input" type="tel" dir="ltr" maxLength={30} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label>
    <label className="admin-field"><span>شهر</span><input className="admin-input" maxLength={100} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></label>
    <label className="admin-field admin-form-wide"><span>دربارهٔ کاربر</span><textarea className="admin-input" rows={3} maxLength={600} value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} /></label>
    <label className="admin-field admin-form-wide"><span>یادداشت داخلی مدیریت</span><textarea className="admin-input" rows={3} maxLength={2000} value={form.adminNote} onChange={e => setForm({ ...form, adminNote: e.target.value })} /></label>
    <label className="community-check"><input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} />حساب فعال است</label><p className="admin-muted admin-form-wide">با غیرفعال‌کردن حساب، نشست‌های ورود آن بسته می‌شوند. گفتگوها و رسپی‌ها حفظ می‌شوند.</p>
    </fieldset>{error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}<div className="admin-form-footer"><button className="admin-button admin-button--primary" disabled={busy || !dirty}>{busy ? 'در حال ذخیره…' : 'ذخیرهٔ تغییرات'}</button></div></form><dl className="community-profile-dates"><div><dt>ساخت حساب</dt><dd>{communityDate(member.createdAt)}</dd></div><div><dt>آخرین ورود</dt><dd>{communityDate(member.lastLoginAt)}</dd></div></dl></section>;
}
function Activity({ id, tab }: { id: string; tab: 'conversations' | 'saved' | 'favorites' }) {
  const { token } = useAdminWorkspace();
  const [page, setPage] = useState(1), [chatId, setChatId] = useState('');
  const result = useCommunityData<Page<MemberConversation | MemberSaved | MemberFavorite>>(`/site-users/${id}/${tab}?page=${page}`, token);
  const chat = useCommunityData<MemberConversation>(chatId ? `/site-users/${id}/conversations/${chatId}` : null, token);
  return <section className="admin-panel"><CollectionState loading={result.loading} error={result.error} empty={!result.data?.items.length ? 'هنوز موردی ثبت نشده است.' : undefined} onRetry={result.refresh} />{!result.loading && result.data && <>
    <div className={tab === 'conversations' ? 'community-chat-layout' : 'community-activity-list'}><div className="community-activity-list">{result.data.items.map(item => tab === 'conversations' ? <button className="community-history-item" type="button" key={item.id} aria-pressed={item.id === chatId} onClick={() => setChatId(item.id)}><strong>{(item as MemberConversation).title}</strong><small>{communityDate((item as MemberConversation).updatedAt)}</small></button> : tab === 'saved' ? <AdminPersonalRecipe key={item.id} recipe={(item as MemberSaved).recipe} /> : <div key={item.id} className="community-favorite"><strong>{(item as MemberFavorite).title}</strong>{(item as MemberFavorite).available ? <a href={`${SITE_URL}/recipes/${(item as MemberFavorite).slug}`} target="_blank" rel="noreferrer">مشاهدهٔ رسپی</a> : <small>فعلاً منتشر نیست</small>}</div>)}</div>
      {tab === 'conversations' && <div className="community-chat" role="region" aria-label="متن گفتگو">{!chatId ? <p className="admin-muted">یک گفتگو را برای خواندن پیام‌ها انتخاب کنید.</p> : <><CollectionState loading={chat.loading} error={chat.error} onRetry={chat.refresh} />{chat.data && <><h3>{chat.data.title}</h3>{chat.data.messages?.map(message => <article className="community-message" data-role={message.role} key={message.id}><header><strong>{message.role === 'user' ? 'کاربر' : 'همراه آشپزی'}</strong><time>{communityDate(message.createdAt)}</time></header><p>{message.text}</p>{message.reply?.recipe && <AdminPersonalRecipe recipe={message.reply.recipe} />}</article>)}</>}</>}</div>}
    </div><CommunityPager page={page} total={result.data.total} pageSize={result.data.pageSize} onPage={setPage} />
    </>}</section>;
}
function MemberWorkspace() {
  const id = useParams<{ id: string }>().id, { token } = useAdminWorkspace();
  const result = useCommunityData<MemberDetail>(`/site-users/${id}`, token);
  const [tab, setTab] = useState<'profile' | 'conversations' | 'saved' | 'favorites'>('profile');
  const [notice, setNotice] = useState('');
  const data = result.data;
  return <div className="admin-section-stack"><Link className="community-back" href="/site-users">← فهرست کاربران</Link>{notice && <p className="admin-alert" role="status">{notice}</p>}<CollectionState loading={result.loading} error={result.error} onRetry={result.refresh} />{data && <>{data.member.isSample && <p className="admin-alert" role="status">این حساب برای بررسی رابط مدیریت ساخته شده و امکان ورود به سایت ندارد.</p>}<div className="community-member-heading"><div><h2>{data.member.name}</h2><p><bdi>{data.member.email || 'حساب مهمان'}</bdi></p></div><Link className="admin-button admin-button--secondary" href={`/comments?memberId=${id}`}>دیدگاه‌های این کاربر</Link></div><div className="admin-tag-strip" role="group" aria-label="بخش‌های حساب کاربر">{([['profile', 'پروفایل'], ['conversations', `گفتگوها · ${faCount(data.totals.conversations)}`], ['favorites', `علاقه‌مندی‌ها · ${faCount(data.totals.favorites)}`], ['saved', `رسپی‌های شخصی · ${faCount(data.totals.saved)}`]] as const).map(([key, label]) => <button className="admin-tag" type="button" key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>{label}</button>)}</div><div hidden={tab !== 'profile'}><Profile key={data.member.updatedAt} member={data.member} onSaved={() => { setNotice('پروفایل کاربر به‌روز شد.'); result.refresh(); }} /></div>{tab !== 'profile' && <Activity key={`${id}-${tab}`} id={id} tab={tab} />}</>}</div>;
}
export default function SiteUserPage() { return <AppShell title="پروندهٔ کاربر"><MemberWorkspace /></AppShell>; }
