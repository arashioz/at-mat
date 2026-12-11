'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { AppShell, useAdminWorkspace } from '../../components/AppShell';
import { AdminIcon } from '../../components/AdminIcon';
import { CommunityPager, useCommunityData } from '../../components/Community';
import { apiFetch } from '../../lib/api';
import type { Page } from '../../lib/community';
import type { AssistantMessage, AssistantScope, AssistantSource } from '../../../backend/src/admin-assistant/assistant.contract';
import { AssistantAnswer } from './AssistantAnswer';
import './assistant.css';

type Conversation = { id: string; title: string; messages: AssistantMessage[]; updatedAt: string };
type History = Pick<Conversation, 'id' | 'title' | 'updatedAt'>;
type Capabilities = { mode: 'reporting'; sources: AssistantSource[]; canWrite: false };
type Prompt = { text: string; scope: AssistantScope };

const prompts: Prompt[] = [
  { text: 'امروز چه کارهایی نیاز به رسیدگی دارد؟', scope: 'overview' },
  { text: 'کدام محصولات اطلاعات ناقص دارند؟', scope: 'products' },
  { text: 'دیدگاه‌های منتظر تأیید را نشان بده', scope: 'comments' },
  { text: 'وضعیت کمپین‌های بازاریابی را خلاصه کن', scope: 'campaigns' },
];

const formatDate = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' });
const formatTime = new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' });

function writeConversationUrl(id?: string) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set('chat', id);
  else url.searchParams.delete('chat');
  window.history.replaceState(window.history.state, '', url);
}

