'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AppShell } from '../../../components/AppShell';
import { AdminIcon } from '../../../components/AdminIcon';
import { DIGITAL_SECTIONS } from '../../../lib/digital';
import '../digital.css';
export default function DigitalSection() {
  const slug = useParams<{ section: string }>().section;
  const section = DIGITAL_SECTIONS.find(item => item.slug === slug);
  return <AppShell title={section?.title ?? 'داشبورد دیجیتال'} description={section?.label}><section className="admin-panel digital-placeholder"><span className="digital-card__icon"><AdminIcon name={section?.icon ?? 'chart'} size={28} /></span><span className="digital-phase">طراحی در مرحلهٔ بعد</span><h2>{section ? section.label : 'بخش پیدا نشد'}</h2><p>{section?.description}</p><p className="admin-muted">شاخص‌ها و منابع این داشبورد هنوز تعریف نشده‌اند. پس از مشخص‌شدن نیازها، طراحی و اتصال داده در همین فضا انجام می‌شود.</p><Link className="admin-button admin-button--secondary" href="/digital">بازگشت به داشبورد دیجیتال</Link></section></AppShell>;
}
