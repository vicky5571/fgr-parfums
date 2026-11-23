# Execution Handover: Stratified Compounding Liquid Animation

**Date:** 2026-11-24  
**Target:** Interactive Liquid Filling & Multi-Ingredient Stratification on `/bespoke`  
**Spec:** `docs/superpowers/specs/2026-11-24-stratified-compounding-liquid-animation-design.md`  
**Plan:** `docs/superpowers/plans/2026-11-24-stratified-compounding-liquid-animation.md`  
**Refs:** ADR-0026, ADR-0025  

---

## 1. File Manifest
1. `src/lib/bespoke.ts` (Purpose: Kamus warna bahan `INGREDIENT_COLOR_MAP`, interface `LiquidLayer`, dan fungsi murni `deriveStratifiedLiquidLayers`)
2. `tests/bespoke.test.ts` (Purpose: Pengujian unit matematis untuk botol kosong, 1 bahan, 2 bahan $H/2$, $\ge 3$ bahan, dan meniskus)
3. `src/components/bespoke/LiveBottleMockup.tsx` (Purpose: Integrasi SVG `<clipPath>`, interior kaca kosong, dinamis map `<rect>` per lapisan, dan garis meniskus)

---

## 2. Do Not Touch List
1. `src/components/bespoke/BottleLabel.tsx`: Jangan menyentuh transformasi skala label atau koordinat internal tetap (`lblScale`, `cx: 92`).
2. `src/lib/bottle-geometry.ts`: Jangan mengubah geometri botol, cap, collar, body, dan liquid container yang sudah stabil.
3. `src/types/index.ts`: SSOT domain entity sudah lengkap; tidak memerlukan modifikasi skema.

---

## 3. Step-by-Step Execution Instructions

### Step 1: Update `src/lib/bespoke.ts`
Tambahkan interface `LiquidLayer`, `INGREDIENT_COLOR_MAP`, `getIngredientColor`, dan `deriveStratifiedLiquidLayers`:
```typescript
export interface LiquidLayer {
  id: string;
  noteName: string;
  tier: 'top' | 'heart' | 'base';
  color: string;
  y: number;
  height: number;
}

export interface StratifiedLiquidResult {
  layers: LiquidLayer[];
  totalFillHeight: number;
  meniscusY: number | null;
}
```
Algoritma `deriveStratifiedLiquidLayers`:
- Menghitung $N_{\text{base}}, N_{\text{heart}}, N_{\text{top}}$.
- Jika $N_{\text{total}} === 0$: kembalikan `{ layers: [], totalFillHeight: 0, meniscusY: null }`.
- Mulai dari dasar botol: $Y_{\text{bottom}} = b.\text{liquidY} + b.\text{liquidH}$.
- Untuk setiap tier (urutan Base $\rightarrow$ Heart $\rightarrow$ Top), hitung tinggi per bahan:
  $H_{\text{sub}} = (R_t / 100 / N_t) \times b.\text{liquidH}$.
- Akumulasikan koordinat $y = \text{currentY} - H_{\text{sub}}$ dan update $\text{currentY} = y$.
- `meniscusY = currentY`.

### Step 2: Update `tests/bespoke.test.ts`
Tambahkan 5 unit test:
1. `deriveStratifiedLiquidLayers: returns empty layers and null meniscus when no notes are selected`
2. `deriveStratifiedLiquidLayers: allocates full tier height when single note is in tier`
3. `deriveStratifiedLiquidLayers: splits tier height equally into two sublayers for two notes`
4. `deriveStratifiedLiquidLayers: scales generic sublayers for three or more notes`
5. `deriveStratifiedLiquidLayers: stacks in anatomical order base -> heart -> top`

### Step 3: Update `src/components/bespoke/LiveBottleMockup.tsx`
Ganti blok `<linearGradient id="bespokeFluid">` dan `<rect fill="url(#bespokeFluid)">` dengan:
1. `<clipPath id="bottleLiquidClip">` membungkus bentuk dalam botol.
2. `<rect fill="#0B0C10" stroke="#1C1D24" opacity="0.8">` untuk kaca kosong.
3. `<g clipPath="url(#bottleLiquidClip)">` memetakan `stratified.layers.map((layer) => <rect key={layer.id} ... />)` dengan kelas `transition-all duration-500 ease-out`.
4. Garis meniskus `<rect y={meniscusY - 1} height="2" fill="#FFFFFF" opacity="0.25" />`.

---

## 4. Acceptance Criteria Checklist
- [ ] Botol flacon kaca tampil kosong di Tahap 01 (Bejana).
- [ ] Memilih bahan pertama di Tahap 02 (Piramida) membuat cairan terisi dari bawah ke atas.
- [ ] Memilih 2 bahan pada satu tingkatan membagi rata ketebalan warna tingkatan tersebut ($H / 2$).
- [ ] Setiap bahan mentah menampilkan warna tingtur alami yang khas.
- [ ] Semua file tetap di bawah 250 LOC (`drift:check` lolos).
- [ ] Seluruh unit tests lolos (63/63 tests passing).
- [ ] Build Next.js 38/38 routes terkompilasi bersih tanpa error.
