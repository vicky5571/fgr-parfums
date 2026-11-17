import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllProducts, getProductBySlug } from '../../../lib/catalog.ts';
import { ProductGallery } from '../../../components/product/ProductGallery.tsx';
import { FragrancePyramidVisual } from '../../../components/product/FragrancePyramidVisual.tsx';
import { ProductDetailClient } from '../../../components/product/ProductDetailClient.tsx';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);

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
  const products = getAllProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100">
      <header className="sticky top-0 z-30 border-b border-neutral-900 bg-neutral-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="font-serif text-xl font-normal tracking-[0.2em] text-amber-400">
            FRG PARFUME
          </Link>
          <Link
            href="/"
            className="text-xs sm:text-sm font-medium text-neutral-400 transition hover:text-amber-400"
          >
            ← Kembali ke Katalog
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 sm:py-12">
        <nav className="mb-6 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-neutral-500">
          <Link href="/" className="hover:text-neutral-300">
            Katalog
          </Link>
          <span>/</span>
          <span className="text-neutral-400">{product.category}</span>
          <span>/</span>
          <span className="text-amber-400 font-medium">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Visual Gallery */}
          <div className="lg:col-span-6">
            <ProductGallery images={product.images} productName={product.name} />
          </div>

          {/* Product Info & Order Form */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-neutral-800 bg-neutral-900 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-300">
                {product.category}
              </span>
              {product.isFeatured && (
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-400">
                  Signature Scent
                </span>
              )}
            </div>

            <div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-neutral-100 tracking-tight">
                {product.name}
              </h1>
              {product.tagline && (
                <p className="mt-2 font-serif italic text-amber-400/90 text-sm sm:text-base font-normal">
                  {product.tagline}
                </p>
              )}
            </div>

            <p className="font-sans text-sm sm:text-base text-neutral-300 leading-relaxed font-light">
              {product.description}
            </p>

            <ProductDetailClient product={product} />
          </div>
        </div>

        {/* Fragrance Pyramid Section */}
        <div className="mt-16">
          <FragrancePyramidVisual
            notes={product.notes}
            longevity={product.longevity}
            sillage={product.sillage}
          />
        </div>
      </main>

      <footer className="mt-20 border-t border-neutral-900 bg-neutral-950 py-10 text-center text-xs text-neutral-500 font-sans">
        <p className="mx-auto max-w-7xl px-6">
          &copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.
        </p>
      </footer>
    </div>
  );
}
