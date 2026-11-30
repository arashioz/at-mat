'use client';
import { faCount } from './AdminForms';
import { useAdminWorkspace } from './AppShell';
import { useInsights, type InsightKey } from '../lib/insights';
import { AdminIcon } from './AdminIcon';
export const SECTION_PATHS: Record<string, InsightKey> = Object.fromEntries(['articles', 'recipes', 'comments', 'site-users', 'products', 'sales-outlets', 'customers', 'collaboration', 'library'].map(key => [`/${key}`, key as InsightKey]));
export function SectionSummary({ section }: { section: InsightKey }) {
  const { token } = useAdminWorkspace(), result = useInsights(token, section);
  const data = result.data?.sections.find(item => item.key === section);
  if (result.error || result.data?.unavailable.includes(section)) return <aside className="section-summary section-summary--error" role="status">خلاصهٔ وضعیت دریافت نشد.<button type="button" onClick={result.refresh}>تلاش دوباره</button></aside>;
  if (!data && !result.loading) return null;
  return <section className={`section-summary${!data?.samples && !data?.hint ? ' section-summary--compact' : ''}`} aria-label="خلاصهٔ وضعیت بخش" aria-busy={result.loading}>
    <div className="section-summary__metrics">{data ? data.metrics.map(item => <div key={item.key} data-tone={item.tone}><span>{item.label}</span><strong>{faCount(item.value)}{item.suffix && <small>{item.suffix}</small>}</strong></div>) : [0, 1, 2, 3].map(index => <div className="section-summary__skeleton" key={index} aria-hidden="true"><span /><strong /></div>)}</div>
    <div className="section-summary__meta"><p>{data?.samples ? <><span className="admin-sample-badge">نمونه</span> {faCount(data.samples)} رکورد نمونه در این بخش وجود دارد. </> : null}{data?.hint}</p><button type="button" className="summary-refresh" onClick={result.refresh} disabled={result.loading} aria-label="تازه‌کردن خلاصهٔ وضعیت" title="تازه‌کردن وضعیت"><AdminIcon name="refresh" size={15} /></button></div>
  </section>;
}
