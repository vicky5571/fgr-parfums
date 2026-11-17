# ADR-0003: Adaptive Atelier Design System (Light & Dark Canvas with Haute Perfumery Micro-Components)

- **Status:** Accepted
- **Date:** 2026-11-18
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0002, Spec-0001, Spec-0002, Spec-0003

---

## 1. Context & Business Problem

FRG Parfume ingin mentransformasikan antarmuka web dari tampilan dark-mode generik menjadi sistem desain butik wewangian independen bertaraf internasional (terinspirasi dari estetika dan arsitektur visual `rhenatelier.store`).

Karakteristik desain yang menjadi acuan:
1. **Adaptive Dual-Canvas (Light Atelier & Dark Noir):** Kanvas default putih bersih `#FFFFFF` dengan teks hitam `#000000` dan hairline grey `#E2E2E2` untuk siang hari, serta mode malam `#000000` dengan hairline `#2A2A2C` untuk malam hari.
2. **Atelier Accent & Scent Family Colors:** Signature Atelier Blue (`#1A00AA` / `#8F80FF`) yang dipadukan dengan token warna keluarga aroma (*Citrus, Woody, Spice, Floral, Sweet, Green*).
3. **Haute Perfumery Micro-Components:**
   - *Apothecary Ticker:* Running text monospaced berlatar aksen biru di bawah header.
   - *Fragrance Pyramid Visualizer:* Piramida aroma visual bergradasi (Top, Heart, Base).
   - *Editorial Product Cards:* Kartu produk bergaris batas tipis (*hairline 1px*), visual botol dengan hover scale subtle, dan badge ukuran apotek wewangian.
   - *Storytelling Flow:* Penataan narasi memori dan inspirasi aroma di samping spesifikasi teknis.

Masalah keputusan: Bagaimana memodelkan sistem token tema CSS, state persistence tema (Light/Dark tanpa flash FOUC), dan dekomposisi komponen mikro ini di Tailwind CSS v4 dan Next.js App Router tanpa melanggar batasan arsitektur (<250 LOC per file) dan menjaga skor Core Web Vitals optimal?

---

## 2. Options Considered

### Option A: Single Dark Noir Canvas dengan Layout Rhen Atelier
* Mempertahankan kanvas serba hitam tanpa dukungan tema putih.
* **Kelebihan:** Tidak perlu mengelola token dua tema dan tema switching state.
* **Kekurangan:** Kehilangan fleksibilitas visual elegan kanvas putih (*Light Atelier*) yang menjadi daya tarik utama estetika butik parfum modern.

### Option B (Dipilih): Adaptive Dual-Canvas (Light Atelier & Dark Noir dengan Micro-Components)
* Mengadopsi sistem CSS variables terpadu:
  - Light: `--bg: #FFFFFF; --surface: #F6F6F7; --ink: #000000; --muted: #6B6B6A; --line: #E2E2E2; --accent: #1A00AA;`
  - Dark: `--bg: #000000; --surface: #111113; --ink: #FFFFFF; --muted: #A3A3A2; --line: #2A2A2C; --accent: #8F80FF;`
* Scent family chips: `--f-citrus`, `--f-green`, `--f-spice`, `--f-floral`, `--f-woody`, `--f-sweet`.
* Menyediakan theme switcher interaktif di header yang menyimpan preferensi di `localStorage` dan cookie (zero flash FOUC).
* Mengadaptasi seluruh micro-components Rhen Atelier: Ticker running text, Hairline grid cards, Fragrance pyramid layers, dan Storytelling narrative sections.
* **Kelebihan:** 100% menangkap kemewahan dan fleksibilitas Rhen Atelier, memberikan kenyamanan membaca di siang maupun malam hari.
* **Kekurangan:** Memerlukan audit kontras warna pada seluruh komponen UI.

### Option C: Monochromatic Black & White Stark Minimalist
* Tanpa warna aksen sama sekali.
* **Kelebihan:** Sederhana.
* **Kekurangan:** Kurang menarik secara emosional dan kehilangan penandaan visual keluarga aroma.

---

## 3. Trade-Off Matrix

| Kriteria Evaluasi | Opsi A (Dark Only) | Opsi B (Adaptive Dual-Canvas) [WINNER] | Opsi C (Monochrome) |
| :--- | :--- | :--- | :--- |
| **Kesesuaian dengan Rhen Atelier** | 60% (Hanya struktur) | **100% (Identik struktur & fleksibilitas)** | 40% |
| **Kenyamanan Baca (Siang/Malam)** | Sedang (Kontras gelap saja)| **Sangat Tinggi (Bebas dipilih pengguna)** | Rendah |
| **Visual Fragrance Hierarchy** | Sedang | **Tinggi (Family scent chips & layers)** | Sangat Rendah |
| **Kompleksitas Implementasi** | Rendah | Sedang (CSS variables tokenization) | Rendah |
| **Dampak Performa** | **Sangat Ringan** | **Sangat Ringan (Native CSS vars)** | Sangat Ringan |

