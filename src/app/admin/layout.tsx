import React, { Suspense } from 'react';
import Link from 'next/link';
import {
  AdminHeaderBadge,
  AdminHeaderControls,
} from '../../components/admin/AdminHeaderControls.tsx';
import { AdminFooter } from '../../components/admin/AdminFooter.tsx';
import { AdminMustChangePasswordBanner } from '../../components/admin/AdminMustChangePasswordBanner.tsx';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col font-sans transition-colors">
      <header className="sticky top-0 z-40 safe-top border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 sm:gap-4 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <Link href="/admin" className="whitespace-nowrap shrink-0 font-serif text-base sm:text-lg font-bold tracking-wider text-[var(--gold)]">
              FGR BACKOFFICE
            </Link>
            <AdminHeaderBadge />
          </div>

          <AdminHeaderControls />
        </div>
      </header>

      <main className="mx-auto max-w-7xl w-full flex-1 px-4 sm:px-6 py-6 sm:py-8">
        <Suspense fallback={null}>
          <AdminMustChangePasswordBanner />
        </Suspense>
        {children}
      </main>

      <AdminFooter />
    </div>
  );
}
