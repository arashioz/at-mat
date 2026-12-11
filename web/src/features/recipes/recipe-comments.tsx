'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  recipeCommentLimits as limits, type PublicRecipeComment, type RecipeCommentPage,
} from '../../../../backend/src/recipes/recipe-comments.contract';
import { CaptchaField } from '../security/captcha-field';
import { SectionEdge } from '../brine/brand-edge';
import { MemberAuthDialog } from '../kitchen/member-auth-dialog';
import { kitchenApi } from '../kitchen/api';
import type { Member, Session } from '../kitchen/types';
import './recipe-comments.css';

const date = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' });
const number = new Intl.NumberFormat('fa-IR');

function mergeComments(existing: PublicRecipeComment[], incoming: PublicRecipeComment[]) {
  const known = new Set(existing.map(comment => comment.id));
  return [...existing, ...incoming.filter(comment => !known.has(comment.id))];
}

async function getComments(endpoint: string, signal?: AbortSignal): Promise<RecipeCommentPage> {
  const response = await fetch(endpoint, { cache: 'no-store', signal: signal ?? AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Could not load recipe comments.');
  return response.json() as Promise<RecipeCommentPage>;
}

type CommentsProps = { slug: string; kind?: 'recipe' | 'article' | 'flavor' };

export function RecipeComments({ slug, kind = 'recipe' }: CommentsProps) {
  return <CommentsSection key={kind + '/' + slug} slug={slug} kind={kind} />;
}

function CommentsSection({ slug, kind }: Required<CommentsProps>) {
  const endpoint = `/api/comments?kind=${kind}&slug=${encodeURIComponent(slug)}`;
  const [comments, setComments] = useState<PublicRecipeComment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<'loading' | 'error' | 'ready'>('loading');
  const [reload, setReload] = useState(0);
  const [member, setMember] = useState<Member | null>();
  const [authOpen, setAuthOpen] = useState(false);
  const authTrigger = useRef<HTMLButtonElement>(null);
  const messageField = useRef<HTMLTextAreaElement>(null);
  const focusMessage = useRef(false);
  const [captchaRound, setCaptchaRound] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; message: string }>();
  const pending = useRef(false);
  const attempt = useRef<{ text: string; id: string } | undefined>(undefined);
  useEffect(() => {
    let revision = 0;
    async function refresh() {
      const current = ++revision;
      try {
        const session = await kitchenApi<Session>('session');
        if (current === revision) setMember(session.user);
      } catch {
        if (current === revision) setMember(null);
      }
    }
    void refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('atmat-member-changed', refresh);
    return () => {
      revision++;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('atmat-member-changed', refresh);
    };
  }, []);

  useEffect(() => {
    if (!authOpen && focusMessage.current && messageField.current) {
      focusMessage.current = false;
      messageField.current.focus({ preventScroll: true });
    }
  }, [authOpen, member]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
    getComments(endpoint, signal).then(page => {
      if (controller.signal.aborted) return;
      setComments(page.items);
      setCursor(page.nextCursor);
      setLoadState('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setLoadState('error');
    });
    return () => controller.abort();
  }, [endpoint, reload]);

  async function loadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const page = await getComments(`${endpoint}&before=${encodeURIComponent(cursor)}`);
      setComments(current => mergeComments(current, page.items));
      setCursor(page.nextCursor);
    } catch {
      setMoreError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!member || member.guest || pending.current) return;
    setFeedback(undefined);
    const data = new FormData(event.currentTarget);
    const message = draft.trim();
    if (message.length < limits.messageMin) {
      setFeedback({ kind: 'error', message: 'برای دیدگاهت دست‌کم ۵ نویسه بنویس.' });
      return;
    }

    pending.current = true;
    setSending(true);
    try {
      const text = JSON.stringify([member.id, message]);
      if (attempt.current?.text !== text) attempt.current = { text, id: crypto.randomUUID() };
      const captchaToken = String(data.get('captchaToken') ?? '');
      const captchaAnswer = String(data.get('captchaAnswer') ?? '').trim();
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, requestId: attempt.current.id, captchaToken, captchaAnswer }),
        signal: AbortSignal.timeout(10000),
      });
      const result = await response.json();
      if (response.status === 401) {
        setMember(null);
        throw new Error('برای فرستادن دیدگاهت دوباره وارد شو. متنت همین‌جا می‌ماند.');
      }
      if (!response.ok) throw new Error(typeof result.message === 'string' ? result.message : 'ثبت دیدگاه انجام نشد. دوباره بررسی کن.');
      setDraft('');
      setFeedback({ kind: 'success', message: 'دیدگاهت دریافت شد و پس از تأیید تیم ات‌مت نمایش داده می‌شود.' });
      attempt.current = undefined;
    } catch (error) {
      setFeedback({ kind: 'error', message: error instanceof Error ? error.message : 'ثبت دیدگاه انجام نشد. متن را نگه داشتیم، دوباره تلاش کن.' });
    } finally {
      pending.current = false;
      setSending(false);
      setCaptchaRound(value => value + 1);
    }
  }

  return (
    <section className="r-comments" id={kind === 'recipe' ? 'recipe-comments' : 'comments'} aria-labelledby="recipe-comments-title">
      <SectionEdge id={`${kind}-comments-edge`} />
      <div className="r-comments__inner">
        <header className="r-comments__head">
          <h2 id="recipe-comments-title">دیدگاه‌ها</h2>
          {member !== undefined && (!member || member.guest) &&
            <button type="button" ref={authTrigger} className="r-comments__action" onClick={() => setAuthOpen(true)}>
              ورود یا عضویت برای ثبت دیدگاه
            </button>}
        </header>
        {member && !member.guest && (
          <form className="r-comments__form" method="post" onSubmit={submit} aria-busy={sending}>
            <label className="r-comments__field">
              <span><bdi>{member.name}</bdi> عزیز، نظرت رو بنویس.</span>
              <textarea ref={messageField} className="at-control" name="message" dir="auto" rows={2} required
                disabled={sending} minLength={limits.messageMin} maxLength={limits.messageMax}
                value={draft} onChange={event => setDraft(event.target.value)} />
            </label>
            {draft.trim().length >= limits.messageMin && <CaptchaField key={captchaRound} disabled={sending} />}
            <div className="r-comments__form-actions">
              <button className="r-comments__action" type="submit" disabled={sending || draft.trim().length < limits.messageMin}>
                {sending ? 'در حال ثبت…' : 'ثبت دیدگاه'}
              </button>
              {draft && <span className="r-comments__limit">{number.format(draft.length)} از {number.format(limits.messageMax)}</span>}
            </div>
          </form>
        )}
        {feedback && <p className="r-comments__feedback" data-kind={feedback.kind}
          role={feedback.kind === 'error' ? 'alert' : 'status'}>{feedback.message}</p>}
        {authOpen && <MemberAuthDialog label="ورود یا عضویت برای ثبت دیدگاه"
          onClose={() => { setAuthOpen(false); authTrigger.current?.focus({ preventScroll: true }); }}
          onSuccess={user => { focusMessage.current = true; setMember(user); }} />}
        <div className="r-comments__thread" aria-busy={loadState === 'loading' || loadingMore}>
          {comments.length > 0 && (
            <ol className="r-comments__list">
              {comments.map(comment => (
                <li className="r-comments__item" key={comment.id}>
                  <div className="r-comments__byline">
                    <span className="r-comments__avatar" aria-hidden="true">{Array.from(comment.name)[0]}</span>
                    <strong dir="auto">{comment.name}</strong>
                    <time dateTime={comment.createdAt}>{date.format(new Date(comment.createdAt))}</time>
                  </div>
                  <p dir="auto">{comment.message}</p>
                </li>
              ))}
            </ol>
          )}
          {loadState === 'loading' && <p className="r-comments__note" role="status">در حال دریافت دیدگاه‌ها…</p>}
          {loadState === 'ready' && !comments.length && (
            <p className="r-comments__note">هنوز دیدگاهی منتشر نشده.</p>
          )}
          {loadState === 'error' && (
            <div className="r-comments__note">
              <p role="status">دیدگاه‌ها فعلاً بارگذاری نشدن.</p>
              <button type="button" className="r-comments__more" onClick={() => {
                setLoadState('loading');
                setReload(value => value + 1);
              }}>تلاش دوباره</button>
            </div>
          )}
          {cursor && (
            <button type="button" className="r-comments__more" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'در حال دریافت…' : 'دیدگاه‌های بیشتر'}
            </button>
          )}
          {moreError && <p className="r-comments__feedback" data-kind="error" role="alert">دیدگاه‌های بیشتر بارگذاری نشدن.</p>}
        </div>
      </div>
    </section>
  );
}
