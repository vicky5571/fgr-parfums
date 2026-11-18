# Handover: Fluid Edge Editorial Layout System Implementation

- **Status:** Execution-Ready
- **Date:** 2026-11-18
- **Spec:** `docs/superpowers/specs/2026-11-18-fluid-edge-editorial-layout-design.md`
- **Plan:** `docs/superpowers/plans/2026-11-18-fluid-edge-editorial-layout.md`
- **Refs:** ADR-0004, Spec-0005, ADR-0003

---

## 1. Executive Summary

Dokumen ini berisi panduan instruksi eksekusi presisi untuk menerapkan **Fluid Edge Editorial Layout System** terinspirasi dari `solivagantscent.com`. Instruksi ini meniadakan pembungkus kartu sempit dan padding berlebih, menggantinya dengan kanvas lebar leluasa dan hero section *full-bleed* rata kiri.

---

## 2. File Manifest & One-Line Purpose

1. `src/app/globals.css` — Token CSS variables `--page-gutter`, `--page-max`, `--page-edge`, dan utility `.px-page-edge`.
2. `src/components/catalog/HeroSection.tsx` — Full-bleed hero banner rata kiri, headline editorial besar, dual CTA, motif lingkaran aroma, dan scroll prompt.
3. `src/app/page.tsx` — Penggantian `max-w-7xl` dengan `w-full px-page-edge` pada header dan main container.
4. `src/components/catalog/CatalogViewer.tsx` — Grid katalog diperluas ke 4 kolom pada desktop lebar (`xl:grid-cols-4`).
5. `src/app/products/[slug]/page.tsx` — Penyelarasan container halaman detail produk dengan `px-page-edge`.

---

## 3. Numbered Execution Order

1. **Langkah 1:** Perbarui `src/app/globals.css` untuk menambahkan token fluid edge dan utility class `.px-page-edge`.
2. **Langkah 2:** Rekonstruksi `src/components/catalog/HeroSection.tsx` menjadi kanvas full-bleed editorial dengan motif aroma dan penanda gulir.
3. **Langkah 3:** Perbarui `src/app/page.tsx` untuk menghapus `max-w-7xl` dan memasang `px-page-edge`.
4. **Langkah 4:** Perbarui `src/components/catalog/CatalogViewer.tsx` dengan breakpoint 4 kolom.
5. **Langkah 5:** Perbarui `src/app/products/[slug]/page.tsx` dengan `px-page-edge`.
6. **Langkah 6:** Jalankan verifikasi menyeluruh (`npm run drift:check`, `npm test`, `npm run build:check`).

---

## 4. Exact Current Code & Change Instructions

### 4.1 `src/app/globals.css`
Tambahkan variabel fluid edge ke `:root` dan buat utility class:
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
```

### 4.2 `src/components/catalog/HeroSection.tsx`
* **Change Instruction:** Ganti struktur kartu sempit dengan kanvas full-bleed editorial Solivagant:
```tsx
import React from 'react';

export function HeroSection() {
  return (
    <section className="relative w-full border-b border-[var(--line)] py-16 sm:py-24 lg:py-32 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left Column: Editorial Headline & Narrative */}
        <div className="lg:col-span-8 flex flex-col items-start text-left">
          <div className="flex items-center gap-3 mb-6">
            <span className="h-px w-8 bg-amber-500" />
            <span className="font-mono text-xs uppercase tracking-[0.25em] text-amber-500 font-medium">
              Haute Parfumerie Indonesia
            </span>
          </div>

          <h1 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.05] tracking-tight text-[var(--ink)]">
            Buat yang <br />
            jalan sendiri.
          </h1>

          <p className="mt-6 font-sans text-base sm:text-lg text-[var(--muted)] max-w-xl leading-relaxed font-light">
            Solivagant wewangian artisanal yang diracik dari bahan mentah, rempah, dan damar Nusantara. Diracik tangan untuk meninggalkan impresi yang abadi — bukan sekadar tren.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <a
              href="#katalog"
              className="rounded-full bg-amber-500 px-8 py-3.5 text-sm font-semibold text-neutral-950 transition hover:bg-amber-400 shadow-md"
            >
              Lihat Koleksi →
            </a>
            <span className="rounded-full border border-[var(--line)] px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
              Direct Order via WhatsApp
            </span>
          </div>
        </div>

        {/* Right Column: Olfactive Compass Motif */}
        <div className="hidden lg:flex lg:col-span-4 justify-center items-center relative">
          <div className="relative flex items-center justify-center w-64 h-64 rounded-full border border-[var(--line)]">
            <div className="absolute w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            <div className="absolute w-2 h-2 rounded-full bg-amber-500" />
            <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-[var(--muted)] text-center px-4 leading-loose">
              TEMBANG · RITUAL · RAW MATERIALS · BOTANICAL
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Scroll Indicator */}
      <div className="mt-16 sm:mt-24 flex justify-end">
        <a href="#katalog" className="group flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--muted)] hover:text-[var(--ink)] transition">
          <span>Gulir</span>
          <span className="group-hover:translate-y-1 transition-transform">↓</span>
        </a>
      </div>
    </section>
  );
}
```

### 4.3 `src/app/page.tsx`
* **Change Instruction:** Ganti `<header className="... max-w-7xl px-6">` dan `<main className="... max-w-7xl px-6">` dengan:
```tsx
<header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/80 backdrop-blur-md">
  <div className="w-full flex items-center justify-between px-page-edge py-4">
...
<main className="w-full px-page-edge pb-24">
  <HeroSection />
  <CatalogViewer initialProducts={products} notes={notes} />
</main>
```

### 4.4 `src/app/products/[slug]/page.tsx`
Ganti wrapper header dan main dengan `w-full px-page-edge`.

---

## 5. Explicit "Do Not Touch" List

| File / Folder | Alasan Dilindungi |
| :--- | :--- |
| `src/types/index.ts` | SSOT domain entity tidak boleh diubah untuk urusan layout visual. |
| `src/lib/whatsapp.ts` | Generator URL dan format teks WhatsApp sudah tervalidasi 100%. |
| `src/lib/supabase/*` | Lapisan data Supabase sudah stabil. |
| `src/app/admin/*` | Area admin backoffice tidak tersentuh oleh layout editorial ini. |
| `tests/catalog.test.ts` & `smoke.test.ts` | Test harness verifier arsitektur. |

---

## 6. Acceptance Criteria Checklist

- [ ] Formula `--page-edge` aktif di `src/app/globals.css`.
- [ ] Utility `.px-page-edge` terpasang di header, main, dan halaman produk.
- [ ] `HeroSection.tsx` tampil sebagai kanvas editorial full-bleed (bebas dari kartu kotak `rounded-3xl` yang sempit).
- [ ] Headline hero berskala besar rata kiri dengan dual tombol aksi dan motif kompas wewangian di sisi kanan.
- [ ] Tombol gulir `GULIR ↓` terlihat di sudut kanan bawah hero section.
- [ ] Grid katalog melebar secara proporsional dalam 4 kolom di desktop tanpa kartu yang melar.
- [ ] `npm run drift:check` lolos (`✅ No drift detected`).
- [ ] `npm test` lolos (19/19 tests passed).
- [ ] `npm run build:check` lolos kompilasi Turbopack tanpa error.



