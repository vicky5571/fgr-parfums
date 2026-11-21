# Session State — FRG Parfume

## Current Status
- **Active Phase:** Ultra-Compact Scrollytelling Hero Calibration (120vh) — Implemented
- **Date:** 2026-11-21
- **Status:** Ketinggian kontainer scrollytelling diperkecil lebih lanjut dari 140vh menjadi 120vh (~160px-200px scroll travel). Transisi ketiga babak disinkronkan agar crossfade mulus dalam 1-2 usapan santai tanpa hambatan sebelum langsung melepas ke konten berikutnya. Seluruh verification gates lulus.

---

## Completed This Session
- [x] **Reposition `<ApothecaryTicker />` in `src/app/page.tsx`:**
  - Dipindahkan ke bawah `<VideoStoryHero />` sehingga scrollytelling mengalir penuh dari paling atas.
- [x] **Calibrate Scrollytelling to 120vh in `src/components/home/VideoStoryHero.tsx`:**
  - Memangkas jarak scroll kontainer menjadi `h-[120vh] -mt-[65px] pt-[65px]` (travel sangat ringkas ~180px atau 1-2 usapan trackpad / mouse scroll).
  - Mengkalibrasi ulang interpolasi progresi (Act 1 crossfade out 0.10-0.28, Act 2 in 0.18-0.36 hold to 0.58, Act 3 in 0.65-0.85 hold to end).
  - Grid cell stacking (`col-start-1 row-start-1`) dengan `visibility: hidden/visible` tetap terjaga untuk mencegah layout shift.
  - Ukuran file tetap terjaga (227 LOC < 250 LOC).
- [x] **Verification:**
  - `npm run drift:check`: Pass (0 drift, all files < 250 LOC, zero emojis).
  - `npm test`: Pass (40/40 tests pass, 0 failures).
  - `npm run build:check`: Pass (30/30 static pages prerendered).

---

## Blockers / Open Questions
- None. File video `/public/videos/hero-story.mp4` dapat dimasukkan kapan saja oleh user; fallback poster gambar resolusi tinggi aktif secara otomatis.
