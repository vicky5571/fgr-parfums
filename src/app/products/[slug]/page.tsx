import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getAllProducts, getProductBySlug } from '../../../lib/catalog.ts';
import { ProductGallery } from '../../../components/product/ProductGallery.tsx';
import { FragrancePyramidVisual } from '../../../components/product/FragrancePyramidVisual.tsx';
import { ProductDetailClient } from '../../../components/product/ProductDetailClient.tsx';
import { Header } from '../../../components/common/Header.tsx';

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
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header showBackLink />

      <main className="mx-auto max-w-7xl px-6 py-8 sm:py-12">
        <nav className="mb-6 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--ink)] transition-colors">
            Katalog
          </Link>
          <span>/</span>
          <span className="text-[var(--muted)]">{product.category}</span>
          <span>/</span>
          <span className="text-[var(--accent)] font-medium">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          {/* Visual Gallery */}
          <div className="lg:col-span-6">
            <ProductGallery images={product.images} productName={product.name} />
          </div>

          {/* Product Info & Order Form */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--muted)]">
                {product.category}
              </span>
              {product.isFeatured && (
                <span className="rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
                  Signature Scent
                </span>
              )}
            </div>

            <div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-[var(--ink)] tracking-tight">
                {product.name}
              </h1>
              {product.tagline && (
                <p className="mt-2 font-serif italic text-[var(--accent)] text-sm sm:text-base font-normal">
                  {product.tagline}
                </p>
              )}
            </div>

            <p className="font-sans text-sm sm:text-base text-[var(--muted)] leading-relaxed font-light">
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

      <footer className="mt-20 border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans">
        <p className="mx-auto max-w-7xl px-6">
          &copy; 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.
        </p>
      </footer>
    </div>
  );
}
