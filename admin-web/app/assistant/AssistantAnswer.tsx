import Link from 'next/link';
import { AdminIcon, type IconName } from '../../components/AdminIcon';
import { faCount } from '../../components/AdminForms';
import type { AssistantResult, AssistantSource } from '../../../backend/src/admin-assistant/assistant.contract';

const sourceIcons: Partial<Record<AssistantSource['id'], IconName>> = {
  overview: 'home', products: 'products', comments: 'chat', members: 'account',
  content: 'article', outlets: 'location', customers: 'customers',
  collaboration: 'inbox', media: 'media', brand: 'book', campaigns: 'campaign',
};

export function AssistantAnswer({ result }: { result: AssistantResult }) {
  return (
    <div className="agent-answer">
      <h3>{result.title}</h3>
      <p className="at-chat-text">{result.summary}</p>
      {result.blocks.length > 0 && (
        <div className="agent-answer__blocks">
          {result.blocks.map((block, index) => (
            <details key={`${block.title}-${index}`} open={index === 0}>
              <summary>
                <span>{block.title}</span>
                <small>{faCount(block.rows.length)}</small>
                <AdminIcon name="chevron" size={16} />
              </summary>
              {block.rows.length ? (
                <dl>
                  {block.rows.map((row, rowIndex) => (
                    <div key={rowIndex}>
                      <dt>
                        {row.href ? <Link href={row.href}>{row.label}</Link> : row.label}
                        {row.isSample && <span className="admin-sample-badge">نمونه</span>}
                      </dt>
                      <dd>{row.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : <p className="agent-answer__empty">موردی در این بخش ثبت نشده است.</p>}
            </details>
          ))}
        </div>
      )}
      {(result.sources.length > 0 || result.checks.length > 0) && (
        <details className="agent-answer__evidence">
          <summary>
            <AdminIcon name="book" size={16} />
            <span>منابع و روند بررسی</span>
            <AdminIcon name="chevron" size={15} />
          </summary>
          {result.sources.length > 0 && (
            <ul className="agent-answer__sources" aria-label="منابع گزارش">
              {result.sources.map(source => (
                <li key={source.id}>
                  <Link href={source.href} title={source.description}>
                    <AdminIcon name={sourceIcons[source.id] ?? 'book'} size={15} />
                    {source.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {result.checks.length > 0 && (
            <ul className="agent-checks" aria-label="روند بررسی">
              {result.checks.map(check => (
                <li key={check.id} data-status={check.status}>
                  <AdminIcon name={check.status === 'completed' ? 'check' : 'close'} size={15} />
                  <span>{check.label}</span>
                  <small>{check.status === 'completed' ? 'انجام شد' : 'دریافت نشد'}</small>
                </li>
              ))}
            </ul>
          )}
        </details>
      )}
    </div>
  );
}
