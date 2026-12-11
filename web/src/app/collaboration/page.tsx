import type { Metadata } from 'next';
import { brineCopy } from '@/features/brine/content';
import { CollaborationForm } from '@/features/company/collaboration-form';
import { CompanyShell } from '@/features/company/company-shell';
import { getFlavorMedia } from '@/features/products/media';
import { CompactHero } from '@/features/site/compact-hero';
import { collaborationKinds } from '../../../../backend/src/common/collaboration';

export const metadata: Metadata = {
  title: 'فرم‌ها و ارتباط با ات‌مت',
  description: 'فرم‌های نمایندگی فروش، استخدام، سنجش رضایت مشتری و انتقادات و پیشنهادات ات‌مت.',
  alternates: { canonical: '/collaboration' },
};

export default async function CollaborationPage({ searchParams }: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const [query, brine] = await Promise.all([searchParams, getFlavorMedia('brine')]);
  const initialKind = collaborationKinds.find(kind => kind === query.type) ?? 'sales';
  return (
    <CompanyShell logo={brine.logo.url}>
      <CompactHero id="collaboration-hero" lines={['ارتباط', 'با ات‌مت']} tone="mint"
        intro="برای همکاری درخواست بده یا تجربه‌ات از ات‌مت را با ما در میان بگذار." />

      <section className="company-wrap company-section company-section--application" aria-labelledby="application-title">
        <header className="company-section__head">
          <h2 id="application-title">فرم موردنظرت را انتخاب کن.</h2>
        </header>
        <CollaborationForm key={initialKind} initialKind={initialKind} />
      </section>

      <aside className="company-wrap company-contact" aria-labelledby="collaboration-contact">
        <div>
          <h2 id="collaboration-contact">با ات‌مت در تماس باش.</h2>
          <p>از راه‌های ارتباطی ات‌مت با ما در تماس باش.</p>
        </div>
        <div className="company-actions">
          <a className="company-button company-button--outline" href={brineCopy.contact.phone.href}><bdi>{brineCopy.contact.phone.label}</bdi></a>
          <a className="company-text-link" href={brineCopy.contact.email.href}><bdi>{brineCopy.contact.email.label}</bdi></a>
        </div>
      </aside>
    </CompanyShell>
  );
}
