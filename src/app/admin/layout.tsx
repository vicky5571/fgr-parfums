import React from 'react';
import Link from 'next/link';
import { logoutAdminAction } from '../../actions/auth.ts';
import { ThemeSwitcher } from '../../components/common/ThemeSwitcher.tsx';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col font-sans transition-colors">
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-serif text-lg font-bold tracking-wider text-[var(--gold)]">
              FRG BACKOFFICE
            </Link>
            <span className="hidden sm:inline-block rounded-full bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium border border-[var(--line)] text-[var(--muted)]">
              Katalog &amp; Stok
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm">
            <ThemeSwitcher />

            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--muted)] hover:text-[var(--gold)] transition"
            >
              Lihat Etalase Publik ↗
            </Link>

            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink)]/85 transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
              >
                Keluar
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl w-full flex-1 px-6 py-8">
        {children}
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--bg)] py-6 text-center text-xs text-[var(--muted)]">
        FRG Parfume Backoffice Management System &copy; 2026
      </footer>
    </div>
  );
}
