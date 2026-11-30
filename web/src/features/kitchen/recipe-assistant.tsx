'use client';

import { useEffect, useRef, useState } from 'react';
import { KitchenIcon } from './kitchen-icons';
import './recipe-assistant.css';

export function RecipeAssistant() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [opened, setOpened] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [nested, setNested] = useState(false);
  useEffect(() => { setNested(window.self !== window.top); }, []);
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin === location.origin && event.source === frame.current?.contentWindow && event.data?.type === 'atmat:close-kitchen') dialog.current?.close();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, [isOpen]);

  function close() { dialog.current?.close(); }

  if (nested) return null;

  return <>
    <button ref={trigger} type="button" className="recipe-assistant-trigger" aria-label="گفتگو با همراه آشپزی ات‌مت" aria-haspopup="dialog"
      onClick={() => { setOpened(true); setIsOpen(true); dialog.current?.showModal(); }}><KitchenIcon /></button>
    <dialog ref={dialog} className="recipe-assistant-dialog" data-expanded={expanded || undefined} aria-label="همراه آشپزی ات‌مت" onClose={() => { setIsOpen(false); setExpanded(false); trigger.current?.focus(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <header><div><KitchenIcon /><strong>همراه آشپزی ات‌مت</strong></div><div className="recipe-assistant-actions">
        <button type="button" aria-label={expanded ? 'بازگشت به پنجرهٔ کوچک' : 'تمام‌صفحه کردن گفتگو'} aria-pressed={expanded} title={expanded ? 'کوچک کردن' : 'تمام‌صفحه'} onClick={() => setExpanded(value => !value)}><KitchenIcon name={expanded ? 'collapse' : 'expand'} /></button>
        <button type="button" aria-label="بستن همراه آشپزی" onClick={close}><KitchenIcon name="close" /></button>
      </div></header>
      {opened && <iframe ref={frame} src="/kitchen?embedded=1" title="گفتگو با همراه آشپزی" />}
    </dialog>
  </>;
}
