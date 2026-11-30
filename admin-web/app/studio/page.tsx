'use client';

import Link from 'next/link';
import { AdminIcon } from '../../components/AdminIcon';
import { AppShell } from '../../components/AppShell';

export default function StudioPage() {
  return <AppShell title="استودیو محتوا" eyebrow="تولید محتوا" description="از یک ایده شروع کنید و محتوای آمادهٔ انتشار بسازید.">
    <div className="admin-section-stack">
      <section className="studio-start" aria-labelledby="studio-start-title">
        <div><span className="studio-mark"><AdminIcon name="studio" size={26} /></span><h2 id="studio-start-title">امروز چه محتوایی می‌سازیم؟</h2><p>نوع محتوا را انتخاب کنید؛ ویرایشگر همان بخش باز می‌شود.</p></div>
        <div className="studio-actions">
          <Link href="/articles?new=1"><AdminIcon name="article" size={24} /><span><strong>مقالهٔ جدید</strong><small>متن، تصویر، منابع و سئو</small></span><AdminIcon name="arrow" size={18} /></Link>
          <Link href="/recipes?new=1"><AdminIcon name="recipe" size={24} /><span><strong>رسپی جدید</strong><small>مواد، مراحل پخت و پیشنهاد سرو</small></span><AdminIcon name="arrow" size={18} /></Link>
        </div>
      </section>
      <section className="studio-resources" aria-labelledby="studio-resources-title">
        <h2 id="studio-resources-title">منابع تولید</h2>
        <div><Link href="/library"><AdminIcon name="media" /><span><strong>کتابخانهٔ رسانه</strong><small>انتخاب و بارگذاری تصاویر</small></span><AdminIcon name="arrow" size={17} /></Link><Link href="/brand-book"><AdminIcon name="book" /><span><strong>راهنمای برند</strong><small>لحن، هویت و دارایی‌های ات‌مت</small></span><AdminIcon name="arrow" size={17} /></Link></div>
      </section>
      <section className="studio-roadmap" aria-labelledby="studio-ai-title"><div><span className="admin-chip">مرحلهٔ بعد</span><h2 id="studio-ai-title">AI Content Factory</h2></div><p>این فضا برای توسعهٔ فرایند تولید محتوا با هوش مصنوعی در نظر گرفته شده است. قابلیت‌های تولید خودکار هنوز فعال نیستند.</p></section>
    </div>
  </AppShell>;
}
