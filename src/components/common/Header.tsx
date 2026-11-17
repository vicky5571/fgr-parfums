import React from 'react';
import Link from 'next/link';
import { ThemeSwitcher } from './ThemeSwitcher.tsx';

interface HeaderProps {
  showBackLink?: boolean;
}

export function Header({ showBackLink = false }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md transition-colors">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="font-serif text-lg sm:text-xl font-normal tracking-[0.2em] text-[var(--ink)] hover:opacity-80 transition"
          >
            FRG PARFUME
          </Link>
          <span className="hidden md:inline-block font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--muted)] border-l border-[var(--line)] pl-6">
            Haute Parfumerie
          </span>
        </div>

        <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm">
          {showBackLink ? (
            <Link
              href="/"
              className="text-[var(--muted)] hover:text-[var(--ink)] transition-colors font-medium text-xs"
            >
              ← Kembali ke Katalog
            </Link>
          ) : (
            <a
              href="#katalog"
              className="text-[var(--muted)] hover:text-[var(--ink)] transition-colors font-medium text-xs"
            >
              Katalog
            </a>
          )}

          <span className="hidden sm:inline-block rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[var(--muted)]">
            WhatsApp Order Ready
          </span>

          <ThemeSwitcher />
        </nav>
      </div>
    </header>
  );
}
