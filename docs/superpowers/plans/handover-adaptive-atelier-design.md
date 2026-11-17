# Handover: Adaptive Atelier Design System Implementation

- **Status:** Execution-Ready
- **Date:** 2026-11-18
- **Spec:** `docs/superpowers/specs/2026-11-18-adaptive-atelier-design-system.md`
- **Plan:** `docs/superpowers/plans/2026-11-18-adaptive-atelier-design-system.md`
- **Refs:** ADR-0003, Spec-0003

---

## 1. Executive Summary

Dokumen ini memuat panduan eksekusi presisi untuk menerapkan **Adaptive Atelier Design System** (Light & Dark Canvas, Apothecary Ticker, Hairline Cards, Fragrance Pyramid Visualizer, Zero-FOUC Theme Switcher) pada FRG Parfume. Developer atau agent pelaksana pada sesi implementasi dapat langsung mengikuti instruksi langkah demi langkah di bawah ini tanpa perlu mendesain ulang.

---

## 2. File Manifest & One-Line Purpose

1. `src/app/globals.css` — Mendefinisikan token CSS Variables (Light/Dark), scent tokens, layer tokens, dan animasi ticker.
2. `src/app/layout.tsx` — Menambahkan script inline sinkron anti-FOUC di `<head>` dan Google Fonts variables.
3. `src/components/common/ThemeSwitcher.tsx` — Komponen pengalih tema Light/Dark dengan icon minimalis SVG.
4. `src/components/common/ApothecaryTicker.tsx` — Banner berjalan CSS native monospaced berlatar Atelier Blue.
5. `src/components/common/Header.tsx` — Header modular terpadu dengan brand logo, navigasi, dan ThemeSwitcher.
6. `src/components/catalog/HeroSection.tsx` — Hero banner selaras dengan token adaptif dan font editorial.
7. `src/components/catalog/ProductCard.tsx` — Kartu produk hairline 1px, hover zoom botol, dan chip aroma.
8. `src/components/product/FragrancePyramidVisual.tsx` — Visual piramida aroma 3 lapis dengan aksen warna `--l-*`.
9. `src/app/page.tsx` — Halaman beranda terintegrasi dengan `Header` dan `ApothecaryTicker`.
10. `src/app/products/[slug]/page.tsx` — Halaman detail wewangian terintegrasi dengan `Header` dan token adaptif.

---

## 3. Numbered Execution Order

1. **Langkah 1:** Perbarui `src/app/globals.css` dengan token adaptif dan `@keyframes ticker`.
2. **Langkah 2:** Tambahkan inline anti-FOUC script di `src/app/layout.tsx`.
3. **Langkah 3:** Buat komponen `src/components/common/ThemeSwitcher.tsx`.
4. **Langkah 4:** Buat komponen `src/components/common/ApothecaryTicker.tsx`.
5. **Langkah 5:** Buat komponen modular `src/components/common/Header.tsx`.
6. **Langkah 6:** Selaraskan `src/components/catalog/HeroSection.tsx`.
7. **Langkah 7:** Perbarui `src/components/catalog/ProductCard.tsx` dengan hairline border dan chip aroma.
8. **Langkah 8:** Perbarui `src/components/product/FragrancePyramidVisual.tsx` dengan 3 lapis piramida.
9. **Langkah 9:** Selaraskan `src/app/page.tsx` dan `src/app/products/[slug]/page.tsx` untuk menggunakan `Header`.
10. **Langkah 10:** Jalankan seluruh gerbang verifikasi (`npm run drift:check`, `npm test`, `npm run build:check`).

---

## 4. Exact Current Code & Change Instructions

### 4.1 `src/app/globals.css`
* **Current Snippet:**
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
```
* **Exact Change Instruction:**
Ganti `:root` dan tambahkan `[data-theme="dark"]`, CSS variable mappings, serta animasi ticker:
```css
@import "tailwindcss";

:root {
  --bg: #FFFFFF;
  --surface: #F6F6F7;
  --surface-hover: #EEEEF0;
  --ink: #000000;
  --muted: #6B6B6A;
  --line: #E2E2E2;
  --accent: #1A00AA;
  --accent-soft: #E9E6F8;
  --danger: #B3261E;

  --f-citrus: #E0B232;
  --f-green: #86B46C;
  --f-spice: #DE7E52;
  --f-floral: #E08AA6;
  --f-woody: #B08A66;
  --f-sweet: #BE90C3;

  --l-top: #D3CCFF;
  --l-heart: #9A74E0;
  --l-base: #5A45E6;
}

