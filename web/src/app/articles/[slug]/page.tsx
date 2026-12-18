import type { Metadata } from 'next';
import { RecipeComments } from '@/features/recipes/recipe-comments';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { articleCopy, resolvePageText } from '../../../../../backend/src/common/content-copy';
import { getArticle, getArticles, getArticleLogo, siteOrigin } from '@/features/articles/data';
import { ArticleCard } from '@/features/articles/article-card';
import { ArticleBlocks } from '@/features/articles/article-blocks';
import { ArticleText } from '@/features/articles/article-text';
import { ArticleReaderNav } from '@/features/articles/article-reader-nav';
import type { ArticlePhoto } from '@/features/articles/types';
import { RecipeShell } from '@/features/recipes/recipe-shell';
import { relatedArticlesFor } from '@/features/articles/related-articles';
import { BrandEdge, SectionEdge } from '@/features/brine/brand-edge';
import '@/features/articles/articles.css';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();
  return {
    title: article.seoTitle || article.title,
    description: article.metaDescription || article.excerpt,
    alternates: { canonical: `${siteOrigin}/articles/${article.slug}` },
    openGraph: {
      type: 'article', locale: 'fa_IR', title: article.seoTitle || article.title, description: article.metaDescription || article.excerpt,
      publishedTime: article.publishedAt, modifiedTime: article.updatedAt,
      ...(article.cover ? { images: [{ url: new URL(article.cover.url, siteOrigin).href, width: 1536, height: 1024, alt: article.cover.alt }] } : {}),
    },
  };
}

function BodyPhoto({ photo, legacy = false }: { photo?: ArticlePhoto | null; legacy?: boolean }) {
  if (!photo) return null;
  const caption = photo.caption ?? (legacy ? `${photo.alt} · تصویرسازی` : '');
  return (
    <figure className="a-body-image">
      <img src={photo.url} alt={photo.alt} width={photo.width} height={photo.height} loading="lazy" />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();
  const [logo, articles] = await Promise.all([getArticleLogo(), getArticles()]);
  const text = resolvePageText(articleCopy, article.pageText);
  const related = relatedArticlesFor(articles, article);
  const bodyImageAfter = article.bodyImageAfter ?? article.sections[1]?.id;
  const canonical = `${siteOrigin}/articles/${article.slug}`;
  const schema = [
    {
      '@context': 'https://schema.org', '@type': 'Article', headline: article.title, description: article.excerpt,
      datePublished: article.publishedAt, dateModified: article.updatedAt, author: { '@type': 'Organization', name: article.author },
      publisher: { '@type': 'Organization', name: 'ات‌مت' }, mainEntityOfPage: canonical, wordCount: article.wordCount,
      inLanguage: 'fa-IR', articleSection: article.category,
      ...(article.cover ? { image: new URL(article.cover.url, siteOrigin).href } : {}),
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'ات‌مت', item: siteOrigin },
        { '@type': 'ListItem', position: 2, name: 'مقالات', item: `${siteOrigin}/articles` },
        { '@type': 'ListItem', position: 3, name: article.title, item: canonical },
      ],
    },
  ];

  return (
    <RecipeShell logo={logo} section="articles">
      <main id="main-content" className="a-site" tabIndex={-1}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
        <article>
          <header className="a-detail-hero">
            <nav className="a-breadcrumb" aria-label="مسیر صفحه">
              <Link href="/articles">مجلهٔ ات‌مت</Link><span aria-hidden="true">/</span><span>{article.category}</span>
            </nav>
            <div className="a-detail-hero__layout">
              <h1>{article.title}</h1>
              <p className="a-detail-excerpt">{article.excerpt}</p>
            </div>
            <BrandEdge id={`article-edge-${slug}`} className="a-hero-edge" fillBelow />
          </header>

          <div className="a-reading-layout" id="article-content">
            <ArticleReaderNav sections={article.sections} questionsTitle={article.faq.length ? text.questionsTitle : undefined} />
            <div className="a-body" data-article-body>
              <div className="a-intro"><p><ArticleText text={article.intro} sources={article.sources} /></p></div>
              {article.takeaways.length > 0 && <section className="a-takeaways" aria-labelledby="takeaways-title">
                <p className="a-eyebrow">{text.takeawaysLabel}</p>
                <h2 id="takeaways-title">{text.takeawaysTitle}</h2>
                <ul>{article.takeaways.map((item, index) => <li key={index}>{item}</li>)}</ul>
              </section>}
              {!bodyImageAfter && <BodyPhoto photo={article.bodyImage} legacy />}
              {article.sections.map(section => (
                <section className="a-section" id={section.id} key={section.id}>
                  <h2>{section.title}</h2>
                  <ArticleBlocks section={section} sources={article.sources} image={(photo, index) => <BodyPhoto key={index} photo={photo} />} />
                  {section.id === bodyImageAfter && <BodyPhoto photo={article.bodyImage} legacy />}
                  <BodyPhoto photo={section.image} />
                </section>
              ))}
              {article.faq.length > 0 && <section className="a-questions" id="article-faq">
                <h2>{text.questionsTitle}</h2>
                {article.faq.map((question, index) => <details key={index}>
                  <summary>{question.question}<span aria-hidden="true">+</span></summary>
                  <p><ArticleText text={question.answer} sources={article.sources} /></p>
                </details>)}
              </section>}
              <div className="a-tags" aria-label="موضوع‌های مقاله">{article.tags.map((tag, index) => <span key={index}>{tag}</span>)}</div>
            </div>
          </div>
        </article>
        {related.length > 0 && <section className="a-related" aria-labelledby="related-articles-title">
          <SectionEdge id="article-related-edge" />
          <h2 className="a-section-heading" id="related-articles-title">{text.relatedArticlesTitle}</h2>
          <div className="a-related__grid">{related.map(item => <ArticleCard key={item.slug} article={item} compact />)}</div>
        </section>}
        {article.slug !== 'seven-myths' && <RecipeComments slug={article.slug} kind="article" />}
      </main>
    </RecipeShell>
  );
}
