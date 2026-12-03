import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { MOCK_PRODUCTS } from '../../../../../lib/mock-data.ts';
import { getAllNotesWithUsage } from '../../../../../lib/notes-data.ts';
import { isSupabaseConfigured } from '../../../../../lib/supabase/env.ts';
import { isValidUuid } from '../../../../../lib/supabase/ids.ts';
import { PRODUCT_SELECT_FIELDS, mapSupabaseRowToProduct, type SupabaseProductRow } from '../../../../../lib/catalog-mapper.ts';
import { AdminPageHeader } from '../../../../../components/admin/AdminPageHeader.tsx';
import { ProductFormCoordinator } from '../../../../../components/admin/form/ProductFormCoordinator.tsx';
import { AdminWorkspaceSkeleton } from '../../../../../components/skeletons/AdminSkeletons.tsx';
import type { Product } from '../../../../../types/index.ts';

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return MOCK_PRODUCTS.map((p) => ({ id: p.id }));
}

export const instant = false;

async function EditProductContent({ params }: EditProductPageProps) {
  const { id } = await params;
  const supabaseReady = isSupabaseConfigured();
  const availableNotes = await getAllNotesWithUsage({ useAuthClient: supabaseReady });

  let product: Product | undefined;

  if (supabaseReady) {
    const { createServerSupabaseClient, rethrowNextError } = await import('../../../../../lib/supabase/server.ts');
    try {
      const supabase = await createServerSupabaseClient();
      const baseQuery = supabase.from('products').select(PRODUCT_SELECT_FIELDS);
      const { data, error } = isValidUuid(id)
        ? await baseQuery.eq('id', id.trim()).maybeSingle()
        : await baseQuery.eq('slug', id).maybeSingle();

      if (!error && data) {
        product = mapSupabaseRowToProduct(data as unknown as SupabaseProductRow);
      }
    } catch (err) {
      rethrowNextError(err);
      // Transport error fallback only when connection fails
    }
  } else {
    product = MOCK_PRODUCTS.find((p) => p.id === id || p.slug === id);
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

export default function EditProductPage({ params }: EditProductPageProps) {
  return (
    <Suspense fallback={<AdminWorkspaceSkeleton showTabs={false} variant="editor" />}>
      <EditProductContent params={params} />
    </Suspense>
  );
}
