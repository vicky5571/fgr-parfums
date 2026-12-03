'use client';

import React from 'react';
import { useLinkStatus } from 'next/link';

export const MOBILE_DRAWER_LINK_CLASS =
  'relative flex items-center justify-between rounded-lg px-2 -mx-2 py-2 font-mono text-xs uppercase tracking-wider transition-[color,background-color,transform] duration-150 active:scale-[0.99] active:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

interface NavLinkPendingProps {
  variant?: 'dock' | 'underline' | 'ring' | 'drawer';
}

/**
 * Renders subtle pending navigation indicator while an ancestor Next.js <Link> is navigating.
 * Uses a 100ms delay for bar/ring badges so instant Router Cache transitions do not flash;
 * the mobile drawer variant fades in immediately so touch taps feel responsive.
 */
export function NavLinkPending({ variant = 'underline' }: NavLinkPendingProps) {
  const { pending } = useLinkStatus();

  if (variant === 'drawer') {
    return (
      <>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[var(--gold)] transition-opacity duration-100 motion-reduce:transition-none ${
            pending ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] border-[var(--line)] border-t-[var(--gold)] border-r-[var(--gold)] animate-spin motion-reduce:animate-[spin_6s_linear_infinite] transition-opacity duration-100 motion-reduce:transition-none ${
            pending ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </>
    );
  }

  if (variant === 'dock') {
    return (
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-2 top-0.5 flex items-center justify-center transition-opacity duration-150 motion-reduce:transition-none ${
          pending ? 'delay-100 opacity-100' : 'opacity-0'
        }`}
      >
        <span className="h-[2px] w-full rounded-full bg-[var(--gold)] animate-pulse motion-reduce:animate-none" />
      </span>
    );
  }

  if (variant === 'ring') {
    return (
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-full border-2 border-[var(--gold)] transition-opacity duration-150 motion-reduce:transition-none ${
          pending ? 'delay-100 opacity-100 animate-pulse motion-reduce:animate-none' : 'opacity-0'
        }`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[var(--gold)] transition-opacity duration-150 motion-reduce:transition-none ${
        pending ? 'delay-100 opacity-100 animate-pulse motion-reduce:animate-none' : 'opacity-0'
      }`}
    />
  );
}
