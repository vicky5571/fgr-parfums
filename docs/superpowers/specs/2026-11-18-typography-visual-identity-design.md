# Spec-0003: Typography and Visual Identity Adaptation

- **Status:** Approved
- **Date:** 2026-11-18
- **Refs:** ADR-0002, Spec-0001, Spec-0002

---

## 1. Executive Summary

Spesifikasi ini mendefinisikan implementasi sistem tipografi dan identitas visual wewangian mewah untuk **FRG Parfume** yang diadaptasi dari acuan parfum butik/artisanal (*Rhen Atelier*). Sistem ini mengintegrasikan:
1. **Primary Display Font (`Playfair Display`):** Serif klasik elegan untuk judul, nama produk, dan logo brand.
2. **Primary Body Font (`Atkinson Hyperlegible`):** Sans-serif humanis dengan tingkat keterbacaan (*legibility*) maksimal untuk deskripsi produk dan cerita bahan baku aroma.
3. **Apothecary Micro-Labels:** Gaya label botol laboratorium/parfum independen (*all-caps, letter-spacing lebar 0.2em - 0.3em*) untuk badge status, piramida notes, dan varian ukuran.

---

## 2. Typography Matrix & Visual Hierarchy

### 2.1 Display Layer (`font-serif`)
* **Font Family:** `Playfair Display`, Georgia, serif.
* **Weights:** `400` (Regular), `500` (Medium), `600` (Semi-bold).
* **Styles:** Normal & Italic.
* **Penerapan Elemen:**
  - Header Logo Brand: *"FRG PARFUME"*
  - Hero Section Headline: *"Haute Perfumery yang Menyimpan Ingatan"*
  - Judul Produk di Katalog & Halaman Detail: `h1`, `h2`, `h3`
  - Tagline Wewangian (*"Warm, Woody, and Timeless Elegance"*)

### 2.2 Body & Narrative Layer (`font-sans`)
* **Font Family:** `Atkinson Hyperlegible`, system-ui, sans-serif.
* **Weights:** `400` (Regular), `700` (Bold).
* **Line Height:** `leading-relaxed` (1.6 - 1.7).
* **Penerapan Elemen:**
  - Deskripsi naratif parfum di halaman detail.
  - Teks penjelasan bahan baku wewangian Nusantara.
  - Paragraf deskripsi di card katalog.
  - Teks antarmuka umum dan navigasi menu.

### 2.3 Apothecary Label Layer (`tracking-[0.2em] uppercase font-mono`)
* **Karakter Visual:** Huruf kapital bersih, ukuran kecil (10px - 12px), dengan spasi antar-karakter sangat lebar.
* **Penerapan Elemen:**
  - Badge Varian Botol: `30 ML`, `50 ML`, `DISCOVERY SET`
  - Badge Status Stok: `READY STOCK`, `PRE-ORDER`, `OUT OF STOCK`
  - Label Piramida Aroma: `TOP NOTES`, `HEART NOTES`, `BASE NOTES`
  - Kategori Gender: `UNISEX`, `FOR MEN`, `FOR WOMEN`
  - Indikator Teknis: `LONGEVITY: 8-10 JAM`, `SILLAGE: MODERATE`

---

## 3. Implementation Blueprint

### 3.1 Next.js Google Fonts Integration (`src/app/layout.tsx`)

```tsx
import type { Metadata } from "next";
import { Playfair_Display, Atkinson_Hyperlegible } from "next/font/google";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const atkinsonHyperlegible = Atkinson_Hyperlegible({
  variable: "--font-atkinson",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${playfairDisplay.variable} ${atkinsonHyperlegible.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-neutral-950 text-neutral-100">
        {children}
      </body>
    </html>
  );
}
```

### 3.2 Tailwind CSS v4 Theme Mapping (`src/app/globals.css`)

```css
@import "tailwindcss";

:root {
  --background: #0a0a0a;
  --foreground: #ededed;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-serif: var(--font-playfair), Georgia, "Times New Roman", serif;
  --font-sans: var(--font-atkinson), "Segoe UI", system-ui, sans-serif;
  --font-label: Arial, "Helvetica Neue", Helvetica, sans-serif;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-sans);
}
```

---

## 4. Component Refinement Manifest (<250 LOC Invariant)

Semua komponen yang diselaraskan tetap mematuhi batas < 250 LOC:

1. **`HeroSection.tsx`:** Menggunakan `font-serif tracking-tight font-normal` untuk headline utama, dan `font-mono tracking-[0.25em] text-xs uppercase text-amber-400` untuk sub-header.
2. **`ProductCard.tsx`:** Menggunakan `font-serif text-xl` untuk nama parfum, serta `tracking-[0.18em] uppercase text-[11px]` untuk badge ketersediaan dan ukuran.
3. **`FragrancePyramidVisual.tsx`:** Menggunakan gaya apothecary label untuk penandaan `TOP NOTES`, `HEART NOTES`, dan `BASE NOTES`.
4. **`VariantSelector.tsx`:** Menampilkan tombol ukuran botol dengan presisi tipografi clean dan harga berbobot jelas.
5. **`src/app/products/[slug]/page.tsx`:** Judul wewangian menggunakan `font-serif text-3xl sm:text-4xl font-normal text-neutral-100`.

---

## 5. Acceptance Criteria

- [ ] **AC-1 (Font Optimizer Integration):** `Playfair_Display` dan `Atkinson_Hyperlegible` diimpor melalui `next/font/google` di `src/app/layout.tsx` dengan CSS variable bindings.
- [ ] **AC-2 (Tailwind Theme Token):** Token `--font-serif` dan `--font-sans` aktif di `src/app/globals.css` dan menjadi standar bawaan `body`.
- [ ] **AC-3 (Display Typography):** Judul utama, nama parfum, dan logo brand tampil dengan font serif editorial yang anggun.
- [ ] **AC-4 (Body Legibility):** Deskripsi produk dan penjelasan aroma tampil dengan font sans-serif Atkinson Hyperlegible yang sangat nyaman dibaca.
- [ ] **AC-5 (Apothecary Labels):** Badge varian, status stok, dan label piramida aroma tampil dengan gaya label botol wewangian (*all-caps & high-tracking*).
- [ ] **AC-6 (Build & Zero CLS):** Next.js Turbopack build sukses mengompilasi font tanpa error (`npm run build:check`).
- [ ] **AC-7 (LOC & Drift Invariant):** Semua file kode mematuhi batas < 250 LOC (`npm run drift:check` lolos).
- [ ] **AC-8 (Unit Tests):** Seluruh 19 unit test eksisting tetap lolos 100% (`npm test` lolos).

---

## 6. Explicit Non-Goals (Out of Scope)

- Mengubah skema database PostgreSQL Supabase atau logika pemesanan WhatsApp.
- Mengubah struktur data SSOT di `src/types/index.ts`.
- Menambahkan file font manual di luar sistem resmi `next/font/google`.



