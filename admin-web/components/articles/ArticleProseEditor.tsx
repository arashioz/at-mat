import { useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { articleHref, ARTICLE_TABLE_COLUMN_LIMIT, ARTICLE_TABLE_ROW_LIMIT } from '../../../backend/src/common/article-format';
import { AdminIcon } from '../AdminIcon';
import type { ArticlePhoto } from '../../lib/articles';
import { MediaSlot, type UploadImage } from './ArticleFields';
import { getProsePhoto, proseNode, prosePhoto, proseTable, readArticleProse, setProsePhoto, writeArticleProse, type ArticleProse } from './article-prose';

const keepSelection = (event: MouseEvent) => event.preventDefault();

function blockAt(root: HTMLElement, node: Node | null) {
  let block = node;
  while (block && block !== root && block.parentNode !== root) block = block.parentNode;
  return block instanceof HTMLElement && block !== root ? block : null;
}

export function ArticleProseEditor({ value, onChange, upload, disabled }: {
  value: ArticleProse;
  onChange: (value: ArticleProse) => void;
  upload: UploadImage;
  disabled: boolean;
}) {
  const titleId = useId();
  const tipId = useId();
  const root = useRef<HTMLDivElement>(null);
  const rendered = useRef('');
  const selection = useRef<Range | null>(null);
  const [bold, setBold] = useState(false);
  const [plainSelection, setPlainSelection] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [widget, setWidget] = useState<HTMLElement | null>(null);
  const [editingImage, setEditingImage] = useState(false);
  const [currentPhoto, setCurrentPhoto] = useState<ArticlePhoto | null>(null);
  const linkField = useRef<HTMLInputElement>(null);
  const imageDialog = useRef<HTMLDialogElement>(null);

  // The editing surface owns its DOM while typing so input, caret and native undo remain intact.
  const signature = JSON.stringify(value);
  useLayoutEffect(() => {
    if (!root.current || rendered.current === signature) return;
    writeArticleProse(root.current, value);
    rendered.current = signature;
    selection.current = null;
    setWidget(null);
    setEditingImage(false);
  }, [value, signature]);

  const linkOpen = link !== null;
  useLayoutEffect(() => { if (linkOpen) linkField.current?.focus(); }, [linkOpen]);
  useLayoutEffect(() => {
    if (editingImage && !imageDialog.current?.open) imageDialog.current?.showModal();
  }, [editingImage]);

  function publish() {
    if (!root.current) return;
    const next = readArticleProse(root.current);
    const serialized = JSON.stringify(next);
    if (rendered.current !== serialized) {
      rendered.current = serialized;
      onChange(next);
    }
    if (widget && !root.current.contains(widget)) {
      setWidget(null);
      setEditingImage(false);
    }
  }

  function capture() {
    const current = window.getSelection();
    if (!current?.rangeCount || !root.current) return;
    const range = current.getRangeAt(0);
    if (!root.current.contains(range.commonAncestorContainer)) return;
    selection.current = range.cloneRange();
    setBold(document.queryCommandState('bold'));
    const block = blockAt(root.current, range.startContainer);
    setPlainSelection(!!block?.matches('h2, h3, .article-prose-table, figure'));
    const active = block?.matches('.article-prose-table, figure') ? block : null;
    if (!editingImage && active !== widget) {
      setWidget(active);
      setEditingImage(false);
    }
  }

  function focusAt(target: Node, atEnd = false) {
    if (!root.current) return;
    const range = document.createRange();
    range.selectNodeContents(target);
    range.collapse(!atEnd);
    root.current.focus({ preventScroll: true });
    const native = window.getSelection();
    native?.removeAllRanges();
    native?.addRange(range);
    selection.current = range;
  }

  function restore() {
    const editor = root.current;
    if (!editor) return;
    const saved = selection.current;
    if (!saved || !editor.contains(saved.commonAncestorContainer)) {
      focusAt(editor, true);
      return;
    }
    editor.focus({ preventScroll: true });
    const native = window.getSelection();
    native?.removeAllRanges();
    native?.addRange(saved);
  }

  function command(name: 'bold' | 'createLink' | 'unlink', url?: string) {
    restore();
    document.execCommand(name, false, url);
    publish();
    capture();
  }

  function openLink() {
    const selected = selection.current;
    if (selected) {
      const start = selected.startContainer;
      const anchor = (start instanceof Element ? start : start.parentElement)?.closest('a');
      if (anchor?.contains(selected.endContainer)) selected.selectNodeContents(anchor);
      if (!selected.collapsed) {
        setError('');
        setLink(anchor?.getAttribute('href') ?? '');
        return;
      }
    }
    setError('ابتدا متن پیوند را انتخاب کنید.');
  }

  function saveLink() {
    const href = articleHref(link?.trim() ?? '');
    if (!href) {
      setError('نشانی کامل http یا https یا مسیر مقاله، رسپی یا محصول همین سایت را وارد کنید.');
      return;
    }
    command('createLink', href);
    setLink(null);
    setError('');
  }

  function insert(block: HTMLElement, startsSection = false) {
    const editor = root.current;
    if (!editor) return;
    let previous = blockAt(editor, selection.current?.endContainer ?? null) ?? editor.lastElementChild;
    const followsHeading = previous && Array.from(editor.children).slice(0, Array.from(editor.children).indexOf(previous) + 1)
      .some(element => element.tagName === 'H2');
    if (!startsSection && !followsHeading) {
      const heading = proseNode('h2');
      editor.insertBefore(heading, previous ? previous.nextSibling : editor.firstChild);
      previous = heading;
    }
    editor.insertBefore(block, previous?.nextSibling ?? null);
    if (!block.nextSibling && block.matches('figure, .article-prose-table')) editor.append(proseNode('p'));
    publish();
    block.scrollIntoView({ block: 'nearest' });
  }

  function addHeading(level: 'h2' | 'h3') {
    const node = proseNode(level);
    insert(node, level === 'h2');
    focusAt(node);
    capture();
  }

  function addTable() {
    const node = proseTable([['', ''], ['', '']]);
    insert(node);
    focusAt(node.querySelector('th') ?? node);
    capture();
  }

  function addImage() {
    const figure = prosePhoto(null);
    insert(figure);
    setWidget(figure);
    setCurrentPhoto(null);
    setEditingImage(true);
  }

  function chooseFigure(figure: HTMLElement) {
    setWidget(figure);
    setCurrentPhoto(getProsePhoto(figure));
    setEditingImage(true);
  }

  function updateImage(photo: ArticlePhoto | null) {
    if (!widget || !root.current?.contains(widget)) return;
    if (photo) setProsePhoto(widget, photo);
    else {
      widget.remove();
      setWidget(null);
      setEditingImage(false);
    }
    setCurrentPhoto(photo);
    publish();
  }

  function moveWidget(offset: -1 | 1) {
    if (!widget || widget.parentElement !== root.current) return;
    const neighbor = offset < 0 ? widget.previousElementSibling : widget.nextElementSibling;
    if (!neighbor || !root.current) return;
    if (widget.tagName === 'FIGURE') delete widget.dataset.legacy;
    root.current.insertBefore(widget, offset < 0 ? neighbor : neighbor.nextSibling);
    publish();
    widget.scrollIntoView({ block: 'nearest' });
  }

  const table = widget?.querySelector('table');
  const figure = widget?.tagName === 'FIGURE' ? widget : null;

  function resizeTable(axis: 'row' | 'column', remove = false) {
    if (!table) return;
    const node = selection.current?.startContainer;
    const cell = (node instanceof Element ? node : node?.parentElement)?.closest<HTMLTableCellElement>('td, th');
    if (axis === 'row') {
      if (remove) {
        const row = cell?.parentElement as HTMLTableRowElement | undefined;
        table.deleteRow(row?.rowIndex && table.contains(row) ? row.rowIndex : table.rows.length - 1);
      } else {
        const row = table.tBodies[0].insertRow();
        for (let index = 0; index < table.rows[0].cells.length; index += 1) row.insertCell().append(document.createElement('br'));
      }
    } else {
      const column = cell && table.contains(cell) ? cell.cellIndex : table.rows[0].cells.length - 1;
      for (const row of table.rows) {
        if (remove) row.deleteCell(column);
        else if (row.rowIndex === 0) {
          const header = document.createElement('th');
          header.scope = 'col';
          header.append(document.createElement('br'));
          row.append(header);
        } else row.insertCell().append(document.createElement('br'));
      }
    }
    publish();
  }

  return (
    <div className="article-prose">
      <h3 id={titleId}>بدنهٔ مقاله</h3>
      <div className="article-prose-chrome">
        <div className="article-prose-tools" role="group" aria-label="نوار ابزار بدنهٔ مقاله">
          <button type="button" className="article-tool" disabled={plainSelection} aria-pressed={bold} onMouseDown={keepSelection} onClick={() => command('bold')}>بولد</button>
          <button type="button" className="article-tool" onMouseDown={keepSelection} onClick={() => addHeading('h2')}>
            <AdminIcon name="heading" size={16} /> تیتر
          </button>
          <button type="button" className="article-tool" onMouseDown={keepSelection} onClick={() => addHeading('h3')}>زیرتیتر</button>
          <button type="button" className="article-tool" disabled={plainSelection} aria-expanded={linkOpen} onMouseDown={keepSelection} onClick={openLink}>لینک</button>
          <button type="button" className="article-tool" onMouseDown={keepSelection} onClick={addImage}><AdminIcon name="media" size={17} /> تصویر</button>
          <button type="button" className="article-tool" onMouseDown={keepSelection} onClick={addTable}><AdminIcon name="table" size={17} /> جدول</button>
        </div>
        {widget && (
          <div className="article-prose-widget-tools" role="group" aria-label={table ? 'ابزار جدول' : 'ابزار تصویر'}>
            <button type="button" className="article-tool" disabled={!widget.previousElementSibling} onClick={() => moveWidget(-1)}>↑ بالاتر</button>
            <button type="button" className="article-tool" disabled={!widget.nextElementSibling} onClick={() => moveWidget(1)}>↓ پایین‌تر</button>
            {table && <>
              <button type="button" className="article-tool" disabled={table.rows.length >= ARTICLE_TABLE_ROW_LIMIT} onClick={() => resizeTable('row')}>+ ردیف</button>
              <button type="button" className="article-tool" disabled={table.rows.length <= 2} onClick={() => resizeTable('row', true)}>− ردیف</button>
              <button type="button" className="article-tool" disabled={table.rows[0].cells.length >= ARTICLE_TABLE_COLUMN_LIMIT} onClick={() => resizeTable('column')}>+ ستون</button>
              <button type="button" className="article-tool" disabled={table.rows[0].cells.length <= 1} onClick={() => resizeTable('column', true)}>− ستون</button>
              <button type="button" className="article-tool" onClick={() => {
                const caption = table.createCaption();
                if (!caption.hasChildNodes()) caption.append(document.createElement('br'));
                focusAt(caption);
              }}>عنوان جدول</button>
            </>}
            {figure && !editingImage && <button type="button" className="article-tool" onClick={() => chooseFigure(figure)}>ویرایش تصویر</button>}
            <button type="button" className="article-tool article-tool--remove" onClick={() => {
              widget.remove();
              setWidget(null);
              setEditingImage(false);
              publish();
            }}>حذف {table ? 'جدول' : 'تصویر'}</button>
          </div>
        )}
        {linkOpen && <div className="article-link-editor">
          <input ref={linkField} className="admin-input" dir="ltr" aria-label="نشانی لینک" placeholder="https://"
            value={link} onChange={event => setLink(event.target.value)} onKeyDown={event => {
              if (event.key === 'Enter') { event.preventDefault(); saveLink(); }
              if (event.key === 'Escape') { setLink(null); setError(''); restore(); }
            }} />
          <button type="button" className="article-tool" onClick={saveLink}>ثبت لینک</button>
          <button type="button" className="article-tool" onClick={() => { command('unlink'); setLink(null); setError(''); }}>برداشتن لینک</button>
          <button type="button" className="article-tool" onClick={() => { setLink(null); setError(''); restore(); }}>بستن</button>
        </div>}
        {error && <p className="article-link-error" role="alert">{error}</p>}
      </div>
      <div ref={root} className="article-prose-content" contentEditable={!disabled} role="textbox"
        aria-labelledby={titleId} aria-describedby={tipId} aria-multiline="true" aria-readonly={disabled}
        suppressContentEditableWarning onInput={event => { if (!(event.nativeEvent as InputEvent).isComposing) publish(); }}
        onCompositionEnd={publish} onFocus={capture} onMouseUp={capture} onTouchEnd={capture} onKeyUp={capture}
        onClick={event => {
          if (!(event.target instanceof Element)) return;
          if (event.target.closest('a')) event.preventDefault();
          const figure = event.target.closest('figure');
          if (figure && root.current?.contains(figure)) chooseFigure(figure);
        }}
        onPaste={event => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')); }}
        onDrop={event => event.preventDefault()} onKeyDown={event => {
          const focusedFigure = event.target instanceof HTMLElement ? event.target.closest('figure') : null;
          if (event.key === 'Enter' && focusedFigure) {
            event.preventDefault();
            chooseFigure(focusedFigure);
          }
          if (event.ctrlKey || event.metaKey) {
            const key = event.key.toLowerCase();
            if (plainSelection && key === 'b') event.preventDefault();
            if (key === 'k') {
              event.preventDefault();
              if (!plainSelection) {
                capture();
                openLink();
              }
            }
          }
        }} />
      <p className="article-field-hint" id={tipId}>برای شروع هر بخش «تیتر» را بزنید. برای نوشتن در جدول، روی سلول کلیک کنید.</p>
      {figure && editingImage && <dialog className="admin-dialog article-prose-image-tools" ref={imageDialog}
        aria-label="تنظیمات تصویر داخل متن" onClose={event => { if (event.target === event.currentTarget) setEditingImage(false); }}
        onCancel={event => { if (disabled && event.target === event.currentTarget) event.preventDefault(); }}>
        <fieldset disabled={disabled}>
          <MediaSlot title="تصویر داخل متن" photo={currentPhoto} onChange={updateImage}
            onUpload={file => upload(file, 'inline', updateImage)} />
          <button type="button" className="article-tool" onClick={() => imageDialog.current?.close()}>بستن تنظیمات تصویر</button>
        </fieldset>
      </dialog>}
    </div>
  );
}
