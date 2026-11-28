import React from 'react';
import { MOCK_PRODUCTS } from '../../lib/mock-data.ts';
import { CatalogTable } from '../../components/admin/CatalogTable.tsx';
import { AdminHeaderTabs } from '../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../components/admin/AdminPageHeader.tsx';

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
      <AdminPageHeader section="dashboard" ctaHref="/admin/products/new" />
      <CatalogTable products={products} />
    </div>
  );
}
