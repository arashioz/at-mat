'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import type { BrineImage } from '@/features/brine/types';
import { CanArtwork } from '@/features/products/can-artwork';
import { NavIcon } from './nav-icons';
import { aboutLink, articlesLink, recipesLink } from './site-links';

type NavProduct = { slug: string; label: string; lid: BrineImage };
const contentLinks = [
  { ...recipesLink, icon: 'recipes' },
  { ...articlesLink, icon: 'articles' },
  { ...aboutLink, icon: 'about' },
] as const;

export function BottomNavigation({ logo, products }: { logo: string; products: NavProduct[] }) {
  const nav = useRef<HTMLElement>(null);
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const activeProduct = products.find(product => pathname === `/flavors/${product.slug}`);
  const current = activeProduct ?? products[0];

  useEffect(() => {
    const element = nav.current;
    const menu = disclosure.current;
    if (!element || !menu) return;
    if (previousPathname.current !== pathname) {
      previousPathname.current = pathname;
      menu.open = false;
    }

    const outside = (event: PointerEvent) => {
      if (!menu.contains(event.target as Node)) menu.open = false;
    };
    document.addEventListener('pointerdown', outside);
    const footer = document.getElementById('site-footer');
    let footerObserver: IntersectionObserver | undefined;
    const observeFooter = () => {
      if (!footer) return;
      footerObserver?.disconnect();
      const bottom = Number.parseFloat(getComputedStyle(element).insetBlockEnd) || 0;
      const overlap = Math.max(0, Math.round(element.offsetHeight + bottom - 12));
      footerObserver = new IntersectionObserver(([entry]) => {
        element.toggleAttribute('data-at-footer', entry.isIntersecting);
        if (entry.isIntersecting && !menu.matches(':focus-within')) menu.open = false;
      }, { rootMargin: `0px 0px -${overlap}px 0px` });
      footerObserver.observe(footer);
    };
    const resize = new ResizeObserver(observeFooter);
    if (footer) {
      observeFooter();
      resize.observe(element);
    }
    return () => {
      resize.disconnect();
      footerObserver?.disconnect();
      delete element.dataset.atFooter;
      document.removeEventListener('pointerdown', outside);
    };
  }, [pathname]);

  function currentLocation(href: string) {
    if (pathname === href) return 'page';
    if (pathname.startsWith(`${href}/`)) return 'location';
  }

  if (pathname === '/kitchen' || pathname.startsWith('/kitchen/')) return null;

  return (
    <nav ref={nav} className="site-nav" aria-label="منوی اصلی سایت">
      <Link className="site-nav__logo" href="/" prefetch={false} aria-label="ات‌مت، صفحهٔ اصلی"
        aria-current={pathname === '/' ? 'page' : undefined}>
        <img src={logo} alt="" width={700} height={447} />
      </Link>
      {contentLinks.map(({ href, label, icon }) => (
        <Link className="site-nav__link" key={href} href={href} prefetch={false} aria-current={currentLocation(href)}>
          <NavIcon name={icon} /><span>{label}</span>
        </Link>
      ))}
      <details ref={disclosure} className="site-flavors" data-current={!!activeProduct || undefined}
        suppressHydrationWarning
        onBlur={event => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}
        onKeyDown={event => {
          if (event.key !== 'Escape' || !event.currentTarget.open) return;
          event.preventDefault();
          event.currentTarget.open = false;
          summary.current?.focus();
        }}>
        <summary ref={summary}>
          <CanArtwork className="site-can" lid={current.lid} />
          <span className="site-flavors__label">
            طعم‌ها<svg className="site-flavors__chevron" viewBox="0 0 16 16" width="12" height="12"
              fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m4 10 4-4 4 4" />
            </svg>
          </span>
        </summary>
        <ul className="site-flavors__panel">
          {products.map(product => (
            <li key={product.slug}>
              <Link href={`/flavors/${product.slug}`} prefetch={false} aria-current={product === activeProduct ? 'page' : undefined}
                onClick={() => { if (disclosure.current) disclosure.current.open = false; }}>
                <CanArtwork className="site-can" lid={product.lid} loading="lazy" />
                <span>{product.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}
