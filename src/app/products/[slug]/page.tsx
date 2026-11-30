import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { fetchLiveProducts, fetchLiveProductBySlug } from '../../../lib/catalog.ts';
import { ProductGallery } from '../../../components/product/ProductGallery.tsx';
import { ProductNotesTable } from '../../../components/product/ProductNotesTable.tsx';
import { NoteStoryScrollytelling } from '../../../components/product/NoteStoryScrollytelling.tsx';
import { ProductDetailClient } from '../../../components/product/ProductDetailClient.tsx';
import { ProductDetailHeader } from '../../../components/product/ProductDetailHeader.tsx';
import { Header } from '../../../components/common/Header.tsx';
import { SiteFooter } from '../../../components/common/SiteFooter.tsx';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchLiveProductBySlug(slug);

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
  const products = await fetchLiveProducts();
  return products.map((p) => ({ slug: p.slug }));
}

function ProductDetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="mb-8 h-4 w-48 rounded bg-[var(--line)]" />
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6">
          <div className="aspect-4/5 w-full rounded-3xl bg-[var(--surface)]" />
        </div>
        <div className="flex flex-col lg:col-span-6 gap-6">
          <div className="h-6 w-32 rounded bg-[var(--line)]" />
          <div className="h-16 w-3/4 rounded bg-[var(--line)]" />
          <div className="h-4 w-full rounded bg-[var(--line)]" />
          <div className="h-4 w-5/6 rounded bg-[var(--line)]" />
          <div className="mt-8 h-40 rounded-2xl bg-[var(--surface)]" />
        </div>
      </div>
    </div>
  );
}

async function ProductDetailContent({ params }: PageProps) {
  const { slug } = await params;
  const product = await fetchLiveProductBySlug(slug);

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
    <div className="min-h-screen bg-[var(--bg)] storefront-aurora storefront-aurora-product text-[var(--ink)] transition-colors">
      <Header showBackLink />

      <main className="page-container py-8 sm:py-12">
        <Suspense fallback={<ProductDetailSkeleton />}>
          <ProductDetailContent params={params} />
        </Suspense>
      </main>

      <SiteFooter className="mt-20" />
    </div>
  );
}
