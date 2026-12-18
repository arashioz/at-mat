'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Role } from '../lib/api';
import { SITE_URL } from '../lib/media';
import { activeNavigationItem, canOpen, NAV_GROUPS, NAV_ITEMS, quickNavigation, type NavGroup } from '../lib/navigation';
import { AdminSearch, normalizeQuery } from './AdminForms';
import { AdminIcon } from './AdminIcon';
import { BrandLogo } from './Brand';

export function WorkspaceNavigation({ pathname, role, features }: { pathname: string; role: Role; features: Record<string, boolean> }) {
  const [open, setOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState<NavGroup | null>(null);
  const [query, setQuery] = useState('');
  const menu = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const quick = quickNavigation(role, features);
  const available = NAV_ITEMS.filter(item => canOpen(item, role, features));
  const active = activeNavigationItem(pathname);
  const desktopShortcuts = [...quick.slice(0, 1), ...available.filter(item => ['/assistant', '/campaigns'].includes(item.href)), ...quick.slice(1)];
  const term = normalizeQuery(query);
  const words = term ? term.split(' ') : [];
  const groups = NAV_GROUPS.map(group => ({
    ...group,
    items: available.filter(item => item.group === group.id &&
      words.every(word => normalizeQuery(`${group.label} ${item.label} ${item.description} ${item.href}`).includes(word))),
  })).filter(group => group.items.length > 0);

  useEffect(() => { menu.current?.close(); }, [pathname]);

  function showMenu(button: HTMLButtonElement) {
    trigger.current = button;
    setExpandedGroup(active?.group ?? 'workspace');
    setQuery('');
    menu.current?.showModal();
    setOpen(true);
  }

  function restoreFocus() {
    setOpen(false);
    const buttons = menu.current?.parentElement?.querySelectorAll<HTMLButtonElement>('button[aria-controls="admin-sections"]');
    const opener = trigger.current;
    const target = opener?.getClientRects().length ? opener : Array.from(buttons ?? []).find(button => button.getClientRects().length);
    target?.focus({ preventScroll: true });
  }

  function menuButton(className: string, shortcuts: typeof NAV_ITEMS) {
    return <button className={className} type="button" aria-label="همهٔ بخش‌ها" title="همهٔ بخش‌ها"
      aria-haspopup="dialog" aria-controls="admin-sections" aria-expanded={open}
      data-current={active && !shortcuts.includes(active) || undefined} onClick={event => showMenu(event.currentTarget)}>
      <AdminIcon name="menu" size={22} />
    </button>;
  }

  function shortcutLinks(items: typeof NAV_ITEMS, className: string) {
    return items.map(item => <Link key={item.href} href={item.href} className={className} aria-label={item.label}
      title={item.short ?? item.label} aria-current={item === active ? 'page' : undefined}>
      <AdminIcon name={item.icon} size={21} />
    </Link>);
  }

  return <>
    <aside className="admin-rail">
      <div className="admin-rail__brand"><BrandLogo /></div>
      <nav className="admin-rail__nav" aria-label="میان‌برهای مدیریت">
        {menuButton('admin-rail__link admin-rail__menu', desktopShortcuts)}
        {shortcutLinks(desktopShortcuts, 'admin-rail__link')}
      </nav>
      <a className="admin-rail__link admin-rail__site" href={SITE_URL} target="_blank" rel="noreferrer" aria-label="مشاهدهٔ سایت ات‌مت" title="مشاهدهٔ سایت ات‌مت">
        <AdminIcon name="external" size={19} />
      </a>
    </aside>
    <nav className="admin-dock" aria-label="منوی مدیریت">
      {menuButton('admin-dock__more', quick)}
      <div className="admin-dock__links">{shortcutLinks(quick, 'admin-dock__link')}</div>
    </nav>
    <dialog ref={menu} className="admin-menu" id="admin-sections" aria-labelledby="admin-menu-title"
      onClose={restoreFocus}
      onClick={event => { if (event.target === event.currentTarget) menu.current?.close(); }}>
      <header className="admin-menu__head">
        <h2 id="admin-menu-title">بخش‌های پنل</h2>
        <button className="admin-icon-button" type="button" aria-label="بستن منو" onClick={() => menu.current?.close()}><AdminIcon name="close" /></button>
      </header>
      <div className="admin-menu__search"><AdminSearch value={query} onChange={setQuery} label="جست‌وجو در بخش‌های پنل" placeholder="جست‌وجوی بخش…" /></div>
      <nav className="admin-menu__scroll" aria-label="دسته‌بندی بخش‌های پنل">
        {groups.length === 0 && <p className="admin-menu__empty" role="status">بخشی با این نام پیدا نشد.</p>}
        <ul className="admin-menu__groups">
          {groups.map(({ id, label, items }) => {
            const expanded = !!term || expandedGroup === id;
            const linksId = `admin-menu-${id}`;

            return <li key={id}>
              {term ? <h3 className="admin-menu__group">{label}</h3> : <button className="admin-menu__group" type="button" aria-expanded={expanded} aria-controls={linksId}
                data-current={active?.group === id || undefined} onClick={() => setExpandedGroup(expanded ? null : id)}>
                <span>{label}</span>
                <AdminIcon name="chevron" size={16} />
              </button>}
              <ul className="admin-menu__links" id={linksId} hidden={!expanded}>
                {items.map(item => <li key={item.href}>
                  <Link href={item.href} aria-current={item === active ? 'page' : undefined} onClick={event => {
                    if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) menu.current?.close();
                  }}>
                    <AdminIcon name={item.icon} size={17} /><span>{item.label}</span>
                  </Link>
                </li>)}
              </ul>
            </li>;
          })}
        </ul>
      </nav>
      <footer className="admin-menu__footer"><a href={SITE_URL} target="_blank" rel="noreferrer">مشاهدهٔ سایت ات‌مت<AdminIcon name="external" size={16} /></a></footer>
    </dialog>
  </>;
}
