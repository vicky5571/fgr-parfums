'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

function resolveAuroraModifier(pathname: string): string {
  if (pathname.startsWith('/catalog')) return 'storefront-aurora-catalog';
  if (pathname.startsWith('/products/')) return 'storefront-aurora-product';
  if (pathname.startsWith('/journal/')) return 'storefront-aurora-article';
  if (pathname.startsWith('/journal')) return 'storefront-aurora-journal';
  if (pathname.startsWith('/cart')) return 'storefront-aurora-cart';
  if (pathname.startsWith('/bespoke')) {
    return 'storefront-aurora-bespoke selection:bg-[var(--gold)] selection:text-[var(--gold-ink)]';
  }
  return '';
}

/** Shared pathname-reactive canvas preserving per-route aurora backdrops across pages and loading states. */
export function StorefrontSurface({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const modifier = resolveAuroraModifier(pathname);

  return (
    <div
      className={`min-h-screen bg-[var(--bg)] storefront-aurora ${modifier} text-[var(--ink)] flex flex-col transition-colors`.trim()}
    >
      {children}
    </div>
  );
}
