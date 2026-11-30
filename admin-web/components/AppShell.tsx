'use client';

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ApiError, fetchMe, fetchMyFeatures, ROLE_LABELS, TOKEN_KEY, type AuthUser } from '../lib/api';
import { SITE_URL } from '../lib/media';
import { canOpen, isActivePath, NAV_ITEMS, quickNavigation } from '../lib/navigation';
import { AdminIcon } from './AdminIcon';
import { BrandLogo } from './Brand';
import { SectionSummary, SECTION_PATHS } from './SectionSummary';

type Session = { token: string; user: AuthUser; features: Record<string, boolean> };

// Shared across page-level AppShell instances, so client-side navigation keeps the verified session
// instead of unmounting the workspace and refetching /auth/me and /features/me on every route change.
// Scroll positions of the navigation lists. Every page renders its own AppShell, so these survive route changes.
const scrollMemory = { rail: 0, drawer: 0 };

let cachedSession: Session | null = null;
function readCachedSession(): Session | null {
  if (typeof window === 'undefined' || !cachedSession) return null;
  return localStorage.getItem(TOKEN_KEY) === cachedSession.token ? cachedSession : null;
}

const SessionContext = createContext<(Session & { logout: () => void }) | null>(null);

export function useAdminWorkspace() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('Admin content must be rendered inside AppShell.');
  return context;
}

const sections = [
  ['workspace', 'میز کار'], ['content', 'محتوا'], ['operations', 'فروش و ارتباطات'], ['account', 'حساب'],
] as const;

