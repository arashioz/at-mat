'use client';
import { useEffect, useRef, useState } from 'react';
import { AuthForm } from '../kitchen/auth-form';
import { kitchenApi, errorText } from '../kitchen/api';
import { KitchenIcon } from '../kitchen/kitchen-icons';
import type { Member, Session } from '../kitchen/types';
import '../kitchen/kitchen.css';
import './recipe-favorite.css';

export function RecipeFavorite({ slug }: { slug: string }) {
  const [member, setMember] = useState<Member | null>(null), [saved, setSaved] = useState(false), [busy, setBusy] = useState(true), [error, setError] = useState(''), [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null), trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let current = true;
    kitchenApi<Session>('session').then(async session => {
      if (!current) return; setMember(session.user);
      if (session.user && !session.user.guest) { const state = await kitchenApi<{ saved: boolean }>(`favorites/${slug}`); if (current) setSaved(state.saved); }
    }).catch(err => { if (current) setError(errorText(err)); }).finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, [slug]);
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const root = document.documentElement, previous = root.style.overflow; root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, [open]);
  async function save(next: boolean) {
    setBusy(true); setError('');
    try { const result = await kitchenApi<{ saved: boolean }>(`favorites/${slug}`, next ? 'PUT' : 'DELETE'); setSaved(result.saved); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }
  async function toggle() {
    setBusy(true); setError('');
    try {
      const session = await kitchenApi<Session>('session'); setMember(session.user);
      if (!session.user || session.user.guest) setOpen(true);
      else { const state = await kitchenApi<{ saved: boolean }>(`favorites/${slug}`); await save(!state.saved); }
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }
  return <div className="r-favorite"><button ref={trigger} type="button" className="r-favorite__button" aria-pressed={saved} disabled={busy} onClick={() => void toggle()}><KitchenIcon name="book" />{busy ? 'چند لحظه…' : saved ? 'در علاقه‌مندی‌های تو' : 'ذخیره در علاقه‌مندی‌ها'}</button>{error && <p role="alert">{error}</p>}
    {open && <dialog ref={dialog} className="r-favorite__dialog" aria-label="ورود برای ذخیرهٔ رسپی" onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); }} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}><button className="k-icon-button r-favorite__close" aria-label="بستن ورود" type="button" onClick={() => dialog.current?.close()}><KitchenIcon name="close" /></button><AuthForm onSuccess={user => { setMember(user); dialog.current?.close(); void save(true); }} /></dialog>}
  </div>;
}
