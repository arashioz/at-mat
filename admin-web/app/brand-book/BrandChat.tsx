'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AdminIcon } from '../../components/AdminIcon';
import { apiFetch } from '../../lib/api';
import type { Answer, Source } from './brand-book-api';

const prompts = ['جوهره و شعار ات‌مت چیست؟', 'پایلوت چهار هفته‌ای چگونه اجرا می‌شود؟', 'لحن نوشتاری برند چگونه است؟', 'استاندارد قفسه و فروش چیست؟'];
type Exchange = { question: string; matches: Answer[] };

export function BrandChat({ open, token, sources, onClose, onChapter }: {
  open: boolean; token: string; sources: Source[]; onClose: () => void; onChapter: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const posting = useRef(false);
  const [question, setQuestion] = useState('');
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal(); }, [open]);
  useEffect(() => {
    if (open && feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [exchanges, open, pending]);

  async function ask(text: string) {
    const message = text.trim();
    if (!message || posting.current) return;
    posting.current = true;
    setQuestion('');
    setPending(message);
    setError('');
    try {
      const result = await apiFetch<{ matches: Answer[] }>('/brand-book/questions', token, {
        method: 'POST', body: JSON.stringify({ question: message }),
      });
      setExchanges(items => [...items, { question: message, matches: result.matches }]);
    } catch {
      setQuestion(message);
      setError('دریافت پاسخ انجام نشد. دوباره تلاش کنید.');
    } finally {
      posting.current = false;
      setPending('');
    }
  }

  function submit(event: FormEvent) { event.preventDefault(); void ask(question); }

  return (
    <dialog ref={dialog} className="admin-dialog brand-chat" aria-labelledby="brand-chat-title"
      onClose={onClose} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="brand-chat-inner">
        <header className="brand-chat-head">
          <span className="brand-chat-icon" aria-hidden="true"><AdminIcon name="chat" size={18} /></span>
          <div><h2 id="brand-chat-title">دستیار برند</h2><p>پاسخ با ارجاع به فصل‌ها و اسناد برند</p></div>
          <button type="button" className="admin-icon-button" aria-label="بستن دستیار برند"
            onClick={() => dialog.current?.close()}><AdminIcon name="close" /></button>
        </header>
        <div ref={feed} className="brand-chat-feed" role="log" aria-live="polite" aria-label="گفتگو با دستیار برند">
          {exchanges.length === 0 && !pending && (
            <div className="brand-chat-welcome">
              <h3>دربارهٔ برند چه می‌خواهی بدانی؟</h3>
              <div className="at-chat-suggestions">
                {prompts.map(prompt => <button type="button" key={prompt} onClick={() => void ask(prompt)}>{prompt}</button>)}
              </div>
            </div>
          )}
          {exchanges.map((exchange, index) => (
            <div className="brand-exchange" key={index}>
              <div className="at-chat-bubble"><p className="at-chat-text" dir="auto">{exchange.question}</p></div>
              {exchange.matches.length ? exchange.matches.map((match, matchIndex) => (
                <article className="brand-answer" key={matchIndex}>
                  <h3>{match.title}</h3>
                  <p className="at-chat-text">{match.text}</p>
                  <button type="button" className="brand-download"
                    onClick={() => { dialog.current?.close(); onChapter(match.chapterId); }}>
                    {match.chapterTitle} <AdminIcon name="arrow" size={15} />
                  </button>
                  {match.references.length > 0 && <ul>
                    {match.references.map((reference, refIndex) => (
                      <li key={refIndex}>{sources.find(source => source.id === reference.source)?.label} · {reference.location}</li>
                    ))}
                  </ul>}
                </article>
              )) : <p className="at-chat-text">بخشی با این پرسش پیدا نشد. نام موضوع یا واژه‌ای مثل «پایلوت»، «نشان» یا «قفسه» را امتحان کنید.</p>}
            </div>
          ))}
          {pending && <div className="brand-exchange">
            <div className="at-chat-bubble"><p className="at-chat-text" dir="auto">{pending}</p></div>
            <p className="at-chat-thinking" role="status"><i />در حال جست‌وجو در برندبوک…</p>
          </div>}
        </div>
        <div className="brand-chat-composer">
          {error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}
          <form className="at-chat-composer" onSubmit={submit}>
            <label className="sr-only" htmlFor="brand-chat-question">پرسش دربارهٔ برند</label>
            <textarea id="brand-chat-question" rows={1} value={question} dir="auto" maxLength={500}
              disabled={Boolean(pending)} onChange={event => setQuestion(event.target.value)} placeholder="پیامت را بنویس…"
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }} />
            <button type="submit" className="at-chat-send" aria-label="ارسال پیام" disabled={Boolean(pending) || !question.trim()}>
              <AdminIcon name="send" />
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
