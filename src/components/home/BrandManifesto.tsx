'use client';

import React, { useEffect, useRef, useState } from 'react';

const GRAIN =
  'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 200 200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\' opacity=\'0.5\'/%3E%3C/svg%3E")';

export function BrandManifesto() {
  const sectionRef = useRef<HTMLElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const ringsRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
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
      setProgress(next);

      if (!reduced) {
        const drift = (next - 0.5) * 160;
        if (glowRef.current) {
          glowRef.current.style.transform = `translate3d(0, ${drift}px, 0)`;
        }
        if (ringsRef.current) {
          ringsRef.current.style.transform = `translate3d(0, ${drift * 0.4}px, 0)`;
        }
      }
    };

    const onScroll = () => {
      if (!inView || frame) return;
      frame = window.requestAnimationFrame(update);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) {
          setVisible(true);
          update();
        }
      },
      { threshold: 0.05 }
    );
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

  const reveal = reduced
    ? 'opacity-100 translate-y-0'
    : 'transition-all duration-1000 ease-out';
  const revealClass = (extra: string) =>
    `${reveal} ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'} ${extra}`;

  return (
    <section
      ref={sectionRef}
      className="relative isolate overflow-hidden border-b border-[var(--line)] bg-[#08080B]"
      aria-label="Manifesto Butik"
    >
      <div
        ref={glowRef}
        className="pointer-events-none absolute -inset-x-1/4 -top-1/4 h-[150%] will-change-transform"
        style={{
          background:
            'radial-gradient(ellipse 50% 55% at 50% 42%, color-mix(in srgb, var(--accent) 26%, transparent) 0%, transparent 72%)',
        }}
        aria-hidden="true"
      />

      <div
        ref={ringsRef}
        className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 800 800"
          className="h-[120%] w-[120%] opacity-[0.09]"
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1"
        >
          <circle cx="400" cy="400" r="120" />
          <circle cx="400" cy="400" r="220" />
          <circle cx="400" cy="400" r="320" />
          <path d="M400 40v720M40 400h720" />
        </svg>
      </div>

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-soft-light"
        style={{ backgroundImage: GRAIN }}
        aria-hidden="true"
      />

      <div className="page-container relative flex min-h-[85vh] flex-col items-center justify-center py-24 text-center">
        <span
          className={revealClass(
            'font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--accent)]'
          )}
        >
          Manifesto Butik
        </span>

        <blockquote
          className={revealClass(
            'mt-8 max-w-4xl font-serif text-2xl leading-relaxed text-white italic sm:text-3xl lg:text-4xl'
          )}
        >
          <span className="block">&ldquo;Wewangian sejati tidak berteriak untuk mencari perhatian.</span>
          <span className="block">Ia berbicara pelan melalui kehangatan kulit,</span>
          <span className="block">meninggalkan jejak ingatan yang abadi.&rdquo;</span>
        </blockquote>

        <p
          className={revealClass(
            'mt-8 max-w-xl font-sans text-xs sm:text-sm font-light leading-relaxed text-white/55'
          )}
        >
          Setiap formula FRG Parfume diracik tangan dari distilasi bahan alami Nusantara dan belahan dunia. Diproduksi dalam batch terbatas untuk menjaga kemurnian dan kedalaman emosional aroma.
        </p>

        <div className="mt-14 h-px w-48 bg-white/15" aria-hidden="true">
          <div
            className="h-full bg-[var(--accent)]"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}