[data-theme="dark"] {
  --bg: #000000;
  --surface: #111113;
  --surface-hover: #1A1A1D;
  --ink: #FFFFFF;
  --muted: #A3A3A2;
  --line: #2A2A2C;
  --accent: #8F80FF;
  --accent-soft: #1D1640;
  --danger: #F2B8B5;
}

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-surface-hover: var(--surface-hover);
  --color-ink: var(--ink);
  --color-muted: var(--muted);
  --color-line: var(--line);
  --color-accent: var(--accent);
  --color-accent-soft: var(--accent-soft);
  --font-serif: var(--font-playfair), Georgia, "Times New Roman", serif;
  --font-sans: var(--font-atkinson), "Segoe UI", system-ui, sans-serif;
  --font-label: Arial, "Helvetica Neue", Helvetica, sans-serif;
}

body {
  background-color: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  transition: background-color 0.2s ease, color 0.2s ease;
}

@keyframes ticker {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}

.animate-ticker {
  display: flex;
  width: max-content;
  animation: ticker 30s linear infinite;
}
```

### 4.2 `src/app/layout.tsx`
* **Change Instruction:** Sisipkan script anti-FOUC di `<head>` sebelum `<body>`:
```tsx
<head>
  <script
    dangerouslySetInnerHTML={{
      __html: `(function(){try{var t=localStorage.getItem('frg_theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
    }}
  />
</head>
```
Ganti `<body className="min-h-full flex flex-col font-sans bg-neutral-950 text-neutral-100">` dengan `<body className="min-h-full flex flex-col font-sans bg-[var(--bg)] text-[var(--ink)]">`.

### 4.3 Modular Components Creation
1. **`src/components/common/ThemeSwitcher.tsx` (`'use client'`):**
   - Toggle tombol dengan SVG Sun (Light) dan Moon (Dark).
   - Membaca `document.documentElement.getAttribute('data-theme')` saat mount.
   - Mengubah `data-theme` dan menyimpan ke `localStorage.setItem('frg_theme', nextTheme)`.
2. **`src/components/common/ApothecaryTicker.tsx`:**
   - Bar dengan `bg-[var(--accent)] text-white overflow-hidden py-1.5`.
   - Menjalankan teks marquee dengan class `animate-ticker hover:[animation-play-state:paused]`.
3. **`src/components/common/Header.tsx`:**
   - Menyatukan logo `FRG PARFUME`, navigasi katalog, dan `ThemeSwitcher`.
   - Menggunakan `border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md`.

### 4.4 Catalog & Pyramid Visual Alignment
1. **`src/components/catalog/ProductCard.tsx`:**
   - Ubah container: `border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]`.
   - Scent note chips: hubungkan ke warna semantik keluarga wewangian (misal `--f-citrus`, `--f-woody`).
2. **`src/components/product/FragrancePyramidVisual.tsx`:**
   - Terapkan 3 lapis piramida beraksen `--l-top` (Top), `--l-heart` (Heart), `--l-base` (Base).

---

## 5. Explicit "Do Not Touch" List

| File / Folder | Alasan Tidak Boleh Diubah |
| :--- | :--- |
| `src/types/index.ts` | SSOT Domain Models (tidak boleh diubah tanpa kebutuhan entitas baru). |
| `src/lib/whatsapp.ts` | Logika pemesanan WhatsApp sudah terverifikasi 100% pada Milestone 1. |
| `src/lib/supabase/*` | Driver dan adapter database Supabase sudah stabil. |
| `src/app/admin/*` | Area admin backoffice dipertahankan untuk kesederhanaan operasional. |
| `tests/catalog.test.ts` & `smoke.test.ts` | Test harness invariant verifier. |

---

## 6. Acceptance Criteria Checklist

- [ ] Token CSS Variables aktif di `:root` dan `[data-theme="dark"]` (`src/app/globals.css`).
- [ ] Script inline anti-FOUC terpasang di `src/app/layout.tsx`.
- [ ] Komponen `ThemeSwitcher.tsx`, `ApothecaryTicker.tsx`, dan `Header.tsx` tercipta (<250 LOC per file).
- [ ] Kartu produk `ProductCard.tsx` menggunakan border hairline 1px dan hover botol halus.
- [ ] Piramida aroma `FragrancePyramidVisual.tsx` menampilkan 3 lapis visual.
- [ ] `npm run drift:check` lolos dengan status `✅ No drift detected`.
- [ ] `npm test` lolos dengan 19/19 test passing.
- [ ] `npm run build:check` lolos kompilasi tanpa warning/error.



