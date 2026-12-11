import type { ReactNode } from 'react';
import { articleBlocks, type ArticleInsert } from '../../../../backend/src/common/article-format';
import { ArticleText } from './article-text';
import type { Article } from './types';

export function ArticleBlocks<Photo>({ section, sources, previewOrigin, image }: {
  section: { paragraphs: string[]; inserts?: ArticleInsert<Photo>[] };
  sources: Article['sources'];
  previewOrigin?: string;
  image: (photo: Photo, index: number) => ReactNode;
}) {
  return <>{articleBlocks(section).map((block, index) => {
    switch (block.kind) {
      case 'paragraph':
        return block.text && <p key={index}><ArticleText text={block.text} sources={sources} previewOrigin={previewOrigin} /></p>;
      case 'heading':
        return block.text && <h3 key={index}>{block.text}</h3>;
      case 'image':
        return block.photo && image(block.photo, index);
      case 'table':
        return (
          <div className="a-table-scroll" key={index} tabIndex={0} role="region" aria-label={block.caption || 'جدول مقاله'}>
            <table>
              {block.caption && <caption>{block.caption}</caption>}
              <thead><tr>{block.rows[0].cells.map((cell, index) => <th scope="col" key={index}>{cell}</th>)}</tr></thead>
              <tbody>{block.rows.slice(1).map((row, index) => (
                <tr key={index}>{row.cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
        );
    }
  })}</>;
}
