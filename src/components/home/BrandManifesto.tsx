'use client';

import React, { useEffect, useRef } from 'react';

export function BrandManifesto() {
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

      const travelDist = sectionHeight * 0.45;
      if (card1Ref.current) card1Ref.current.style.transform = `translate3d(0, ${next * travelDist}px, 0)`;
      if (card2Ref.current) card2Ref.current.style.transform = `translate3d(0, ${-next * travelDist}px, 0)`;
      if (metaLeftRef.current) metaLeftRef.current.style.transform = `translate3d(0, ${(next - 0.5) * -60}px, 0)`;
      if (metaRightRef.current) metaRightRef.current.style.transform = `translate3d(0, ${(next - 0.5) * 60}px, 0)`;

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
      aria-label="Manifesto Butik"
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

      <div ref={card1Ref} className="manifesto-card-down absolute left-6 sm:left-14 top-14 w-44 sm:w-52 p-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 shadow-2xl z-20 hidden md:block">
        <div className="h-28 rounded-xl bg-[var(--bg)] border border-[var(--line)] flex flex-col justify-between p-3 relative overflow-hidden">
          <div className="flex items-center justify-between font-mono text-[8px] text-[var(--gold)]">
            <span>BOTANICAL ORIGIN</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)]" />
          </div>
          <div className="font-serif text-[var(--ink)] text-xs italic tracking-wider">Santalum Album</div>
          <div className="font-mono text-[8px] text-[var(--muted)]">KAYU CENDANA TIMOR</div>
        </div>
        <div className="mt-2.5 flex items-center justify-between font-mono text-[9px] text-[var(--muted)]">
          <span>KEMURNIAN</span>
          <span className="text-[var(--gold)] font-semibold">DISTILASI MURNI</span>
        </div>
      </div>

      <div ref={card2Ref} className="manifesto-card-up absolute right-6 sm:right-14 bottom-14 w-48 sm:w-56 p-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 shadow-2xl z-20 hidden md:block">
        <div className="h-26 rounded-xl bg-[var(--bg)] border border-[var(--line)] flex flex-col justify-between p-3 relative overflow-hidden">
          <div className="flex justify-between items-center font-mono text-[8px] text-[var(--muted)]">
            <span>ALEMBIC APOTHECARY</span>
            <span className="text-[var(--gold)] font-mono font-semibold">BATCH #01</span>
          </div>
          <div className="font-mono text-xs text-[var(--ink)] tracking-widest uppercase">72-Hour Aging</div>
          <div className="text-[9px] text-[var(--gold)] font-serif italic">Sensasi Hangat Kulit</div>
        </div>
        <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-[var(--muted)]">
          <span>EDISI TERBATAS</span>
          <span className="text-[var(--ink)] font-mono">50 BOTOL / BATCH</span>
        </div>
      </div>

      <div ref={metaLeftRef} className="manifesto-meta-up absolute left-6 sm:left-14 bottom-14 font-mono text-[9px] text-[var(--gold)] uppercase tracking-widest hidden lg:block z-10">
        <div className="p-2 border-l border-[var(--gold-border)] bg-[var(--bg)]/95 rounded-r">
          <span className="block text-[var(--muted)] text-[8px]">FILOSOFI INTI</span>
          SOLIVAGANT ATELIER
        </div>
      </div>

      <div ref={metaRightRef} className="manifesto-meta-down absolute right-6 sm:right-14 top-14 font-mono text-[9px] text-[var(--gold)] uppercase tracking-widest hidden lg:block z-10 text-right">
        <div className="p-2 border-r border-[var(--gold-border)] bg-[var(--bg)]/95 rounded-l">
          <span className="block text-[var(--muted)] text-[8px]">METODE ATELIER</span>
          HAND-CRAFTED PURITY
        </div>
      </div>

      <div className="page-container relative flex min-h-[85vh] flex-col items-center justify-center py-24 text-center z-10 pointer-events-none">
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--accent)] flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)]" />
          Manifesto Butik
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--gold)]" />
        </span>

        <blockquote className="mt-8 max-w-3xl font-serif text-2xl leading-relaxed italic sm:text-3xl lg:text-4xl space-y-2 text-[var(--ink)]">
          <span ref={line1Ref} className="manifesto-line-1 block">
            &ldquo;Wewangian sejati tidak berteriak untuk mencari perhatian.
          </span>
          <span ref={line2Ref} className="manifesto-line-2 block">
            Ia berbicara pelan melalui kehangatan kulit,
          </span>
          <span ref={line3Ref} className="manifesto-line-3 relative block text-[var(--muted)]">
            meninggalkan jejak ingatan yang abadi.&rdquo;
            <span
              ref={line3GoldRef}
              aria-hidden="true"
              className="manifesto-line-3-gold pointer-events-none absolute inset-0 text-[var(--gold)]"
            >
              meninggalkan jejak ingatan yang abadi.&rdquo;
            </span>
          </span>
        </blockquote>

        <p className="mt-8 max-w-xl font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)]">
          Setiap formula FRG Parfume diracik tangan dari distilasi bahan alami Nusantara dan belahan dunia. Diproduksi dalam batch terbatas untuk menjaga kemurnian dan kedalaman emosional aroma.
        </p>

        <div className="mt-14 h-px w-48 bg-[var(--line)]" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="manifesto-progress h-full w-full origin-left bg-[var(--gold)]"
          />
        </div>
      </div>
    </section>
  );
}
