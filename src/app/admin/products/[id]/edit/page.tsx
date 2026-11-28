import React from 'react';
import { notFound } from 'next/navigation';
import { MOCK_PRODUCTS } from '../../../../../lib/mock-data.ts';
import { getAllNotesWithUsage } from '../../../../../lib/notes-data.ts';
import { AdminPageHeader } from '../../../../../components/admin/AdminPageHeader.tsx';
import { ProductFormCoordinator } from '../../../../../components/admin/form/ProductFormCoordinator.tsx';
import type { Product } from '../../../../../types/index.ts';

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return MOCK_PRODUCTS.map((p) => ({ id: p.id }));
}

export const instant = false;

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const availableNotes = await getAllNotesWithUsage();

  let product: Product | undefined = MOCK_PRODUCTS.find(
    (p) => p.id === id || p.slug === id
  );

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured && !product) {
    try {
      const { createServerSupabaseClient } = await import('../../../../../lib/supabase/server.ts');
      const { mapSupabaseRowToProduct } = await import('../../../../../lib/catalog.ts');
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase
        .from('products')
        .select(`
          *,
          variants:product_variants(*),
          images:product_images(*),
          product_notes(
            note_type,
            display_name,
            story_tagline,
            story_paragraph,
            fragrance_notes(id, name)
          )
        `)
        .or(`id.eq.${id},slug.eq.${id}`)
        .single();

      if (data) {
        product = mapSupabaseRowToProduct(data as never);
      }
    } catch {
      // Fallback
    }
  }

  if (!product) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        section="editProduct"
        variant="form"
        breadcrumbParentHref="/admin"
        entityLabel={product.name}
      />

      <ProductFormCoordinator
        initialData={product}
        availableNotes={availableNotes}
      />
    </div>
  );
}
