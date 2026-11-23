'use client';

import React, { useEffect, useRef, useState } from 'react';

const GRAIN =
  'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.5\'/%3E%3C/svg%3E")';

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
  const metaLeftRef = useRef<HTMLDivElement>(null);
  const metaRightRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let frame = 0;
    let inView = false;

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const raw = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      const next = Math.min(1, Math.max(0, raw));
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${next * 100}%`;
      }

      if (!reduced) {
        const drift = (next - 0.5) * 140;
        if (glowRef.current) glowRef.current.style.transform = `translate3d(0, ${drift}px, 0)`;
        if (ringsRef.current) ringsRef.current.style.transform = `rotate(${next * 40}deg) scale(${1 + next * 0.08})`;
        if (watermarkRef.current) watermarkRef.current.style.transform = `translate3d(${(next - 0.5) * -160}px, ${(next - 0.5) * 50}px, 0)`;
        const travelDist = rect.height * 0.45;
        if (card1Ref.current) card1Ref.current.style.transform = `translate3d(0, ${next * travelDist}px, 0)`;
        if (card2Ref.current) card2Ref.current.style.transform = `translate3d(0, ${-next * travelDist}px, 0)`;
        if (metaLeftRef.current) metaLeftRef.current.style.transform = `translate3d(0, ${(next - 0.5) * -60}px, 0)`;
        if (metaRightRef.current) metaRightRef.current.style.transform = `translate3d(0, ${(next - 0.5) * 60}px, 0)`;

        // Kinetic Line Illumination
        const updateLine = (ref: React.RefObject<HTMLSpanElement | null>, pRaw: number, activeColor: string) => {
          const p = Math.min(1, Math.max(0.18, pRaw));
          if (!ref.current) return;
          ref.current.style.opacity = `${p}`;
          ref.current.style.color = p > 0.75 ? activeColor : '#737373';
          ref.current.style.transform = `translate3d(0, ${(1 - p) * 8}px, 0)`;
        };
        updateLine(line1Ref, (next - 0.05) / 0.3, '#ffffff');
        updateLine(line2Ref, (next - 0.25) / 0.3, '#ffffff');
        updateLine(line3Ref, (next - 0.5) / 0.3, '#fbbf24');
      }
    };

    const onScroll = () => {
      if (!inView || frame) return;
      frame = window.requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        setVisible(true);
        update();
      }
    }, { threshold: 0.05 });
    observer.observe(section);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reduced]);

  const reveal = reduced ? 'opacity-100 translate-y-0' : 'transition-all duration-1000 ease-out';
  const revealClass = (extra: string) =>
    `${reveal} ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} ${extra}`;

  return (
    <section ref={sectionRef} className="relative isolate overflow-hidden border-b border-[var(--line)] bg-[#08080B]" aria-label="Manifesto Butik">
      <div
        ref={glowRef}
        className="pointer-events-none absolute -inset-x-1/4 -top-1/4 h-[150%] will-change-transform"
        style={{
          background: 'radial-gradient(ellipse 55% 55% at 50% 45%, color-mix(in srgb, var(--accent) 20%, transparent) 0%, transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div ref={ringsRef} className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform opacity-10" aria-hidden="true">
        <svg viewBox="0 0 800 800" className="h-[130%] w-[130%] stroke-amber-400" fill="none" strokeWidth="1">
          <circle cx="400" cy="400" r="160" strokeDasharray="4 8" />
          <circle cx="400" cy="400" r="280" />
          <circle cx="400" cy="400" r="390" strokeDasharray="2 12" />
          <line x1="400" y1="10" x2="400" y2="790" strokeDasharray="4 4" />
          <line x1="10" y1="400" x2="790" y2="400" strokeDasharray="4 4" />
        </svg>
      </div>

      <div ref={watermarkRef} className="pointer-events-none absolute inset-0 flex items-center justify-center whitespace-nowrap will-change-transform opacity-15" aria-hidden="true">
        <span className="font-serif text-7xl sm:text-9xl tracking-[0.3em] uppercase text-amber-200/40 select-none">
          HAUTE PARFUMERIE
        </span>
      </div>

      <div ref={card1Ref} className="absolute left-6 sm:left-14 top-14 w-44 sm:w-52 p-3.5 rounded-2xl border border-neutral-800 bg-neutral-900/85 backdrop-blur-sm shadow-2xl z-20 will-change-transform hidden md:block">
        <div className="h-28 rounded-xl bg-gradient-to-br from-amber-950/40 via-neutral-950 to-black border border-neutral-800 flex flex-col justify-between p-3 relative overflow-hidden">
          <div className="flex items-center justify-between font-mono text-[8px] text-amber-400/80">
            <span>BOTANICAL ORIGIN</span>
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          </div>
          <div className="font-serif text-amber-200/90 text-xs italic tracking-wider">Santalum Album</div>
          <div className="font-mono text-[8px] text-neutral-500">KAYU CENDANA TIMOR</div>
        </div>
        <div className="mt-2.5 flex items-center justify-between font-mono text-[9px] text-neutral-400">
          <span>KEMURNIAN</span>
          <span className="text-amber-400 font-semibold">DISTILASI MURNI</span>
        </div>
      </div>

      <div ref={card2Ref} className="absolute right-6 sm:right-14 bottom-14 w-48 sm:w-56 p-3.5 rounded-2xl border border-neutral-800 bg-neutral-900/85 backdrop-blur-sm shadow-2xl z-20 will-change-transform hidden md:block">
        <div className="h-26 rounded-xl bg-gradient-to-tr from-neutral-950 via-neutral-900 to-amber-950/30 border border-neutral-800 flex flex-col justify-between p-3 relative overflow-hidden">
          <div className="flex justify-between items-center font-mono text-[8px] text-neutral-400">
            <span>ALEMBIC APOTHECARY</span>
            <span className="text-emerald-400 font-mono">BATCH #01</span>
          </div>
          <div className="font-mono text-xs text-white tracking-widest uppercase">72-Hour Aging</div>
          <div className="text-[9px] text-amber-400 font-serif italic">Sensasi Hangat Kulit</div>
        </div>
        <div className="mt-2 flex items-center justify-between font-mono text-[9px] text-neutral-400">
          <span>EDISI TERBATAS</span>
          <span className="text-white font-mono">50 BOTOL / BATCH</span>
        </div>
      </div>

      <div ref={metaLeftRef} className="absolute left-6 sm:left-14 bottom-14 font-mono text-[9px] text-amber-500/70 uppercase tracking-widest hidden lg:block z-10 will-change-transform">
        <div className="p-2 border-l border-amber-500/40 bg-neutral-950/70 backdrop-blur-md rounded-r">
          <span className="block text-neutral-500 text-[8px]">FILOSOFI INTI</span>
          SOLIVAGANT ATELIER
        </div>
      </div>

      <div ref={metaRightRef} className="absolute right-6 sm:right-14 top-14 font-mono text-[9px] text-amber-500/70 uppercase tracking-widest hidden lg:block z-10 text-right will-change-transform">
        <div className="p-2 border-r border-amber-500/40 bg-neutral-950/70 backdrop-blur-md rounded-l">
          <span className="block text-neutral-500 text-[8px]">METODE ATELIER</span>
          HAND-CRAFTED PURITY
        </div>
      </div>

      <div className="pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-soft-light" style={{ backgroundImage: GRAIN }} aria-hidden="true" />

      <div className="page-container relative flex min-h-[85vh] flex-col items-center justify-center py-24 text-center z-10 pointer-events-none">
        <span className={revealClass('font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--accent)] flex items-center gap-2')}>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
          Manifesto Butik
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
        </span>

        <blockquote className="mt-8 max-w-3xl font-serif text-2xl leading-relaxed italic sm:text-3xl lg:text-4xl space-y-2">
          <span ref={line1Ref} className="block transition-all duration-150">
            &ldquo;Wewangian sejati tidak berteriak untuk mencari perhatian.
          </span>
          <span ref={line2Ref} className="block transition-all duration-150">
            Ia berbicara pelan melalui kehangatan kulit,
          </span>
          <span ref={line3Ref} className="block transition-all duration-150">
            meninggalkan jejak ingatan yang abadi.&rdquo;
          </span>
        </blockquote>

        <p className={revealClass('mt-8 max-w-xl font-sans text-xs sm:text-sm font-light leading-relaxed text-white/55')}>
          Setiap formula FRG Parfume diracik tangan dari distilasi bahan alami Nusantara dan belahan dunia. Diproduksi dalam batch terbatas untuk menjaga kemurnian dan kedalaman emosional aroma.
        </p>

        <div className="mt-14 h-px w-48 bg-white/15" aria-hidden="true">
          <div
            ref={progressBarRef}
            className="h-full bg-[var(--accent)] shadow-[0_0_12px_rgba(251,191,36,0.6)]"
            style={{ width: '0%' }}
          />
        </div>
      </div>
    </section>
  );
}
