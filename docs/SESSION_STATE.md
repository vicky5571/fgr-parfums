# Session State — FRG Parfume

## Current Status
- **Active Phase:** Scrollytelling Hero Calibration Implemented
- **Date:** 2026-11-21
- **Status:** Kalibrasi kontainer scrollytelling `240vh`, peniadaan initial scroll delay via `-mt-[65px] pt-[65px]`, dan kurva progresi matematis baru telah berhasil diterapkan pada `src/components/home/VideoStoryHero.tsx`. Seluruh verification gates lulus (40/40 tests, drift check, build 30/30 halaman sukses).

---

## Completed This Session
- [x] **Reposition `<ApothecaryTicker />` in `src/app/page.tsx`:**
  - Dipindahkan ke bawah `<VideoStoryHero />` sehingga scrollytelling mengalir penuh dari paling atas.
- [x] **Calibrate ADR-0015, Spec, Plan, & Handover Documentation:**
  - ADR-0015: Penyesuaian ke `240vh` dan eliminasi initial scroll delay akibat header offset.
  - Spec: State machine, tabel matematis $P$, dan layout geometry diperbarui.
  - Plan: Task manifest dan LOC estimate disinkronkan.
  - Handover: Kode referensi `VideoStoryHero.tsx` diperbarui dengan kurva transisi responsif dan offset header.
- [x] **Implement Calibrated Scrollytelling in `src/components/home/VideoStoryHero.tsx`:**
  - Mengubah kontainer menjadi `h-[240vh] -mt-[65px] pt-[65px]` untuk zero-lag initial scroll.
  - Menerapkan kurva progresi baru per babak ($P \in [0.0, 1.0]$: Act 1 $0.00 \to 0.22$, Act 2 $0.22 \to 0.65$, Act 3 $0.65 \to 1.00$).
  - Memastikan ukuran file tetap ringkas (221 LOC < 250 LOC).
- [x] **Verification:**
  - `npm run drift:check`: Pass (0 drift, all files < 250 LOC, zero emojis).
  - `npm test`: Pass (40/40 tests pass, 0 failures).
  - `npm run build:check`: Pass (30/30 static pages prerendered).

---

## Blockers / Open Questions
- None. File video `/public/videos/hero-story.mp4` dapat dimasukkan kapan saja oleh user; fallback poster gambar resolusi tinggi aktif secara otomatis.
