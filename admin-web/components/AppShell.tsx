'use client';

<<<<<<< HEAD
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
=======
import type { ReactNode } from 'react';
>>>>>>> 454670653c6b3c6935aeab3b188400a358297687
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { activeNavigationItem, canOpen, NAV_GROUPS } from '../lib/navigation';
import { AdminIcon } from './AdminIcon';
import { BrandLogo } from './Brand';
import { SectionSummary, SECTION_PATHS } from './SectionSummary';
import { WorkspaceNavigation } from './WorkspaceNavigation';
import { useAdminSession } from './AdminSession';

export { useAdminWorkspace } from './AdminSession';

<<<<<<< HEAD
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
=======
export function AppShell({ title, description, actions, children, hidePageHeading = false }: {
  title: string; description?: string; actions?: ReactNode; children: ReactNode; hidePageHeading?: boolean;
>>>>>>> 454670653c6b3c6935aeab3b188400a358297687
}) {
  const pathname = usePathname();
<<<<<<< HEAD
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
=======
  const { session, error, retry } = useAdminSession();
>>>>>>> 454670653c6b3c6935aeab3b188400a358297687

  if (!session) return (
    <div className="admin-shell" aria-busy={!error}>
      <header className="admin-topbar"><div className="admin-wrap admin-topbar__inner"><BrandLogo /></div></header>
      <main className="admin-main" id="admin-main" tabIndex={-1}>
        <div className="admin-content admin-wrap">
          {error ? (
            <div className="admin-panel admin-empty"><p role="alert">ارتباط با پنل برقرار نشد.</p><button className="admin-button admin-button--primary" type="button" onClick={retry}>تلاش دوباره</button></div>
          ) : (
            <>
              <p className="sr-only" role="status">در حال باز کردن میز کار…</p>
              <div className="admin-skel-cards" aria-hidden="true">{[0, 1, 2].map(index => <span className="admin-skel-line" key={index} />)}</div>
              <span className="admin-skel-line admin-skel-panel" aria-hidden="true" />
            </>
          )}
        </div>
      </main>
    </div>
  );

  const { user, features } = session;
  const active = activeNavigationItem(pathname);
  const group = NAV_GROUPS.find(item => item.id === active?.group);
  const allowed = !active || canOpen(active, user.role, features);
  const section = SECTION_PATHS[pathname];

  return (
    <>
      <a className="admin-skip" href="#admin-main">رفتن به محتوای اصلی</a>
      <div className="admin-shell">
<<<<<<< HEAD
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
=======
        <header className="admin-topbar">
          <div className="admin-wrap admin-topbar__inner">
            <div className="admin-topbar__brand"><BrandLogo decorative /><span>پنل مدیریت</span></div>
            <div className="admin-topbar__location">
              {group && <><span>{group.label}</span><AdminIcon name="arrow" size={13} /></>}
              <strong>{active?.label ?? title}</strong>
            </div>
            <Link className="admin-topbar-account" href="/account" aria-label="حساب کاربری" aria-current={pathname === '/account' ? 'page' : undefined}>
              <span className="admin-avatar" aria-hidden="true"><AdminIcon name="account" size={19} /></span><bdi>{user.fullName}</bdi>
            </Link>
>>>>>>> 454670653c6b3c6935aeab3b188400a358297687
          </div>
        </header>
        <main className="admin-main" id="admin-main" tabIndex={-1}>
          {hidePageHeading ? <h1 className="sr-only">{title}</h1> : <header className="admin-page-head">
            <div className="admin-wrap admin-page-head__inner">
              <div><h1>{title}</h1>{description && <p className="admin-description">{description}</p>}</div>
              {allowed && (actions || section) && <div className="admin-actions admin-page-head__actions">
                {section && <SectionSummary key={section} section={section} />}
                {actions}
              </div>}
            </div>
          </header>}
          <div className="admin-content admin-wrap">
            {allowed ? children : <div className="admin-panel admin-empty"><h2>این بخش برای حساب شما در دسترس نیست.</h2><Link className="admin-button admin-button--secondary" href="/dashboard">بازگشت به پیشخوان</Link></div>}
          </div>
        </main>
        <WorkspaceNavigation pathname={pathname} role={user.role} features={features} />
      </div>
    </>
  );
}
