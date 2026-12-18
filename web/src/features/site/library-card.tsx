import Link from 'next/link';
import './library.css';

export function LibraryCard({ href, title, excerpt, category, detail, photo }: {
  href: string;
  title: string;
  excerpt: string;
  category: string;
  detail: string;
  photo?: { url: string; width: number; height: number } | null;
}) {
  return (
    <article className="at-library-card">
      <Link href={href} className="at-library-card__link">
        <div className="at-library-card__photo" aria-hidden="true">
          {photo && <img src={photo.url} width={photo.width} height={photo.height} alt="" loading="lazy" decoding="async" />}
        </div>
        <div className="at-library-card__copy">
          <div className="at-library-card__meta"><strong>{category}</strong><span>{detail}</span></div>
          <h3>{title}</h3>
          <p>{excerpt}</p>
        </div>
      </Link>
    </article>
  );
}
