# Session State — FRG Parfume

## Current Status
- **Active Phase:** Hero Section CTA Buttons Alignment — Implemented
- **Date:** 2026-11-22
- **Status:** Menyelaraskan tombol CTA di seluruh babak hero: tombol 'Jelajahi Seluruh Koleksi' (href=/catalog) kini hadir konsisten pada Babak 1, 2, dan 3. Tombol 'Lihat Perjalanan Wanginya' kini eksklusif muncul pada Babak 3 dan mengarah tepat ke halaman jurnal (href=/journal). Seluruh verification gates lulus.

---

## Completed This Session
- [x] **Align Hero CTA Buttons in VideoStoryHero:**
  - Memasang tombol primary 'Jelajahi Seluruh Koleksi' (href="/catalog") di Babak 1, Babak 2, dan Babak 3.
  - Memasang tombol secondary 'Lihat Perjalanan Wanginya' (href="/journal") eksklusif pada Babak 3 untuk eksplorasi piramida aroma.
  - Menghapus tombol duplikat dari Babak 1 agar hierarki navigasi terfokus.
  - Ukuran file tetap terjaga (`VideoStoryHero.tsx`: 231 LOC < 250 LOC).
- [x] **Fix Double-Advance Skipping Bug in ProductHighlightShowcase:**
  - Menghapus pemanggilan `handleNext()` dari dalam callback `setProgress((prev) => ...)`.
  - Memisahkan progress ticker murni dan listener transisi `progress >= 100` ke `useEffect` terpisah.
  - Setiap babak kini berotasi tepat 1 per 1 selama 6 detik penuh tanpa lonjakan babak genap.
  - Ukuran file tetap terjaga (`ProductHighlightShowcase.tsx`: 94 LOC < 250 LOC).
- [x] **Refine Hover Pause Condition in ProductHighlightShowcase & HighlightSlideStage:**
  - Menghapus handler `onMouseEnter`/`onMouseLeave` pada pembungkus kontainer panggung agar tidak mem-pause rotasi saat kursor berada di luar tombol aksi.
  - Menambahkan callback `onButtonHover?: (hovered: boolean) => void` pada `HighlightSlideStage`.
  - Mengaitkan `onMouseEnter`/`onMouseLeave` secara eksklusif ke tombol 'Lihat produk' dan 'Baca ceritanya'.
  - Ukuran file tetap terjaga (`ProductHighlightShowcase.tsx`: 96 LOC, `HighlightSlideStage.tsx`: 133 LOC < 250 LOC).
- [x] **Decouple Navbar on Homepage via `isFixed`:**
  - Menambahkan dukungan `isFixed?: boolean` di `src/components/common/Header.tsx`.
  - Mengaktifkan `<Header isFixed />` di `src/app/page.tsx` agar navbar keluar dari aliran dokumen (`fixed top-0 left-0 right-0 z-30`).
- [x] **Vertical Centering of Storytelling Acts in `src/components/home/VideoStoryHero.tsx`:**
  - Menambahkan `my-auto` pada kontainer grid ketiga babak agar terpusat sempurna secara vertikal antara navbar dan kontrol bawah.
  - Memastikan setiap babak memiliki `justify-center items-start` untuk keseimbangan optik.
  - Menyesuaikan padding panggung (`pt-20 pb-8 sm:pb-12`).
  - Ukuran file tetap terjaga (226 LOC < 250 LOC).
- [x] **Eliminate Negative Margin & Padding Trap in `src/components/home/VideoStoryHero.tsx`:**
  - Menghapus `-mt-[65px]` dan `pt-[65px]` pada kontainer `<section>` sehingga sticky child berada tepat di `y = 0` sejak piksel awal tanpa jeda scroll reguler.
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
