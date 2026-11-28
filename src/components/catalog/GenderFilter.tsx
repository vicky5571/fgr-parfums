'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { Gender } from '../../types/index.ts';

interface GenderFilterProps {
  selectedGender: string;
  onSelectGender: (gender: string) => void;
}

const GENDER_TABS: ReadonlyArray<{ key: 'ALL' | Gender; label: string }> = [
  { key: 'ALL', label: 'Semua Gender' },
  { key: 'UNISEX', label: 'Unisex' },
  { key: 'MEN', label: 'Pria' },
  { key: 'WOMEN', label: 'Wanita' },
];

/**
 * Editorial gender tab filter with a shared gliding active indicator.
 * The active underline glides and resizes across tabs on click and resize
 * using CSS transform transitions with zero external dependencies.
 */
export function GenderFilter({ selectedGender, onSelectGender }: GenderFilterProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [indicatorStyle, setIndicatorStyle] = useState({
    x: 0,
    y: 0,
    width: 0,
    opacity: 0,
  });

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const updateIndicator = () => {
      const activeButton = tabRefs.current[selectedGender];
      if (activeButton) {
        setIndicatorStyle({
          x: activeButton.offsetLeft,
          y: activeButton.offsetTop + activeButton.offsetHeight - 1,
          width: activeButton.offsetWidth,
          opacity: 1,
        });
      }
    };

    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [selectedGender, isMounted]);

  return (
    <div className="relative flex flex-wrap items-center gap-x-9 gap-y-3 border-b border-[var(--line)] pb-3">
      {GENDER_TABS.map((tab) => {
        const isActive = selectedGender === tab.key;
        return (
          <button
            key={tab.key}
            ref={(el) => {
              tabRefs.current[tab.key] = el;
            }}
            type="button"
            onClick={() => onSelectGender(tab.key)}
            className={`relative pb-3 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              isActive ? 'text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
            aria-pressed={isActive}
          >
            {tab.label}
            {!isMounted && isActive && (
              <span className="absolute bottom-0 left-0 right-0 h-px bg-[var(--accent)]" />
            )}
          </button>
        );
      })}

      {isMounted && (
        <span
          className="pointer-events-none absolute left-0 top-0 h-px bg-[var(--accent)] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{
            transform: `translate3d(${indicatorStyle.x}px, ${indicatorStyle.y}px, 0)`,
            width: `${indicatorStyle.width}px`,
            opacity: indicatorStyle.opacity,
          }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
