# Session State — FRG Parfume

## Current Status
- **Active Phase:** Fixed Navbar Decoupling & 300vh Scrollytelling Hero Calibration — Implemented
- **Date:** 2026-11-21
- **Status:** Navbar pada homepage diubah menjadi position: fixed (out-of-flow) sehingga hero section berada murni di koordinat y=0 tanpa margin negatif (-mt) atau padding-top trap (pt). Kontainer scrollytelling dikembalikan ke 300vh (~1600px travel) dengan kurva progresi narasi yang proporsional dan locking instan sejak piksel 0. Seluruh verification gates lulus.

---

## Completed This Session
- [x] **Decouple Navbar on Homepage via `isFixed`:**
  - Menambahkan dukungan `isFixed?: boolean` di `src/components/common/Header.tsx`.
  - Mengaktifkan `<Header isFixed />` di `src/app/page.tsx` agar navbar keluar dari aliran dokumen (`fixed top-0 left-0 right-0 z-30`).
- [x] **Eliminate Negative Margin & Padding Trap in `src/components/home/VideoStoryHero.tsx`:**
  - Menghapus `-mt-[65px]` dan `pt-[65px]` pada kontainer `<section>` sehingga sticky child berada tepat di `y = 0` sejak piksel awal tanpa jeda scroll reguler.
  - Memindahkan padding ke dalam layer konten (`pt-24`) agar teks tidak terpotong atau menabrak navbar.
  - Mengembalikan tinggi kontainer ke `300vh` dengan travel scroll penuh (~1600px).
  - Mengkalibrasi ulang interpolasi progresi (Act 1 in 0-0.22, Act 2 in 0.28-0.62, Act 3 in 0.70-0.95).
  - Ukuran file tetap terjaga (226 LOC < 250 LOC).
- [x] **Verification:**
  - `npm run drift:check`: Pass (0 drift, all files < 250 LOC, zero emojis).
  - `npm test`: Pass (40/40 tests pass, 0 failures).
  - `npm run build:check`: Pass (30/30 static pages prerendered).

---

## Blockers / Open Questions
- None. File video `/public/videos/hero-story.mp4` dapat dimasukkan kapan saja oleh user; fallback poster gambar resolusi tinggi aktif secara otomatis.
