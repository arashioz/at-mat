import type { Metadata } from 'next';
import Link from 'next/link';
import { siteOrigin } from '@/features/articles/data';
import { brineCopy } from '@/features/brine/content';
import { CompanyFlavorList } from '@/features/company/company-flavor-list';
import { CompanyShell } from '@/features/company/company-shell';
import { flavors } from '@/features/products/catalog';
import { flavorHeroStyle } from '@/features/products/flavor-hero-style';
import { getFlavorMedia } from '@/features/products/media';
import { CompactHero } from '@/features/site/compact-hero';
import { brandAbout } from '../../../../backend/src/brand-book/about-copy';
import { BRINE_POSITIONING } from '../../../../backend/src/common/brand-copy';

export const dynamic = 'force-dynamic';
const title = 'دربارهٔ ات‌مت (At Mat) | برند ایرانی کنسرو ماهی تن';
const description = 'با داستان ات‌مت، برند ایرانی کنسرو ماهی تن، و شش طعم آن برای آشپزی روزمره آشنا شوید. راه‌های تماس و همکاری با ات‌مت را ببینید.';
const canonical = new URL('/about', siteOrigin);
const publicSite = canonical.protocol === 'https:';
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical },
  openGraph: { title, description, url: canonical, type: 'website' },
  robots: { index: publicSite, follow: publicSite },
};

const aboutSections = [
  ['brand-story', 'داستان ات‌مت'], ['flavors', 'شش طعم'],
  ['about-contact', 'تماس'], ['about-collaboration', 'همکاری'],
] as const;

export default async function AboutPage() {
  const products = await Promise.all(flavors.map(async flavor => ({ ...flavor, media: await getFlavorMedia(flavor.mediaPrefix) })));
  const { logo } = products[0].media;
  const [opening, ...story] = brandAbout.story;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: canonical.href,
    name: title,
    inLanguage: 'fa-IR',
    mainEntity: {
      '@type': 'Organization',
      '@id': new URL('/#organization', siteOrigin).href,
      name: 'ات‌مت',
      slogan: brandAbout.tagline,
      alternateName: 'At Mat',
      url: new URL('/', siteOrigin).href,
      description: 'برند ایرانی کنسرو ماهی تن در شش طعم',
      logo: new URL(logo.url, siteOrigin).href,
      telephone: brineCopy.contact.phone.href.slice('tel:'.length),
    },
  };
  return (
    <CompanyShell logo={logo.url}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <CompactHero id="about-hero" lines={['دربارهٔ', 'ات‌مت']} tone="green"
        intro={<>{brandAbout.tagline}<br />کنسرو ماهی تن در شش طعم.</>} />

      <nav className="company-wrap company-about-nav" aria-label="بخش‌های دربارهٔ ات‌مت">
        {aboutSections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
      </nav>

      <section className="company-wrap company-section company-story" id="brand-story" aria-labelledby="story-title">
        <header className="company-section__head">
          <p className="company-kicker">داستان ات‌مت</p>
          <h2 id="story-title">غذای روزمره به سبک ات‌مت</h2>
        </header>
        <div className="company-story__text">
          <p className="company-story__opening">{opening}</p>
          {story.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </section>

      <section className="company-wrap company-section" id="flavors" aria-labelledby="flavors-title">
        <header className="company-section__head">
          <p className="company-kicker">خانوادهٔ طعم‌ها</p>
          <h2 id="flavors-title">طعم غذای امروزت را پیدا کن.</h2>
        </header>
        <CompanyFlavorList labelledBy="flavors-title">
          {products.map(({ slug, label, copy, media, theme }) => (
            <li key={slug}>
              <a href={`/flavors/${slug}`} className="flavor-surface" style={flavorHeroStyle(theme)}>
                <span className="company-flavors__visual"><img src={media.lid.url} width={media.lid.width} height={media.lid.height} alt="" loading="lazy" /></span>
                <div>
                  <h3>{label}</h3>
                  <p>{slug === 'brine' ? BRINE_POSITIONING : copy.headline.join(' ')}</p>
                </div>
              </a>
            </li>
          ))}
        </CompanyFlavorList>
      </section>

      <div className="company-wrap company-contact-list">
        <section className="company-contact" aria-labelledby="about-contact">
          <div>
            <p className="company-kicker">راه‌های ارتباطی</p>
            <h2 id="about-contact">با ات‌مت در تماس باش.</h2>
            <p>برای پرسش دربارهٔ محصولات، با شمارهٔ <a href={brineCopy.contact.phone.href}><bdi>{brineCopy.contact.phone.label}</bdi></a> تماس بگیر.</p>
          </div>
        </section>
        <section className="company-contact company-contact--collaboration" aria-labelledby="about-collaboration">
          <div>
            <h2 id="about-collaboration">همکاری با ات‌مت</h2>
            <p>برای نمایندگی فروش یا پیوستن به تیم، درخواستت را ثبت کن.</p>
          </div>
          <Link className="company-button company-button--outline" href="/collaboration#application-title">فرم همکاری</Link>
        </section>
      </div>
    </CompanyShell>
  );
}
