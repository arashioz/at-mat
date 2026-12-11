import type { InsightMetric } from '../lib/insights';
import { faCount } from './AdminForms';

export function InsightBadges({ metrics, limitOnMobile = false }: { metrics: readonly InsightMetric[]; limitOnMobile?: boolean }) {
  const [primary, ...rest] = metrics;
  const secondary = rest.find(metric => metric.tone === 'attention') ?? rest[0];
  return <dl className="insight-badges" data-limit-mobile={limitOnMobile || undefined}>
    {metrics.map(({ key, label, suffix, tone, value }) => <div className="insight-badge" data-tone={tone} data-extra={key !== primary?.key && key !== secondary?.key || undefined} key={key}>
      <dt>{label}</dt>
      <dd>{faCount(value)}{suffix && <span> {suffix}</span>}</dd>
    </div>)}
  </dl>;
}
