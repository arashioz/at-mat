'use client';
import { useEffect, useRef, useState } from 'react';
import { faCount } from './AdminForms';
import { useAdminWorkspace } from './AdminSession';
import { useInsights, type InsightKey } from '../lib/insights';
import { AdminIcon } from './AdminIcon';
import { InsightBadges } from './InsightBadges';
export const SECTION_PATHS: Record<string, InsightKey> = Object.fromEntries(['articles', 'recipes', 'comments', 'site-users', 'products', 'sales-outlets', 'customers', 'collaboration', 'library'].map(key => [`/${key}`, key as InsightKey]));
export function SectionSummary({ section }: { section: InsightKey }) {
  const { token } = useAdminWorkspace();
  const { data, error, loading, refresh } = useInsights(token, section);
  const insight = data?.sections.find(item => item.key === section);
  const unavailable = Boolean(error || data?.unavailable.includes(section));
  const total = unavailable ? undefined : insight?.metrics.find(metric => metric.key === 'total');
  const [open, setOpen] = useState(false);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      const details = disclosure.current;
      if (details && event.target instanceof Node && !details.contains(event.target)) details.open = false;
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);
  return <details ref={disclosure} className="section-summary-toggle" onToggle={event => setOpen(event.currentTarget.open)} onKeyDown={event => {
    if (event.key !== 'Escape' || !event.currentTarget.open) return;
    event.preventDefault();
    event.currentTarget.open = false;
    summary.current?.focus();
  }}>
    <summary ref={summary}>
      <AdminIcon name="chart" size={15} />
      <span className={total ? 'sr-only' : undefined}>آمار بخش</span>
      {total && <span className="section-summary-toggle__badge"><b>{faCount(total.value)}</b> {total.label}</span>}
      <AdminIcon name="chevron" size={13} />
    </summary>
    {open && <section className="section-summary" aria-label="خلاصهٔ وضعیت بخش" aria-busy={loading}>
      {unavailable ? <div className="section-summary__feedback">
        <p role="status">آمار بخش دریافت نشد.</p>
        <button className="admin-button admin-button--secondary" type="button" onClick={refresh}>تلاش دوباره</button>
      </div> : insight ? <>
        <InsightBadges metrics={insight.metrics} />
        {Boolean(insight.samples || insight.hint) && <p className="section-summary__meta">
          {insight.samples > 0 && <span className="admin-sample-badge">{faCount(insight.samples)} رکورد نمونه</span>}
          {insight.hint && <span>{insight.hint}</span>}
        </p>}
      </> : <p className="section-summary__feedback" role="status">{loading ? 'در حال دریافت آمار…' : 'آماری برای این بخش در دسترس نیست.'}</p>}
    </section>}
  </details>;
}
