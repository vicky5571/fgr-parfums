# Handover: Typography and Visual Identity System Adaptation

- **Status:** Execution-Ready
- **Date:** 2026-11-18
- **Spec:** `docs/superpowers/specs/2026-11-18-typography-visual-identity-design.md`
- **Plan:** `docs/superpowers/plans/2026-11-18-typography-visual-identity.md`
- **Refs:** ADR-0002, Spec-0001, Spec-0002

---

## 1. Executive Handover Summary

Dokumen ini memuat instruksi eksekusi presisi untuk menerapkan sistem tipografi *haute perfumery* (Playfair Display + Atkinson Hyperlegible + Apothecary Labels) ke dalam FGR Parfums. Sesi implementasi berikutnya dapat langsung mengeksekusi kode berdasarkan instruksi ini tanpa mendesain ulang.

---

## 2. File Manifest & One-Line Purpose

1. `src/app/layout.tsx` — Root layout Next.js untuk deklarasi font Google Fonts dan CSS variables binding.
2. `src/app/globals.css` — Root CSS dengan mapping token `@theme inline` Tailwind CSS v4.
3. `src/components/catalog/HeroSection.tsx` — Headline visual utama katalog beranda.
4. `src/components/catalog/ProductCard.tsx` — Kartu etalase produk parfum.
5. `src/components/product/FragrancePyramidVisual.tsx` — Visual piramida aroma (Top, Heart, Base).
6. `src/components/product/VariantSelector.tsx` — Selector ukuran varian botol.
7. `src/app/products/[slug]/page.tsx` — Halaman detail parfum publik.

---

## 3. Exact Current Code & Change Instructions

### 3.1 `src/app/layout.tsx`
* **Current Snippet:**
```tsx
import { Geist, Geist_Mono } from "next/font/google";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});
```

* **Exact Replacement Code:**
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

export const metadata: Metadata = {
  title: "FGR Parfums — Official Store",
  description: "Koleksi wewangian elegan dan berkarakter dari FGR Parfums",
};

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

### 3.2 `src/app/globals.css`
* **Current Snippet:**
```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}
```

* **Exact Replacement Code:**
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

## 4. Explicit "Do Not Touch" List

| File / Modul | Alasan Dilindungi |
| :--- | :--- |
| `src/types/index.ts` | SSOT domain types — tidak berhubungan dengan styling visual. |
| `src/actions/` & `src/lib/` | Server actions, logic WhatsApp, dan mutasi katalog database. |
| `supabase/` | Migrasi database PostgreSQL dan data seed. |
| `scripts/drift-check.ts` | Invariant checker. |

---

## 5. Numbered Execution Order

1. **Langkah 1: Terapkan Konfigurasi Root**
   * Edit `src/app/layout.tsx` dan `src/app/globals.css` sesuai cuplikan di atas.
   * Jalankan `npm run build:check` untuk memverifikasi compiler mengunduh font lokal.
2. **Langkah 2: Terapkan Tipografi pada Komponen Katalog**
   * Perbarui `HeroSection.tsx`: Pastikan headline menggunakan `font-serif tracking-tight`.
   * Perbarui `ProductCard.tsx`: Pastikan judul produk memakai `font-serif font-normal` dan badge memakai `tracking-[0.18em] uppercase`.
3. **Langkah 3: Terapkan Tipografi pada Halaman Detail**
   * Perbarui `FragrancePyramidVisual.tsx`: Berikan format all-caps berjarak lebar pada label notes.
   * Perbarui `VariantSelector.tsx` & `src/app/products/[slug]/page.tsx`.
4. **Langkah 4: Verifikasi Akhir & Commit**
   * Jalankan `npm run drift:check && npm test && npm run build:check`.
   * Lakukan commit git sesuai konvensi.

---

## 6. Acceptance Criteria Checklist

- [ ] `Playfair_Display` dan `Atkinson_Hyperlegible` ter-bundle otomatis tanpa request font eksternal.
- [ ] Teks judul produk dan logo tampil dengan font serif editorial.
- [ ] Teks deskripsi dan narasi tampil dengan font sans Atkinson Hyperlegible yang sangat nyaman dibaca.
- [ ] Badge varian dan label piramida aroma mengusung gaya label apotek wewangian (*high letter-spacing uppercase*).
- [ ] Seluruh file tetap < 250 LOC (`npm run drift:check` lolos).
- [ ] Seluruh 19 unit tests lulus 100% (`npm test` lolos).
- [ ] Build Turbopack Next.js sukses 18/18 static pages (`npm run build:check` lolos).


