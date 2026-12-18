import { useId, useLayoutEffect, useRef, useState } from 'react';
import { articleHref, parseArticleText } from '../../../backend/src/common/article-format';

type Run = { text: string; bold: boolean; href: string };
type Parts = ReturnType<typeof parseArticleText>;

function readRuns(root: HTMLElement) {
  const runs: Run[] = [];
  function add(text: string, bold: boolean, href: string) {
    if (!text) return;
    const previous = runs.at(-1);
    if (previous?.bold === bold && previous.href === href) previous.text += text;
    else runs.push({ text, bold, href });
  }
  function visit(node: Node, bold = false, href = '') {
    if (node.nodeType === Node.TEXT_NODE) {
      add((node.nodeValue ?? '').replaceAll('\u00a0', ' '), bold, href);
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    if (node.tagName === 'BR') {
      add('\n', false, '');
      return;
    }
    const block = node !== root && (node.tagName === 'DIV' || node.tagName === 'P');
    if (block && runs.length && !runs.at(-1)?.text.endsWith('\n')) add('\n', false, '');
    const nextBold = bold || /^(B|STRONG)$/.test(node.tagName) || /^(bold|[6-9]00)$/.test(node.style.fontWeight);
    const nextHref = node.tagName === 'A' ? articleHref(node.getAttribute('href') ?? '') ?? '' : href;
    node.childNodes.forEach(child => visit(child, nextBold, nextHref));
    if (block && node.nextSibling && !runs.at(-1)?.text.endsWith('\n')) add('\n', false, '');
  }
  visit(root);
  return runs;
}

export function readInlineArticle(root: HTMLElement) {
  const groups: { href: string; markup: string }[] = [];
  for (const run of readRuns(root)) {
    const lines = run.text.split('\n');
    lines.forEach((value, index) => {
      if (index) groups.push({ href: '', markup: '\n' });
      if (!value) return;
      const escaped = value.replace(/[\\*\[\]]/g, character => '\\' + character)
        .replace(/\\\[([۰-۹0-9،, ]+)\\\]/g, run.href ? '$&' : '[$1]');
      const markup = run.bold ? '**' + escaped + '**' : escaped;
      const previous = groups.at(-1);
      if (previous?.href === run.href && previous.markup !== '\n') previous.markup += markup;
      else groups.push({ href: run.href, markup });
    });
  }
  return groups.map(({ href, markup }) => href ? '[' + markup + '](' + href + ')' : markup).join('');
}

function appendInline(root: HTMLElement, parts: Parts) {
  for (const part of parts) {
    if (part.type === 'text') root.append(part.value);
    else if (part.type === 'citations') root.append('[' + part.entries.map(entry => entry.label).join('، ') + ']');
    else {
      const href = part.type === 'link' && articleHref(part.href);
      const element = document.createElement(part.type === 'bold' ? 'strong' : href ? 'a' : 'span');
      if (href) element.setAttribute('href', href);
      appendInline(element, part.children);
      root.append(element);
    }
  }
}

export function writeInlineArticle(root: HTMLElement, value: string) {
  appendInline(root, parseArticleText(value));
}

export function ArticleRichText({ label, value, onChange, disabled, placeholder = 'متن را اینجا بنویسید…' }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  placeholder?: string;
}) {
  const id = useId();
  const editable = useRef<HTMLDivElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const range = useRef<Range | null>(null);
  const rendered = useRef<string>();
  const [bold, setBold] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState('');
  const editingLink = link !== null;

  useLayoutEffect(() => {
    if (!editable.current || rendered.current === value) return;
    editable.current.replaceChildren();
    writeInlineArticle(editable.current, value);
    rendered.current = value;
  }, [value]);

  useLayoutEffect(() => {
    if (editingLink) linkInput.current?.focus();
  }, [editingLink]);

  function read() {
    if (!editable.current) return;
    const next = readInlineArticle(editable.current);
    rendered.current = next;
    onChange(next);
  }

  function rememberSelection() {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !editable.current) return;
    const current = selection.getRangeAt(0);
    if (!editable.current.contains(current.commonAncestorContainer)) return;
    range.current = current.cloneRange();
    setBold(document.queryCommandState('bold'));
  }

  function restoreSelection(saved = range.current) {
    const editor = editable.current;
    const selection = window.getSelection();
    if (!editor || !selection) return;
    editor.focus();
    if (saved && editor.contains(saved.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(saved);
    }
  }

  function runCommand(command: 'bold' | 'createLink' | 'unlink', href?: string) {
    restoreSelection();
    document.execCommand(command, false, href);
    read();
    rememberSelection();
  }

  function startLink() {
    const saved = range.current;
    if (!saved || !editable.current?.contains(saved.commonAncestorContainer)) {
      setError('ابتدا متن پیوند را انتخاب کنید.');
      return;
    }
    const node = saved.startContainer;
    const anchor = (node instanceof Element ? node : node.parentElement)?.closest('a');
    if (anchor && editable.current.contains(anchor) && anchor.contains(saved.endContainer)) saved.selectNodeContents(anchor);
    if (saved.collapsed) {
      setError('ابتدا متن پیوند را انتخاب کنید.');
      return;
    }
    setError('');
    setLink(anchor?.getAttribute('href') ?? '');
  }

  function saveLink() {
    const href = articleHref(link?.trim() ?? '');
    if (!href) {
      setError('نشانی کامل http یا https یا مسیر مقاله، رسپی یا محصول همین سایت را وارد کنید.');
      return;
    }
    runCommand('createLink', href);
    setLink(null);
    setError('');
  }

  function closeLink() {
    setLink(null);
    setError('');
    restoreSelection();
  }

  return (
    <div className="article-rich">
      <div className="article-rich-bar" role="group" aria-label={'قالب‌بندی ' + label}>
        <span id={id}>{label}</span>
        <button type="button" className="article-tool" aria-pressed={bold} aria-label={'بولد کردن ' + label} title="بولد (Ctrl / ⌘ + B)"
          onMouseDown={event => event.preventDefault()} onClick={() => runCommand('bold')}><b aria-hidden="true">B</b></button>
        <button type="button" className="article-tool" aria-label={'افزودن یا ویرایش لینک ' + label} aria-expanded={editingLink}
          onMouseDown={event => event.preventDefault()} onClick={startLink}>لینک</button>
      </div>
      {link !== null && <div className="article-link-editor">
        <input ref={linkInput} className="admin-input" dir="ltr" aria-label="نشانی لینک" placeholder="https://"
          value={link} onChange={event => setLink(event.target.value)} onKeyDown={event => {
            if (event.key === 'Enter') { event.preventDefault(); saveLink(); }
            if (event.key === 'Escape') closeLink();
          }} />
        <button type="button" className="article-tool" onClick={saveLink}>ثبت لینک</button>
        <button type="button" className="article-tool" onClick={() => { runCommand('unlink'); closeLink(); }}>برداشتن لینک</button>
        <button type="button" className="article-tool" onClick={closeLink}>بستن</button>
      </div>}
      {error && <p className="article-link-error" role="alert">{error}</p>}
      <div ref={editable} className="article-rich-text" role="textbox" aria-multiline="true" aria-labelledby={id}
        aria-readonly={disabled} data-placeholder={placeholder} contentEditable={!disabled} suppressContentEditableWarning
        onInput={event => { if (!(event.nativeEvent as InputEvent).isComposing) read(); }}
        onCompositionEnd={read}
        onFocus={rememberSelection} onMouseUp={rememberSelection} onTouchEnd={rememberSelection} onKeyUp={rememberSelection}
        onBlur={rememberSelection} onClick={event => { if ((event.target as Element).closest('a')) event.preventDefault(); }}
        onPaste={event => { event.preventDefault(); document.execCommand('insertText', false, event.clipboardData.getData('text/plain')); }}
        onDrop={event => event.preventDefault()}
        onKeyDown={event => {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            rememberSelection();
            startLink();
          }
        }} />
    </div>
  );
}
