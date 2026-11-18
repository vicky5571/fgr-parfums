# Implementation Plan: Fluid Edge Editorial Layout System

- **Status:** Approved (Execution-Ready)
- **Date:** 2026-11-18
- **Spec:** `docs/superpowers/specs/2026-11-18-fluid-edge-editorial-layout-design.md`
- **Refs:** ADR-0004, ADR-0003, Spec-0004

---

## 1. Overview & Strategy

Implementation Plan ini merinci eksekusi transformasi tata letak antarmuka **FRG Parfume** dari sistem kartu kotak sempit (*boxed card*) menjadi **Fluid Edge Editorial Layout System** yang terinspirasi dari `solivagantscent.com`. Rencana ini mengatasi keluhan padding kiri/kanan yang berlebihan dengan menerapkan formula gutter dinamis `--page-edge`, kanvas hero *full-bleed* dengan tipografi rata kiri, ornamen visual olfaktori, serta grid katalog 4 kolom yang proporsional.

---

## 2. File Manifest & LOC Budget (<250 LOC Rule)

| File Path | Tanggung Jawab / Peran | Estimasi LOC |
| :--- | :--- | :--- |
| `src/app/globals.css` | Mendefinisikan token `--page-gutter`, `--page-max`, `--page-edge`, dan utility `.px-page-edge` | ~60 LOC |
| `src/components/catalog/HeroSection.tsx` | Rekonstruksi menjadi kanvas editorial full-bleed (headline rata kiri, motif kompas, scroll prompt) | ~110 LOC |
| `src/app/page.tsx` | Menghapus pembungkus `max-w-7xl` dan menerapkan `w-full px-page-edge` | ~45 LOC |
| `src/components/catalog/CatalogViewer.tsx` | Menyelaraskan grid produk ke 4 kolom desktop (`xl:grid-cols-4`) | ~80 LOC |
| `src/app/products/[slug]/page.tsx` | Menyelaraskan tata letak halaman detail produk dengan `px-page-edge` | ~120 LOC |

---

## 3. Phased Implementation Roadmap

### Phase 1: Fluid Edge Token Infrastructure
- [ ] **Task 1.1:** Tambahkan variabel layout ke `src/app/globals.css`:
  ```css
  --page-gutter: clamp(20px, 4vw, 56px);
  --page-max: 1440px;
  --page-edge: max(var(--page-gutter), calc((100% - var(--page-max)) / 2));
  ```
- [ ] **Task 1.2:** Daftarkan utility class `.px-page-edge { padding-left: var(--page-edge); padding-right: var(--page-edge); }`.
- [ ] **Gate 1:** Verifikasi `npm run build:check` lolos.

### Phase 2: Full-Bleed Solivagant Hero Section
- [ ] **Task 2.1:** Perbarui `src/components/catalog/HeroSection.tsx`:
  - Hilangkan container kartu `rounded-3xl` dan border sempit.
  - Terapkan kontainer full-bleed `w-full px-page-edge py-16 sm:py-24 lg:py-32`.
  - Susun grid dua kolom: kolom kiri (eyebrow, judul display besar rata kiri, narasi aroma, tombol aksi ganda), kolom kanan (motif kompas olfaktori melingkar).
  - Tambahkan scroll prompt `GULIR ↓` di sudut kanan bawah.
- [ ] **Gate 2:** Verifikasi `HeroSection.tsx` tetap < 250 LOC (`npm run drift:check`).

### Phase 3: Header & Page Shell Alignment
- [ ] **Task 3.1:** Perbarui `src/app/page.tsx`:
  - Ganti `max-w-7xl mx-auto px-6` pada header dan main menjadi `w-full px-page-edge`.
  - Berikan transisi mulus antara Hero dan Catalog section.
- [ ] **Gate 3:** Verifikasi rendering halaman beranda berjalan mulus.

### Phase 4: Expansive Catalog Grid & Detail Page Layout
- [ ] **Task 4.1:** Perbarui `src/components/catalog/CatalogViewer.tsx`:
  - Ubah grid kartu produk menjadi `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`.
- [ ] **Task 4.2:** Perbarui `src/app/products/[slug]/page.tsx`:
  - Ganti `max-w-7xl mx-auto px-6` menjadi `w-full px-page-edge`.
- [ ] **Gate 4:** Verifikasi seluruh halaman produk detail tetap proporsional dan < 250 LOC.

### Phase 5: Final Verification Gates
- [ ] **Task 5.1:** Jalankan `npm run drift:check` (verifikasi seluruh file < 250 LOC).
- [ ] **Task 5.2:** Jalankan `npm test` (verifikasi 19/19 unit test tetap lulus).
- [ ] **Task 5.3:** Jalankan `npm run build:check` (verifikasi Next.js Turbopack build 100% lolos).

---

## 4. Risks & Mitigations

1. **Stretched Cards Risk:** Memperluas kontainer tanpa menambah kolom grid dapat membuat kartu produk terlihat terlalu lebar.
   * *Mitigasi:* Tambahkan breakpoint 4 kolom (`xl:grid-cols-4`) di `CatalogViewer.tsx` sehingga kartu mempertahankan rasio apotek 4:5 yang ramping.
2. **Text Runaway on Ultra-Wide Monitors:** Layar 4K dapat membuat baris teks terlalu panjang.
   * *Mitigasi:* Formula `calc((100% - var(--page-max)) / 2)` secara otomatis membatasi lebar maksimal teks ke 1440px dan memusatkan margin secara elegan.

