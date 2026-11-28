import React from 'react';
import Link from 'next/link';
import { MOCK_PRODUCTS } from '../../lib/mock-data.ts';
import { CatalogTable } from '../../components/admin/CatalogTable.tsx';
import { AdminHeaderTabs } from '../../components/admin/AdminHeaderTabs.tsx';

export default async function AdminDashboardPage() {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  let products = MOCK_PRODUCTS;

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('../../lib/supabase/server.ts');
      const { mapSupabaseRowToProduct } = await import('../../lib/catalog.ts');
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from('products')
        .select(`
          *,
          variants:product_variants(*),
          images:product_images(*),
          product_notes(
            note_type,
            fragrance_notes(id, name)
          )
        `)
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        products = data.map((row) => mapSupabaseRowToProduct(row as never));
      }
    } catch {
      // Fallback to MOCK_PRODUCTS
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
            Katalog &amp; Status Stok
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
            Kelola ketersediaan stok varian 30ml/50ml secara instan dan arsip produk.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex items-center justify-center rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)]"
        >
          + Tambah Wewangian
        </Link>
      </div>

      <CatalogTable products={products} />
    </div>
  );
}
