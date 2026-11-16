import React from 'react';
import Link from 'next/link';
import { logoutAdminAction } from '../../actions/auth.ts';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans">
      <header className="sticky top-0 z-40 border-b border-neutral-900 bg-neutral-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-serif text-lg font-bold tracking-wider text-amber-400">
              FRG BACKOFFICE
            </Link>
            <span className="hidden sm:inline-block rounded-full bg-neutral-900 px-2.5 py-0.5 text-[11px] font-medium border border-neutral-800 text-neutral-400">
              Katalog & Stok
            </span>
          </div>

          <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm">
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-neutral-400 hover:text-amber-400 transition"
            >
              Lihat Etalase Publik ↗
            </Link>

            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="rounded-lg border border-neutral-800 bg-neutral-900/80 px-3 py-1.5 text-xs font-medium text-neutral-300 transition hover:border-rose-500/40 hover:bg-rose-950/40 hover:text-rose-300 cursor-pointer"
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

      <footer className="border-t border-neutral-900 bg-neutral-950 py-6 text-center text-xs text-neutral-600">
        FRG Parfume Backoffice Management System &copy; 2026
      </footer>
    </div>
  );
}
