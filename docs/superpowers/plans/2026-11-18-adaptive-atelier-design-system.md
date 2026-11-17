# Implementation Plan: Adaptive Atelier Design System

- **Status:** Approved (Execution-Ready)
- **Date:** 2026-11-18
- **Spec:** `docs/superpowers/specs/2026-11-18-adaptive-atelier-design-system.md`
- **Refs:** ADR-0003, Spec-0003

---

## 1. Overview & Strategy

Implementation Plan ini merinci eksekusi adaptasi sistem desain butik wewangian independen (*Adaptive Dual-Canvas Haute Perfumery*) untuk **FRG Parfume**. Sistem ini menghadirkan kanvas adaptif *Light Atelier* (`#FFFFFF`) dan *Dark Noir* (`#000000`), didukung *Apothecary Running Ticker*, *Hairline Editorial Product Cards*, *Fragrance Pyramid Visualizer* 3 lapis, dan penjamin anti-kedip *Zero-FOUC* tanpa dependensi library eksternal.

---

## 2. File Manifest & LOC Budget (<250 LOC Rule)

| File Path | Tanggung Jawab / Deskripsi | Estimasi LOC |
| :--- | :--- | :--- |
| `src/app/globals.css` | Token CSS variables (`--bg`, `--surface`, `--ink`, `--line`, `--accent`, `--f-*`, `--l-*`) dan `@theme inline` | ~85 LOC |
| `src/app/layout.tsx` | Inline script anti-FOUC di `<head>` dan font variable bindings | ~55 LOC |
| `src/components/common/ThemeSwitcher.tsx` | Komponen tombol toggle Light/Dark dengan icon minimalis Sun/Moon | ~60 LOC |
| `src/components/common/ApothecaryTicker.tsx` | Komponen banner teks berjalan CSS native di bawah header | ~50 LOC |
| `src/components/common/Header.tsx` | Header navigasi modular dengan brand logo, theme switcher, dan border hairline | ~65 LOC |
| `src/components/catalog/HeroSection.tsx` | Penyelarasan editorial hero banner dengan token adaptif | ~45 LOC |
| `src/components/catalog/ProductCard.tsx` | Hairline 1px card, hover zoom botol halus, chip aroma keluarga | ~120 LOC |
| `src/components/product/FragrancePyramidVisual.tsx` | Piramida aroma 3 lapis dengan aksen `--l-*` dan chip aroma | ~120 LOC |
| `src/app/page.tsx` | Integrasi `Header`, `ApothecaryTicker`, `HeroSection`, dan `CatalogViewer` | ~50 LOC |
| `src/app/products/[slug]/page.tsx` | Penyelarasan halaman detail wewangian dengan Header dan token adaptif | ~120 LOC |

---

## 3. Phased Implementation Roadmap

### Phase 1: CSS Theme Tokens & Anti-FOUC Architecture
- [ ] **Task 1.1:** Perbarui `src/app/globals.css`:
  - Tambahkan variabel `:root` (Light Atelier) dan `[data-theme="dark"]` (Dark Noir).
  - Daftarkan token semantik di blok `@theme inline`: `--color-bg`, `--color-surface`, `--color-ink`, `--color-muted`, `--color-line`, `--color-accent`.
  - Tambahkan `@keyframes ticker` native untuk animasi banner berjalan.
- [ ] **Task 1.2:** Pasang inline script anti-FOUC di `<head>` pada `src/app/layout.tsx`.
- [ ] **Task 1.3:** Buat komponen `src/components/common/ThemeSwitcher.tsx` (Client component dengan icon toggle Sun/Moon).
- [ ] **Gate 1:** Jalankan `npm run build:check` untuk memverifikasi validitas CSS dan TypeScript.

### Phase 2: Apothecary Running Ticker & Header Alignment
- [ ] **Task 2.1:** Buat komponen `src/components/common/ApothecaryTicker.tsx`:
  - Gunakan `bg-[var(--accent)]`, `text-[var(--bg)]` (atau kontras tajam), font-mono tracking lebar.
  - Implementasikan CSS marquee berjalan mulus dengan jeda saat hover (`hover:[animation-play-state:paused]`).
- [ ] **Task 2.2:** Buat komponen `src/components/common/Header.tsx`:
  - Tampilkan logo `FRG PARFUME`, navigasi katalog, dan embed `ThemeSwitcher`.
  - Berikan styling `border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md`.
- [ ] **Gate 2:** Jalankan `npm run drift:check` untuk memastikan komponen <250 LOC.

### Phase 3: Public Catalog Refresh (Hero & Hairline Cards)
- [ ] **Task 3.1:** Perbarui `src/components/catalog/HeroSection.tsx`:
  - Sesuaikan warna teks dan background dengan token `--ink`, `--muted`, dan `--line`.
- [ ] **Task 3.2:** Perbarui `src/components/catalog/ProductCard.tsx`:
  - Terapkan hairline border 1px `border-[var(--line)]` dan `bg-[var(--surface)]`.
  - Terapkan efek zoom botol halus `group-hover:scale-105 transition-transform duration-500`.
  - Tambahkan chip warna keluarga aroma dari token `--f-*`.
- [ ] **Task 3.3:** Perbarui `src/app/page.tsx` untuk mengintegrasikan `Header` modular dan `ApothecaryTicker`.
- [ ] **Gate 3:** Jalankan `npm test` untuk memverifikasi fungsionalitas rendering katalog.

### Phase 4: Product Detail Page & Fragrance Pyramid Visualizer
- [ ] **Task 4.1:** Perbarui `src/components/product/FragrancePyramidVisual.tsx`:
  - Ubah visual container menjadi 3 tingkatan berlapis (*Top, Heart, Base*).
  - Hubungkan layer ke aksen `--l-top`, `--l-heart`, dan `--l-base`.
  - Tampilkan chip aroma dengan border tipis dan dot warna keluarga wewangian.
- [ ] **Task 4.2:** Perbarui `src/app/products/[slug]/page.tsx`:
  - Gunakan `Header` modular dan tautkan gaya breadcrumb serta teks ke token adaptif.
- [ ] **Gate 4:** Jalankan `npm run drift:check` dan pastikan semua file <250 LOC.

### Phase 5: Verification & Architectural Invariant Gates
- [ ] **Task 5.1:** Jalankan `npm run drift:check` (verifikasi seluruh file <250 LOC).
- [ ] **Task 5.2:** Jalankan `npm test` (verifikasi seluruh 19 unit test tetap lulus 100%).
- [ ] **Task 5.3:** Jalankan `npm run build:check` (verifikasi 18 rute Next.js static prerender lolos).

---

## 4. Dependencies & Non-Goals

1. **Zero External Dependencies:** Tidak menggunakan package icon tambahan atau CSS-in-JS library; seluruh icon Sun/Moon menggunakan inline SVG bersih dan ticker menggunakan CSS `@keyframes`.
2. **Explicit Non-Goals:** Halaman admin backoffice (`/admin/*`) tidak diubah dalam milestone ini guna mempertahankan kesederhanaan utilitarian.


