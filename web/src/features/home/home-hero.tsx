'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { BrandEdge } from '@/features/brine/brand-edge';
import type { BrineImage } from '@/features/brine/types';
import type { FlavorTheme } from '@/features/products/types';
import { CanLid } from './can-lid';
import { ShowcaseDoodles, showcaseColor, showcasePalette } from './showcase-doodles';
import { clamp, coastPose, ease, followScroll, reelPoses, roll } from './showcase-motion';
import './home-hero.css';

export interface HomeHeroFlavor {
  slug: string;
  label: string;
  name: string;
  headline: readonly string[];
  netWeight: string;
  drainedWeight?: string;
  lid: BrineImage;
  artwork?: BrineImage;
  theme: Pick<FlavorTheme, 'pale'>;
}

// Mixkit Stock Video Free License: https://mixkit.co/free-stock-video/waves-coming-to-the-beach-5016/
const coastClip = '/media/branding/atmat-home-coast.mp4';
const stillPreference = '(prefers-reduced-motion: reduce), (max-height: 520px)';
const sceneProperties = [
  '--arrival', '--coast-lift', '--title-opacity', '--stage-enter',
  '--exchange', '--copy-out', '--copy-in', '--exit',
];
const sceneAttributes = [
  'data-animated', 'data-coast-past', 'data-title-past', 'data-stage-visible',
];

function setMotionStyle(node: HTMLElement, property: string, value: string) {
  if (node.style.getPropertyValue(property) !== value) node.style.setProperty(property, value);
}

function flavorHref(slug: string, staticMode: boolean) {
  const path = '/flavors/' + slug;
  return staticMode ? path + '?motion=off' : path;
}

