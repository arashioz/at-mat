'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { AdminSearch, CollectionState, faCount } from '../../components/AdminForms';
import { CommunityPager, useCommunityData } from '../../components/Community';
import { apiFetch } from '../../lib/api';
import { SITE_URL } from '../../lib/media';
import { COMMENT_KIND, COMMENT_STATUS, commentHref, communityDate, type Comment, type Page } from '../../lib/community';
import '../community.css';
function CommentRow({ item, busy, onReview }: { item: Comment; busy: boolean; onReview: (item: Comment, status: Comment['status'], note: string) => void }) {
  const [note, setNote] = useState(item.note);
  return <article className="community-comment"><header><div><strong>{item.name}</strong>{item.isSample && <span className="admin-sample-badge">نمونه</span>}<span className="community-status" data-status={item.status}>{COMMENT_STATUS[item.status]}</span><small>{item.memberId ? 'عضو سایت' : 'مهمان'} · {communityDate(item.createdAt)}</small></div>{item.memberId && <Link href={`/site-users/${item.memberId}`}>پروندهٔ کاربر</Link>}</header><div className="community-comment__target"><span>{COMMENT_KIND[item.kind]}</span>{item.slug ? <a href={`${SITE_URL}${commentHref(item)}`} target="_blank" rel="noreferrer">{item.title}</a> : <span>{item.title}</span>}</div><p className="community-comment__text" dir="auto">{item.message}</p>{item.email && <p className="admin-muted community-comment__email">ایمیل خصوصی: <bdi>{item.email}</bdi></p>}<label className="admin-field"><span>یادداشت داخلی بررسی</span><textarea className="admin-input" rows={2} maxLength={1000} disabled={busy} value={note} onChange={e => setNote(e.target.value)} placeholder="این یادداشت برای کاربر نمایش داده نمی‌شود." /></label><footer><div className="admin-actions"><button className="admin-button admin-button--primary" type="button" disabled={busy} onClick={() => onReview(item, 'approved', note)}>{item.isSample ? 'تأیید نمونه' : 'تأیید و انتشار'}</button><button className="admin-button admin-button--secondary" type="button" disabled={busy} onClick={() => onReview(item, 'rejected', note)}>رد دیدگاه</button>{item.status !== 'pending' && <button className="admin-button admin-button--secondary" type="button" disabled={busy} onClick={() => onReview(item, 'pending', note)}>بازگشت به بررسی</button>}</div>{item.reviewedAt && <small>آخرین بررسی: {communityDate(item.reviewedAt)}</small>}</footer></article>;
}
function Moderation() {
  const { token } = useAdminWorkspace();
  const [status, setStatus] = useState('pending'), [kind, setKind] = useState(''), [q, setQ] = useState(''), [page, setPage] = useState(1), [memberId, setMemberId] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  useEffect(() => { const params = new URLSearchParams(window.location.search), initialStatus = params.get('status'); if (initialStatus && ['pending', 'approved', 'rejected', 'all'].includes(initialStatus)) setStatus(initialStatus); const member = params.get('memberId'); if (member && /^[a-f0-9]{24}$/.test(member)) { setMemberId(member); setStatus('all'); } }, []);
  const query = new URLSearchParams({ status, page: String(page), q, ...(kind && { kind }), ...(memberId && { memberId }) });
  const result = useCommunityData<Page<Comment> & { pending: number }>(`/comments?${query}`, token);
  async function review(item: Comment, next: Comment['status'], note: string) {
    setBusy(true); setError(''); setNotice('');
    try { await apiFetch(`/comments/${item.id}`, token, { method: 'PATCH', body: JSON.stringify({ status: next, note, revision: item.revision }) }); setNotice(next === 'approved' ? (item.isSample ? 'وضعیت نمونه تأیید شد؛ دادهٔ نمونه در سایت منتشر نمی‌شود.' : 'دیدگاه تأیید شد و در صفحهٔ مربوط نمایش داده می‌شود.') : next === 'rejected' ? 'دیدگاه رد شد و در سایت نمایش داده نمی‌شود.' : 'دیدگاه به صف بررسی برگشت.'); result.refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : 'بررسی دیدگاه ثبت نشد.'); } finally { setBusy(false); }
  }
  return <div className="admin-section-stack"><section className="admin-panel"><div className="admin-panel-head"><div><h2>صف بررسی دیدگاه‌ها</h2></div><span className="admin-chip">{faCount(result.data?.pending ?? 0)} در انتظار</span></div>{memberId && <p className="community-user-filter">دیدگاه‌های کاربر انتخاب‌شده <Link href={`/site-users/${memberId}`}>پروندهٔ کاربر</Link><button type="button" onClick={() => { setMemberId(''); setPage(1); window.history.replaceState(window.history.state, '', '/comments'); }}>همهٔ کاربران</button></p>}
    <div className="admin-filter-toolbar community-filters">
      <AdminSearch value={q} onChange={value => { setQ(value); setPage(1); }} label="جست‌وجوی دیدگاه" placeholder="متن، نام یا عنوان صفحه" />
      <label className="admin-field"><span className="sr-only">نوع صفحه</span><select className="admin-input" value={kind} onChange={e => { setKind(e.target.value); setPage(1); }}><option value="">همهٔ صفحه‌ها</option><option value="recipe">رسپی‌ها</option><option value="article">مقالات</option><option value="flavor">محصولات</option></select></label>
    </div>
    <div className="admin-tag-strip" role="group" aria-label="وضعیت دیدگاه">
      {[...Object.entries(COMMENT_STATUS), ['all', 'همه']].map(([value, label]) => <button className="admin-tag" type="button" key={value} aria-pressed={status === value} disabled={busy} onClick={() => { setStatus(value); setPage(1); }}>{label}</button>)}
    </div>
  </section>
    {result.data?.items.some(item => item.isSample) && <p className="community-sample-notice"><span className="admin-sample-badge">دادهٔ نمونه</span>نظرهای نمونه برای بررسی فرایند هستند و در سایت منتشر نمی‌شوند.</p>}{error && <p className="admin-alert admin-alert--error" role="alert">{error} <button type="button" onClick={result.refresh}>تازه‌کردن فهرست</button></p>}{notice && <p className="admin-alert" role="status">{notice}</p>}
    <CollectionState loading={result.loading} error={result.error} empty={!result.data?.items.length ? 'دیدگاهی در این بخش وجود ندارد.' : undefined} onRetry={result.refresh} />{!result.loading && result.data && <><div className="community-comments-list">{result.data.items.map(item => <CommentRow key={`${item.id}-${item.revision}`} item={item} busy={busy} onReview={review} />)}</div><CommunityPager page={page} total={result.data.total} pageSize={result.data.pageSize} onPage={setPage} disabled={busy} /></>}
  </div>;
}
export default function CommentsPage() { return <AppShell title="دیدگاه‌ها"><Moderation /></AppShell>; }