export function AppShell({ title, description, eyebrow, actions, children, hidePageHeading = false }: {
  title: string; description?: string; eyebrow?: string; actions?: ReactNode; children: ReactNode; hidePageHeading?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null>(readCachedSession);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mobileMenu = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Restore navigation scroll before paint so the list does not visibly jump after a route change.
  useLayoutEffect(() => {
    if (railRef.current) railRef.current.scrollTop = scrollMemory.rail;
    if (drawerRef.current) drawerRef.current.scrollTop = scrollMemory.drawer;
  }, [session]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let current = true;
    let sequence = 0;
    function signIn() {
      if (!current) return;
      sequence++;
      cachedSession = null;
      setSession(null);
      router.replace('/login');
    }
    async function verify() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) { signIn(); return; }
      const check = ++sequence;
      // A warm session (same token, already verified) stays on screen while it is revalidated in the background.
      const warm = cachedSession?.token === token;
      if (!warm) { setError(false); setSession(null); }
      try {
        const [user, features] = await Promise.all([fetchMe(token), fetchMyFeatures(token)]);
        if (current && sequence === check) { cachedSession = { token, user, features }; setSession(cachedSession); }
      } catch (err) {
        if (!current || sequence !== check) return;
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          localStorage.removeItem(TOKEN_KEY);
          signIn();
        } else if (!warm) {
          setSession(null);
          setError(true);
        }
      }
    }
    function storageChanged(event: StorageEvent) {
      if (event.key === TOKEN_KEY || event.key === null) void verify();
    }
    window.addEventListener('storage', storageChanged);
    window.addEventListener('atmat:session-expired', signIn);
    void verify();
    return () => {
      current = false;
      window.removeEventListener('storage', storageChanged);
      window.removeEventListener('atmat:session-expired', signIn);
    };
  }, [router, attempt]);

  useEffect(() => { mobileMenu.current?.close(); }, [pathname]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 62rem)');
    const closeOnDesktop = () => { if (desktop.matches) mobileMenu.current?.close(); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previous; };
  }, [menuOpen]);

  function openMenu() { mobileMenu.current?.showModal(); setMenuOpen(true); }

  function logout() {
    if (!window.dispatchEvent(new Event('atmat:before-leave', { cancelable: true }))) return;
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event('atmat:session-expired'));
  }

  if (!session) return (
    <div className="admin-shell" aria-busy={!error}>
      <aside className="admin-rail" aria-hidden="true">
        <div className="admin-skel-brand"><span className="admin-skel-line admin-skel-logo" /></div>
        <div className="admin-skel-nav">{[0, 1, 2, 3, 4, 5].map(index => <span className="admin-skel-line" key={index} />)}</div>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar" aria-hidden="true">
          <span className="admin-skel-line admin-skel-logo" />
          <span className="admin-skel-line admin-skel-crumb" />
          <span className="admin-skel-line admin-skel-account" />
        </header>
        <main className="admin-main" id="admin-main" tabIndex={-1}>
          {error ? (
            <div className="admin-panel admin-empty"><p role="alert">ارتباط با پنل برقرار نشد.</p><button className="admin-button admin-button--primary" type="button" onClick={() => setAttempt(n => n + 1)}>تلاش دوباره</button></div>
          ) : (
            <>
              <p className="sr-only" role="status">در حال باز کردن میز کار…</p>
              <div className="admin-page-head" aria-hidden="true"><div><span className="admin-skel-line admin-skel-kicker" /><span className="admin-skel-line admin-skel-title" /></div></div>
              <div className="admin-skel-cards" aria-hidden="true">{[0, 1, 2, 3].map(index => <span className="admin-skel-line" key={index} />)}</div>
              <span className="admin-skel-line admin-skel-panel" aria-hidden="true" />
            </>
          )}
        </main>
      </div>
    </div>
  );

  const { user, features } = session;
  const items = NAV_ITEMS.filter(item => canOpen(item, user.role, features));
  const activeItem = NAV_ITEMS.find(item => isActivePath(pathname, item.href));
  const allowed = !activeItem || canOpen(activeItem, user.role, features);
  const quickLinks = quickNavigation(user.role, features);
  const group = sections.find(([id]) => id === activeItem?.group)?.[1];

  const navLinks = (section: (typeof sections)[number][0]) => items.filter(item => item.group === section).map(item => (
    <Link key={item.href} className="admin-nav-link" href={item.href} title={item.label} aria-current={isActivePath(pathname, item.href) ? 'page' : undefined} onClick={() => { if (pathname === item.href) mobileMenu.current?.close(); }}>
      <AdminIcon name={item.icon} size={18} /><span>{item.short ?? item.label}</span><span className="admin-nav-indicator" aria-hidden="true" />
    </Link>
  ));

  return (
    <SessionContext.Provider value={{ ...session, logout }}>
      <a className="admin-skip" href="#admin-main">رفتن به محتوای اصلی</a>
      <div className="admin-shell">
        <aside className="admin-rail" ref={railRef} onScroll={event => { scrollMemory.rail = event.currentTarget.scrollTop; }}>
          <Link className="admin-rail-brand" href="/dashboard" aria-label="پیشخوان ات‌مت">
            <BrandLogo decorative /><span>میز کار ات‌مت</span>
          </Link>
          <nav className="admin-nav" aria-label="منوی مدیریت">
            {sections.filter(([id]) => id !== 'account').map(([id, label]) => {
              const links = navLinks(id);
              return links.length ? <div className="admin-nav-group" key={id}>{id !== 'workspace' && <p>{label}</p>}{links}</div> : null;
            })}
          </nav>
          <div className="admin-rail-footer">
            <a href={SITE_URL} target="_blank" rel="noreferrer" className="admin-nav-link"><AdminIcon name="external" /><span>مشاهدهٔ سایت</span></a>
            <div className="admin-rail-profile"><Link href="/account" className="admin-rail-account" title={user.fullName} aria-current={pathname === '/account' ? 'page' : undefined}><span className="admin-avatar" aria-hidden="true">{user.fullName.trim()[0] || 'ا'}</span><span><strong><bdi>{user.fullName}</bdi></strong><small>{ROLE_LABELS[user.role]}</small></span></Link><button className="admin-icon-button" type="button" onClick={logout} aria-label="خروج از پنل" title="خروج از پنل"><AdminIcon name="logout" size={17} /></button></div>
          </div>
        </aside>

        <div className="admin-workspace">
          <header className="admin-topbar">
            <Link className="admin-topbar-brand" href="/dashboard" aria-label="پیشخوان ات‌مت"><BrandLogo decorative /></Link>
            <p className="admin-breadcrumb"><Link href="/dashboard">میز کار ات‌مت</Link>{group && group !== 'میز کار' && <><span aria-hidden="true">/</span><span>{group}</span></>}</p>
            <Link className="admin-topbar-account" href="/account" aria-label="حساب کاربری"><bdi>{user.fullName}</bdi></Link>
          </header>
          <main className="admin-main" id="admin-main" tabIndex={-1}>
            <div className={hidePageHeading ? 'sr-only' : 'admin-page-head'}>
              <div>{eyebrow && <p className="admin-kicker">{eyebrow}</p>}<h1>{title}</h1>{description && <p className="admin-description">{description}</p>}</div>
              {allowed && actions && <div className="admin-actions">{actions}</div>}
            </div>
            {allowed && SECTION_PATHS[pathname] && <SectionSummary section={SECTION_PATHS[pathname]} />}
            {allowed ? children : <div className="admin-panel admin-empty"><h2>این بخش برای حساب شما در دسترس نیست.</h2><Link className="admin-button admin-button--secondary" href="/dashboard">بازگشت به پیشخوان</Link></div>}
          </main>
        </div>

        <nav className="admin-mobile-nav" aria-label="دسترسی سریع مدیریت">
          <button ref={menuButton} type="button" className="admin-mobile-link" onClick={openMenu} aria-haspopup="dialog" aria-expanded={menuOpen} aria-controls="admin-sections-drawer"><AdminIcon name="menu" /><span>همهٔ بخش‌ها</span></button>
          {quickLinks.map(item => <Link key={item.href} className="admin-mobile-link" href={item.href} aria-current={isActivePath(pathname, item.href) ? 'page' : undefined}><AdminIcon name={item.icon} /><span>{item.short ?? item.label}</span></Link>)}
        </nav>
        <dialog ref={mobileMenu} id="admin-sections-drawer" className="admin-sections-drawer" aria-labelledby="admin-drawer-title"
          onClose={() => { setMenuOpen(false); menuButton.current?.focus(); }}
          onClick={event => { if (event.target === event.currentTarget) mobileMenu.current?.close(); }}>
          <div className="admin-drawer-content" ref={drawerRef} onScroll={event => { scrollMemory.drawer = event.currentTarget.scrollTop; }}>
            <header className="admin-drawer-head"><div><p className="admin-kicker">میز کار ات‌مت</p><h2 id="admin-drawer-title">همهٔ بخش‌ها</h2></div><button type="button" className="admin-icon-button" aria-label="بستن منوی بخش‌ها" onClick={() => mobileMenu.current?.close()}><AdminIcon name="close" /></button></header>
            <nav aria-label="همهٔ بخش‌های مدیریت">
              {sections.filter(([id]) => id !== 'account').map(([id, label]) => {
                const links = navLinks(id);
                return links.length ? <div className="admin-nav-group" key={id}>{id !== 'workspace' && <p>{label}</p>}{links}</div> : null;
              })}
            </nav>
            <div className="admin-drawer-footer"><Link className="admin-nav-link" href="/account"><AdminIcon name="account" /><span><bdi>{user.fullName}</bdi><small>{ROLE_LABELS[user.role]}</small></span></Link><a className="admin-nav-link" href={SITE_URL} target="_blank" rel="noreferrer"><AdminIcon name="external" />مشاهدهٔ سایت</a><button className="admin-nav-link" type="button" onClick={logout}><AdminIcon name="logout" />خروج از پنل</button></div>
          </div>
        </dialog>
      </div>
    </SessionContext.Provider>
  );
}
