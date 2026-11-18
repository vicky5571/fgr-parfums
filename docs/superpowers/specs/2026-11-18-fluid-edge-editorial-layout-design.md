# Spec-0005: Fluid Edge Editorial Layout System

- **Status:** Approved
- **Date:** 2026-11-18
- **Refs:** ADR-0004, ADR-0003, Spec-0004

---

## 1. Executive Summary

Spesifikasi ini mendefinisikan transformasi arsitektur tata letak antarmuka **FRG Parfume** dari sistem kotak terkendala sempit (*restricted boxed layout*) menjadi **Fluid Edge Editorial Layout System** yang terinspirasi dari butik wewangian artisanal (*Solivagant* - `solivagantscent.com`).

Transformasi utama:
1. **Dynamic Fluid Edge Tokens:** Menghapus batas sempit statis `max-w-7xl` dan menggantinya dengan formula gutter dinamis `--page-edge` yang responsif dari mobile hingga layar ultra-wide.
2. **Full-Bleed Solivagant-Style Hero Section:** Menghilangkan kontainer kartu kotak melengkung dan mengimplementasikan kanvas editorial lebar penuh dengan tipografi display rata kiri, narasi aroma mendalam, tombol ganda, motif kompas olfaktori, dan penanda gulir `GULIR ↓`.
3. **Expansive 4-Column Product Grid:** Menata ulang grid katalog produk agar memanfaatkan lebar layar secara proporsional tanpa kartu yang melar berlebih.
4. **Header & Detail Page Edge Continuity:** Menyelaraskan navigasi header dan halaman detail dengan gutter tepi yang seragam.

---

## 2. Editorial Container Architecture & Gutter Specification

### 2.1 Unified `.page-container` Specification (`src/app/globals.css`)

Untuk mencegah kegagalan kalkulasi persentase pada `:root` yang menyebabkan konten menempel ke tepi layar (20px), tata letak menggunakan kontainer editorial berbasis media queries standar yang menjamin padding elegan konsisten (~64px di desktop):

```css
.page-container {
  width: 100%;
  max-width: 1360px;
  margin-left: auto;
  margin-right: auto;
  padding-left: 1.5rem;  /* 24px di mobile (<640px) */
  padding-right: 1.5rem;
}

@media (min-width: 640px) {
  .page-container {
    padding-left: 2.5rem; /* 40px di tablet (>=640px) */
    padding-right: 2.5rem;
  }
}

@media (min-width: 1024px) {
  .page-container {
    padding-left: 4rem;   /* 64px di desktop (>=1024px) — identik Solivagant */
    padding-right: 4rem;
  }
}
```

### 2.2 Breakpoint & Layout Behavior

| Viewport | Padding Kiri & Kanan | Max Width Konten | Pengalaman Pengguna |
| :--- | :--- | :--- | :--- |
| **Mobile (<640px)** | `1.5rem` (24px) | 100% | Sentuhan nyaman, teks tidak menempel ke tepi |
| **Tablet (640px - 1023px)**| `2.5rem` (40px) | 100% | Transisi proporsional untuk perangkat genggam sedang |
| **Desktop (1024px - 1360px)**| `4rem` (64px) | 100% | Lapang, leluasa, persis jarak tepi pada `solivagantscent.com` |
| **Ultra-Wide (>1360px)** | `> 64px` (Auto Centered) | 1360px | Mencegah baris teks memanjang berlebihan (*readability protection*) |


---

## 3. Full-Bleed Solivagant-Inspired Hero Blueprint

### 3.1 Structural Wireframe & Grid
```
+----------------------------------------------------------------------------------+
| HEADER: [FRG PARFUME]                               [Katalog] [WA Ready] [Theme] |
+----------------------------------------------------------------------------------+
| HERO (Full-Bleed, px-page-edge, py-20 lg:py-28):                                |
|                                                                                  |
| [― HAUTE PARFUMERIE INDONESIA]                       (  Olfactive Compass Motif )|
|                                                      (      Rotated Text:       )|
| Buat yang                                            (   TEMBANG · BOTANIKAL    )|
| jalan sendiri.                                       (    RACIKAN TANGAN · RAW  )|
|                                                                                  |
| Koleksi wewangian mewah dengan racikan aroma autentik                            |
| dari rempah dan damar Nusantara. Diracik tangan                                  |
| untuk meninggalkan impresi abadi.                                                |
|                                                                                  |
| [LIHAT KOLEKSI  →]   [ORDER VIA WHATSAPP]                                        |
|                                                                                  |
|                                                                         GULIR ↓  |
+----------------------------------------------------------------------------------+
```

