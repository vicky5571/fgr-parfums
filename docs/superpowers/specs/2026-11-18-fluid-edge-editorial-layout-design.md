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

## 2. Fluid Edge Geometry & Token Specification

### 2.1 CSS Variables Contract (`src/app/globals.css`)
```css
:root {
  --page-gutter: clamp(20px, 4vw, 56px);
  --page-max: 1440px;
  --page-edge: max(var(--page-gutter), calc((100% - var(--page-max)) / 2));
}

.px-page-edge {
  padding-left: var(--page-edge);
  padding-right: var(--page-edge);
}

.max-w-page-content {
  max-width: var(--page-max);
  margin-left: auto;
  margin-right: auto;
}
```

### 2.2 Breakpoint Behavior

| Viewport | Lebar Gutter Tepi (`--page-edge`) | Lebar Konten Aktif | Pengalaman Pengguna |
| :--- | :--- | :--- | :--- |
| **Mobile (<640px)** | `20px` – `25px` | 90% – 92% | Nyaman untuk sentuhan jari, tanpa terbuang sia-sia |
| **Tablet (768px - 1024px)**| `30px` – `40px` | 92% – 94% | Tipografi hero dapat memuat 2–3 kata per baris |
| **Desktop (1280px - 1440px)**| `51px` – `56px` | 92% – 93% | Lapang, leluasa, proporsional, tanpa margin mati |
| **Ultra-Wide (>1600px)** | `> 80px` (Auto Centered) | Tetap 1440px | Mencegah baris teks melar berlebihan (*readability protection*) |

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
- Hapus `max-w-7xl` dari kontainer header.
- Gunakan `w-full px-page-edge py-4 flex items-center justify-between border-b border-[var(--line)]`.
- Logo `FRG PARFUME` menempati tepi kiri gutter secara natural.

### 4.2 Catalog Grid Expansion (`src/components/catalog/CatalogViewer.tsx`)
- Container katalog menggunakan `w-full px-page-edge py-12`.
- Grid kartu produk diperluas dari 3 kolom ke **4 kolom di desktop lebar**:
  `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`.
- Menghilangkan kartu yang tampak melar (*stretched*) dan menjaga rasio visual botol 4:5 tetap elegan.

### 4.3 Product Detail Page Alignment (`src/app/products/[slug]/page.tsx`)
- Breadcrumb dan konten detail dibungkus dalam `w-full px-page-edge py-8 sm:py-12`.

---

## 5. Acceptance Criteria

- [ ] **AC-1 (Fluid Edge Variable):** `--page-edge` terpasang di `src/app/globals.css` dengan formula `max(clamp(20px, 4vw, 56px), calc((100% - 1440px) / 2))`.
- [ ] **AC-2 (De-boxed Hero Canvas):** `HeroSection.tsx` tidak lagi berwujud kartu terisolasi `rounded-3xl` dengan border kotak tebal, melainkan full-bleed editorial hero.
- [ ] **AC-3 (Editorial Left-Aligned Typography):** Headline, narasi, dan tombol aksi tertata rata kiri ala Solivagant dengan skala tipografi memikat.
- [ ] **AC-4 (Right Visual Motif & Scroll Anchor):** Menampilkan motif lingkaran olfaktori wewangian di sisi kanan desktop dan penanda `GULIR ↓` di sudut bawah.
- [ ] **AC-5 (Header & Catalog Continuity):** Header, katalog produk 4 kolom, dan halaman detail menggunakan `px-page-edge` yang selaras.
- [ ] **AC-6 (Verification Gates):**
  - `npm run drift:check` lolos (< 250 LOC).
  - `npm test` lolos (19/19 tests).
  - `npm run build:check` lolos 0 error.

---

## 6. Explicit Non-Goals
- Tidak merubah fungsi pencarian, filter aroma, atau logika WhatsApp order.
- Tidak mengubah skema data produk di `src/types/index.ts`.


