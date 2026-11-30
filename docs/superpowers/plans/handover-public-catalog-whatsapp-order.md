# Handover: Public Catalog & WhatsApp Order Flow

- **Status:** Execution-Ready
- **Date:** 2026-11-16
- **Spec:** `docs/superpowers/specs/2026-11-16-public-catalog-whatsapp-order-design.md`
- **Plan:** `docs/superpowers/plans/2026-11-16-public-catalog-whatsapp-order.md`

---

## 1. Executive Handover Summary

Dokumen ini adalah instruksi eksekusi presisi untuk sesi implementasi berikutnya. Semua keputusan arsitektur, skema relasional, dan spesifikasi telah dikunci dan disetujui. Sesi berikutnya dapat langsung mengeksekusi instruksi di bawah ini tanpa perlu mendesain ulang.

---

## 2. File Manifest & One-Line Purpose

1. `src/types/index.ts` — Single Source of Truth (SSOT) domain types & interfaces.
2. `src/lib/formatters.ts` — Pure functions pemformat mata uang Rupiah dan kalkulasi rentang harga varian.
3. `src/lib/whatsapp.ts` — Pure functions pembuat teks pesanan dan link URL WhatsApp aman encoding.
4. `tests/formatters.test.ts` — Unit tests untuk fungsi pemformatan mata uang dan harga.
5. `tests/whatsapp.test.ts` — Unit tests untuk pembentukan URL dan format pesan WhatsApp.
6. `src/lib/catalog.ts` — Data adapter penyedia daftar produk, filter aroma, dan mock dataset parfum.
7. `src/components/catalog/HeroSection.tsx` — Komponen UI banner visual utama beranda.
8. `src/components/catalog/CategoryFilter.tsx` — Komponen UI selector kategori produk (All, Unisex, Men, Women).
9. `src/components/catalog/FragranceNoteFilter.tsx` — Komponen UI selector filter piramida aroma.
10. `src/components/catalog/ProductCard.tsx` — Komponen UI kartu produk dengan indikator harga termurah & ketersediaan stok.
11. `src/app/page.tsx` — Coordinator page untuk katalog publik beranda (<250 LOC).
12. `src/components/product/ProductGallery.tsx` — Komponen UI galeri visual foto botol dan kemasan.
13. `src/components/product/FragrancePyramidVisual.tsx` — Komponen UI visual piramida aroma (Top, Middle, Base).
14. `src/components/product/VariantSelector.tsx` — Komponen UI pemilihan ukuran varian reaktif.
15. `src/components/product/WhatsAppOrderButton.tsx` — Komponen UI tombol CTA pemesanan WhatsApp.
16. `src/app/products/[slug]/page.tsx` — Coordinator page detail produk (<250 LOC).

---

## 3. Current Code Snippets (Baseline)

### 3.1 `src/app/page.tsx` (Current Default Starter)
```tsx
import Image from "next/image";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        {/* Next.js default boilerplate */}
      </main>
    </div>
  );
}
```

### 3.2 `src/types/index.ts` (SSOT Reference — DO NOT DUPLICATE)
```typescript
export const AVAILABILITY_STATUSES = ['IN_STOCK', 'OUT_OF_STOCK', 'PRE_ORDER'] as const;
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number];

export const GENDER_CATEGORIES = ['UNISEX', 'MEN', 'WOMEN'] as const;
export type GenderCategory = (typeof GENDER_CATEGORIES)[number];

export interface ProductVariant {
  id: string;
  productId: string;
  name: string;
  sizeMl?: number;
  price: number;
  status: AvailabilityStatus;
  sku?: string;
  displayOrder: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  description: string;
  category: GenderCategory;
  longevity?: string;
  sillage?: string;
  isFeatured: boolean;
  isActive: boolean;
  variants?: ProductVariant[];
  images?: ProductImage[];
  notes?: FragrancePyramid;
}
```

---

## 4. Exact Change Instructions

### Step 1: Implement `src/lib/formatters.ts`
* **Action:** Create new file.
* **Code:**
```typescript
import { ProductVariant, AvailabilityStatus } from '../types/index.ts';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getStartingPrice(variants?: ProductVariant[]): number {
  if (!variants || variants.length === 0) return 0;
  return Math.min(...variants.map((v) => v.price));
}

export function getOverallProductStatus(variants?: ProductVariant[]): AvailabilityStatus {
  if (!variants || variants.length === 0) return 'OUT_OF_STOCK';
  if (variants.some((v) => v.status === 'IN_STOCK')) return 'IN_STOCK';
  if (variants.some((v) => v.status === 'PRE_ORDER')) return 'PRE_ORDER';
  return 'OUT_OF_STOCK';
}
```

