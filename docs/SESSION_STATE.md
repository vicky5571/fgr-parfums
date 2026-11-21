# Session State — FRG Parfume

## Current Status
- **Active Phase:** Compact Scrollytelling Hero Calibration (140vh) — Implemented
- **Date:** 2026-11-21
- **Status:** Ketinggian kontainer scrollytelling berhasil dipangkas drastis dari 240vh menjadi 140vh (~360px-400px scroll travel). Mengadopsi CSS Grid cell stacking (col-start-1 row-start-1) dan visibility toggling untuk in-place crossfade tanpa reflow. Seluruh verification gates lulus.

---

## Completed This Session
- [x] **Reposition `<ApothecaryTicker />` in `src/app/page.tsx`:**
  - Dipindahkan ke bawah `<VideoStoryHero />` sehingga scrollytelling mengalir penuh dari paling atas.
- [x] **Calibrate Scrollytelling to 140vh in `src/components/home/VideoStoryHero.tsx`:**
  - Memangkas jarak scroll berlebih menjadi `h-[140vh] -mt-[65px] pt-[65px]` (travel hanya ~360px atau 3 putaran wheel / 1 usapan trackpad lembut).
  - Menyusun ketiga babak dalam grid cell tunggal (`col-start-1 row-start-1`) dengan `visibility: hidden/visible` untuk menghilangkan lonjakan tata letak saat transisi.
  - Memperbarui `scrollToNext` agar langsung meluncur mulus ke seksi di bawah hero.
  - Ukuran file tetap terjaga (227 LOC < 250 LOC).
- [x] **Verification:**
  - `npm run drift:check`: Pass (0 drift, all files < 250 LOC, zero emojis).
  - `npm test`: Pass (40/40 tests pass, 0 failures).
  - `npm run build:check`: Pass (30/30 static pages prerendered).

---

## Blockers / Open Questions
- None. File video `/public/videos/hero-story.mp4` dapat dimasukkan kapan saja oleh user; fallback poster gambar resolusi tinggi aktif secara otomatis.
