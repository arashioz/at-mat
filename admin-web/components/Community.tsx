'use client';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { faCount } from './AdminForms';
import type { KitchenRecipe } from '../lib/community';
export function useCommunityData<T>(path: string | null, token: string) {
  const [data, setData] = useState<T>(), [loading, setLoading] = useState(true), [error, setError] = useState(''), [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(undefined); setError(''); setLoading(!!path);
    if (path) apiFetch<T>(path, token, { signal: controller.signal }).then(result => { if (!controller.signal.aborted) setData(result); }).catch(err => { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'دریافت اطلاعات انجام نشد.'); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [path, token, version]);
  return { data, loading, error, refresh: () => setVersion(value => value + 1) };
}
export function CommunityPager({ page, total, pageSize, onPage, disabled }: { page: number; total: number; pageSize: number; onPage: (page: number) => void; disabled?: boolean }) {
  return total > pageSize ? <nav className="community-pager" aria-label="صفحه‌بندی"><button className="admin-button admin-button--secondary" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>قبلی</button><span>{faCount(page)} از {faCount(Math.ceil(total / pageSize))}</span><button className="admin-button admin-button--secondary" disabled={disabled || page * pageSize >= total} onClick={() => onPage(page + 1)}>بعدی</button></nav> : null;
}
export function AdminPersonalRecipe({ recipe }: { recipe: KitchenRecipe }) {
  return <details className="community-personal-recipe">
    <summary>{recipe.title}<small>{faCount(recipe.servings)} نفر{recipe.duration && ` · ${recipe.duration}`}</small></summary>
    <div><h4>مواد لازم</h4><ul>{recipe.ingredients.map((item, i) => <li key={i}>{item}</li>)}</ul>
      {recipe.preparation && <><h4>آماده‌سازی</h4><p>{recipe.preparation}</p></>}
      <h4>طرز تهیه</h4><ol>{recipe.steps.map((step, i) => <li key={i}><strong>{step.title}</strong><p>{step.text}</p></li>)}</ol>
      {recipe.tip && <p>{recipe.tip}</p>}
    </div>
  </details>;
}