function StillFlavors({ flavors, staticMode }: { flavors: HomeHeroFlavor[]; staticMode: boolean }) {
  return (
    <section className="home-hero__still-flavors" id="home-flavor-list" aria-labelledby="home-flavor-title">
      <div className="home-wrap">
        <h2 id="home-flavor-title">طعم‌های ات‌مت</h2>
        <ul>
          {flavors.map(flavor => (
            <li key={flavor.slug} style={{ '--flavor-color': showcaseColor(flavor.slug), '--flavor-ink': flavor.theme.pale } as CSSProperties}>
              <Link href={flavorHref(flavor.slug, staticMode)} prefetch={false} aria-label={'مشاهدهٔ ' + flavor.name}>
                <div className="home-hero__still-lid"><CanLid image={flavor.lid} /></div>
                <h3>{flavor.label}</h3>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomeHero({ flavors, logo, coast, staticMode }: {
  flavors: HomeHeroFlavor[]; logo: BrineImage; coast?: BrineImage; staticMode: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const coastLength = useRef<HTMLDivElement>(null);
  const flavorLength = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [artChapter, setArtChapter] = useState(-1);
  const [onCoast, setOnCoast] = useState(true);
  const [videoAvailable, setVideoAvailable] = useState(true);
  const first = flavors[0];

  useEffect(() => {
    const root = section.current;
    const frame = scene.current;
    const intro = coastLength.current;
    const beat = flavorLength.current;
    if (!root || !frame || !intro || !beat || staticMode) return;

    const preference = window.matchMedia(stillPreference);
    const cans = [...frame.querySelectorAll<HTMLAnchorElement>('[data-reel-slot]')];
    const captions = [...frame.querySelectorAll<HTMLElement>('[data-flavor-caption]')];
    const panels = [...frame.querySelectorAll<HTMLElement>('[data-flavor-panel]')];
    const count = flavors.length;
    const measure = () => {
      const width = frame.clientWidth;
      const top = root.getBoundingClientRect().top + window.scrollY;
      const height = frame.clientHeight;
      const diameter = cans[0].offsetWidth;
      const coast = Math.max(1, intro.getBoundingClientRect().height);
      const flavor = Math.max(1, beat.getBoundingClientRect().height);
      const closing = height * .67;
      return { top, width, diameter, coast, flavor, closing };
    };

    let animationFrame = 0;
    let lastScroll: number | undefined;
    let lastFrameTime: number | undefined;
    let lastChapter = -1;
    let lastCaption = -1;
    let lastArtChapter = -1;
    let wasOnCoast = true;
    let sizeChanged = true;
    let metrics: ReturnType<typeof measure>;

    function render(time: number) {
      animationFrame = 0;
      if (!root || !frame) return;
      if (sizeChanged) {
        metrics = measure();
        sizeChanged = false;
        lastScroll = undefined;
      }

      const release = metrics.coast + metrics.flavor * count;
      const exitStart = release - metrics.closing * .08;
      const target = Math.max(0, Math.min(exitStart + metrics.closing, window.scrollY - metrics.top));
      // Keep direct navigation and the sticky scene's release aligned with native scroll.
      const scroll = lastScroll === undefined || target >= release || Math.abs(target - lastScroll) > metrics.flavor * 2
        ? target
        : followScroll(lastScroll, target, lastFrameTime === undefined ? 1000 / 60 : time - lastFrameTime);
      lastFrameTime = scroll === target ? undefined : time;
      if (lastFrameTime !== undefined) schedule();
      if (scroll === lastScroll) return;
      lastScroll = scroll;

      const opening = clamp(scroll / metrics.coast);
      const introPose = coastPose(opening);
      const flavorProgress = Math.max(0, (scroll - metrics.coast) / metrics.flavor);
      const chapter = Math.min(count - 1, Math.floor(flavorProgress));
      const next = Math.min(count - 1, chapter + 1);
      const progress = clamp(flavorProgress - chapter);
      const exchange = chapter === next ? 0 : roll(clamp((progress - .28) / .72));
      // Keep the last can moving while the scene unpins and the story enters below it.
      const exitProgress = clamp((scroll - exitStart) / metrics.closing);
      const leaving = exitProgress ** 1.6;
      const copySwitch = .5;
      const copyOut = 1 - ease(clamp((exchange - .14) / (copySwitch - .14)));
      const copyIn = ease(clamp((exchange - copySwitch) / .32));
      const caption = exchange < copySwitch ? chapter : next;
      const poses = reelPoses({
        chapter, exchange, leaving, entry: introPose.stage,
        count, width: metrics.width, diameter: metrics.diameter,
      });

      setMotionStyle(frame, '--arrival', String(introPose.arrival));
      setMotionStyle(frame, '--coast-lift', String(introPose.lift));
      setMotionStyle(frame, '--title-opacity', String(introPose.title));
      setMotionStyle(frame, '--stage-enter', String(introPose.stage));
      setMotionStyle(frame, '--exchange', String(exchange));
      setMotionStyle(frame, '--copy-out', String(copyOut));
      setMotionStyle(frame, '--copy-in', String(copyIn));
      setMotionStyle(frame, '--exit', String(ease(clamp((exitProgress - .13) / .87))));
      root.toggleAttribute('data-coast-past', introPose.lift === 1);
      root.toggleAttribute('data-title-past', introPose.title === 0);
      root.toggleAttribute('data-stage-visible', introPose.stage > 0 && exitProgress < 1);

      for (const [index, node] of cans.entries()) {
        const pose = poses.get(index);
        const visible = pose && pose.opacity > .003 &&
          Math.abs(pose.x) < (metrics.width + metrics.diameter * pose.size) / 2;
        node.toggleAttribute('data-on-reel', Boolean(visible));
        if (!visible) continue;
        const turn = pose.turn + (index === 0 ? introPose.turn : 0);
        setMotionStyle(node, '--reel-x', pose.x + 'px');
        setMotionStyle(node, '--reel-turn', turn + 'deg');
        setMotionStyle(node, '--reel-size', String(pose.size));
        setMotionStyle(node, '--reel-opacity', String(pose.opacity));
      }

      if (chapter !== lastChapter) {
        lastChapter = chapter;
        for (const group of [captions, panels]) {
          group.forEach((node, index) => {
            node.toggleAttribute('data-from', index === chapter);
            node.toggleAttribute('data-to', index === next && chapter !== next);
          });
        }
      }
      const visibleCaption = introPose.stage > 0 && exitProgress < 1 ? caption : -1;
      if (visibleCaption !== lastCaption) {
        lastCaption = visibleCaption;
        captions.forEach((node, index) => node.setAttribute('aria-hidden', String(index !== visibleCaption)));
      }

      if (introPose.stage > 0 && chapter !== lastArtChapter) {
        lastArtChapter = chapter;
        setArtChapter(chapter);
      }

      const coastInView = opening < .06;
      if (wasOnCoast !== coastInView) {
        wasOnCoast = coastInView;
        setOnCoast(coastInView);
      }
    }

    const schedule = () => {
      if (!animationFrame) animationFrame = requestAnimationFrame(render);
    };
    const resize = new ResizeObserver(() => {
      sizeChanged = true;
      schedule();
    });
    const stop = () => {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      sceneAttributes.forEach(attribute => root.removeAttribute(attribute));
      sceneProperties.forEach(property => frame.style.removeProperty(property));
      for (const node of cans) {
        delete node.dataset.onReel;
        node.removeAttribute('style');
      }
      for (const node of [...captions, ...panels]) {
        delete node.dataset.from;
        delete node.dataset.to;
      }
      for (const node of captions) node.setAttribute('aria-hidden', 'true');
      lastChapter = -1;
      lastCaption = -1;
      lastScroll = undefined;
      lastFrameTime = undefined;
    };
    const sync = () => {
      stop();
      if (preference.matches) return;
      sizeChanged = true;
      root.dataset.animated = '';
      render(performance.now());
      resize.observe(frame);
      resize.observe(intro);
      resize.observe(beat);
      window.addEventListener('scroll', schedule, { passive: true });
    };
    sync();
    preference.addEventListener('change', sync);
    return () => {
      preference.removeEventListener('change', sync);
      stop();
    };
  }, [flavors, staticMode]);

  useEffect(() => {
    const clip = video.current;
    if (!clip || !videoAvailable || staticMode) return;
    if (!onCoast) {
      clip.pause();
      return;
    }

    const preference = window.matchMedia(stillPreference);
    let visible = false;
    let stopVideo = 0;
    const sync = () => {
      window.clearTimeout(stopVideo);
      // Keep decorative playback short without a persistent control.
      if (visible && !preference.matches && clip.currentTime < 4.8) {
        void clip.play().catch(() => {});
        stopVideo = window.setTimeout(() => clip.pause(), (4.8 - clip.currentTime) * 1000);
      } else {
        clip.pause();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(clip);
    preference.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      preference.removeEventListener('change', sync);
      window.clearTimeout(stopVideo);
      clip.pause();
    };
  }, [onCoast, staticMode, videoAvailable]);

  return (
    <section id="products" className="home-hero" ref={section} aria-labelledby="home-title" data-static={staticMode || undefined}
      style={{ '--coast-floor': showcaseColor(first.slug), '--flavor-count': flavors.length } as CSSProperties}>
      <div className="home-hero__scene" ref={scene}>
        <div className="home-hero__coast" aria-hidden="true">
          {coast && <img className="home-hero__sea" src={coast.url} width={coast.width} height={coast.height} alt="" fetchPriority="high" />}
          {!staticMode && videoAvailable && (
            <video className="home-hero__video" ref={video} src={coastClip} poster={coast?.url}
              muted playsInline preload="none" aria-hidden="true"
              onError={() => setVideoAvailable(false)} />
          )}
        </div>
        <div className="home-hero__coast-band" aria-hidden="true">
          <BrandEdge id="home-coast-edge" className="home-hero__coast-edge" fillBelow />
        </div>
        <header className="home-wrap home-hero__masthead">
          <img src={logo.url} alt={logo.alt} width={logo.width} height={logo.height} />
          <div className="home-hero__masthead-links">
            <a className="home-hero__about" href="#brand-story">دربارهٔ ات‌مت</a>
          </div>
        </header>
        <div className="home-wrap home-hero__opening-title">
          <p className="home-hero__product-name">{first.name}</p>
          <h1 id="home-title">{first.headline.map(line => <span key={line}>{line}</span>)}</h1>
        </div>

        {flavors.map((flavor, index) => (
          <div key={flavor.slug} className="home-hero__flavor-panel" data-flavor-panel={index} data-flavor={flavor.slug}
            style={showcasePalette(flavor.slug)} aria-hidden="true">
            {artChapter >= 0 && (index === artChapter || index === artChapter + 1) &&
              <ShowcaseDoodles slug={flavor.slug} artwork={flavor.artwork} />}
          </div>
        ))}

        <div className="home-hero__reel">
          {flavors.map((flavor, index) => (
            <Link className="home-hero__can" href={flavorHref(flavor.slug, staticMode)} prefetch={false}
              aria-label={'مشاهدهٔ ' + flavor.name} data-reel-slot={index} data-flavor={flavor.slug} key={flavor.slug}>
              <div className="home-hero__print"><CanLid image={flavor.lid} opening={index === 0} /></div>
            </Link>
          ))}
        </div>

        {flavors.map((flavor, index) => (
          <div key={flavor.slug} className="home-wrap home-hero__caption" data-flavor-caption={index}
            aria-hidden="true" style={{ '--flavor-ink': flavor.theme.pale } as CSSProperties}>
            <div>
              <h2>{flavor.label}</h2>
              <p className="home-hero__description">{flavor.name}</p>
            </div>
          </div>
        ))}

        <BrandEdge id="home-hero-edge" className="home-hero__edge" fillBelow />
      </div>
      <div className="home-hero__runway" aria-hidden="true">
        <div ref={coastLength} className="home-hero__coast-length" />
        <div ref={flavorLength} className="home-hero__flavor-length" />
        <div className="home-hero__flavor-track" />
      </div>
      <StillFlavors flavors={flavors} staticMode={staticMode} />
    </section>
  );
}
