import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Product } from '../../types/index.ts';
import { formatRupiah, getStartingPrice, getOverallProductStatus } from '../../lib/formatters.ts';

interface ProductCardProps {
  product: Product;
}

function getNoteColor(note: string): string {
  const n = note.toLowerCase();
  if (n.includes('citrus') || n.includes('lemon') || n.includes('grapefruit') || n.includes('bergamot') || n.includes('mandarin')) {
    return 'var(--f-citrus)';
  }
  if (n.includes('rose') || n.includes('jasmine') || n.includes('iris') || n.includes('violet') || n.includes('floral')) {
    return 'var(--f-floral)';
  }
  if (n.includes('sandalwood') || n.includes('cedar') || n.includes('oud') || n.includes('patchouli') || n.includes('vetiver') || n.includes('wood')) {
    return 'var(--f-woody)';
  }
  if (n.includes('cardamom') || n.includes('saffron') || n.includes('nutmeg') || n.includes('spice')) {
    return 'var(--f-spice)';
  }
  if (n.includes('vanilla') || n.includes('amber') || n.includes('sweet')) {
    return 'var(--f-sweet)';
  }
  return 'var(--f-green)';
}

export function ProductCard({ product }: ProductCardProps) {
  const startingPrice = getStartingPrice(product.variants);
  const status = getOverallProductStatus(product.variants);
  const primaryImage = product.images?.find((img) => img.isPrimary) || product.images?.[0];

  const statusConfig = {
    IN_STOCK: {
      text: 'READY',
      badgeClass: 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
      dotClass: 'bg-emerald-500',
    },
    PRE_ORDER: {
      text: 'PRE-ORDER',
      badgeClass: 'border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10',
      dotClass: 'bg-amber-500',
    },
    OUT_OF_STOCK: {
      text: 'HABIS',
      badgeClass: 'border-rose-500/40 text-rose-600 dark:text-rose-400 bg-rose-500/10',
      dotClass: 'bg-rose-500',
    },
  }[status];

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] transition-all duration-300 shadow-sm hover:shadow-md"
    >
      <div className="relative aspect-4/5 w-full overflow-hidden bg-[var(--bg)] p-6 flex items-center justify-center border-b border-[var(--line)]">
        {primaryImage ? (
          <Image
            src={primaryImage.imageUrl}
            alt={primaryImage.altText || product.name}
            width={320}
            height={400}
            className="h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-105"
            priority={product.isFeatured}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--muted)] font-serif">
            FRG
          </div>
        )}

        <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full border border-[var(--line)] px-2.5 py-1 backdrop-blur-md bg-[var(--surface)]/90 text-[var(--muted)]">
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
        <h3 className="font-serif text-xl font-normal text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors tracking-tight">
          {product.name}
        </h3>
        {product.tagline && (
          <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)] font-sans font-light leading-relaxed">
            {product.tagline}
          </p>
        )}

        {product.notes && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.notes.top.slice(0, 2).map((note) => (
              <span
                key={note}
                className="inline-flex items-center gap-1 rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink)] tracking-wider"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: getNoteColor(note) }}
                />
                {note}
              </span>
            ))}
            {product.notes.base.slice(0, 1).map((note) => (
              <span
                key={note}
                className="inline-flex items-center gap-1 rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink)] tracking-wider"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: getNoteColor(note) }}
                />
                {note}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto pt-4 flex items-baseline justify-between border-t border-[var(--line)]">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--muted)] block">
              Mulai dari
            </span>
            <span className="text-sm sm:text-base font-semibold text-[var(--ink)] font-mono">
              {formatRupiah(startingPrice)}
            </span>
          </div>
          <span className="text-xs font-medium text-[var(--muted)] group-hover:text-[var(--ink)] group-hover:translate-x-0.5 transition-all">
            Lihat Detail →
          </span>
        </div>
      </div>
    </Link>
  );
}