---

## 4. Decision: Option B (Adaptive Dual-Canvas System)

Diputuskan untuk menggunakan **Opsi B** dengan sistem CSS Variables adaptif di Tailwind CSS v4, dilengkapi switcher tema instan, palet keluarga aroma, dan komponen mikro haute perfumery.

### 4.1 Token Tema CSS Variables (`src/app/globals.css`)

```css
@import "tailwindcss";

:root {
  /* Canvas & Text (Light Atelier) */
  --bg: #FFFFFF;
  --surface: #F6F6F7;
  --ink: #000000;
  --muted: #6B6B6A;
  --line: #E2E2E2;
  --accent: #1A00AA;
  --accent-soft: #E9E6F8;
  --danger: #B3261E;

  /* Scent Families Colors */
  --f-citrus: #E0B232;
  --f-green: #86B46C;
  --f-spice: #DE7E52;
  --f-floral: #E08AA6;
  --f-woody: #B08A66;
  --f-sweet: #BE90C3;

  /* Fragrance Pyramid Layer Accents */
  --l-top: #D3CCFF;
  --l-heart: #9A74E0;
  --l-base: #5A45E6;
}

[data-theme="dark"] {
  /* Canvas & Text (Dark Noir) */
  --bg: #000000;
  --surface: #111113;
  --ink: #FFFFFF;
  --muted: #A3A3A2;
  --line: #2A2A2C;
  --accent: #8F80FF;
  --accent-soft: #1D1640;
  --danger: #F2B8B5;

  /* Scent Families Colors (Preserved Vibrancy on Dark) */
  --f-citrus: #E0B232;
  --f-green: #86B46C;
  --f-spice: #DE7E52;
  --f-floral: #E08AA6;
  --f-woody: #B08A66;
  --f-sweet: #BE90C3;
}

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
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
  transition: background-color 0.25s ease, color 0.25s ease;
}
```

---

## 5. Micro-Components Architecture

1. **Apothecary Running Ticker (`src/components/common/ApothecaryTicker.tsx`):**
   * Banner teks berjalan halus di bawah header dengan latar belakang signature Atelier Blue (`#1A00AA`) dan teks putih kapital berjarak lebar.
   * Menampilkan pesan brand: *"FRG PARFUME · INDONESIAN HAUTE PERFUMERY · CRAFTED WITH BOTANICAL PRECISION · ORDER DIRECT VIA WHATSAPP"*.
2. **Theme Switcher (`src/components/common/ThemeSwitcher.tsx`):**
   * Tombol minimalis di header untuk beralih antara mode *Atelier Light* dan *Noir Dark*.
   * Mengatur atribut `data-theme` pada tag `<html>` dan menyimpannya di `localStorage`.
3. **Hairline Editorial Product Card (`src/components/catalog/ProductCard.tsx`):**
   * Border tipis 1px (`border-line`) dengan latar belakang `bg-surface`.
   * Foto botol parfum dengan transisi zoom halus saat hover (`group-hover:scale-105`).
   * Label apotek untuk ukuran varian dan badge status stok.
4. **Fragrance Pyramid Layers (`src/components/product/FragrancePyramidVisual.tsx`):**
   * Visualisasi 3 tingkatan piramida aroma dengan chip warna keluarga wewangian (Citrus, Woody, Floral, Spice).

---

## 6. Consequences & Verifications

### 6.1 Dampak Positif
1. **Sensasi Brand Mewah Selevel Parfum Dunia:** Menghilangkan kesan website template generik dan menghadirkan karakter butik parfum artisanal yang sangat kuat.
2. **Pengalaman Pengguna Fleksibel:** Pengguna dapat menikmati kanvas terang yang bersih di siang hari atau beralih ke kanvas hitam pekat di malam hari.
3. **Performa Tetap Ringan:** Seluruh transisi tema dan running ticker digerakkan oleh CSS native tanpa runtime JavaScript berat.

### 6.2 Mitigasi
1. **Pencegahan Flash of Unstyled Theme (FOUC):** Script inline kecil di `<head>` membaca preferensi tema dari `localStorage` sebelum browser merender body pertama kali.



