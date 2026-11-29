import React, { Suspense } from 'react';
import { MOCK_PRODUCTS } from '../../lib/mock-data.ts';
import { isSupabaseConfigured } from '../../lib/supabase/env.ts';
import { PRODUCT_SELECT_FIELDS, mapSupabaseRowToProduct, type SupabaseProductRow } from '../../lib/catalog-mapper.ts';
import { CatalogTable } from '../../components/admin/CatalogTable.tsx';
import { AdminHeaderTabs } from '../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';
import type { Product } from '../../types/index.ts';

async function AdminCatalogContent() {
  let products: Product[] = MOCK_PRODUCTS;

  if (isSupabaseConfigured()) {
    const { createServerSupabaseClient, rethrowNextError } = await import('../../lib/supabase/server.ts');
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_SELECT_FIELDS)
        .order('created_at', { ascending: false });

      if (!error && data) {
        products = (data as unknown as SupabaseProductRow[]).map(mapSupabaseRowToProduct);
      }
    } catch (err) {
      rethrowNextError(err);
      // Fallback to MOCK_PRODUCTS on transport failure
    }
  }

  return <CatalogTable products={products} />;
}

export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="dashboard" ctaHref="/admin/products/new" />
      <Suspense fallback={<div className="h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
        <AdminCatalogContent />
      </Suspense>
    </div>
  );
}
