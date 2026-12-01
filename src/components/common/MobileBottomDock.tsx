'use client';

import React from 'react';
import Link from 'next/link';
import { NavLinkPending } from './NavLinkPending.tsx';

export interface MobileNavItem {
  label: string;
  href: string;
  active: boolean;
}

interface MobileBottomDockProps {
  links: MobileNavItem[];
  hidden?: boolean;
}

function DockRouteIcon({ href }: { href: string }) {
  if (href === '/') {
    return (
      <svg className="h-4 w-4 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
        <path d="M9 21V12h6v9" />
      </svg>
    );
  }
  if (href.startsWith('/catalog')) {
    return (
      <svg className="h-4 w-4 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <rect x="6" y="7" width="12" height="14" rx="2" />
        <line x1="9" y1="13" x2="15" y2="13" />
      </svg>
    );
  }
  if (href.startsWith('/journal')) {
    return (
      <svg className="h-4 w-4 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" />
        <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" />
      </svg>
    );
  }
  return (
    <svg className="h-4 w-4 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2h4" />
      <path d="M10 2v5l-4.5 9.2A2.5 2.5 0 0 0 7.7 20h8.6a2.5 2.5 0 0 0 2.2-3.8L14 7V2" />
      <path d="M7.5 15h9" />
    </svg>
  );
}

/** Persistent portrait mobile dock rendered as a Header sibling to avoid backdrop-filter fixed containment. */
export function MobileBottomDock({ links, hidden = false }: MobileBottomDockProps) {
  return (
    <nav
      aria-label="Mobile quick navigation"
      aria-hidden={hidden || undefined}
      inert={hidden}
      className={`mobile-bottom-dock fixed left-3 right-3 z-30 mx-auto max-w-[420px] grid grid-cols-4 gap-1 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/92 px-2 py-1.5 backdrop-blur-md [box-shadow:var(--panel-shadow)] transition-[transform,opacity,visibility] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none md:hidden ${
        hidden ? 'translate-y-6 opacity-0 pointer-events-none invisible' : 'translate-y-0 opacity-100 visible'
      }`}
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link.active ? 'page' : undefined}
          className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            link.active
              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'
              : 'border-transparent text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
          }`}
        >
          <NavLinkPending variant="dock" />
          <DockRouteIcon href={link.href} />
          <span className="max-w-full truncate font-mono text-[9px] min-[360px]:text-[10px] uppercase tracking-[0.08em] leading-none">
            {link.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}
