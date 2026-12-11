'use client';

import Link from 'next/link';
import { AppShell } from '../../components/AppShell';
import { AdminIcon } from '../../components/AdminIcon';
import { DIGITAL_SECTIONS } from '../../lib/digital';
import './digital.css';

export default function DigitalDashboard() {
  return <AppShell title="داشبورد دیجیتال">
    <div className="admin-section-stack">
      <nav className="digital-grid" aria-label="برند و بازاریابی">
        <Link className="digital-card" href="/campaigns">
          <span className="digital-card__icon"><AdminIcon name="campaign" size={22} /></span>
          <strong>کمپین‌ها</strong><p>زمان‌بندی، کانال‌ها و عملکرد کمپین‌ها</p>
          <span className="digital-card__link"><AdminIcon name="arrow" size={17} /></span>
        </Link>
        <Link className="digital-card" href="/brand-book">
          <span className="digital-card__icon"><AdminIcon name="book" size={22} /></span>
          <strong>برندبوک</strong><p>هویت، لحن و دارایی‌های برند ات‌مت</p>
          <span className="digital-card__link"><AdminIcon name="arrow" size={17} /></span>
        </Link>
      </nav>
      <section aria-labelledby="digital-reporting-title">
        <header className="digital-section-heading"><h2 id="digital-reporting-title">پایش دیجیتال</h2><span className="digital-phase">هنوز فعال نیست</span></header>
        <div className="digital-grid">
          {DIGITAL_SECTIONS.map(section => <Link className="digital-card" href={`/digital/${section.slug}`} key={section.slug}>
            <span className="digital-card__icon"><AdminIcon name={section.icon} size={22} /></span>
            <h3>{section.label}</h3><p>{section.description}</p>
            <span className="digital-card__link"><AdminIcon name="arrow" size={17} /></span>
          </Link>)}
        </div>
      </section>
    </div>
  </AppShell>;
}