### Step 2: Implement `src/lib/whatsapp.ts`
* **Action:** Create new file.
* **Code:**
```typescript
import { WhatsAppOrderPayload, WhatsAppConfig } from '../types/index.ts';
import { formatRupiah } from './formatters.ts';

export function generateWhatsAppOrderText(
  payload: WhatsAppOrderPayload,
  storeName: string = 'FGR Parfums'
): string {
  const priceFormatted = formatRupiah(payload.totalPrice || payload.unitPrice * payload.qty);
  const statusNote = payload.isPreOrder ? '\n⚠️ *Status Pesanan:* PRE-ORDER (Estimasi Pengiriman 3-7 Hari)' : '';

  return `Halo ${storeName}, saya ingin memesan wewangian berikut:

*Detail Pesanan:*
• Produk: ${payload.productName}
• Varian: ${payload.variantName}
• Jumlah: ${payload.qty} botol
• Harga: ${priceFormatted}${statusNote}

*Data Pembeli:*
• Nama: ${payload.customerName || ''}
• Alamat Pengiriman: ${payload.shippingAddress || ''}
• Catatan Tambahan: ${payload.notes || '-'}

Mohon konfirmasi ketersediaan dan total ongkos kirimnya. Terima kasih!`;
}

export function generateWhatsAppOrderUrl(
  payload: WhatsAppOrderPayload,
  config: WhatsAppConfig
): string {
  const cleanPhone = config.phoneNumber.replace(/[^0-9]/g, '');
  const text = generateWhatsAppOrderText(payload, config.storeName);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}
```

### Step 3: Implement Unit Tests
* **Action:** Create `tests/formatters.test.ts` and `tests/whatsapp.test.ts`.
* **Verification:** Run `npm test` and assert 0 failures.

### Step 4: Implement Data Layer & Seed Dataset in `src/lib/catalog.ts`
* **Action:** Create file containing signature scents (Santal Royal, Velvet Rose, Citrus Mirage, Noir Elixir).

### Step 5: Implement Catalog UI Components & Update `src/app/page.tsx`
* **Action:** Create components under `src/components/catalog/` and replace `src/app/page.tsx` boilerplate.

### Step 6: Implement Product Detail UI Components & `src/app/products/[slug]/page.tsx`
* **Action:** Create components under `src/components/product/` and `src/app/products/[slug]/page.tsx`.

---

## 5. Explicit "Do Not Touch" List

| File / Folder | Alasan Dilindungi |
| :--- | :--- |
| `AGENTS.md` | Prime directives & invariants - jangan diubah tanpa persetujuan user. |
| `scripts/drift-check.ts` | Invariant validator - sudah terkonfigurasi dan stabil. |
| `docs/adr/0001-catalog-and-availability-schema.md` | Keputusan arsitektur terkunci. |
| `docs/superpowers/specs/2026-11-16-public-catalog-whatsapp-order-design.md` | Spesifikasi terkunci. |
| `tsconfig.json` | Sudah terkonfigurasi dengan `"allowImportingTsExtensions": true`. |

---

## 6. Numbered Execution Order (For Next Session)

1. **Verify Baseline:**
   ```bash
   npm run drift:check
   npm test
   npm run build:check
   ```
2. **Execute Phase 1 (Pure Logic & Tests):**
   * Create `src/lib/formatters.ts` and `src/lib/whatsapp.ts`.
   * Create `tests/formatters.test.ts` and `tests/whatsapp.test.ts`.
   * Run `npm test` → Ensure pass.
3. **Execute Phase 2 (Catalog Data Layer):**
   * Create `src/lib/catalog.ts` with mock data aligned to `src/types/index.ts`.
   * Run `npm run drift:check` → Ensure pass.
4. **Execute Phase 3 (Catalog UI & Home Page):**
   * Create `src/components/catalog/HeroSection.tsx`, `CategoryFilter.tsx`, `FragranceNoteFilter.tsx`, `ProductCard.tsx`.
   * Update `src/app/page.tsx`.
   * Run `npm run build:check` → Ensure pass.
5. **Execute Phase 4 (Product Detail & Dynamic Selector):**
   * Create `src/components/product/ProductGallery.tsx`, `FragrancePyramidVisual.tsx`, `VariantSelector.tsx`, `WhatsAppOrderButton.tsx`.
   * Create `src/app/products/[slug]/page.tsx`.
   * Run `npm run build:check` → Ensure pass.
6. **Execute Phase 5 (Final Gates & Commit):**
   * Run `npm run drift:check && npm test && npm run build:check`.
   * Commit work with conventional commit format.

---

## 7. Acceptance Criteria Checklist

- [ ] `formatRupiah()` menghasilkan format IDR yang tepat.
- [ ] `generateWhatsAppOrderUrl()` menghasilkan URL `https://wa.me/...` valid dengan encoding karakter khusus yang aman.
- [ ] Semua file kode di bawah 250 LOC (`npm run drift:check` lulus).
- [ ] Seluruh unit test lulus (`npm test` 0 failure).
- [ ] Next.js build sukses (`npm run build:check` 0 error).


