import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MOCK_PRODUCTS } from '../../../../../lib/mock-data.ts';
import { getAllCategories } from '../../../../../lib/categories.ts';
import { getAllNotesWithUsage } from '../../../../../lib/notes-data.ts';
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
  const [categories, availableNotes] = await Promise.all([
    getAllCategories(),
    getAllNotesWithUsage(),
  ]);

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
      <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
        <Link href="/admin" className="hover:text-[var(--ink)]">
          Katalog
        </Link>
        <span>/</span>
        <span className="text-[var(--gold)] font-medium">Edit: {product.name}</span>
      </div>

      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--ink)]">
          Edit Wewangian: {product.name}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
          Perbarui data formula, varian botol, harga, atau piramida aroma.
        </p>
      </div>

      <ProductFormCoordinator
        initialData={product}
        availableCategories={categories}
        availableNotes={availableNotes}
      />
    </div>
  );
}
