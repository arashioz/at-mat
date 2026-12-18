'use client';
import { useEffect, useRef, useState } from 'react';
import { MemberAuthDialog } from '../kitchen/member-auth-dialog';
import { kitchenApi, errorText } from '../kitchen/api';
import { KitchenIcon } from '../kitchen/kitchen-icons';
import type { Session } from '../kitchen/types';
import './recipe-favorite.css';

export function RecipeFavorite({ slug }: { slug: string }) {
  const [saved, setSaved] = useState(false), [busy, setBusy] = useState(true), [error, setError] = useState(''), [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let current = true;
    kitchenApi<Session>('session').then(async session => {
      if (!current) return;
      if (session.user && !session.user.guest) { const state = await kitchenApi<{ saved: boolean }>(`favorites/${slug}`); if (current) setSaved(state.saved); }
    }).catch(err => { if (current) setError(errorText(err)); }).finally(() => { if (current) setBusy(false); });
    return () => { current = false; };
  }, [slug]);
  async function save(next: boolean) {
    setBusy(true); setError('');
    try { const result = await kitchenApi<{ saved: boolean }>(`favorites/${slug}`, next ? 'PUT' : 'DELETE'); setSaved(result.saved); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }
  async function toggle() {
    setBusy(true); setError('');
    try {
      const session = await kitchenApi<Session>('session');
      if (!session.user || session.user.guest) setOpen(true);
      else { const state = await kitchenApi<{ saved: boolean }>(`favorites/${slug}`); await save(!state.saved); }
    } catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }
  return <div className="r-favorite"><button ref={trigger} type="button" className="r-favorite__button"
    aria-label="ذخیره در علاقه‌مندی‌ها" aria-pressed={saved} aria-busy={busy}
    title={saved ? 'حذف از علاقه‌مندی‌ها' : 'ذخیره در علاقه‌مندی‌ها'} disabled={busy} onClick={() => void toggle()}><KitchenIcon name="bookmark" /></button>{error && <p role="alert">{error}</p>}
    {open && <MemberAuthDialog label="ورود برای ذخیرهٔ رسپی"
      onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); }}
      onSuccess={() => { void save(true); }} />}
  </div>;
}
