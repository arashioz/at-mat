'use client';

import Link from 'next/link';
import { AdminIcon } from '../../components/AdminIcon';
import { useAdminSession, useAdminWorkspace } from '../../components/AdminSession';
import { AppShell } from '../../components/AppShell';
import { faCount } from '../../components/AdminForms';
import { InsightBadges } from '../../components/InsightBadges';
import { SECTION_PATHS } from '../../components/SectionSummary';
import { ADMIN_ROLES, activeNavigationItem, canOpen, NAV_ITEMS } from '../../lib/navigation';
import { useInsights } from '../../lib/insights';
import './overview.css';

const createActions = [
  { href: '/campaigns/new', label: 'کمپین جدید' },
  { href: '/articles?new=1', label: 'مقالهٔ جدید' },
  { href: '/recipes?new=1', label: 'رسپی جدید' },
  { href: '/products?new=1', label: 'محصول جدید' },
];
const workspacePaths = ['/assistant', '/brand-book', '/studio', '/digital'];

function DashboardWorkspace() {
  const { token, user, features } = useAdminWorkspace();
  const { data, loading, error, refresh } = useInsights(token);
  const sections = new Map(data?.sections.map(section => [section.href, section]));
  const visible = NAV_ITEMS.filter(item => canOpen(item, user.role, features));
  const shortcuts = visible.filter(item => workspacePaths.includes(item.href));
  const modules = visible.filter(item => SECTION_PATHS[item.href] || item.href === '/campaigns');
  const actions = ADMIN_ROLES.includes(user.role) ? createActions.filter(({ href }) => {
    const item = activeNavigationItem(href.split('?')[0]);
    return item && canOpen(item, user.role, features);
  }) : [];

  const toolbar = <div className="overview-tools">
    {data && <time dateTime={data.generatedAt}>به‌روزرسانی {new Date(data.generatedAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</time>}
    <button className="admin-icon-button" type="button" onClick={refresh} disabled={loading} aria-label="تازه‌کردن پیشخوان" title="تازه‌کردن پیشخوان">
      <AdminIcon name="refresh" size={17} />
    </button>
    {actions.length > 0 && <details className="overview-create" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }} onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
    }}>
      <summary className="admin-create" aria-label="ایجاد جدید" title="ایجاد جدید"><AdminIcon name="plus" size={21} /></summary>
      <ul>{actions.map(action => <li key={action.href}><Link href={action.href}>{action.label}</Link></li>)}</ul>
    </details>}
  </div>;

  return <AppShell title="پیشخوان" actions={toolbar}>
    <div className="overview" aria-busy={loading}>
      {shortcuts.length > 0 && <nav className="admin-tag-strip" aria-label="میان‌برهای پیشخوان">
        {shortcuts.map(item => <Link className="admin-tag" href={item.href} key={item.href}>
          <AdminIcon name={item.icon} size={15} />{item.label}
        </Link>)}
      </nav>}

      {error && <p className="admin-alert admin-alert--error" role="alert">{error}</p>}
      {!!data?.unavailable.length && <p className="admin-alert" role="status">آمار بعضی بخش‌ها در دسترس نیست.</p>}

      {modules.length > 0 && <section className="overview-status admin-panel" aria-labelledby="overview-sections-title">
        <h2 className="overview-section-title" id="overview-sections-title">وضعیت بخش‌ها</h2>
        <ul className="overview-sections" role="list">
          {modules.map(item => {
            const section = sections.get(item.href);
            const unavailable = data?.unavailable.some(key => item.href === `/${key}`);
            return <li key={item.href}>
              <Link className="overview-section" href={item.href}>
                <span className="overview-section__icon"><AdminIcon name={item.icon} size={17} /></span>
                <div className="overview-section__content">
                  <div className="overview-section__heading">
                    <strong>{item.label}</strong>
                    {section && section.samples > 0 && <span className="admin-sample-badge">{faCount(section.samples)} نمونه</span>}
                  </div>
                  {section ? <InsightBadges metrics={section.metrics} limitOnMobile /> : unavailable ? <small>آمار در دسترس نیست</small> : null}
                </div>
                <AdminIcon name="arrow" size={15} />
              </Link>
            </li>;
          })}
        </ul>
      </section>}

      <div className="overview-work-grid">
        <section className="admin-panel overview-priorities" aria-labelledby="overview-priorities-title">
          <h2 className="overview-section-title" id="overview-priorities-title">نیاز به رسیدگی</h2>
          {data?.priorities.length ? <ul role="list">{data.priorities.map(item => <li key={item.key}>
            <Link className="overview-priority" href={item.href} data-tone={item.tone}>
              <span className="overview-priority__count">{faCount(item.count)}</span>
              <div><strong>{item.title}</strong><p>{item.description}</p></div>
              <AdminIcon name="arrow" size={15} />
            </Link>
          </li>)}</ul> : <p className="overview-empty">{loading ? 'در حال دریافت فهرست…' : error ? 'فهرست دریافت نشد.' : 'صف رسیدگی خالی است.'}</p>}
        </section>
        <section className="admin-panel overview-recent" aria-labelledby="overview-recent-title">
          <h2 className="overview-section-title" id="overview-recent-title">فعالیت‌های اخیر</h2>
          {data?.recent.length ? <ol role="list">{data.recent.map(item => <li key={item.id}>
            <Link href={item.href}>
              <div><strong>{item.title}</strong><p>{item.description}</p></div>
              <small><time dateTime={item.at}>{new Date(item.at).toLocaleDateString('fa-IR')}</time>{item.isSample && <span className="admin-sample-badge">نمونه</span>}</small>
            </Link>
          </li>)}</ol> : <p className="overview-empty">{loading ? 'در حال دریافت فعالیت‌ها…' : error ? 'فعالیت‌ها دریافت نشدند.' : 'فعالیت تازه‌ای ثبت نشده است.'}</p>}
        </section>
      </div>
    </div>
  </AppShell>;
}

export default function DashboardPage() {
  const { session } = useAdminSession();
  return session ? <DashboardWorkspace /> : <AppShell title="پیشخوان">{null}</AppShell>;
}
