'use client';

import React from 'react';
import { useLinkStatus } from 'next/link';

interface NavLinkPendingProps {
  variant?: 'dock' | 'underline' | 'ring';
}

/**
 * Renders subtle pending navigation indicator while an ancestor Next.js <Link> is navigating.
 * Uses a 100ms delay so instant Router Cache transitions do not flash.
 */
export function NavLinkPending({ variant = 'underline' }: NavLinkPendingProps) {
  const { pending } = useLinkStatus();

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
