'use client';

import React from 'react';
import Link from 'next/link';

interface InteractiveHoverButtonProps {
  href: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * MagicUI-style hover button adapted to FRG tokens.
 * A small accent dot expands to fill the pill while the label slides out
 * and a second label with an arrow slides in.
 */
export function InteractiveHoverButton({
  href,
  children,
  className = '',
}: InteractiveHoverButtonProps) {
  return (
    <Link
      href={href}
      className={`group relative inline-flex w-auto cursor-pointer items-center justify-center overflow-hidden rounded-full border border-[var(--line)] bg-[var(--bg)] p-2 px-7 text-center font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] transition-colors hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${className}`}
    >
      <div className="flex items-center justify-center gap-2">
        <span
          className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)] transition-transform duration-300 group-hover:scale-[100.8]"
          aria-hidden="true"
        />
        <span className="inline-block whitespace-nowrap transition-all duration-300 group-hover:translate-x-12 group-hover:opacity-0">
          {children}
        </span>
      </div>

      <span
        className="absolute inset-0 z-10 flex translate-x-12 items-center justify-center gap-2 px-7 text-[var(--bg)] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100"
        aria-hidden="true"
      >
        <span className="whitespace-nowrap">{children}</span>
        <svg
          className="h-3.5 w-3.5 shrink-0 stroke-current"
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </Link>
  );
}
