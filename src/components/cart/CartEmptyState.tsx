import React from 'react';
import Link from 'next/link';

export function CartEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center rounded-3xl border border-[var(--line)] bg-[var(--surface)]">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--bg)] text-[var(--accent)]">
        <svg
          className="w-8 h-8 stroke-current"
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      </div>

      <h2 className="font-serif text-2xl sm:text-3xl font-normal text-[var(--ink)] tracking-tight">
        Keranjang Belanja Kosong
      </h2>

      <p className="mt-3 max-w-md font-sans text-sm text-[var(--muted)] leading-relaxed">
        Anda belum menambahkan wewangian ke dalam pesanan. Jelajahi arsip formula dan temukan signature scent Anda.
      </p>

      <div className="mt-8">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-2 rounded-full border border-[var(--ink)] bg-[var(--ink)] px-8 py-3.5 font-mono text-xs uppercase tracking-widest text-[var(--bg)] hover:bg-transparent hover:text-[var(--ink)] transition-colors"
        >
          Jelajahi Koleksi Katalog →
        </Link>
      </div>
    </div>
  );
}
