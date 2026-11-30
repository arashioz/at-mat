'use client';
import Link from 'next/link';
import { AppShell } from '../../components/AppShell';
import { AdminIcon } from '../../components/AdminIcon';
import { DIGITAL_SECTIONS } from '../../lib/digital';
import './digital.css';
export default function DigitalDashboard() {
  return <AppShell title="داشبورد دیجیتال" description="فضای آیندهٔ پایش حضور و عملکرد دیجیتال ات‌مت."><div className="admin-section-stack"><div className="digital-notice"><span className="digital-phase">برنامه‌ریزی‌شده</span><p>ساختار این بخش آماده است. طراحی داشبوردها، اتصال منابع و شاخص‌های هر بخش در مرحلهٔ بعد انجام می‌شود.</p></div><div className="digital-grid">{DIGITAL_SECTIONS.map(section => <Link className="digital-card" href={`/digital/${section.slug}`} key={section.slug}><span className="digital-card__icon"><AdminIcon name={section.icon} size={24} /></span><span className="digital-phase">در مرحلهٔ بعد</span><h2 dir="ltr">{section.title}</h2><h3>{section.label}</h3><p>{section.description}</p><span className="digital-card__link">مشاهدهٔ بخش <AdminIcon name="arrow" size={16} /></span></Link>)}</div></div></AppShell>;
}