function AssistantWorkspace() {
  const { token } = useAdminWorkspace();
  const capabilities = useCommunityData<Capabilities>('/admin-assistant/capabilities', token);
  const [historyPage, setHistoryPage] = useState(1);
  const history = useCommunityData<Page<History>>(`/admin-assistant/conversations?page=${historyPage}`, token);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [opening, setOpening] = useState(false);
  const [pendingText, setPendingText] = useState('');
  const [draft, setDraft] = useState('');
  const [scope, setScope] = useState<AssistantScope>('all');
  const [error, setError] = useState('');
  const [awayFromLatest, setAwayFromLatest] = useState(false);

  const feed = useRef<HTMLDivElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  const historyTrigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const revealComposer = useRef(false);
  const followLatest = useRef(true);
  const selection = useRef<AbortController | null>(null);
  const posting = useRef<AbortController | null>(null);
  const attempt = useRef<{ fingerprint: string; id: string }>();

  const sources = capabilities.data?.sources ?? [];
  const activeScope = sources.some(source => source.id === scope) ? scope : 'all';
  const latest = [...(conversation?.messages ?? [])].reverse().find(message => message.result)?.result;
  const busy = Boolean(pendingText);
  const composerDisabled = busy || opening || !capabilities.data;

  const loadConversation = useCallback(async (id: string) => {
    selection.current?.abort();
    const controller = new AbortController();
    selection.current = controller;
    setOpening(true);
    setError('');
    try {
      const result = await apiFetch<Conversation>(`/admin-assistant/conversations/${id}`, token, { signal: controller.signal });
      if (controller.signal.aborted) return;
      followLatest.current = true;
      setAwayFromLatest(false);
      setConversation(result);
      setDraft('');
      attempt.current = undefined;
      writeConversationUrl(result.id);
    } catch (problem) {
      if (!controller.signal.aborted) setError(problem instanceof Error ? problem.message : 'گفتگو دریافت نشد.');
    } finally {
      if (!controller.signal.aborted) setOpening(false);
      if (selection.current === controller) selection.current = null;
    }
  }, [token]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('chat');
    if (id && /^[a-f0-9]{24}$/.test(id)) void loadConversation(id);
    return () => {
      selection.current?.abort();
      posting.current?.abort();
    };
  }, [loadConversation]);

  useEffect(() => {
    const element = input.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 132)}px`;
  }, [draft]);

  useEffect(() => {
    if (!conversation?.messages.length && !busy) {
      if (feed.current) feed.current.scrollTop = 0;
      return;
    }
    if (!followLatest.current) return;
    const frame = requestAnimationFrame(() => { if (feed.current) feed.current.scrollTop = feed.current.scrollHeight; });
    return () => cancelAnimationFrame(frame);
  }, [conversation?.id, conversation?.messages.length, opening, busy, draft]);

  useEffect(() => {
    if (composerDisabled || !revealComposer.current) return;
    revealComposer.current = false;
    input.current?.focus({ preventScroll: true });
  }, [composerDisabled]);

  useEffect(() => {
    if (!draft.trim() && !busy) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ''; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draft, busy]);

  function canSwitch() {
    return !posting.current && (!draft.trim() || window.confirm('متن پیام هنوز ارسال نشده است. گفتگو را عوض می‌کنید؟'));
  }

  function openConversation(id: string) {
    if (!canSwitch()) return;
    drawer.current?.close();
    void loadConversation(id);
  }

  function newConversation() {
    if (!canSwitch()) return;
    selection.current?.abort();
    setOpening(false);
    setConversation(null);
    setDraft('');
    setError('');
    attempt.current = undefined;
    followLatest.current = true;
    setAwayFromLatest(false);
    writeConversationUrl();
    if (drawer.current?.open) {
      revealComposer.current = true;
      drawer.current.close();
    } else {
      requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
    }
  }

  function choosePrompt(text: string, selectedScope: AssistantScope = 'all') {
    if (draft.trim() && !window.confirm('متن پیشنهادی را جایگزین پیام فعلی می‌کنید؟')) return;
    setDraft(text);
    setScope(selectedScope);
    input.current?.focus({ preventScroll: true });
  }

  async function send() {
    const text = draft.trim();
    if (text.length < 2 || posting.current || composerDisabled) return;
    const controller = new AbortController();
    posting.current = controller;
    followLatest.current = true;
    setAwayFromLatest(false);
    setError('');
    setPendingText(text);
    try {
      let selected = conversation;
      if (!selected) {
        selected = await apiFetch<Conversation>('/admin-assistant/conversations', token, {
          method: 'POST',
          body: JSON.stringify({ title: text.slice(0, 75) }),
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setConversation(selected);
        writeConversationUrl(selected.id);
        history.refresh();
      }
      const fingerprint = JSON.stringify([selected.id, text, activeScope]);
      if (attempt.current?.fingerprint !== fingerprint) attempt.current = { fingerprint, id: crypto.randomUUID() };
      const result = await apiFetch<Conversation>(`/admin-assistant/conversations/${selected.id}/messages`, token, {
        method: 'POST',
        body: JSON.stringify({ requestId: attempt.current.id, text, scope: activeScope }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]),
      });
      if (controller.signal.aborted) return;
      setConversation(result);
      setDraft('');
      attempt.current = undefined;
      history.refresh();
    } catch (problem) {
      if (!controller.signal.aborted) setError(problem instanceof Error ? problem.message : 'دریافت گزارش انجام نشد.');
    } finally {
      if (posting.current === controller) posting.current = null;
      if (!controller.signal.aborted) {
        revealComposer.current = true;
        setPendingText('');
      }
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send();
  }

  function trackScroll() {
    const element = feed.current;
    if (!element) return;
    followLatest.current = element.scrollHeight - element.scrollTop - element.clientHeight < 90;
    setAwayFromLatest(!followLatest.current);
  }

  function jumpToLatest() {
    if (feed.current) feed.current.scrollTop = feed.current.scrollHeight;
    followLatest.current = true;
    setAwayFromLatest(false);
  }

  const historyList = (
    <>
      {history.loading && <p className="agent-history__status" role="status">در حال دریافت گفتگوها…</p>}
      {history.error && (
        <div className="agent-history__status">
          <p role="alert">{history.error}</p>
          <button type="button" className="agent-text-button" onClick={history.refresh}>تلاش دوباره</button>
        </div>
      )}
      {!history.loading && !history.error && history.data?.items.length === 0 && <p className="agent-history__status">هنوز گفتگویی ثبت نشده است.</p>}
      <nav className="agent-history-list" aria-label="گفتگوهای اخیر">
        {history.data?.items.map(item => (
          <button key={item.id} type="button" aria-current={item.id === conversation?.id ? 'true' : undefined}
            disabled={busy || opening} onClick={() => openConversation(item.id)}>
            <span>{item.title}</span>
            <time dateTime={item.updatedAt}>{formatDate.format(new Date(item.updatedAt))}</time>
          </button>
        ))}
      </nav>
      {history.data && <CommunityPager page={historyPage} total={history.data.total} pageSize={history.data.pageSize}
        onPage={setHistoryPage} disabled={busy || opening} />}
    </>
  );

  return (
    <div className="agent-workspace">
      <aside className="agent-history" aria-labelledby="assistant-history-title">
        <h2 id="assistant-history-title">گفتگوهای من</h2>
        <button className="agent-new" type="button" disabled={busy} onClick={newConversation}>
          <AdminIcon name="plus" size={17} /> گفتگوی تازه
        </button>
        {historyList}
      </aside>

      <section className="agent-main" aria-label="گفتگو با دستیار هوشمند">
        <header className="agent-toolbar">
          <button ref={historyTrigger} className="agent-tool agent-mobile-history" type="button" aria-label="نمایش گفتگوها"
            aria-haspopup="dialog" aria-controls="assistant-history-drawer" title="نمایش گفتگوها"
            onClick={() => drawer.current?.showModal()}>
            <AdminIcon name="chat" size={20} />
          </button>
          <span className="agent-toolbar__mark"><AdminIcon name="spark" size={18} /></span>
          <div className="agent-toolbar__title">
            <strong>دستیار هوشمند</strong>
            {conversation && <span title={conversation.title}>{conversation.title}</span>}
          </div>
          <button className="agent-tool agent-mobile-new" type="button" disabled={busy} aria-label="گفتگوی تازه"
            title="گفتگوی تازه" onClick={newConversation}>
            <AdminIcon name="plus" size={20} />
          </button>
        </header>

        <div className="agent-feed-wrap">
          <div className="agent-feed" ref={feed} role="log" aria-live="polite" aria-label="پیام‌های گفتگو" onScroll={trackScroll}>
            {opening ? <p className="agent-feed__status" role="status">در حال باز کردن گفتگو…</p> :
              !conversation?.messages.length && !busy ? (
                <div className="agent-welcome">
                  <span className="agent-welcome__mark"><AdminIcon name="spark" size={28} /></span>
                  <h2>چه چیزی را بررسی کنیم؟</h2>
                  <p>از داده‌های ات‌مت سؤال بپرس.</p>
                  <div className="at-chat-suggestions agent-prompt-list">
                    {prompts.filter(prompt => sources.some(source => source.id === prompt.scope)).map(prompt => (
                      <button type="button" key={prompt.scope} onClick={() => choosePrompt(prompt.text, prompt.scope)}>
                        {prompt.text}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="agent-messages">
                  {conversation?.messages.map(message => (
                    <article className="agent-message" data-role={message.role} key={message.id}>
                      <header>
                        {message.role === 'assistant' && <AdminIcon name="spark" size={16} />}
                        <strong>{message.role === 'assistant' ? 'دستیار هوشمند' : 'شما'}</strong>
                        <time dateTime={message.createdAt}>{formatTime.format(new Date(message.createdAt))}</time>
                      </header>
                      {message.result ? <AssistantAnswer result={message.result} /> : <p className={`at-chat-text${message.role === 'user' ? ' at-chat-bubble' : ''}`} dir="auto">{message.text}</p>}
                    </article>
                  ))}
                  {busy ? (
                    <>
                      <article className="agent-message" data-role="user">
                        <header><strong>شما</strong></header>
                        <p className="at-chat-text at-chat-bubble" dir="auto">{pendingText}</p>
                      </article>
                      <p className="at-chat-thinking" role="status"><i />در حال بررسی منابع…</p>
                    </>
                  ) : latest && (
                    <div className="at-chat-suggestions agent-followups" aria-label="پیشنهاد برای ادامهٔ گفتگو">
                      {latest.suggestions.map((suggestion, index) => (
                        <button key={`${suggestion}-${index}`} type="button" onClick={() => choosePrompt(suggestion)}>
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
          </div>
          {awayFromLatest && !opening && (conversation?.messages.length || busy) ? (
            <button type="button" className="agent-jump" onClick={jumpToLatest}>آخرین پیام <AdminIcon name="chevron" size={17} /></button>
          ) : null}
        </div>

        <div className="agent-composer-area">
          {error && <p className="agent-error" role="alert">{error}</p>}
          {capabilities.error && (
            <div className="agent-error">
              <p role="alert">{capabilities.error}</p>
              <button type="button" className="agent-text-button" onClick={capabilities.refresh}>تلاش دوباره</button>
            </div>
          )}
          <form className="at-chat-composer agent-composer" onSubmit={submit}>
            <label className="sr-only" htmlFor="agent-question">پیام به دستیار هوشمند</label>
            <textarea id="agent-question" ref={input} rows={1} maxLength={1800} value={draft}
              disabled={composerDisabled} placeholder="پیامت را بنویس…"
              onChange={event => setDraft(event.target.value)} onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send();
                }
              }} />
            <div className="agent-composer__controls">
              <label className="agent-scope" title={sources.find(source => source.id === activeScope)?.description}>
                <span className="sr-only">محدودهٔ منابع</span>
                <AdminIcon name="book" size={17} />
                <select value={activeScope} disabled={composerDisabled} onChange={event => setScope(event.target.value as AssistantScope)}>
                  <option value="all">همهٔ منابع مجاز</option>
                  {sources.map(source => <option key={source.id} value={source.id}>{source.label}</option>)}
                </select>
                <AdminIcon name="chevron" size={14} />
              </label>
              <button type="submit" className="at-chat-send" disabled={composerDisabled || draft.trim().length < 2}
                aria-label="ارسال پیام" title="ارسال پیام">
                <AdminIcon name="send" size={19} />
              </button>
            </div>
          </form>
          <p className="agent-footnote"><AdminIcon name="lock" size={12} />گفتگوی خصوصی</p>
        </div>
      </section>

      <dialog ref={drawer} id="assistant-history-drawer" className="admin-dialog agent-drawer" aria-labelledby="assistant-drawer-title"
        onClose={() => {
          if (revealComposer.current && !composerDisabled) {
            revealComposer.current = false;
            input.current?.focus({ preventScroll: true });
          } else historyTrigger.current?.focus({ preventScroll: true });
        }}
        onClick={event => { if (event.target === event.currentTarget) drawer.current?.close(); }}>
        <div className="agent-drawer__inner">
          <div className="agent-drawer__head">
            <h2 id="assistant-drawer-title">گفتگوهای من</h2>
            <button type="button" className="agent-tool" aria-label="بستن گفتگوها" onClick={() => drawer.current?.close()}>
              <AdminIcon name="close" size={20} />
            </button>
          </div>
          <button className="agent-new" type="button" disabled={busy} onClick={newConversation}>
            <AdminIcon name="plus" size={17} />گفتگوی تازه
          </button>
          {historyList}
        </div>
      </dialog>
    </div>
  );
}

export default function AssistantPage() {
  return <AppShell title="دستیار هوشمند" hidePageHeading><AssistantWorkspace /></AppShell>;
}
