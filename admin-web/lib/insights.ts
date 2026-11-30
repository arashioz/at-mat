'use client';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from './api';
import type { InsightKey, OverviewSnapshot } from '../../backend/src/insights/insights.contract';
export type { InsightKey, InsightMetric, SectionInsight, OverviewSnapshot } from '../../backend/src/insights/insights.contract';
type Entry = { at: number; data?: OverviewSnapshot; promise?: Promise<OverviewSnapshot> };
const cache = new Map<string, Entry>();
function snapshot(token: string, section?: InsightKey) {
  const key = `${token}:${section ?? 'all'}`, existing = cache.get(key);
  if (existing?.data && Date.now() - existing.at < 30000) return Promise.resolve(existing.data);
  if (existing?.promise) return existing.promise;
  const entry: Entry = { at: Date.now() };
  entry.promise = apiFetch<OverviewSnapshot>(`/admin/overview${section ? `?section=${section}` : ''}`, token).then(data => {
    if (cache.get(key) === entry) { entry.data = data; entry.at = Date.now(); entry.promise = undefined; }
    return data;
  }).catch(error => { if (cache.get(key) === entry) cache.delete(key); throw error; });
  cache.set(key, entry);
  return entry.promise;
}
export function useInsights(token: string, section?: InsightKey) {
  const [data, setData] = useState<OverviewSnapshot>(), [loading, setLoading] = useState(true), [error, setError] = useState(''), [version, setVersion] = useState(0);
  const refresh = useCallback(() => { cache.delete(`${token}:${section ?? 'all'}`); setVersion(value => value + 1); }, [token, section]);
  useEffect(() => {
    let current = true; setLoading(true); setError('');
    snapshot(token, section).then(result => { if (current) setData(result); }).catch(err => { if (current) setError(err instanceof Error ? err.message : 'دریافت وضعیت انجام نشد.'); }).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [token, section, version]);
  useEffect(() => {
    const changed = () => { cache.clear(); setVersion(value => value + 1); };
    const expired = () => cache.clear();
    window.addEventListener('atmat:data-changed', changed); window.addEventListener('atmat:session-expired', expired);
    return () => { window.removeEventListener('atmat:data-changed', changed); window.removeEventListener('atmat:session-expired', expired); };
  }, []);
  return { data, loading, error, refresh };
}
