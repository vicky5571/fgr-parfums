# Implementation Plan: Typography and Visual Identity Adaptation

- **Status:** Approved (Execution-Ready)
- **Date:** 2026-11-18
- **Spec:** `docs/superpowers/specs/2026-11-18-typography-visual-identity-design.md`
- **Refs:** ADR-0002, Spec-0001, Spec-0002

---

## 1. Overview & Strategy

Implementation Plan ini merinci penyelarasan tipografi dan identitas visual wewangian mewah untuk **FRG Parfume** berbasis acuan *haute perfumery* (Rhen Atelier). Sistem ini mengintegrasikan `Playfair Display` (Display Serif), `Atkinson Hyperlegible` (Body Sans), dan gaya label apotek wewangian (*Apothecary Labels*) secara native via `next/font/google` dan Tailwind CSS v4 tanpa dependensi runtime eksternal.

---

## 2. File Manifest & LOC Budget (<250 LOC Rule)

| File Path | Tanggung Jawab / Deskripsi | Estimasi LOC |
| :--- | :--- | :--- |
| `src/app/layout.tsx` | Root layout mengimpor Google Fonts & CSS variable binding | ~35 LOC |
| `src/app/globals.css` | Tailwind v4 `@theme inline` mapping untuk `--font-serif` & `--font-sans` | ~35 LOC |
| `src/components/catalog/HeroSection.tsx` | Penyelarasan headline hero dengan `font-serif` | ~35 LOC |
| `src/components/catalog/ProductCard.tsx` | Penyelarasan nama parfum, deskripsi, dan badge varian apotek | ~115 LOC |
| `src/components/product/FragrancePyramidVisual.tsx` | Penyelarasan label piramida aroma (*Top, Heart, Base*) | ~115 LOC |
| `src/components/product/VariantSelector.tsx` | Penyelarasan tombol varian ukuran botol | ~60 LOC |
| `src/app/products/[slug]/page.tsx` | Penyelarasan judul wewangian detail dan deskripsi naratif | ~125 LOC |

---

## 3. Phased Implementation Roadmap

### Phase 1: Root Typography Infrastructure Setup
- [ ] **Task 1.1:** Perbarui `src/app/layout.tsx`:
  - Ganti `Geist` dan `Geist_Mono` dengan `Playfair_Display` dan `Atkinson_Hyperlegible`.
  - Konfigurasikan weights (`Playfair`: 400, 500, 600, 700; `Atkinson`: 400, 700).
  - Tautkan CSS variables `--font-playfair` dan `--font-atkinson` pada elemen `<html>`.
- [ ] **Task 1.2:** Perbarui `src/app/globals.css`:
  - Petakan `--font-serif: var(--font-playfair), Georgia, serif;` dan `--font-sans: var(--font-atkinson), sans-serif;` ke blok `@theme inline`.
  - Tetapkan default font body: `font-family: var(--font-sans);`.
- [ ] **Gate 1:** Jalankan `npm run build:check` → Pastikan font terunduh dan terkompilasi tanpa error.

### Phase 2: Public Showcase Components Alignment
- [ ] **Task 2.1:** Perbarui `src/components/catalog/HeroSection.tsx`:
  - Terapkan `font-serif tracking-tight` pada headline utama.
  - Terapkan `font-mono tracking-[0.25em] uppercase text-xs text-amber-400` pada sub-header.
- [ ] **Task 2.2:** Perbarui `src/components/catalog/ProductCard.tsx`:
  - Terapkan `font-serif` pada nama parfum.
  - Terapkan `tracking-[0.18em] uppercase text-[11px]` pada badge ukuran dan ketersediaan stok.
- [ ] **Task 2.3:** Perbarui `src/components/product/FragrancePyramidVisual.tsx`:
  - Terapkan gaya label apotek wewangian (`TOP NOTES`, `HEART NOTES`, `BASE NOTES`).
- [ ] **Task 2.4:** Perbarui `src/components/product/VariantSelector.tsx` & `src/app/products/[slug]/page.tsx`:
  - Selaraskan judul wewangian dengan `font-serif font-normal` dan deskripsi naratif dengan `font-sans leading-relaxed`.
- [ ] **Gate 2:** Jalankan `npm run drift:check` → Pastikan semua file < 250 LOC.

### Phase 3: Final Verification & Evidence Audit
- [ ] **Task 3.1:** Jalankan `npm run drift:check` (verifikasi semua file < 250 LOC).
- [ ] **Task 3.2:** Jalankan `npm test` (verifikasi seluruh 19 unit test eksisting tetap lulus 100%).
- [ ] **Task 3.3:** Jalankan `npm run build:check` (verifikasi 18 rute Next.js static prerender sukses).


