'use client';

import React from 'react';
import Link from 'next/link';

export interface MobileNavItem {
  label: string;
  href: string;
  active: boolean;
}

interface MobileIconNavProps {
  links: MobileNavItem[];
  onNavigate?: () => void;
}

function NavRouteIcon({ href }: { href: string }) {
  if (href === '/') {
    return (
      <svg className="h-4 w-4 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
        <path d="M9 21V12h6v9" />
      </svg>
    );
  }
  if (href.startsWith('/catalog')) {
    return (
      <svg className="h-4 w-4 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <rect x="6" y="7" width="12" height="14" rx="2" />
        <line x1="9" y1="13" x2="15" y2="13" />
      </svg>
    );
  }
  if (href.startsWith('/journal')) {
    return (
      <svg className="h-4 w-4 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" />
        <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" />
      </svg>
    );
  }
  return (
    <svg className="h-4 w-4 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2h4" />
      <path d="M10 2v5l-4.5 9.2A2.5 2.5 0 0 0 7.7 20h8.6a2.5 2.5 0 0 0 2.2-3.8L14 7V2" />
      <path d="M7.5 15h9" />
    </svg>
  );
}

export function MobileIconNav({ links, onNavigate }: MobileIconNavProps) {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="flex md:hidden items-center gap-1 min-[360px]:gap-1.5 sm:gap-2.5"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          onClick={onNavigate}
          aria-label={link.label}
          title={link.label}
          aria-current={link.active ? 'page' : undefined}
          className={`touch-target flex h-7 w-7 min-[360px]:h-8 min-[360px]:w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            link.active
              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
              : 'border-transparent text-[var(--muted)] hover:border-[var(--line)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
          }`}
        >
          <NavRouteIcon href={link.href} />
          <span className="sr-only">{link.label}</span>
        </Link>
      ))}
    </nav>
  );
}
