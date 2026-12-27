'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { activeNavigationItem, canOpen, NAV_GROUPS } from '../lib/navigation';
import { AdminIcon } from './AdminIcon';
import { BrandLogo } from './Brand';
import { SectionSummary, SECTION_PATHS } from './SectionSummary';
import { WorkspaceNavigation } from './WorkspaceNavigation';
import { useAdminSession } from './AdminSession';

export { useAdminWorkspace } from './AdminSession';

export function AppShell({ title, description, actions, children, hidePageHeading = false }: {
  title: string; description?: string; actions?: ReactNode; children: ReactNode; hidePageHeading?: boolean;
}) {
  const pathname = usePathname();
  const { session, error, retry } = useAdminSession();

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
