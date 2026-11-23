# Implementation Plan: Stratified Compounding Liquid Animation

**Date:** 2026-11-24  
**Status:** Complete  
**Spec:** `docs/superpowers/specs/2026-11-24-stratified-compounding-liquid-animation-design.md`  
**Refs:** ADR-0026, ADR-0025  

---

## 1. File Manifest & Complexity Budget

| File Path | Estimated LOC | Role / Responsibility |
| :--- | :--- | :--- |
| `src/lib/bespoke.ts` | 164 LOC | Interface `LiquidLayer`, re-export helper warna, dan fungsi murni `deriveStratifiedLiquidLayers` |
| `src/lib/bespoke-colors.ts` | 101 LOC | Kamus warna `INGREDIENT_COLOR_MAP`, `getIngredientColor`, dan `deriveFluidChromaticTheme` |
| `tests/bespoke.test.ts` | 238 LOC | 10 pengujian unit komprehensif (termasuk 5 pengujian penumpukan cairan bertingkat) |
| `src/components/bespoke/LiveBottleMockup.tsx` | 209 LOC | Integrasi `<clipPath>`, interior kaca kosong, dinamis map layers `<rect>`, dan meniskus |
| `docs/superpowers/handover-stratified-compounding-liquid-animation.md` | 78 LOC | Panduan serah terima eksekusi dengan cuplikan kode lengkap dan checklist verifikasi |

Semua berkas dijamin mematuhi batas ketat arsitektur `< 250 LOC`.

---

## 2. Execution Phases

### Phase 1: Pure Logic Engine & Unit Tests (Test-Driven)
- [x] **1.1 Interface Definition (`src/lib/bespoke.ts`)**:
  - Definisikan interface `LiquidLayer`:
    ```ts
    export interface LiquidLayer {
      id: string;
      noteName: string;
      tier: 'top' | 'heart' | 'base';
      color: string;
      y: number;
      height: number;
    }
    ```
- [x] **1.2 Kamus Warna SSOT (`src/lib/bespoke.ts` & `src/lib/bespoke-colors.ts`)**:
  - Definisikan `INGREDIENT_COLOR_MAP` untuk semua bahan mentah resmi.
  - Implementasikan fungsi helper `getIngredientColor(noteName: string, notesCatalog?: FragranceNote[]): string` dengan fallback famili olfaktori.
- [x] **1.3 Algoritma Penumpukan Anatomis (`src/lib/bespoke.ts`)**:
  - Implementasikan `deriveStratifiedLiquidLayers(formula, notesCatalog, bottleGeometry)`:
    - Menghitung $N_{\text{base}}, N_{\text{heart}}, N_{\text{top}}$.
    - Jika total 0 bahan: return `{ layers: [], totalFillHeight: 0, meniscusY: null }`.
    - Alokasikan $H_{\text{sub}} = \frac{R_t}{100 \times N_t} \times H_{\text{liquid}}$.
    - Urutkan dari dasar: Base $\rightarrow$ Heart $\rightarrow$ Top.
    - Hitung akumulasi $y$ dan $Y_{\text{meniscus}}$.
- [x] **1.4 Unit Test Suite (`tests/bespoke.test.ts`)**:
  - Tulis 5 pengujian unit komprehensif menguji:
    1. 0 bahan terpilih $\rightarrow$ botol kosong (`layers.length === 0, totalFillHeight === 0, meniscusY === null`).
    2. 1 bahan di 1 tier $\rightarrow$ menempati porsi tier penuh.
    3. 2 bahan di 1 tier $\rightarrow$ pembagian rata simetris ($H / 2$).
    4. 3 bahan di 1 tier $\rightarrow$ pembagian rata simetris ($H / 3$).
    5. Koordinat meniskus selalu berada di puncak lapisan teratas.
  - Verifikasi: `node --experimental-strip-types --test tests/bespoke.test.ts` lulus 100%.

### Phase 2: Live SVG Flacon Visualizer Integration
- [x] **2.1 ClipPath Geometri Botol (`src/components/bespoke/LiveBottleMockup.tsx`)**:
  - Tambahkan `<clipPath id="bottleLiquidClip">` dengan atribut `b.liquidX, b.liquidY, b.liquidW, b.liquidH, rx={b.liquidRx}` di dalam `<defs>`.
- [x] **2.2 Latar Kaca Kosong (*Empty Flacon Depth*)**:
  - Tambahkan `<rect>` berbayang halus di dalam wadah botol sebelum lapisan cairan dirender.
- [x] **2.3 Rendering Multi-Lapisan Cairan Dinamis**:
  - Panggil `deriveStratifiedLiquidLayers(formula, notesCatalog, b)`.
  - Render `<g clipPath="url(#bottleLiquidClip)">`:
    - Pemetaan `<rect>` untuk setiap `layer` dengan warna `layer.color`, posisi `y={layer.y}`, tinggi `height={layer.height}`, dan kelas CSS `transition-all duration-500 ease-out`.
    - Garis meniskus highlight putih tipis pada `y={meniscusY - 1}` jika `meniscusY !== null`.

### Phase 3: Verification Gates & Handoff
- [x] **3.1 Drift Verification**: `npm run drift:check` lulus (`0 drift violations`, seluruh berkas `< 250 LOC`).
- [x] **3.2 Full Test Suite**: `npm test` lulus (63/63 tests passing, 0 failures).
- [x] **3.3 Production Build**: `npm run build:check` lulus (38/38 routes terkompilasi bersih).
- [x] **3.4 Execution Handover**: Buat `docs/superpowers/handover-stratified-compounding-liquid-animation.md`.