### 3.2 Visual & Micro-Interaction Details
1. **Eyebrow Label:** Huruf kapital bersih dengan garis aksen merah/terakota: `― HAUTE PARFUMERIE INDONESIA` (`font-mono text-xs uppercase tracking-[0.25em] text-amber-500/90`).
2. **Headline Typography:** `font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.05] tracking-tight text-[var(--ink)]`. Teks berbaris alami (*"Buat yang <br/> jalan sendiri"*).
3. **Narrative Paragraph:** `font-sans text-base sm:text-lg text-[var(--muted)] max-w-xl leading-relaxed mt-6`.
4. **Dual Button Group:**
   - Primary: Tombol solid `bg-amber-500 text-neutral-950 font-semibold px-8 py-3.5 rounded-full hover:bg-amber-400 transition`.
   - Secondary: Tombol outline apotek `border border-[var(--line)] text-[var(--ink)] font-mono text-xs uppercase tracking-wider px-6 py-3.5 rounded-full hover:bg-[var(--surface)] transition`.
5. **Olfactive Compass Motif (Right Panel):** Elemen visual lingkaran geometris SVG/CSS dengan teks melingkar atau aksen rotasi halus yang merepresentasikan bahan mentah parfum (*Citrus, Wood, Spice, Floral*).
6. **Scroll Prompt:** Tulisan vertikal minimalis di pojok kanan bawah `GULIR ↓` (`font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--muted)] animate-pulse`).

---

## 4. Header, Catalog & Detail Page Alignment

### 4.1 Header Navigation Alignment
- Background header tetap membentang 100% selebar layar (*full-bleed*) dengan border bawah `border-[var(--line)]`.
- Isi navbar dibungkus dalam `.page-container flex items-center justify-between py-4`.
- Logo `FRG PARFUME` menempati margin kiri ~64px di desktop, sejajar sempurna dengan teks hero.

### 4.2 Hero Section Alignment
- Tag `<section>` mempertahankan background dan garis pemisah bawah 100% full-bleed.
- Seluruh elemen teks, tombol, kompas, dan penanda gulir dibungkus di dalam `.page-container`.

### 4.3 Catalog Grid Alignment (`src/components/catalog/CatalogViewer.tsx`)
- Container katalog dibungkus di dalam `.page-container py-12`.
- Grid kartu produk menggunakan 4 kolom di desktop lebar: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`.

### 4.4 Product Detail Page Alignment (`src/app/products/[slug]/page.tsx`)
- Breadcrumb dan konten detail dibungkus dalam `.page-container py-8 sm:py-12`.

---

## 5. Acceptance Criteria

- [ ] **AC-1 (Editorial Container):** `.page-container` terpasang di `src/app/globals.css` dengan padding 24px (mobile), 40px (tablet), dan 64px (desktop), serta max-width 1360px terpusat.
- [ ] **AC-2 (De-boxed Full-Bleed Hero):** `HeroSection.tsx` tidak lagi berbentuk kartu kotak melengkung, memiliki background full-bleed dengan isi terbingkai rapi dalam `.page-container`.
- [ ] **AC-3 (Editorial Left-Aligned Typography):** Headline, narasi, dan tombol aksi tertata rata kiri ala Solivagant dengan skala tipografi memikat.
- [ ] **AC-4 (Right Visual Motif & Scroll Anchor):** Menampilkan motif lingkaran olfaktori wewangian di sisi kanan desktop dan penanda `GULIR ↓` di sudut kanan bawah.
- [ ] **AC-5 (Vertical Guideline Continuity):** Header, hero, katalog produk 4 kolom, dan halaman detail sejajar pada garis margin vertikal ~64px yang sama.
- [ ] **AC-6 (Verification Gates):**
  - `npm run drift:check` lolos (< 250 LOC).
  - `npm test` lolos (19/19 tests).
  - `npm run build:check` lolos 0 error.


---

## 6. Explicit Non-Goals
- Tidak merubah fungsi pencarian, filter aroma, atau logika WhatsApp order.
- Tidak mengubah skema data produk di `src/types/index.ts`.


