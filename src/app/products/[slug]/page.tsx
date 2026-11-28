import React, { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { fetchLiveProducts, fetchLiveProductBySlug } from '../../../lib/catalog.ts';
import { ProductGallery } from '../../../components/product/ProductGallery.tsx';
import { ProductNotesTable } from '../../../components/product/ProductNotesTable.tsx';
import { NoteStoryScrollytelling } from '../../../components/product/NoteStoryScrollytelling.tsx';
import { ProductDetailClient } from '../../../components/product/ProductDetailClient.tsx';
import { Header } from '../../../components/common/Header.tsx';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchLiveProductBySlug(slug);

  if (!product) {
    return {
      title: 'Wewangian Tidak Ditemukan — FRG Parfume',
    };
  }

  return {
    title: `${product.name} — FRG Parfume`,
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
      <nav className="mb-8 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--ink)] transition-colors">
          Katalog
        </Link>
        <span>/</span>
        <span className="text-[var(--muted)]">{product.gender || product.category}</span>
        <span>/</span>
        <span className="text-[var(--accent)] font-medium">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Visual Gallery */}
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        {/* Editorial product story & order form */}
        <div className="flex flex-col lg:col-span-6">
          <div className="mb-7 text-[var(--accent)]" aria-hidden="true">
            <svg
              width="46"
              height="46"
              viewBox="0 0 48 48"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M24 43V22" />
              <path d="M24 35c-7 0-12-5-13-13 8 0 13 5 13 13Z" />
              <path d="M24 29c7 0 12-5 13-13-8 0-13 5-13 13Z" />
              <path d="M24 22c-5-3-7-9-5-15 5 3 7 9 5 15Z" />
              <path d="M24 22c5-3 7-9 5-15-5 3-7 9-5 15Z" />
              <path d="M24 22c0-6 3-10 8-12 0 6-3 10-8 12Z" />
              <path d="M13 43h22" />
            </svg>
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--muted)]">
            {product.gender || product.category} · Eau de Parfum · {product.variants?.[0]?.name ?? '30 ml'}
          </p>

          <h1 className="mt-4 font-serif text-5xl font-normal tracking-tight text-[var(--ink)] sm:text-6xl lg:text-7xl">
            {product.name}
          </h1>

          {product.tagline && (
            <p className="mt-4 font-serif text-lg font-normal italic text-[var(--muted)]">
              {product.tagline}
            </p>
          )}

          <p className="mt-6 font-sans text-sm sm:text-base font-light leading-relaxed text-[var(--muted)]">
            {product.description}
          </p>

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

      <footer className="mt-20 border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <div className="page-container">
          <p>&copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.</p>
        </div>
      </footer>
    </div>
  );
}
