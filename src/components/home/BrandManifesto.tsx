'use client';

import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export function BrandManifesto() {
  const { t } = useLanguage();
  const m = t.home.manifesto;
  const sectionRef = useRef<HTMLElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const ringsRef = useRef<HTMLDivElement>(null);
  const watermarkRef = useRef<HTMLDivElement>(null);
  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const line3Ref = useRef<HTMLSpanElement>(null);
  const line3GoldRef = useRef<HTMLSpanElement>(null);
  const metaLeftRef = useRef<HTMLDivElement>(null);
  const metaRightRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // Compositor-only rAF fallback exclusively for browsers lacking CSS Scroll-Driven Animations
  useEffect(() => {
    const supportsScrollTimeline =
      typeof CSS !== 'undefined' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (supportsScrollTimeline || reducedQuery.matches) return;

    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;
    let inView = false;
    let sectionHeight = section.offsetHeight;

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const next = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / (window.innerHeight + sectionHeight)));

      if (progressBarRef.current) progressBarRef.current.style.transform = `scaleX(${next})`;
      if (glowRef.current) glowRef.current.style.transform = `translate3d(0, ${(next - 0.5) * 140}px, 0)`;
      if (ringsRef.current) ringsRef.current.style.transform = `rotate(${next * 40}deg) scale(${1 + next * 0.08})`;
      if (watermarkRef.current) watermarkRef.current.style.transform = `translate3d(${(next - 0.5) * -160}px, ${(next - 0.5) * 50}px, 0)`;

      const isDesktop = window.innerWidth >= 1024;
      const travelDist = isDesktop ? sectionHeight * 0.45 : 14;
      const metaDist = isDesktop ? 60 : 12;
      if (card1Ref.current) card1Ref.current.style.transform = `translate3d(0, ${next * travelDist}px, 0)`;
      if (card2Ref.current) card2Ref.current.style.transform = `translate3d(0, ${-next * travelDist}px, 0)`;
      if (metaLeftRef.current) metaLeftRef.current.style.transform = `translate3d(0, ${(next - 0.5) * -metaDist}px, 0)`;
      if (metaRightRef.current) metaRightRef.current.style.transform = `translate3d(0, ${(next - 0.5) * metaDist}px, 0)`;

      const updateLine = (el: HTMLSpanElement | null, pRaw: number) => {
        if (!el) return;
        const p = Math.min(1, Math.max(0.22, pRaw));
        el.style.opacity = `${p}`;
        el.style.transform = `translate3d(0, ${(1 - p) * 8}px, 0)`;
      };
      updateLine(line1Ref.current, (next - 0.05) / 0.3);
      updateLine(line2Ref.current, (next - 0.25) / 0.3);
      updateLine(line3Ref.current, (next - 0.5) / 0.3);

      if (line3GoldRef.current) {
        const goldOpacity = Math.min(1, Math.max(0, (next - 0.62) / 0.2));
        line3GoldRef.current.style.opacity = `${goldOpacity}`;
      }
    };

    const scheduleUpdate = () => {
      if (!inView || frame) return;
      frame = window.requestAnimationFrame(update);
    };

    const onResize = () => {
      sectionHeight = section.offsetHeight;
      scheduleUpdate();
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        sectionHeight = section.offsetHeight;
        scheduleUpdate();
      }
    }, { threshold: 0 });
    observer.observe(section);

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', onResize);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="manifesto-section relative isolate border-b border-[var(--line)] bg-[var(--bg)] transition-colors"
      aria-label={m.sectionAria}
    >
      <div
        ref={glowRef}
        className="manifesto-glow pointer-events-none absolute -inset-x-1/4 -top-1/4 h-[150%]"
        style={{
          background: 'radial-gradient(ellipse 55% 55% at 50% 45%, color-mix(in srgb, var(--accent) 20%, transparent) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div ref={ringsRef} className="manifesto-rings pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.16]" aria-hidden="true">
        <svg viewBox="0 0 800 800" className="h-[130%] w-[130%] stroke-[var(--gold)]" fill="none" strokeWidth="1">
          <circle cx="400" cy="400" r="160" strokeDasharray="4 8" />
          <circle cx="400" cy="400" r="280" />
          <circle cx="400" cy="400" r="390" strokeDasharray="2 12" />
          <line x1="400" y1="10" x2="400" y2="790" strokeDasharray="4 4" />
          <line x1="10" y1="400" x2="790" y2="400" strokeDasharray="4 4" />
        </svg>
      </div>

      <div ref={watermarkRef} className="manifesto-watermark pointer-events-none absolute inset-0 flex items-center justify-center whitespace-nowrap opacity-[0.12]" aria-hidden="true">
        <span className="font-serif text-7xl sm:text-9xl tracking-[0.3em] uppercase text-[var(--gold)] opacity-35 select-none">
          HAUTE PARFUMERIE
        </span>
      </div>

      <div className="page-container relative flex min-h-[85vh] flex-col items-center justify-center py-14 lg:py-24 text-center z-10 pointer-events-none">
        <div className="mb-10 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-[auto_1fr] items-start lg:contents">
          <div ref={card1Ref} className="manifesto-card-down w-full max-w-[208px] justify-self-start p-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 shadow-2xl z-20 lg:w-48 xl:w-52 lg:p-3.5 lg:absolute lg:left-6 xl:left-14 lg:top-14">
            <div className="h-24 sm:h-28 rounded-xl bg-[var(--bg)] border border-[var(--line)] flex flex-col justify-between p-3 relative overflow-hidden">
              <div className="flex items-center justify-between font-mono text-[8px] text-[var(--gold)]">
                <span>{m.card1Header}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)]" />
              </div>
              <div className="font-serif text-[var(--ink)] text-xs italic tracking-wider">Santalum Album</div>
              <div className="font-mono text-[8px] text-[var(--muted)]">{m.card1Origin}</div>
            </div>
            <div className="mt-2.5 flex items-center justify-between font-mono text-[9px] text-[var(--muted)]">
              <span>{m.card1Label}</span>
              <span className="text-[var(--gold)] font-semibold">{m.card1Value}</span>
            </div>
          </div>

          <div ref={metaRightRef} className="manifesto-meta-down justify-self-end font-mono text-[9px] text-[var(--gold)] uppercase tracking-widest z-10 text-right lg:absolute lg:right-6 xl:right-14 lg:top-14">
            <div className="p-2 border-r border-[var(--gold-border)] bg-[var(--bg)]/95 rounded-l">
              <span className="block text-[var(--muted)] text-[8px]">{m.metaRightLabel}</span>
              {m.metaRightValue}
            </div>
          </div>
        </div>

        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--accent)] flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)]" />
          {m.eyebrow}
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)]" />
        </span>

        <blockquote className="mt-8 max-w-3xl lg:max-w-md xl:max-w-2xl font-serif text-2xl leading-relaxed italic sm:text-3xl lg:text-4xl space-y-2 text-[var(--ink)]">
          <span ref={line1Ref} className="manifesto-line-1 block">
            {m.quoteLine1}
          </span>
          <span ref={line2Ref} className="manifesto-line-2 block">
            {m.quoteLine2}
          </span>
          <span ref={line3Ref} className="manifesto-line-3 relative block text-[var(--muted)]">
            {m.quoteLine3}
            <span
              ref={line3GoldRef}
              aria-hidden="true"
              className="manifesto-line-3-gold pointer-events-none absolute inset-0 text-[var(--gold)]"
            >
              {m.quoteLine3}
            </span>
          </span>
        </blockquote>

        <p className="mt-8 max-w-xl lg:max-w-md xl:max-w-xl font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)]">
          {m.paragraph}
        </p>

        <div className="mt-12 lg:mt-14 h-px w-48 bg-[var(--line)]" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="manifesto-progress h-full w-full origin-left bg-[var(--gold)]"
          />
        </div>

        <div className="mt-10 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-[1fr_auto] items-end lg:contents">
          <div ref={metaLeftRef} className="manifesto-meta-up justify-self-start font-mono text-[9px] text-[var(--gold)] uppercase tracking-widest z-10 lg:absolute lg:left-6 xl:left-14 lg:bottom-14">
            <div className="p-2 border-l border-[var(--gold-border)] bg-[var(--bg)]/95 rounded-r">
              <span className="block text-[var(--muted)] text-[8px]">{m.metaLeftLabel}</span>
              {m.metaLeftValue}
            </div>
          </div>

          <div ref={card2Ref} className="manifesto-card-up w-full max-w-[224px] justify-self-end p-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 shadow-2xl z-20 lg:w-52 xl:w-56 lg:p-3.5 lg:absolute lg:right-6 xl:right-14 lg:bottom-14">
            <div className="h-24 sm:h-26 rounded-xl bg-[var(--bg)] border border-[var(--line)] flex flex-col justify-between p-3 relative overflow-hidden">
              <div className="flex justify-between items-center font-mono text-[8px] text-[var(--muted)]">
                <span>{m.card2Header}</span>
                <span className="text-[var(--gold)] font-mono font-semibold">{m.card2Batch}</span>
              </div>
              <div className="font-mono text-xs text-[var(--ink)] tracking-widest uppercase">{m.card2Title}</div>
              <div className="text-[9px] text-[var(--gold)] font-serif italic">{m.card2Mood}</div>
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-[var(--muted)]">
              <span>{m.card2Label}</span>
              <span className="text-[var(--ink)] font-mono">{m.card2Value}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
