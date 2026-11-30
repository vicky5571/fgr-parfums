# Implementation Plan: Rhen Atelier Minimalist Product Card System

- **Status:** Approved (Execution-Ready)
- **Date:** 2026-11-18
- **Spec:** `docs/superpowers/specs/2026-11-18-rhen-atelier-product-card-design.md`
- **Refs:** ADR-0005, Spec-0004, Spec-0006

---

## 1. Overview & Strategy

Implementation Plan ini merinci eksekusi adaptasi kartu produk **FGR Parfums** berbasis acuan estetika *Rhen Atelier* (`rhenatelier.store`). Rencana ini menggantikan kartu tebal berbingkai kaku dengan kartu *borderless* minimalis yang memfokuskan visual pada botol wewangian dengan latar belakang *ambient mood spotlight*, serta hirarki teks 4 baris yang tenang dan berkelas internasional.

---

## 2. File Manifest & LOC Budget (<250 LOC Rule)

| File Path | Tanggung Jawab / Peran | Estimasi LOC |
| :--- | :--- | :--- |
| `src/components/catalog/ProductCard.tsx` | Kartu produk borderless, mood spotlight radial, 4 baris tipografi, hover botol | ~85 LOC |

---

## 3. Phased Implementation Roadmap

### Phase 1: Ambient Mood Spotlight Engine
- [ ] **Task 1.1:** Buat helper fungsi `getMoodSpotlight(notes)` di dalam `src/components/catalog/ProductCard.tsx` atau formatter:
  - Memetakan notes aroma (citrus, rose, oud, sandalwood, amber, dsb.) ke radial gradient CSS dramatis (Cyan/Midnight, Violet, Warm Amber, Terracotta).
  - Menyediakan fallback pencahayaan ambient netral yang elegan.
- [ ] **Task 1.2:** Siapkan format satu baris ukuran botol dan harga (`Eau de Parfum 30 ml · Rp 350.000` atau `Mulai Rp 350.000`).

### Phase 2: ProductCard Component Refactoring
- [ ] **Task 2.1:** Bersihkan pembungkus kartu kaku (`border border-[var(--line)] rounded-2xl bg-[var(--surface)]`).
- [ ] **Task 2.2:** Buat wadah gambar potret 4:5 (`aspect-4/5 w-full relative overflow-hidden rounded-xl`) dengan background `getMoodSpotlight()` dan hover zoom halus `group-hover:scale-105 transition-transform duration-500 ease-out`.
- [ ] **Task 2.3:** Hapus seluruh badge stiker mengambang di atas gambar.
- [ ] **Task 2.4:** Bangun blok teks 4 baris di bawah gambar:
  - **Baris 1:** `<p className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">Eau de Parfum · {product.category} {statusTag}</p>`
  - **Baris 2:** `<h3 className="font-serif text-xl sm:text-2xl font-normal text-[var(--ink)] tracking-tight leading-snug">{product.name}</h3>`
  - **Baris 3:** `<p className="font-sans text-xs text-[var(--muted)] font-light">Eau de Parfum {size} · {formattedPrice}</p>`
  - **Baris 4:** `<span className="font-sans text-xs font-medium text-[var(--accent)] group-hover:underline">Lihat produk</span>`
- [ ] **Gate 2:** Verifikasi `ProductCard.tsx` menyusut menjadi < 90 LOC (`npm run drift:check`).

### Phase 3: Final Verification Gates
- [ ] **Task 3.1:** Jalankan `npm run drift:check` (verifikasi seluruh file < 250 LOC).
- [ ] **Task 3.2:** Jalankan `npm test` (verifikasi 19/19 unit test tetap lulus).
- [ ] **Task 3.3:** Jalankan `npm run build:check` (verifikasi Next.js Turbopack build 100% lolos).

---

## 4. Risks & Mitigations

1. **Konsistensi Penjajaran Vertikal:** Kartu produk dalam grid 4 kolom harus memiliki ketinggian yang selaras meskipun panjang nama parfum berbeda.
   * *Mitigasi:* Menggunakan struktur `flex flex-col h-full` dengan `mt-auto` atau flex spacing teratur.

