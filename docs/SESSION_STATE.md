# Session State — FRG Parfume

## Current Status
- **Active Phase:** Scrollytelling Hero Calibration in ADR / Spec / Plan
- **Date:** 2026-11-21
- **Status:** Dokumentasi arsitektur (ADR-0015, Spec, Plan, Handover) telah diperbarui dengan kalibrasi container `240vh` (mengeliminasi dead scroll zone 500px), zero-lag header pinning (`-mt-[65px] pt-[65px]`), dan kurva progresi matematis baru ($P \in [0.0, 1.0]$: Act 1 $0.00 \to 0.22$, Act 2 $0.22 \to 0.65$, Act 3 $0.65 \to 1.00$).

---

## Completed This Session
- [x] **Reposition `<ApothecaryTicker />` in `src/app/page.tsx`:**
  - Dipindahkan ke bawah `<VideoStoryHero />` sehingga scrollytelling mengalir penuh dari paling atas.
- [x] **Calibrate ADR-0015, Spec, Plan, & Handover Documentation:**
  - ADR-0015: Penyesuaian ke `240vh` dan eliminasi initial scroll delay akibat header offset.
  - Spec: State machine, tabel matematis $P$, dan layout geometry diperbarui.
  - Plan: Task manifest dan LOC estimate disinkronkan.
  - Handover: Kode referensi `VideoStoryHero.tsx` diperbarui dengan kurva transisi responsif dan offset header.
- [x] **Verification:**
  - `npm run drift:check`: ✅ Passed (0 drift, all files < 250 LOC).
  - `npm test`: ✅ Passed (40/40 tests pass, 0 failures).
  - `npm run build:check`: ✅ Passed (30/30 static pages prerendered).

---

## Pickup Instructions for Next Session
1. Dokumentasi perencanaan lengkap dan tervalidasi.
2. Langkah berikutnya: Terapkan perubahan kalibrasi pada kode implementasi `src/components/home/VideoStoryHero.tsx` (`h-[240vh] -mt-[65px] pt-[65px]` dan kurva progresi baru) saat user mengonfirmasi eksekusi kode.

---

## Blockers / Open Questions
- None.
