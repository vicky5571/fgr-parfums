# Handover: Rhen Atelier Minimalist Product Card Implementation

- **Status:** Execution-Ready
- **Date:** 2026-11-18
- **Spec:** `docs/superpowers/specs/2026-11-18-rhen-atelier-product-card-design.md`
- **Plan:** `docs/superpowers/plans/2026-11-18-rhen-atelier-product-card.md`
- **Refs:** ADR-0005, Spec-0006

---

## 1. Executive Summary

Dokumen ini berisi kode pengganti *exact* dan panduan eksekusi presisi untuk merombak `src/components/catalog/ProductCard.tsx` menjadi kartu produk minimalis borderless ala *Rhen Atelier* (`rhenatelier.store`). Sesi implementasi dapat langsung menerapkan kode di bawah ini tanpa perlu mendesain ulang.

---

## 2. File Manifest & One-Line Purpose

1. `src/components/catalog/ProductCard.tsx` — Komponen kartu produk katalog: foto potret 4:5 dengan ambient mood spotlight, 0 stiker badge mengambang, dan hirarki 4 baris tipografi tenang.

---

## 3. Numbered Execution Order

1. **Langkah 1:** Buka `src/components/catalog/ProductCard.tsx`.
2. **Langkah 2:** Ganti seluruh konten file dengan kode pengganti exact di Bagian 4.
3. **Langkah 3:** Jalankan `npm run drift:check` untuk memverifikasi LOC (<90 LOC).
4. **Langkah 4:** Jalankan `npm test` untuk memverifikasi fungsionalitas katalog.
5. **Langkah 5:** Jalankan `npm run build:check` untuk verifikasi TypeScript dan prerender halaman.

---

## 4. Exact Replacement Code (`src/components/catalog/ProductCard.tsx`)

```tsx
import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Product, FragrancePyramid } from '../../types/index.ts';
import { formatRupiah, getStartingPrice, getOverallProductStatus } from '../../lib/formatters.ts';

interface ProductCardProps {
  product: Product;
}

function getMoodSpotlight(notes?: FragrancePyramid): string {
  if (!notes) {
    return 'radial-gradient(circle at 50% 65%, rgba(26, 0, 170, 0.22) 0%, rgba(12, 12, 16, 0.98) 75%)';
  }
  const allNotes = [...notes.top, ...notes.middle, ...notes.base].join(' ').toLowerCase();

  if (allNotes.includes('rose') || allNotes.includes('jasmine') || allNotes.includes('floral')) {
    return 'radial-gradient(circle at 50% 65%, rgba(154, 116, 224, 0.25) 0%, rgba(15, 10, 18, 0.98) 75%)';
  }
  if (allNotes.includes('oud') || allNotes.includes('sandalwood') || allNotes.includes('cedar') || allNotes.includes('wood')) {
    return 'radial-gradient(circle at 50% 65%, rgba(222, 126, 82, 0.25) 0%, rgba(20, 12, 8, 0.98) 75%)';
  }
  if (allNotes.includes('vanilla') || allNotes.includes('amber') || allNotes.includes('sweet')) {
    return 'radial-gradient(circle at 50% 65%, rgba(190, 144, 195, 0.25) 0%, rgba(18, 10, 18, 0.98) 75%)';
  }
  return 'radial-gradient(circle at 50% 65%, rgba(26, 0, 170, 0.25) 0%, rgba(10, 10, 16, 0.98) 75%)';
}

export function ProductCard({ product }: ProductCardProps) {
  const startingPrice = getStartingPrice(product.variants);
  const status = getOverallProductStatus(product.variants);
  const primaryImage = product.images?.find((img) => img.isPrimary) || product.images?.[0];
  const primaryVariant = product.variants?.[0];
  const hasMultipleVariants = (product.variants?.length || 0) > 1;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col h-full overflow-hidden transition-all duration-300"
    >
      {/* 4:5 Portrait Image Container with Ambient Mood Spotlight */}
      <div
        className="relative aspect-4/5 w-full overflow-hidden rounded-xl p-6 flex items-center justify-center border border-[var(--line)]/50"
        style={{ background: getMoodSpotlight(product.notes) }}
      >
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
          <div className="flex h-full w-full items-center justify-center text-[var(--muted)] font-serif text-2xl">
            FRG
          </div>
        )}
      </div>

      {/* 4-Line Rhen Atelier Clean Typography Hierarchy */}
      <div className="flex flex-col pt-3.5 pb-2 gap-1">
        {/* Line 1: Category & Gender (+ Status Flag) */}
        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)] font-light">
          Eau de Parfum · {product.category}
          {status === 'PRE_ORDER' && <span className="ml-1.5 text-amber-500 font-semibold">[PO]</span>}
          {status === 'OUT_OF_STOCK' && <span className="ml-1.5 text-rose-500 font-semibold">[Habis]</span>}
        </p>

        {/* Line 2: Product Name Serif */}
        <h3 className="font-serif text-xl sm:text-2xl font-normal text-[var(--ink)] tracking-tight leading-snug group-hover:text-[var(--accent)] transition-colors">
          {product.name}
        </h3>

        {/* Line 3: Format & Price Inline */}
        <p className="font-sans text-xs text-[var(--muted)] font-light">
          Eau de Parfum {primaryVariant?.size || '30 ml'} · {hasMultipleVariants ? 'Mulai ' : ''}{formatRupiah(startingPrice)}
        </p>

        {/* Line 4: Signature Atelier Blue Link */}
        <div className="pt-0.5">
          <span className="inline-block font-sans text-xs font-medium text-[var(--accent)] group-hover:underline transition-all">
            Lihat produk
          </span>
        </div>
      </div>
    </Link>
  );
}
```

---

## 5. Explicit "Do Not Touch" List

| File / Modul | Alasan Dilindungi |
| :--- | :--- |
| `src/types/index.ts` | SSOT domain entities (Product, Variant) tidak boleh diubah. |
| `src/app/products/[slug]/page.tsx` | Halaman detail wewangian tetap menjadi pusat informasi lengkap aroma & visual piramida 3 lapis. |
| `src/lib/whatsapp.ts` | Generator URL dan format checkout WhatsApp sudah tervalidasi 100%. |

---

## 6. Acceptance Criteria Checklist

- [ ] `ProductCard.tsx` menyusut dari ~140 LOC menjadi < 90 LOC.
- [ ] Foto botol disajikan dalam kontainer potret 4:5 dengan latar belakang ambient radial spotlight gradient.
- [ ] 0 badge/stiker menutupi bagian atas foto botol.
- [ ] Tepat 4 baris teks bersih di bawah gambar: Kategori/Gender, Nama Parfum Playfair, Format & Harga, dan `Lihat produk`.
- [ ] `npm run drift:check` lolos (`✅ No drift detected`).
- [ ] `npm test` lolos (19/19 tests passed).
- [ ] `npm run build:check` lolos kompilasi Turbopack tanpa error.

