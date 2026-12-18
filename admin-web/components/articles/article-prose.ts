import { articleBlockFields, articleBlocks, type ArticleBlock, type ArticleInsert } from '../../../backend/src/common/article-format';
import type { ArticleFields, ArticlePhoto, ArticleSection } from '../../lib/articles';
import { mediaHref } from '../../lib/media';
import { readInlineArticle, writeInlineArticle } from './ArticleRichText';

export type ArticleProse = Pick<ArticleFields, 'intro' | 'sections' | 'bodyImage' | 'bodyImageAfter'>;

export function proseNode(tag: string, value = '') {
  const block = document.createElement(tag);
  if (value) block.textContent = value;
  else block.append(document.createElement('br'));
  return block;
}

function paragraph(value: string) {
  const p = document.createElement('p');
  if (value) writeInlineArticle(p, value);
  else p.append(document.createElement('br'));
  return p;
}

export function setProsePhoto(figure: HTMLElement, photo: ArticlePhoto | null) {
  figure.replaceChildren();
  delete figure.dataset.photo;
  if (!photo) {
    figure.textContent = 'تصویر انتخاب نشده';
    return;
  }
  figure.dataset.photo = JSON.stringify(photo);
  const image = document.createElement('img');
  image.src = mediaHref(photo.key);
  image.alt = photo.alt;
  image.draggable = false;
  figure.append(image);
  const caption = photo.caption ?? (figure.dataset.legacy === 'article' ? photo.alt + ' · تصویرسازی' : '');
  if (caption) figure.append(proseNode('figcaption', caption));
}

export function prosePhoto(photo: ArticlePhoto | null, legacy?: 'article' | 'section') {
  const figure = document.createElement('figure');
  figure.contentEditable = 'false';
  figure.tabIndex = 0;
  figure.setAttribute('aria-label', 'ویرایش تصویر داخل متن');
  if (legacy) figure.dataset.legacy = legacy;
  setProsePhoto(figure, photo);
  return figure;
}

export function getProsePhoto(figure: HTMLElement): ArticlePhoto | null {
  return figure.dataset.photo ? JSON.parse(figure.dataset.photo) as ArticlePhoto : null;
}

export function proseTable(rows: string[][], caption = '') {
  const wrapper = document.createElement('div');
  wrapper.className = 'article-prose-table';
  const table = document.createElement('table');
  if (caption) table.createCaption().textContent = caption;
  const header = table.createTHead().insertRow();
  for (const text of rows[0]) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    if (text) cell.textContent = text;
    else cell.append(document.createElement('br'));
    header.append(cell);
  }
  const body = table.createTBody();
  for (const row of rows.slice(1)) {
    const tr = body.insertRow();
    for (const text of row) {
      const cell = tr.insertCell();
      if (text) cell.textContent = text;
      else cell.append(document.createElement('br'));
    }
  }
  wrapper.append(table);
  return wrapper;
}

export function writeArticleProse(root: HTMLElement, value: ArticleProse) {
  root.replaceChildren(paragraph(value.intro));
  const bodyAfter = value.bodyImageAfter;
  const legacyPhoto = value.bodyImage;
  if (legacyPhoto && !bodyAfter) root.append(prosePhoto(legacyPhoto, 'article'));
  for (const section of value.sections) {
    const title = proseNode('h2', section.title);
    title.dataset.sectionId = section.id;
    root.append(title);
    for (const block of articleBlocks(section)) {
      if (block.kind === 'paragraph') root.append(paragraph(block.text));
      if (block.kind === 'heading') root.append(proseNode('h3', block.text));
      if (block.kind === 'image') root.append(prosePhoto(block.photo));
      if (block.kind === 'table') root.append(proseTable(block.rows.map(row => row.cells), block.caption));
    }
    if (legacyPhoto && bodyAfter === section.id) root.append(prosePhoto(legacyPhoto, 'article'));
    if (section.image) root.append(prosePhoto(section.image, 'section'));
  }
  if (legacyPhoto && bodyAfter && !value.sections.some(section => section.id === bodyAfter)) {
    root.append(prosePhoto(legacyPhoto, 'article'));
  }
}

export function readArticleProse(root: HTMLElement): ArticleProse {
  const intro: string[] = [];
  const sections: ArticleSection[] = [];
  const occupiedIds = new Set(Array.from(root.querySelectorAll<HTMLElement>(':scope > h2[data-section-id]'), heading => heading.dataset.sectionId));
  const seenIds = new Set<string>();
  let heading: HTMLElement | null = null;
  let section: ArticleSection | null = null;
  let blocks: ArticleBlock[] = [];
  let bodyImage: ArticlePhoto | null = null;
  let bodyImageAfter = '';

  function sectionId() {
    const stored = heading?.dataset.sectionId;
    if (stored && !seenIds.has(stored)) return stored;
    let number = sections.length + 1;
    while (occupiedIds.has('section-' + number)) number += 1;
    const generated = 'section-' + number;
    if (heading) heading.dataset.sectionId = generated;
    occupiedIds.add(generated);
    return generated;
  }

  function ensureSection() {
    if (section) return section;
    const id = sectionId();
    seenIds.add(id);
    section = { id, title: heading?.textContent?.trim() ?? '', paragraphs: [] };
    sections.push(section);
    return section;
  }

  function finishSection() {
    if (section) {
      const { paragraphs, inserts } = articleBlockFields(blocks);
      section.paragraphs = paragraphs;
      if (inserts.length) section.inserts = inserts;
    }
    section = null;
    blocks = [];
  }

  function addInline(block: ArticleInsert) {
    ensureSection();
    blocks.push(block);
  }

  function addParagraph(text: string) {
    if (!heading && !section) intro.push(text);
    else if (text) {
      ensureSection();
      blocks.push({ kind: 'paragraph', text });
    }
  }

  for (const node of root.childNodes) {
    if (node instanceof HTMLElement) {
      if (node.tagName === 'H2') {
        finishSection();
        heading = node;
        ensureSection();
      } else if (node.tagName === 'H3') {
        addInline({ kind: 'heading', afterParagraph: 0, text: node.textContent?.trim() ?? '' });
      } else if (node.tagName === 'FIGURE') {
        const photo = getProsePhoto(node);
        if (node.dataset.legacy === 'article') {
          bodyImage = photo;
          bodyImageAfter = sections.at(-1)?.id ?? '';
        } else if (node.dataset.legacy === 'section') {
          ensureSection().image = photo;
        } else {
          addInline({ kind: 'image', afterParagraph: 0, photo });
        }
      } else if (node.classList.contains('article-prose-table')) {
        const table = node.querySelector('table');
        if (table) addInline({
          kind: 'table', afterParagraph: 0, caption: table.caption?.textContent?.trim() ?? '',
          rows: Array.from(table.rows, row => ({ cells: Array.from(row.cells, cell => cell.textContent?.trim() ?? '') })),
        });
      } else {
        addParagraph(readInlineArticle(node).trim());
      }
    } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
      const paragraph = proseNode('p', node.textContent);
      addParagraph(readInlineArticle(paragraph).trim());
    }
  }
  finishSection();
  return { intro: intro.join('\n').trim(), sections, bodyImage, bodyImageAfter };
}
