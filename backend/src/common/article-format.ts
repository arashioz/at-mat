export type ArticlePhotoRef = { key: string; alt: string; caption?: string };
export type ArticleTableRow = { cells: string[] };
export type ArticleInsert<Photo = ArticlePhotoRef> =
  | { kind: 'heading'; afterParagraph: number; text: string }
  | { kind: 'image'; afterParagraph: number; photo: Photo | null }
  | { kind: 'table'; afterParagraph: number; caption: string; rows: ArticleTableRow[] };

export type ArticleBlock<Photo = ArticlePhotoRef> =
  | { kind: 'paragraph'; text: string }
  | ArticleInsert<Photo>;

export function articleBlocks<Photo>(section: { paragraphs: string[]; inserts?: ArticleInsert<Photo>[] }): ArticleBlock<Photo>[] {
  const groups = new Map<number, ArticleInsert<Photo>[]>();
  for (const insert of section.inserts ?? []) {
    const position = Math.min(insert.afterParagraph, section.paragraphs.length);
    const group = groups.get(position);
    if (group) group.push(insert);
    else groups.set(position, [insert]);
  }
  return [
    ...groups.get(0) ?? [],
    ...section.paragraphs.flatMap((text, index) => [{ kind: 'paragraph' as const, text }, ...groups.get(index + 1) ?? []]),
  ];
}

export function articleBlockFields<Photo>(blocks: ArticleBlock<Photo>[]) {
  const paragraphs: string[] = [];
  const inserts: ArticleInsert<Photo>[] = [];
  for (const block of blocks) {
    if (block.kind === 'paragraph') paragraphs.push(block.text);
    else inserts.push({ ...block, afterParagraph: paragraphs.length });
  }
  return { paragraphs, inserts };
}

export const ARTICLE_INSERT_LIMIT = 20;
export const ARTICLE_TABLE_ROW_LIMIT = 20;
export const ARTICLE_TABLE_COLUMN_LIMIT = 8;

type InlinePart =
  | { type: 'text'; value: string }
  | { type: 'bold'; children: InlinePart[] }
  | { type: 'link'; children: InlinePart[]; href: string }
  | { type: 'citations'; entries: { label: string; source: number }[] };

const faDigits = '۰۱۲۳۴۵۶۷۸۹';
const internalArticleHref = /^\/(?:articles|recipes|flavors)\/[a-z0-9-]+(?:#[a-z0-9-]+)?$/;

export function articleHref(href: string) {
  if (internalArticleHref.test(href)) return href;
  if (href.length > 1800 || !/^https?:\/\/[^\s<>()\\\u0000-\u001f\u007f]+$/i.test(href)) return undefined;
  try {
    const url = new URL(href);
    if (url.hostname && !url.username && !url.password) return href;
  } catch {
    return undefined;
  }
}

// The article API stores inline formatting as text. Raw HTML always remains text.
export function parseArticleText(text: string, insideLink = false): InlinePart[] {
  const tokens = /\[((?:\\.|[^\]\\\r\n])+)\]\(([^)\r\n]+)\)|\*\*((?:\\.|[^*\\\r\n]|\*(?!\*))+?)\*\*|\[([۰-۹0-9،,\s]+)\]|\\([\\*\[\]])/gu;
  const parts: InlinePart[] = [];
  let end = 0;
  for (const match of text.matchAll(tokens)) {
    const [token, label, href, bold, citation, literal] = match;
    const start = match.index ?? 0;
    if (start > end) parts.push({ type: 'text', value: text.slice(end, start) });
    end = start + token.length;
    if (literal) parts.push({ type: 'text', value: literal });
    else if (bold) parts.push({ type: 'bold', children: parseArticleText(bold, insideLink) });
    else if (href && !insideLink) parts.push({ type: 'link', href, children: parseArticleText(label, true) });
    else if (citation && !insideLink) {
      parts.push({ type: 'citations', entries: citation.split(/[،,]/).map(value => {
        const label = value.trim();
        return { label, source: Number(label.replace(/[۰-۹]/g, digit => String(faDigits.indexOf(digit)))) };
      }) });
    } else parts.push({ type: 'text', value: token });
  }
  if (end < text.length) parts.push({ type: 'text', value: text.slice(end) });
  return parts;
}

function inlineLinks(parts: InlinePart[]): string[] {
  return parts.flatMap(part => {
    if (part.type === 'link') return [part.href];
    if (part.type === 'bold') return inlineLinks(part.children);
    return [];
  });
}
export const articleLinks = (value: string) => inlineLinks(parseArticleText(value));

function plainParts(parts: InlinePart[]): string {
  return parts.map(part => {
    if (part.type === 'text') return part.value;
    if (part.type === 'citations') return '[' + part.entries.map(entry => entry.label).join('، ') + ']';
    return plainParts(part.children);
  }).join('');
}
export const plainArticleText = (value: string) => plainParts(parseArticleText(value));

export function articleWordCount(article: {
  intro: string;
  sections: { paragraphs: string[]; inserts?: ArticleInsert[] }[];
  faq: { question: string; answer: string }[];
}) {
  const text = [
    plainArticleText(article.intro),
    ...article.sections.flatMap(section => [
      ...section.paragraphs.map(plainArticleText),
      ...section.inserts?.flatMap(insert => insert.kind === 'table' ? insert.rows.flatMap(row => row.cells) : []) ?? [],
    ]),
    ...article.faq.flatMap(item => [item.question, plainArticleText(item.answer)]),
  ].join(' ');
  return text.trim().split(/\s+/u).filter(Boolean).length;
}
