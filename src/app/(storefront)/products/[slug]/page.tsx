import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCachedLiveProducts, getCachedLiveProductBySlug } from '../../../../lib/storefront-cache.ts';
import { ProductGallery } from '../../../../components/product/ProductGallery.tsx';
import { ProductNotesTable } from '../../../../components/product/ProductNotesTable.tsx';
import { NoteStoryScrollytelling } from '../../../../components/product/NoteStoryScrollytelling.tsx';
import { ProductDetailClient } from '../../../../components/product/ProductDetailClient.tsx';
import { ProductDetailHeader } from '../../../../components/product/ProductDetailHeader.tsx';
import { ProductDetailSkeleton } from '../../../../components/skeletons/ProductDetailSkeleton.tsx';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getCachedLiveProductBySlug(slug);

  if (!product) {
    return {
      title: 'Fragrance Not Found — FGR Parfums',
    };
  }

  return {
    title: `${product.name} — FGR Parfums`,
    description: product.description,
  };
}

export async function generateStaticParams() {
  const products = await getCachedLiveProducts();
  return products.map((p) => ({ slug: p.slug }));
}

async function ProductDetailContent({ params }: PageProps) {
  const { slug } = await params;
  const product = await getCachedLiveProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Visual Gallery */}
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        {/* Editorial product story & order form */}
        <div className="flex flex-col lg:col-span-6">
          <ProductDetailHeader product={product} />

          <div className="mt-10">
            <ProductNotesTable
              notes={product.notes}
              noteStories={product.noteStories}
              longevity={product.longevity}
              sillage={product.sillage}
            />
          </div>

          <div className="mt-10">
            <ProductDetailClient product={product} />
          </div>
        </div>
      </div>

      <NoteStoryScrollytelling product={product} />
    </>
  );
}

export default function ProductDetailPage({ params }: PageProps) {
  return (
    <main className="page-container py-8 sm:py-12 mb-20">
      <Suspense fallback={<ProductDetailSkeleton />}>
        <ProductDetailContent params={params} />
      </Suspense>
    </main>
  );
}
