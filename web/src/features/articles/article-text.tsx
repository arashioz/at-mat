import { articleHref } from '../../../../backend/src/common/article-format';
import { parseArticleText } from './parse-article-text';
import type { Article } from './types';

export function ArticleText({ text, sources, previewOrigin }: {
  text: string; sources: Article['sources']; previewOrigin?: string;
}) {
  function render(parts: ReturnType<typeof parseArticleText>) {
    return parts.map((part, index) => {
      if (part.type === 'text') return part.value;
      if (part.type === 'bold') return <strong key={index}>{render(part.children)}</strong>;
      if (part.type === 'link') {
        const href = articleHref(part.href);
        if (!href) return <span key={index}>{render(part.children)}</span>;
        const destination = previewOrigin && href.startsWith('/') ? previewOrigin + href : href;
        const external = /^https?:\/\//i.test(destination);
        return <a key={index} href={destination} target={external ? '_blank' : undefined}
          rel={external ? 'noopener noreferrer' : undefined}>{render(part.children)}</a>;
      }
      return (
        <sup className="a-citation" key={index}>
          {part.entries.map(({ label, source }, entryIndex) => {
            const entry = sources[source - 1];
            if (previewOrigin) return <a key={entryIndex} href={'#source-' + source} aria-label={'منبع ' + label}>[{label}]</a>;
            if (!entry?.url) return <span key={entryIndex}>[{label}]</span>;
            const external = /^https?:\/\//i.test(entry.url);
            return <a key={entryIndex} href={entry.url} aria-label={entry.title}
              target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>[{label}]</a>;
          })}
        </sup>
      );
    });
  }
  return <>{render(parseArticleText(text))}</>;
}
