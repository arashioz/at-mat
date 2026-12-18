'use client';

import Link from 'next/link';
import { AdminIcon } from '../../components/AdminIcon';
import { AppShell } from '../../components/AppShell';

export default function StudioPage() {
  return <AppShell title="استودیو محتوا">
    <div className="studio-layout">
      <section className="admin-panel" aria-labelledby="studio-start-title">
        <h2 id="studio-start-title">تولید محتوا</h2>
        <div className="studio-links">
          <Link href="/articles?new=1"><AdminIcon name="article" size={18} /><span><strong>مقالهٔ جدید</strong><small>متن، تصویر، منابع و سئو</small></span><AdminIcon name="arrow" size={15} /></Link>
          <Link href="/recipes?new=1"><AdminIcon name="recipe" size={18} /><span><strong>رسپی جدید</strong><small>مواد، مراحل پخت و پیشنهاد سرو</small></span><AdminIcon name="arrow" size={15} /></Link>
        </div>
      </section>
      <section className="admin-panel" aria-labelledby="studio-resources-title">
        <h2 id="studio-resources-title">منابع تولید</h2>
        <div className="studio-links">
          <Link href="/library"><AdminIcon name="media" size={18} /><span><strong>کتابخانهٔ رسانه</strong><small>انتخاب و بارگذاری تصاویر</small></span><AdminIcon name="arrow" size={15} /></Link>
          <Link href="/brand-book"><AdminIcon name="book" size={18} /><span><strong>راهنمای برند</strong><small>لحن، هویت و دارایی‌های ات‌مت</small></span><AdminIcon name="arrow" size={15} /></Link>
        </div>
      </section>
    </div>
  </AppShell>;
}
