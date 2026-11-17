import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Product } from '../../types/index.ts';
import { formatRupiah, getStartingPrice, getOverallProductStatus } from '../../lib/formatters.ts';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const startingPrice = getStartingPrice(product.variants);
  const status = getOverallProductStatus(product.variants);
  const primaryImage = product.images?.find((img) => img.isPrimary) || product.images?.[0];

  const statusConfig = {
    IN_STOCK: {
      text: 'READY',
      badgeClass: 'bg-emerald-950/80 text-emerald-400 border-emerald-500/30',
      dotClass: 'bg-emerald-400',
    },
    PRE_ORDER: {
      text: 'PRE-ORDER',
      badgeClass: 'bg-amber-950/80 text-amber-400 border-amber-500/30',
      dotClass: 'bg-amber-400',
    },
    OUT_OF_STOCK: {
      text: 'HABIS',
      badgeClass: 'bg-rose-950/80 text-rose-400 border-rose-500/30',
      dotClass: 'bg-rose-400',
    },
  }[status];

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900/60 transition hover:border-amber-500/40 hover:bg-neutral-900/90 shadow-lg hover:shadow-amber-500/5"
    >
      <div className="relative aspect-4/5 w-full overflow-hidden bg-neutral-950 p-6 flex items-center justify-center">
        {primaryImage ? (
          <Image
            src={primaryImage.imageUrl}
            alt={primaryImage.altText || product.name}
            width={320}
            height={400}
            className="h-full w-full object-contain transition duration-500 group-hover:scale-105"
            priority={product.isFeatured}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-neutral-600 font-serif">
            FRG
          </div>
        )}

        <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full border px-2.5 py-1 backdrop-blur-md bg-neutral-950/70 border-neutral-700 text-neutral-300">
          <span className="font-mono text-[9px] uppercase tracking-[0.2em]">{product.category}</span>
        </div>

        <div
          className={`absolute top-3 right-3 flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] tracking-[0.18em] backdrop-blur-md ${statusConfig.badgeClass}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusConfig.dotClass}`} />
          {statusConfig.text}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-serif text-xl font-normal text-neutral-100 group-hover:text-amber-400 transition tracking-normal">
          {product.name}
        </h3>
        {product.tagline && (
          <p className="mt-1.5 line-clamp-2 text-xs text-neutral-400 font-sans font-light leading-relaxed">
            {product.tagline}
          </p>
        )}

        {product.notes && (
          <div className="mt-3 flex flex-wrap gap-1">
            {product.notes.top.slice(0, 2).map((note) => (
              <span
                key={note}
                className="rounded bg-neutral-800/80 px-2 py-0.5 font-mono text-[10px] text-neutral-400 tracking-wider"
              >
                {note}
              </span>
            ))}
            {product.notes.base.slice(0, 1).map((note) => (
              <span
                key={note}
                className="rounded bg-neutral-800/80 px-2 py-0.5 font-mono text-[10px] text-amber-400/80 tracking-wider"
              >
                {note}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-4 flex items-baseline justify-between border-t border-neutral-800/60">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-neutral-500 block">
              Mulai dari
            </span>
            <span className="text-sm sm:text-base font-semibold text-amber-400 font-mono">
              {formatRupiah(startingPrice)}
            </span>
          </div>
          <span className="text-xs font-medium text-neutral-400 group-hover:text-neutral-200 group-hover:translate-x-0.5 transition">
            Lihat Detail →
          </span>
        </div>
      </div>
    </Link>
  );
}
