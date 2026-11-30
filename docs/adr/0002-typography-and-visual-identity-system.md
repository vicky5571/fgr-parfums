# ADR-0002: Typography and Visual Identity System Adaptation

- **Status:** Accepted
- **Date:** 2026-11-18
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, Spec-0001, Spec-0002

---

## 1. Context & Business Problem

Sebagai brand wewangian artisanal (haute perfumery), daya tarik visual dan tone of voice tipografi **FGR Parfums** memegang peranan krusial dalam membangun persepsi kemewahan (*perceived value*) dan kepercayaan pembeli. 

Website acuan (*benchmark*) seperti `rhenatelier.store` menerapkan tipografi 3 lapis yang harmonis:
1. **Display Font:** Serif editorial bernuansa klasik elegan untuk nama brand, judul wewangian, dan headline emosional.
2. **Body Font:** Sans-serif humanis dengan keterbacaan tinggi (*high legibility*) untuk deskripsi wewangian, cerita bahan baku (*fragrance notes*), dan artikel.
3. **Label & Micro-Copy:** Sans-serif teknis berkarakter huruf kapital dengan spasi lebar (*high letter-spacing*) ala label botol laboratorium/apotek wewangian (*apothecary chic*).

Masalah keputusan: Bagaimana mengintegrasikan sistem tipografi ini ke dalam Next.js (App Router) dan Tailwind CSS v4 dengan performa optimal (Core Web Vitals), zero cumulative layout shift (CLS), tanpa dependensi runtime pihak ketiga, dan mudah diaplikasikan secara konsisten di seluruh komponen aplikasi.

---

## 2. Options Considered

### Option A (Dipilih): Native `next/font/google` Integration
* Menggunakan `Playfair_Display` dan `Atkinson_Hyperlegible` langsung dari modul bawaan `next/font/google`.
* Font diunduh dan di-host lokal saat proses build static Next.js (`npm run build`).
* Menginjeksikan CSS variables (`--font-playfair`, `--font-atkinson`) ke elemen `<html>`, lalu dipetakan ke token `@theme inline` di `src/app/globals.css`.
* Untuk label mikro, menggunakan font stack sistem (*Helvetica / Arial*) dengan utilitas Tailwind CSS (`uppercase tracking-[0.2em] font-mono` atau `font-label`).
* **Kelebihan:**
  - Zero external network requests saat runtime.
  - Zero Cumulative Layout Shift (CLS) karena Next.js menginjeksi fallback font otomatis yang presisi.
  - 100% compliant dengan privasi data (GDPR-safe, tidak mengirim IP pengguna ke Google).
* **Kekurangan:** Memerlukan konfigurasi token `@theme` yang tepat pada Tailwind CSS v4.

### Option B: External Google Fonts `<link>` Tag
* Memuat font secara eksternal melalui tag `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?...">` di `<head>`.
* **Kelebihan:** Sederhana, persis seperti web HTML statis konvensional.
* **Kekurangan:** Menambah dependensi jaringan pihak ketiga, memperlambat *First Contentful Paint* (FCP) jika koneksi lemot, dan rentan FOUT (*Flash of Unstyled Text*).

### Option C: Self-Hosted File Statis WOFF2 di `public/fonts/`
* Mengunduh file `.woff2` secara manual ke folder `public/` dan menuliskan `@font-face` di CSS.
* **Kelebihan:** Independen dari API Google Fonts.
* **Kekurangan:** Beban operasional konversi format font, ukuran repositori git membengkak, dan kehilangan fitur optimasi otomatis Next.js font preload.

---

## 3. Trade-Off Matrix

| Kriteria Evaluasi | Opsi A (`next/font/google`) [WINNER] | Opsi B (External CDN Link) | Opsi C (Manual Static WOFF2) |
| :--- | :--- | :--- | :--- |
| **Kecepatan Muat (LCP/FCP)** | **Sangat Cepat (Preloaded locally)** | Sedang (Bergantung latency CDN) | Cepat (Local asset) |
| **Stabilitas Layout (Zero CLS)**| **Tinggi (Auto-calculated fallback)**| Rendah (Rentan layout shift) | Sedang (Perlu hitung manual) |
| **Privasi & Compliance** | **100% Mandiri (Zero tracking)** | Berbagi IP ke Google CDN | 100% Mandiri |
| **Kompatibilitas Tailwind v4** | **Sangat Baik (CSS variable mapping)** | Baik | Baik |
| **Beban Pemeliharaan** | **Sangat Rendah (Build-time macro)** | Rendah | Tinggi (Manual asset management) |

---

## 4. Decision: Option A (Native `next/font/google` System)

Diputuskan untuk menggunakan **Opsi A** dengan konfigurasi tipografi native Next.js 16 dan Tailwind CSS v4.

### 4.1 Font Declarations (`src/app/layout.tsx`)

```tsx
import { Playfair_Display, Atkinson_Hyperlegible } from 'next/font/google';

const playfairDisplay = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const atkinsonHyperlegible = Atkinson_Hyperlegible({
  variable: '--font-atkinson',
  subsets: ['latin'],
  weight: ['400', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
});
```

### 4.2 Tailwind CSS v4 Theme Mapping (`src/app/globals.css`)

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

## 5. Typography Hierarchy & Style Guide

| Layer | Font Family | Tailwind Class | Penggunaan di FGR Parfums |
| :--- | :--- | :--- | :--- |
| **Display / Editorial** | `Playfair Display` | `font-serif` | Judul produk, logo brand, hero banner headline, nama koleksi |
| **Body / Narrative** | `Atkinson Hyperlegible`| `font-sans` | Paragraf deskripsi wewangian, cerita piramida aroma, teks umum |
| **Apothecary Label** | `System Sans / Mono` | `font-mono tracking-[0.2em] uppercase` | Badge varian (`30ML`, `50ML`), status stok (`READY`, `PRE-ORDER`), label piramida (`TOP`, `HEART`, `BASE`) |

---

## 6. Consequences & Verifications

### 6.1 Dampak Positif
1. **Identitas Visual Mewah & Unik:** Kombinasi serif editorial dengan sans humanis memberikan kontras khas parfum kelas butik/niche internasional.
2. **Keterbacaan Unggul:** `Atkinson Hyperlegible` menjamin calon pembeli dapat membaca deskripsi aroma dan notes parfum dengan sangat nyaman di berbagai ukuran layar.
3. **Performa Maksimal:** Font di-preload dan di-cache lokal secara otomatis oleh Next.js, menghasilkan skor Core Web Vitals (LCP/CLS) yang prima.

### 6.2 Mitigasi & Accepted Debt
1. **Ukuran Bundle Build:** Proses build mengunduh subset font `latin` dari Google Fonts saat pertama kali dikompilasi, menambahkan beberapa kilobyte pada asset build lokal (namun zero layout shift dan zero runtime overhead bagi pengguna).



