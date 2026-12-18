'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { kitchenApi, ensureSession, draftKey, errorText, queueKitchenDraft, kitchenHref } from './api';
import type { Conversation, ConversationSummary, KitchenMessage, KitchenProduct, Member, SavedRecipe, Session } from './types';
import { KitchenIcon } from './kitchen-icons';
import { starters } from './recipe-launcher';
import { PersonalRecipe } from './personal-recipe';
import { MemberAuthDialog } from './member-auth-dialog';
import './kitchen.css';

type Draft = { text: string; requestId: string };

export function KitchenChat({ logo, products, id, embedded = false }: {
  logo: string;
  products: Partial<Record<string, KitchenProduct>>;
  id?: string;
  embedded?: boolean;
}) {
  const router = useRouter();
  const [user, setUser] = useState<Member | null>(null);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [history, setHistory] = useState<ConversationSummary[]>([]);
  const [saved, setSaved] = useState<SavedRecipe[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<Draft | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [menu, setMenu] = useState(false);
  const [saving, setSaving] = useState<Set<string>>(() => new Set());
  const [saveNotice, setSaveNotice] = useState('');
  const [pendingSave, setPendingSave] = useState<KitchenMessage | null>(null);
  const sending = useRef(false);
  const scrollArea = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuClose = useRef<HTMLButtonElement>(null);

  async function refreshLibrary() {
    const [conversations, recipes] = await Promise.all([kitchenApi<ConversationSummary[]>('conversations'), kitchenApi<SavedRecipe[]>('saved')]);
    setHistory(conversations); setSaved(recipes);
  }
  async function send(payload: Draft) {
    if (!id || sending.current) return;
    sending.current = true; setBusy(true); setPending(payload); setError('');
    try {
      sessionStorage.setItem(draftKey(id), JSON.stringify(payload));
      const result = await kitchenApi<Conversation>(`conversations/${id}/messages`, 'POST', payload);
      setConversation(result); setPending(null); sessionStorage.removeItem(draftKey(id));
      void kitchenApi<ConversationSummary[]>('conversations').then(setHistory).catch(() => {});
    } catch (err) { setError(errorText(err)); }
    finally { sending.current = false; setBusy(false); }
  }
  useEffect(() => {
    let disposed = false;
    setConversation(null); setPending(null); setLoading(true); setError('');
    async function boot() {
      try {
        const stored = id ? sessionStorage.getItem(draftKey(id)) : null;
        const payload = stored ? JSON.parse(stored) as Draft : null;
        const session = payload ? await ensureSession() : await kitchenApi<Session>('session');
        if (disposed) return;
        setUser(session.user);
        if (session.user) void refreshLibrary().catch(() => {});
        if (id) {
          if (!session.user) {
            setError('برای باز کردن گفتگوی قبلی وارد حسابت شو، یا یک گفتگوی تازه شروع کن.');
            return;
          }
          const result = await kitchenApi<Conversation>(`conversations/${id}`, payload ? 'PUT' : 'GET', payload ? {} : undefined);
          if (disposed) return;
          setConversation(result);
          if (payload) {
            if (result.messages.some(m => m.requestId === payload.requestId)) sessionStorage.removeItem(draftKey(id));
            else void send(payload);
          }
        }
      } catch (err) { if (!disposed) setError(errorText(err)); }
      finally { if (!disposed) setLoading(false); }
    }
    void boot();
    return () => { disposed = true; };
    // The route key owns the conversation lifetime. Drafts have stable retry IDs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    const area = scrollArea.current;
    if (!area) return;
    const replies = area.querySelectorAll<HTMLElement>('.k-message--assistant');
    const latest = replies[replies.length - 1];
    const top = !pending && latest ? area.scrollTop + latest.getBoundingClientRect().top - area.getBoundingClientRect().top - 16 : area.scrollHeight;
    area.scrollTo({ top, behavior: 'instant' });
  }, [conversation?.messages.length, pending, busy]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (menu) { setMenu(false); menuButton.current?.focus(); }
      else if (embedded && !pendingSave) window.parent.postMessage({ type: 'atmat:close-kitchen' }, location.origin);
    };
    const desktop = window.matchMedia('(min-width: 851px)');
    const resize = () => { if (desktop.matches) setMenu(false); };
    window.addEventListener('keydown', close); desktop.addEventListener('change', resize);
    return () => { window.removeEventListener('keydown', close); desktop.removeEventListener('change', resize); };
  }, [embedded, menu, pendingSave]);
  useEffect(() => { if (menu) menuClose.current?.focus(); }, [menu]);
  function closeMenu() { setMenu(false); menuButton.current?.focus(); }

  function begin(text: string) {
    if (launching || text.trim().length < 2) return;
    try {
      const href = queueKitchenDraft(text, embedded);
      setLaunching(true);
      router.push(href);
    } catch (err) { setError(errorText(err)); }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim().length < 2 || busy || pending || launching) return;
    if (!id) { begin(draft); return; }
    const text = draft.trim(); setDraft(''); void send({ text, requestId: crypto.randomUUID() });
  }
  async function saveMessage(message: KitchenMessage, member = user) {
    if (!member || member.guest) { setPendingSave(message); return; }
    if (!id) return;
    setSaving(current => new Set(current).add(message.id)); setSaveNotice('');
    try {
      const item = await kitchenApi<SavedRecipe>('saved', 'POST', { conversationId: id, messageId: message.id });
      setSaved(old => [...old.filter(s => s.id !== item.id), item]); setSaveNotice('رسپی در آشپزخانهٔ تو ذخیره شد.');
    } catch (err) { setSaveNotice(errorText(err)); } finally {
      setSaving(current => new Set([...current].filter(id => id !== message.id)));
    }
  }
  async function signedIn(member: Member) {
    setUser(member);
    setPendingSave(null);
    await refreshLibrary().catch(() => {});
    if (pendingSave) void saveMessage(pendingSave, member);
  }
  const lastReply = [...(conversation?.messages ?? [])].reverse().find(m => m.reply)?.reply;
  return <div className="k-app" data-embedded={embedded || undefined}>
    {!embedded && <header className="k-header"><Link className="k-logo" href="/" aria-label="ات‌مت، خانه"><img src={logo} width={84} height={54} alt="ات‌مت" /></Link><strong className="k-header__title">همراه آشپزی</strong><Link className="k-icon-button k-header__account" href="/account" aria-label="آشپزخانهٔ من" title="آشپزخانهٔ من"><KitchenIcon name="book" /></Link><button ref={menuButton} type="button" className="k-icon-button k-mobile-menu" onClick={() => setMenu(!menu)} aria-label="سابقهٔ گفتگوها" aria-expanded={menu}><KitchenIcon name="chat" /></button></header>}
    {menu && <button className="k-backdrop" aria-label="بستن فهرست" tabIndex={-1} onClick={closeMenu} />}
    {!embedded && <aside className={`k-sidebar ${menu ? 'is-open' : ''}`} aria-label="گفتگوهای من">
      <button ref={menuClose} className="k-icon-button k-sidebar__close" aria-label="بستن سابقهٔ گفتگوها" onClick={closeMenu}><KitchenIcon name="close" /></button>
      <Link href={kitchenHref('/kitchen', embedded)} className="k-sidebar__link" onClick={() => setMenu(false)}><KitchenIcon name="plus" />گفتگوی تازه</Link>
      <nav aria-label="رسپی‌ها"><Link className="k-sidebar__link" href="/recipes"><KitchenIcon name="chef" />همهٔ رسپی‌ها</Link></nav>
      <p className="k-eyebrow">گفتگوهای اخیر</p><nav className="k-history">{history.map(item => <Link href={kitchenHref(`/kitchen/chat/${item.id}`, embedded)} key={item.id} onClick={() => setMenu(false)} aria-current={item.id === id ? 'page' : undefined}>{item.title}</Link>)}{!loading && !history.length && <p className="k-small">هنوز گفتگویی نداری.</p>}</nav>
      <div className="k-sidebar__member"><KitchenIcon name="user" /><span>{user?.guest ? 'فعلاً مهمان آشپزخانه‌ای' : user?.name ?? 'آشپزخانهٔ ات‌مت'}</span>{user?.guest && <Link href="/account">ورود / عضویت</Link>}</div>
    </aside>}
    <main id="main-content" className="k-chat" tabIndex={-1} inert={menu}>
      <div className="k-chat__scroll" ref={scrollArea}>
        {!id ? <div className="k-welcome"><h1>امروز چی بپزیم؟</h1></div> : <div className="k-thread"><h1 className="sr-only">{conversation?.title ?? 'گفتگوی تازه'}</h1>
          {loading && <p className="k-status" role="status">در حال بازکردن آشپزخانه…</p>}
          {conversation?.messages.map(message => {
            const reply = message.reply;
            const recipe = reply?.recipe;
            const requestedProduct = reply?.productFlavor ? products[reply.productFlavor] : undefined;
            const links = reply?.links.filter(link => !(recipe?.sourceSlug && link.href === `/recipes/${recipe.sourceSlug}`)
              && !(recipe?.flavor && link.href === `/flavors/${recipe.flavor}`)
              && !(requestedProduct?.image && link.href === requestedProduct.href)) ?? [];
            return <article key={message.id} className={`k-message${message.role === 'user' ? ' at-chat-bubble' : ''}`} aria-label={message.role === 'user' ? 'پیام تو' : 'پاسخ همراه آشپزی'}>
              <p className="at-chat-text" dir="auto">{message.text}</p>
              {recipe && <PersonalRecipe recipe={recipe} progressKey={`${id}:${message.id}`} initialView={reply?.recipeView ?? null}
                onSave={() => { void saveMessage(message); }} saving={saving.has(message.id)} saved={saved.some(r => r.messageId === message.id)} />}
              {requestedProduct?.image && <Link className="k-product-preview" href={requestedProduct.href}>
                <img src={requestedProduct.image} alt="" width={112} height={112} loading="lazy" /><span>{requestedProduct.name}</span>
              </Link>}
              {links.length > 0 && <nav className="k-source-links" aria-label="منابع و پیشنهادهای مرتبط">{links.map(link => <a key={link.href} href={link.href} {...(link.href.startsWith('https://') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{link.title}</a>)}</nav>}
            </article>;
          })}
          {pending && <article className="k-message at-chat-bubble" aria-label="پیام در حال ارسال"><p className="at-chat-text" dir="auto">{pending.text}</p></article>}
          {busy && <div className="k-thinking at-chat-thinking" role="status"><i />دارم فکر می‌کنم…</div>}
          {saveNotice && <p className="k-notice" role="status">{saveNotice} <Link href="/account">آشپزخانهٔ من</Link></p>}
        </div>}
        {error && <div className="k-error k-chat-error" role="alert"><p>{error}</p>{pending ? <div className="k-inline-actions"><button className="k-button" disabled={busy} onClick={() => { void send(pending); }}>تلاش دوباره</button><button className="k-button k-button--soft" disabled={busy} onClick={() => { setDraft(pending.text); setPending(null); setError(''); if (id) sessionStorage.removeItem(draftKey(id)); composer.current?.focus(); }}>ویرایش پیام</button></div> : id && !user ? <div className="k-inline-actions"><Link className="k-button" href="/account">ورود به حساب</Link><Link className="k-button k-button--soft" href={kitchenHref('/kitchen', embedded)}>گفتگوی تازه</Link></div> : <button className="k-button" onClick={() => location.reload()}>بازکردن دوباره</button>}</div>}
      </div>
      <div className="k-composer-wrap">
        {!id && <div className="at-chat-suggestions k-suggestions--start" role="group" aria-label="پیشنهاد برای شروع گفتگو">
          {starters.map(text => <button key={text} type="button" disabled={launching} onClick={() => begin(text)}>{text}</button>)}
        </div>}
        {id && !busy && !pending && !!lastReply?.suggestions.length && <div className="at-chat-suggestions k-suggestions--followup" role="group" aria-label="ادامهٔ گفتگو">
          {lastReply.suggestions.slice(0, 2).map(text => <button key={text} type="button" onClick={() => { void send({ text, requestId: crypto.randomUUID() }); }}>{text}</button>)}
        </div>}
        <form className="at-chat-composer k-composer" onSubmit={submit}>
          <label className="sr-only" htmlFor="chat-message">پیامت به همراه آشپزی</label>
          <textarea ref={composer} id="chat-message" value={draft} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
            placeholder={id ? 'سؤال یا تغییر بعدی…' : 'مثلاً تن و سیب‌زمینی دارم…'}
            rows={1} maxLength={2000} disabled={launching || (!!id && (loading || !conversation))} />
          <button type="submit" className="at-chat-send" aria-label={id ? 'ارسال پیام' : 'شروع گفتگو'}
            aria-busy={launching || busy} disabled={busy || launching || !!pending || draft.trim().length < 2 || (!!id && (loading || !conversation))}>
            <KitchenIcon name="send" />
          </button>
        </form>
      </div>
    </main>
    {pendingSave && <MemberAuthDialog label="ورود برای ذخیره در آشپزخانه" onClose={() => setPendingSave(null)} onSuccess={signedIn} />}
  </div>;
}
