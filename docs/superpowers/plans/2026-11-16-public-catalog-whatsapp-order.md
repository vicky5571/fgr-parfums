# Implementation Plan: Public Catalog & WhatsApp Order Generator

- **Status:** Approved (Execution-Ready)
- **Date:** 2026-11-16
- **Spec:** `docs/superpowers/specs/2026-11-16-public-catalog-whatsapp-order-design.md`
- **Refs:** ADR-0001

---

## 1. Overview & Execution Strategy

Plan ini merinci langkah implementasi modular untuk fitur Katalog Publik dan Generator Pemesanan WhatsApp untuk FGR Parfums. 
Sesuai prinsip **Test-Driven Development (TDD)** dan **Strangler Pattern (<250 LOC)**, pengerjaan dibagi menjadi 5 fase berurutan dengan checkpoint verifikasi otomatis pada setiap langkah.

---

## 2. File Manifest & LOC Budget (<250 LOC Rule)

| File Path | Tanggung Jawab / Deskripsi | Estimasi LOC |
| :--- | :--- | :--- |
| `src/lib/formatters.ts` | Pure functions format mata uang Rupiah & kalkulasi harga awal | ~35 LOC |
| `src/lib/whatsapp.ts` | Pure functions generator teks dan URL pemesanan WhatsApp | ~60 LOC |
| `tests/formatters.test.ts` | Unit tests untuk currency & price helpers | ~40 LOC |
| `tests/whatsapp.test.ts` | Unit tests untuk WhatsApp generator & encoding resilience | ~65 LOC |
| `src/lib/catalog.ts` | Adapter data katalog & mock database seed data | ~120 LOC |
| `src/components/catalog/HeroSection.tsx` | Visual hero banner branding FGR Parfums | ~50 LOC |
| `src/components/catalog/CategoryFilter.tsx` | Filter button group kategori parfum (Unisex, Men, Women) | ~45 LOC |
| `src/components/catalog/FragranceNoteFilter.tsx` | Filter pills untuk notes piramida aroma | ~60 LOC |
| `src/components/catalog/ProductCard.tsx` | Card produk katalog dengan preview harga & badge stok | ~80 LOC |
| `src/app/page.tsx` | Coordinator page beranda / katalog publik | ~85 LOC |
| `src/components/product/ProductGallery.tsx` | Galeri foto botol & kemasan parfum | ~65 LOC |
| `src/components/product/FragrancePyramidVisual.tsx` | Visual piramida Top, Middle, Base notes | ~70 LOC |
| `src/components/product/VariantSelector.tsx` | Selector ukuran varian (30ml, 50ml) interaktif | ~60 LOC |
| `src/components/product/WhatsAppOrderButton.tsx` | Tombol CTA order langsung WhatsApp sesuai varian | ~60 LOC |
| `src/app/products/[slug]/page.tsx` | Coordinator page detail produk | ~95 LOC |

---

## 3. Phased Implementation Roadmap

### Phase 1: Pure Logic, Formatters & Unit Tests (Test-First)
- [ ] **Task 1.1:** Buat `src/lib/formatters.ts`:
  - `formatRupiah(amount: number): string`
  - `getStartingPrice(variants?: ProductVariant[]): number`
  - `getOverallProductStatus(variants?: ProductVariant[]): AvailabilityStatus`
- [ ] **Task 1.2:** Buat `src/lib/whatsapp.ts`:
  - `generateWhatsAppOrderText(payload: WhatsAppOrderPayload, storeName?: string): string`
  - `generateWhatsAppOrderUrl(payload: WhatsAppOrderPayload, config: WhatsAppConfig): string`
- [ ] **Task 1.3:** Buat test suite di `tests/formatters.test.ts` & `tests/whatsapp.test.ts`:
  - Test format angka desimal, angka nol, dan rentang harga varian.
  - Test validitas format link WhatsApp, encoding karakter khusus (spasi, simbol, baris baru), serta deteksi status pre-order.
- [ ] **Gate 1:** Jalankan `npm test` → Wajib `pass 100%, fail 0`.

### Phase 2: Catalog Data Layer & High-Quality Perfume Mock Data
- [ ] **Task 2.1:** Buat `src/lib/catalog.ts`:
  - Fungsi `getAllProducts()` dan `getProductBySlug(slug: string)`.
  - Fungsi `getAllFragranceNotes()` dan `filterProducts(category, note)`.
  - Definisi 4 varian parfum realistis khas FGR Parfums:
    1. *Santal Royal* (Unisex, Woody Warm) — Top: Cardamom, Middle: Iris, Base: Sandalwood, Cedar.
    2. *Velvet Rose* (Women, Floral Sensual) — Top: Bergamot, Middle: Damask Rose, Base: Amber, Vanilla.
    3. *Citrus Mirage* (Men, Fresh Clean) — Top: Lemon, Grapefruit, Middle: Sea Salt, Sage, Base: Vetiver, Musk.
    4. *Noir Elixir* (Unisex, Amber Oud) — Top: Saffron, Middle: Oud, Rose, Base: Patchouli, Leather (Status: Pre-Order).
- [ ] **Gate 2:** Jalankan `npm run drift:check` → Pastikan skema data mematuhi SSOT `src/types/index.ts`.

### Phase 3: Public Catalog UI Components & Home Page
- [ ] **Task 3.1:** Buat `src/components/catalog/HeroSection.tsx`.
- [ ] **Task 3.2:** Buat `src/components/catalog/CategoryFilter.tsx`.
- [ ] **Task 3.3:** Buat `src/components/catalog/FragranceNoteFilter.tsx`.
- [ ] **Task 3.4:** Buat `src/components/catalog/ProductCard.tsx`.
- [ ] **Task 3.5:** Update `src/app/page.tsx` menjadi coordinator katalog terintegrasi.
- [ ] **Gate 3:** Jalankan `npm run build:check` → Pastikan halaman `/` berhasil dikompilasi statis tanpa error TypeScript.

### Phase 4: Product Detail Page & Dynamic WhatsApp Order Flow
- [ ] **Task 4.1:** Buat `src/components/product/ProductGallery.tsx`.
- [ ] **Task 4.2:** Buat `src/components/product/FragrancePyramidVisual.tsx`.
- [ ] **Task 4.3:** Buat `src/components/product/VariantSelector.tsx` (pemilihan 30ml/50ml interaktif).
- [ ] **Task 4.4:** Buat `src/components/product/WhatsAppOrderButton.tsx` (reaktif terhadap varian & status stok).
- [ ] **Task 4.5:** Buat `src/app/products/[slug]/page.tsx` (coordinator detail produk & handling `notFound()`).
- [ ] **Gate 4:** Jalankan `npm run build:check` → Pastikan route dynamic `/products/[slug]` lolos kompilasi build Next.js.

### Phase 5: Final Non-Negotiable Verification & Drift Audit
- [ ] **Task 5.1:** Jalankan `npm run drift:check` (verifikasi semua file < 250 LOC).
- [ ] **Task 5.2:** Jalankan `npm test` (verifikasi seluruh unit tests).
- [ ] **Task 5.3:** Jalankan `npm run build:check` (verifikasi Next.js Turbopack build 0 error).


