'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { kitchenApi, errorText } from './api';
import type { FavoritePage, FavoriteRecipe } from './types';
export function AccountFavorites() {
  const [items, setItems] = useState<FavoriteRecipe[]>([]), [total, setTotal] = useState(0), [page, setPage] = useState(0), [busy, setBusy] = useState(true), [error, setError] = useState(''), [removing, setRemoving] = useState('');
  async function load(next = 1) {
    setBusy(true); setError('');
    try { const result = await kitchenApi<FavoritePage>(`favorites?page=${next}`); setItems(old => next === 1 ? result.items : [...old, ...result.items.filter(row => !old.some(item => item.id === row.id))]); setTotal(result.total); setPage(next); }
    catch (err) { setError(errorText(err)); } finally { setBusy(false); }
  }
  useEffect(() => { void load(); }, []);
  async function remove(item: FavoriteRecipe) {
    setRemoving(item.id); setError('');
    try { await kitchenApi(`favorites/${item.slug}`, 'DELETE'); setItems(old => old.filter(row => row.id !== item.id)); setTotal(old => old - 1); }
    catch (err) { setError(errorText(err)); } finally { setRemoving(''); }
  }
  return <section className="k-favorites" aria-labelledby="k-favorites-title"><h2 id="k-favorites-title">رسپی‌های مورد علاقه <span className="k-badge">{total.toLocaleString('fa-IR')}</span></h2>{items.length ? <ul>{items.map(item => <li key={item.id}><div>{item.available ? <Link href={`/recipes/${item.slug}`}>{item.title}</Link> : <strong>{item.title}</strong>}{!item.available && <small>این رسپی فعلاً منتشر نیست.</small>}</div><button className="k-remove" type="button" disabled={removing === item.id} onClick={() => void remove(item)}>حذف از علاقه‌مندی‌ها</button></li>)}</ul> : !busy && !error && <p className="k-small">در صفحهٔ هر رسپی، دکمهٔ «ذخیره در علاقه‌مندی‌ها» را بزن.</p>}{busy && <p role="status">در حال دریافت…</p>}{error && <p className="k-error" role="alert">{error} <button type="button" onClick={() => void load(page || 1)}>تلاش دوباره</button></p>}{items.length < total && <button className="k-button k-button--soft" disabled={busy} onClick={() => void load(page + 1)}>رسپی‌های بیشتر</button>}</section>;
}
