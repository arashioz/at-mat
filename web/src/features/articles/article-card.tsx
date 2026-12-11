import Link from 'next/link';
import type { ArticleCardData } from './types';

export function ArticleCard({ article, compact = false }: { article: ArticleCardData; compact?: boolean }) {
  const href = `/articles/${article.slug}`;
  const image = article.cover && <img src={article.cover.url} alt="" width={article.cover.width} height={article.cover.height} loading="lazy" />;
  const meta = <div className="a-card__meta"><span>{article.category}</span><span>{article.readingMinutes.toLocaleString('fa-IR')} دقیقه مطالعه</span></div>;

  if (compact) return (
    <article className="a-card a-card--compact">
      <Link className="a-card__row" href={href}>
        {image && <span className="a-card__image">{image}</span>}
        <div className="a-card__copy">
          {meta}
          <h3>{article.title}</h3>
        </div>
      </Link>
    </article>
  );

  return (
    <article className="a-card">
      <Link className="a-card__image" href={href} tabIndex={-1} aria-hidden="true">{image}</Link>
      <div className="a-card__copy">
        {meta}
        <h3><Link href={href}>{article.title}</Link></h3>
        <p>{article.excerpt}</p>
      </div>
    </article>
  );
}
