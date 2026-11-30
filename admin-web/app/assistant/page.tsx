'use client';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { AdminIcon, type IconName } from '../../components/AdminIcon';
import { useCommunityData, CommunityPager } from '../../components/Community';
import { apiFetch } from '../../lib/api';
import { faCount } from '../../components/AdminForms';
import type { Page } from '../../lib/community';
import type { AssistantMessage, AssistantResult, AssistantScope, AssistantSource } from '../../../backend/src/admin-assistant/assistant.contract';
import './assistant.css';
type Conversation = { id: string; title: string; messages: AssistantMessage[]; updatedAt: string; pending: boolean };
type History = Pick<Conversation, 'id' | 'title' | 'updatedAt'>;
type Capabilities = { mode: 'reporting'; sources: AssistantSource[]; canWrite: false };
const sourceIcon: Record<string, IconName> = { overview: 'home', products: 'products', comments: 'chat', members: 'account', content: 'book', outlets: 'location', customers: 'customers', collaboration: 'inbox', media: 'media', brand: 'book' };
const prompts: { text: string; label: string; scope: AssistantScope; icon: IconName }[] = [
  { text: 'امروز چه کارهایی نیاز به رسیدگی دارد؟', label: 'نمای کلی امروز', scope: 'overview', icon: 'home' },
  { text: 'کدام محصولات اطلاعات ناقص دارند؟', label: 'بررسی کاتالوگ', scope: 'products', icon: 'products' },
  { text: 'دیدگاه‌های منتظر تأیید را نشان بده', label: 'صف دیدگاه‌ها', scope: 'comments', icon: 'chat' },
  { text: 'وضعیت کاربران سایت را خلاصه کن', label: 'جامعهٔ ات‌مت', scope: 'members', icon: 'account' },
];
function SourcePicker({ sources, value, disabled, onChange }: { sources: AssistantSource[]; value: AssistantScope; disabled: boolean; onChange: (value: AssistantScope) => void }) {
  const [expanded, setExpanded] = useState(false);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const options = [{ id: 'all' as AssistantScope, label: 'همهٔ منابع', description: 'انتخاب خودکار از منابع مجاز', icon: 'globe' as IconName }, ...sources.map(source => ({ ...source, icon: sourceIcon[source.id] }))];
  const selected = options.find(option => option.id === value) ?? options[0];
  useEffect(() => {
    if (!expanded) return;
    root.current?.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
    const close = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setExpanded(false); };
    const leave = (event: FocusEvent) => { if (!root.current?.contains(event.target as Node)) setExpanded(false); };
    document.addEventListener('pointerdown', close); document.addEventListener('focusin', leave);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('focusin', leave); };
  }, [expanded]);
  useEffect(() => { if (disabled) setExpanded(false); }, [disabled]);
  return <div ref={root} className="agent-scope" onKeyDown={event => { if (event.key === 'Escape' && expanded) { event.preventDefault(); event.stopPropagation(); setExpanded(false); trigger.current?.focus(); } }}>
    <button ref={trigger} className="agent-scope__trigger" type="button" disabled={disabled} aria-label={`انتخاب منابع: ${selected.label}`} aria-expanded={expanded} aria-controls={id} aria-haspopup="dialog" onClick={() => setExpanded(!expanded)}>
      <AdminIcon name={selected.icon} size={15} /><span>{selected.label}</span><AdminIcon name="chevron" size={13} />
    </button>
    {expanded && <div id={id} className="agent-scope__menu" role="dialog" aria-label="انتخاب محدودهٔ منابع"><fieldset><legend>کدام منابع بررسی شوند؟</legend>{options.map(option => <label key={option.id} className="agent-scope__option" data-selected={value === option.id || undefined} onClick={event => { if (value === option.id) { event.preventDefault(); setExpanded(false); trigger.current?.focus(); } }}>
      <input type="radio" name={id} value={option.id} checked={value === option.id} onChange={() => { onChange(option.id); setExpanded(false); }} />
      <AdminIcon name={option.icon} size={17} /><span><strong>{option.label}</strong><small>{option.description}</small></span><AdminIcon name="check" size={15} />
    </label>)}</fieldset></div>}
  </div>;
}
function Answer({ result }: { result: AssistantResult }) {
  return <div className="agent-answer"><h3>{result.title}</h3><p>{result.summary}</p><div className="agent-answer__blocks">{result.blocks.map((block, index) => <details key={`${block.title}-${index}`} open={index === 0}><summary>{block.title}<span>{faCount(block.rows.length)}</span></summary>{block.rows.length ? <dl>{block.rows.map((row, rowIndex) => <div key={rowIndex}><dt>{row.href ? <Link href={row.href}>{row.label}</Link> : row.label}{row.isSample && <span className="admin-sample-badge">نمونه</span>}</dt><dd>{row.value}</dd></div>)}</dl> : <p className="agent-answer__empty">موردی در این بخش ثبت نشده است.</p>}</details>)}</div><div className="agent-answer__sources"><span>منابع گزارش</span>{result.sources.map(source => <Link key={source.id} href={source.href}><AdminIcon name={sourceIcon[source.id] ?? 'book'} size={13} />{source.label}</Link>)}</div></div>;
}
function AssistantWorkspace() {
  const { token, user } = useAdminWorkspace();
  const capabilities = useCommunityData<Capabilities>('/admin-assistant/capabilities', token);
  const [historyPage, setHistoryPage] = useState(1), [conversation, setConversation] = useState<Conversation | null>(null), [opening, setOpening] = useState(false), [busy, setBusy] = useState(false), [draft, setDraft] = useState(''), [scope, setScope] = useState<AssistantScope>('all'), [error, setError] = useState(''), [pendingText, setPendingText] = useState(''), [panel, setPanel] = useState<'history' | 'context' | null>(null);
  const history = useCommunityData<Page<History>>(`/admin-assistant/conversations?page=${historyPage}`, token);
  const feed = useRef<HTMLDivElement>(null), drawer = useRef<HTMLDialogElement>(null), drawerTrigger = useRef<HTMLButtonElement | null>(null), input = useRef<HTMLTextAreaElement>(null);
  const current = useRef(true), sequence = useRef(0), posting = useRef(false), stick = useRef(true), initial = useRef(false);
  const attempt = useRef<{ fingerprint: string; id: string }>();
  const activeRequest = useRef<AbortController | null>(null);
  const sources = capabilities.data?.sources ?? [];
  const latest = [...(conversation?.messages ?? [])].reverse().find(message => message.result)?.result;
  useEffect(() => { const element = input.current; if (!element) return; element.style.height = 'auto'; element.style.height = `${Math.min(element.scrollHeight, 144)}px`; }, [draft]);
  useEffect(() => { current.current = true; return () => { current.current = false; activeRequest.current?.abort(); }; }, []);
  useEffect(() => {
    if (initial.current) return; initial.current = true;
    const id = new URLSearchParams(window.location.search).get('chat');
    if (id && /^[a-f0-9]{24}$/.test(id)) void open(id, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!conversation?.messages.length && !busy) { feed.current?.scrollTo({ top: 0 }); return; } if (!stick.current) return; const frame = requestAnimationFrame(() => feed.current?.scrollTo({ top: feed.current.scrollHeight, behavior: 'auto' })); return () => cancelAnimationFrame(frame); }, [conversation?.messages.length, busy]);
  useEffect(() => {
    if (!panel) return;
    drawer.current?.showModal();
    const root = document.documentElement, previous = root.style.overflow; root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, [panel]);
  useEffect(() => {
    if (!draft.trim() && !busy) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [draft, busy]);
  function clearAllowed() { return !busy && (!draft.trim() || window.confirm('متن هنوز ارسال نشده است. گفتگو را عوض می‌کنید؟')); }
  async function open(id: string, checkDraft = true) {
    if (checkDraft && !clearAllowed()) return;
    const check = ++sequence.current; setOpening(true); setError(''); drawer.current?.close();
    try { const result = await apiFetch<Conversation>(`/admin-assistant/conversations/${id}`, token); if (!current.current || check !== sequence.current) return; setConversation(result); setDraft(''); stick.current = true; window.history.replaceState(window.history.state, '', `/assistant?chat=${result.id}`); }
    catch (err) { if (current.current && check === sequence.current) setError(err instanceof Error ? err.message : 'گفتگو دریافت نشد.'); }
    finally { if (current.current && check === sequence.current) setOpening(false); }
  }
  function fresh() { if (!clearAllowed()) return; sequence.current++; setOpening(false); setConversation(null); setDraft(''); setError(''); attempt.current = undefined; window.history.replaceState(window.history.state, '', '/assistant'); drawer.current?.close(); input.current?.focus({ preventScroll: true }); }
  async function send(text = draft, selectedScope = scope) {
    const clean = text.trim(); if (clean.length < 2 || posting.current || opening || !capabilities.data) return;
    posting.current = true; setBusy(true); setError(''); setPendingText(clean); stick.current = true;
    const controller = new AbortController(); activeRequest.current = controller;
    try {
      let selected = conversation;
      if (!selected) { selected = await apiFetch<Conversation>('/admin-assistant/conversations', token, { method: 'POST', body: JSON.stringify({ title: clean.slice(0, 75) }), signal: controller.signal }); if (!current.current) return; setConversation(selected); window.history.replaceState(window.history.state, '', `/assistant?chat=${selected.id}`); }
      const fingerprint = JSON.stringify([selected.id, clean, selectedScope]);
      if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, id: crypto.randomUUID() };
      const result = await apiFetch<Conversation>(`/admin-assistant/conversations/${selected.id}/messages`, token, { method: 'POST', body: JSON.stringify({ requestId: attempt.current.id, text: clean, scope: selectedScope }), signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]) });
      if (!current.current) return; setConversation(result); setDraft(''); attempt.current = undefined; history.refresh();
    } catch (err) { if (current.current && !controller.signal.aborted) { setDraft(clean); setError(err instanceof Error ? err.message : 'دریافت گزارش انجام نشد. متن درخواست حفظ شده است.'); } }
    finally { posting.current = false; if (current.current) { setBusy(false); setPendingText(''); input.current?.focus({ preventScroll: true }); } }
  }
  function submit(event: FormEvent) { event.preventDefault(); void send(); }
  const historyPanel = <><div className="agent-panel-title"><h2>گفتگوهای من</h2></div><button className="agent-new" type="button" disabled={busy} onClick={fresh}><AdminIcon name="plus" size={16} />گفتگوی تازه</button><nav className="agent-history-list" aria-label="سابقهٔ دستیار">{history.data?.items.map(item => <button type="button" key={item.id} aria-current={item.id === conversation?.id ? 'page' : undefined} disabled={busy} onClick={() => void open(item.id)}><span>{item.title}</span><small>{new Date(item.updatedAt).toLocaleDateString('fa-IR')}</small></button>)}</nav>{history.loading && <p className="agent-small" role="status">در حال دریافت…</p>}{history.error && <p className="agent-small" role="alert">{history.error}<button type="button" onClick={history.refresh}>تلاش دوباره</button></p>}{!history.loading && !history.data?.items.length && <p className="agent-small">گفتگوهای این حساب اینجا نگه داشته می‌شوند.</p>}{history.data && <CommunityPager page={historyPage} total={history.data.total} pageSize={history.data.pageSize} onPage={setHistoryPage} disabled={busy} />}</>;
  const contextPanel = <><div className="agent-panel-title"><h2>زمینهٔ بررسی</h2><AdminIcon name="locate" size={17} /></div><div className="agent-mode"><span>نسخهٔ پایه</span><strong>بررسی و گزارش از سامانه</strong><p>دستیار در این مرحله اطلاعات را می‌خواند و با ارجاع به منبع گزارش می‌دهد. تحلیل آزاد و اجرای عملیات در مرحلهٔ بعد اضافه می‌شود.</p></div><h3 className="agent-panel-label">{busy ? 'در حال بررسی درخواست…' : latest ? 'مراحل آخرین بررسی' : 'منابع قابل بررسی'}</h3>{latest && <ol className="agent-checks">{latest.checks.map(check => <li key={check.id} data-status={check.status}><AdminIcon name={check.status === 'completed' ? 'check' : 'close'} size={14} /><span>{check.label}</span><small>{check.status === 'completed' ? 'انجام شد' : 'دریافت نشد'}</small></li>)}</ol>}<div className="agent-source-list">{sources.map(source => <div key={source.id} data-used={latest?.sources.some(item => item.id === source.id) || undefined}><AdminIcon name={sourceIcon[source.id] ?? 'book'} size={16} /><div><strong>{source.label}</strong><small>{source.description}</small></div></div>)}</div><p className="agent-access"><AdminIcon name="lock" size={13} />منابع قابل بررسی از سمت سرور و بر اساس دسترسی همین حساب تعیین می‌شوند.</p></>;
  return <div className="agent-workspace">
    <aside className="agent-history">{historyPanel}</aside>
    <section className="agent-main" aria-label="گفتگو با دستیار هوشمند">
      <header className="agent-toolbar">
        <div className="agent-toolbar__actions">
          <button className="agent-tool agent-mobile-history" type="button" aria-label="نمایش گفتگوها" title="گفتگوهای من" onClick={event => { drawerTrigger.current = event.currentTarget; setPanel('history'); }}><AdminIcon name="menu" size={19} /></button>
          <button className="agent-tool agent-toolbar__new" type="button" disabled={busy || opening} onClick={fresh}><AdminIcon name="plus" size={17} /><span>گفتگوی تازه</span></button>
        </div>
        <button className="agent-tool agent-mobile-context" type="button" aria-label="نمایش زمینه و مراحل بررسی" title="منابع و مراحل بررسی" onClick={event => { drawerTrigger.current = event.currentTarget; setPanel('context'); }}><AdminIcon name="locate" size={18} /><span>منابع</span></button>
      </header>
      <div className="agent-feed" ref={feed} role="log" aria-live="polite" aria-label="پیام‌های گفتگو" onScroll={() => { const element = feed.current; if (element) stick.current = element.scrollHeight - element.scrollTop - element.clientHeight < 90; }}>
        {opening ? <p className="agent-loading" role="status">در حال باز کردن گفتگو…</p> : !conversation?.messages.length && !busy ?
          <div className="agent-welcome">
            <span className="agent-welcome__mark"><AdminIcon name="spark" size={25} /></span>
            <h2>از کجا شروع کنیم؟</h2><p>یک سؤال بپرس، یا از این پیشنهادها شروع کن.</p>
            <div className="agent-prompt-list">{prompts.filter(prompt => sources.some(source => source.id === prompt.scope)).map(prompt =>
              <button type="button" key={prompt.scope} disabled={busy} title={prompt.text} onClick={() => { setScope(prompt.scope); void send(prompt.text, prompt.scope); }}>
                <AdminIcon name={prompt.icon} size={17} /><span>{prompt.text}</span><AdminIcon name="arrow" size={15} />
              </button>)}
            </div>
          </div> :
          <div className="agent-messages">
            {conversation?.messages.map(message => <article className="agent-message" data-role={message.role} key={message.id}>
              <header><span className="agent-message__avatar">{message.role === 'assistant' ? <AdminIcon name="spark" size={16} /> : user.fullName[0]}</span><strong>{message.role === 'assistant' ? 'دستیار هوشمند' : user.fullName}</strong><time>{new Date(message.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</time></header>
              {message.result ? <Answer result={message.result} /> : <p>{message.text}</p>}
            </article>)}
            {busy ? <><article className="agent-message" data-role="user"><header><span className="agent-message__avatar">{user.fullName[0]}</span><strong>{user.fullName}</strong></header><p>{pendingText}</p></article><p className="agent-pending" role="status"><span />در حال بررسی منابع انتخاب‌شده…</p></> : latest &&
              <div className="agent-followups" aria-label="پیشنهاد برای ادامهٔ گفتگو">{latest.suggestions.map(suggestion => <button key={suggestion} type="button" onClick={() => { setScope('all'); void send(suggestion, 'all'); }}><span>{suggestion}</span><AdminIcon name="arrow" size={14} /></button>)}</div>}
          </div>}
      </div>
      <div className="agent-composer-area">
        {error && <p className="agent-error" role="alert">{error}</p>}
        {capabilities.error && <p className="agent-error" role="alert">{capabilities.error} <button type="button" onClick={capabilities.refresh}>تلاش دوباره</button></p>}
        <form className="agent-composer" onSubmit={submit}>
          <label className="sr-only" htmlFor="agent-question">درخواست از دستیار هوشمند</label>
          <textarea id="agent-question" ref={input} rows={1} maxLength={1800} value={draft} disabled={busy || opening || !capabilities.data} placeholder="چه چیزی را بررسی کنیم؟" onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} />
          <div className="agent-composer__controls">
            <SourcePicker sources={sources} value={scope} disabled={busy || opening || !capabilities.data} onChange={value => { setScope(value); input.current?.focus({ preventScroll: true }); }} />
            <span className="agent-composer__hint">Shift + Enter برای خط جدید</span>
            <button type="submit" className="agent-send" disabled={busy || opening || draft.trim().length < 2 || !capabilities.data} aria-label="ارسال درخواست" title="ارسال درخواست"><AdminIcon name="arrow" size={19} /></button>
          </div>
        </form>
        <p className="agent-footnote"><AdminIcon name="lock" size={11} />گفتگوی خصوصی<span aria-hidden="true">·</span>نسخهٔ پایه</p>
      </div>
    </section>
    <aside className="agent-inspector">{contextPanel}</aside>
    {panel && <dialog ref={drawer} className="agent-drawer" aria-label={panel === 'history' ? 'گفتگوهای دستیار' : 'زمینهٔ بررسی دستیار'} onClose={() => { setPanel(null); drawerTrigger.current?.focus({ preventScroll: true }); }} onClick={event => { if (event.target === event.currentTarget) drawer.current?.close(); }}>
      <button type="button" className="admin-icon-button agent-drawer__close" aria-label="بستن پنل دستیار" onClick={() => drawer.current?.close()}><AdminIcon name="close" /></button>{panel === 'history' ? historyPanel : contextPanel}
    </dialog>}
  </div>;
}
export default function AssistantPage() { return <AppShell title="دستیار هوشمند" hidePageHeading><AssistantWorkspace /></AppShell>; }
