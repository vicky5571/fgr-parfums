# Stratified Compounding Liquid Animation Specification

**Date:** 2026-11-24  
**Status:** Approved  
**Refs:** ADR-0026, ADR-0025  

---

## 1. Executive Summary
Fitur visualizer flacon bespoke (`LiveBottleMockup.tsx`) diperbarui untuk menghadirkan pengalaman pengisian cairan interaktif (*stratified compounding liquid animation*). Saat awal (Tahap 01), botol flacon kaca tampil sepenuhnya kosong. Ketika pengguna memilih bahan mentah di Tahap 02, cairan mulai terisi dari dasar botol ke atas secara proporsional. Setiap bahan mentah terpilih memiliki warna tingtur spesifik yang tampil sebagai lapisan warna tersendiri (*stratified compounding layer*). Jika suatu tingkatan aroma (Top, Heart, atau Base) memiliki 2 bahan aktif, alokasi tinggi tingkatan tersebut dibagi rata ($H / 2$) di antara kedua bahan. Arsitektur ini dirancang generik dan matematis sehingga langsung mendukung $\ge 3$ bahan di masa depan tanpa refactor visualizer.

---

## 2. Mathematical Model & Pure Functions

### 2.1 Interface Kontrak Lapisan Cairan (`LiquidLayer`)
```typescript
export interface LiquidLayer {
  id: string;
  noteName: string;
  tier: 'top' | 'heart' | 'base';
  color: string;
  y: number;
  height: number;
}
```

### 2.2 Algoritma Penumpukan Anatomis dari Dasar Botol
Wadah cairan botol memiliki batas geometris:
- Dasar cairan: $Y_{\text{bottom}} = b.\text{liquidY} + b.\text{liquidH}$
- Puncak cairan maksimal (100% full): $Y_{\text{top}} = b.\text{liquidY}$
- Tinggi total cairan saat penuh: $H_{\text{total}} = b.\text{liquidH}$

Rasio piramida olfaktori ($R_{\text{base}}, R_{\text{heart}}, R_{\text{top}}$) bersumber dari `formula.accordRatios` dengan total $100\%$:
1. **Identifikasi Bahan Aktif per Tingkatan**:
   - $N_{\text{base}} = \text{formula.baseNotes.length}$
   - $N_{\text{heart}} = \text{formula.heartNotes.length}$
   - $N_{\text{top}} = \text{formula.topNotes.length}$
   - Total bahan aktif terpilih: $N_{\text{total}} = N_{\text{base}} + N_{\text{heart}} + N_{\text{top}}$

2. **Kondisi Botol Kosong ($N_{\text{total}} = 0$)**:
   - Jika tidak ada bahan terpilih: mengembalikan `layers: []`, `totalFillHeight: 0`, `meniscusY: null`.

3. **Alokasi Ketinggian per Bahan ($H_{\text{note}}$)**:
   - Untuk setiap bahan pada tingkatan $t \in \{\text{base}, \text{heart}, \text{top}\}$:
     $$H_{\text{note}}(t) = \frac{R_t}{100 \times N_t} \times H_{\text{total}}$$
   - Sifat: Jika $N_t = 1$, bahan tersebut menempati seluruh porsi tier ($R_t\% \times H_{\text{total}}$). Jika $N_t = 2$, masing-masing menempati setengah porsi tier. Jika $N_t \ge 3$, masing-masing menempati $\frac{1}{N_t}$ dari porsi tier.

4. **Penumpukan Geometri Vertikal ($Y$)**:
   - Lapisan diurutkan dari bawah ke atas:
     1. Semua bahan `baseNotes` (dasar botol)
     2. Semua bahan `heartNotes` (tengah)
     3. Semua bahan `topNotes` (atas)
   - Koordinat vertikal dihitung secara akumulatif dari dasar botol:
     $$\text{currentY} = Y_{\text{bottom}}$$
     Untuk setiap lapisan $i$ (dari Base $\rightarrow$ Heart $\rightarrow$ Top):
     $$y_i = \text{currentY} - H_i$$
     $$\text{currentY} = y_i$$
---

## 3. Kamus Warna Tingtur Bahan Alami SSOT (`INGREDIENT_COLOR_MAP`)

### 3.1 Peta Warna Bahan Eksklusif Haute Parfumerie
Didefinisikan di `src/lib/bespoke.ts`:
```typescript
export const INGREDIENT_COLOR_MAP: Record<string, string> = {
  // Citrus & Fresh Top Notes
  bergamot: '#F59E0B',      // Golden amber citrus
  lemon: '#FACC15',         // Zesty luminous lemon
  mandarin: '#FB923C',      // Sunlit warm mandarin
  'pink pepper': '#FB7185', // Radiant rosy spice

  // Florals & Delicate Heart Notes
  'damask rose': '#BE185D', // Deep crimson velvet rose
  rose: '#E11D48',          // Vivid garden rose
  'pure damask rose': '#9F1239', // Ultra-concentrated precious rose
  jasmine: '#FEF08A',       // Ethereal jasmine cream
  'jasmine sambac': '#FDE047', // Rich night-blooming indolic gold
  lavender: '#818CF8',      // Soft aromatic lavender blue
  iris: '#A78BFA',          // Powdery orris violet
  neroli: '#FDE68A',        // Sunlit orange blossom

  // Woods, Resins & Spices
  sandalwood: '#92400E',    // Mysore sandalwood teak
  'cendana kupang': '#B45309', // Precious East Nusa Tenggara sandalwood
  cedar: '#78350F',         // Dry Virginia cedarwood
  cedarwood: '#713F12',     // Aromatic cedar bark
  cardamom: '#65A30D',      // Green cardamom pod
  'black pepper': '#3F3F46',// Dark peppercorn crushed
  nutmeg: '#A16207',        // Spiced aromatic nutmeg kernel
  'banda nutmeg': '#854D0E',// Imperial Banda Islands precious nutmeg

  // Gourmand & Deep Base Resins
  vanilla: '#D97706',       // Rich warm Madagascar vanilla
  'bourbon vanilla': '#B45309', // Dark caramelized Bourbon vanilla pod
  amber: '#D97706',         // Ancient fossilized amber resin
  benzoin: '#9A3412',       // Sweet balsamic Sumatran benzoin
  patchouli: '#57534E',     // Earthy aged dark patchouli
  'nilam tua': '#44403C',   // Decanted vintage Aceh patchouli
  oud: '#1C1917',           // Deep smoky agarwood heartwood
  'oud kalimantan': '#0C0A09', // Rare wild Kalimantan black oud
  cashmeran: '#78716C',     // Velvety musky cocoon
  musk: '#D6D3D1',          // Clean translucent skin-scent musk
  vetiver: '#4D7C0F',       // Smoky Javanese root vetiver
};
```

### 3.2 Olfactory Family Fallback Logic
Jika terdapat bahan baru di luar kamus:
- `Citrus`: `#F59E0B`
- `Floral`: `#BE185D`
- `Woody`: `#78350F`
- `Spicy`: `#A16207`
- `Gourmand`: `#D97706`
- `Amber / Resin`: `#9A3412`
- `Earthy / Green`: `#4D7C0F`
- `Aromatic`: `#EAB308` (Default Haute Parfumerie Gold)

---

## 4. SVG Rendering & DOM Architecture (`LiveBottleMockup.tsx`)

### 4.1 Kliping Kontainer Botol (`<clipPath>`)
```svg
<defs>
  <clipPath id="bottleLiquidClip">
    <rect
      x={b.liquidX}
      y={b.liquidY}
      width={b.liquidW}
      height={b.liquidH}
      rx={b.liquidRx}
    />
  </clipPath>
</defs>
```

### 4.2 Lapisan Kaca Kosong (*Empty Flacon Depth*)
```svg
{/* Empty bottle crystal interior background */}
<rect
  x={b.liquidX}
  y={b.liquidY}
  width={b.liquidW}
  height={b.liquidH}
  rx={b.liquidRx}
  fill="#0B0C10"
  stroke="#1C1D24"
  strokeWidth="0.5"
  opacity="0.8"
/>
```

### 4.3 Rendering Balok Lapisan Cairan Dinamis
```svg
<g clipPath="url(#bottleLiquidClip)">
  {layers.map((layer) => (
    <rect
      key={layer.id}
      x={b.liquidX}
      y={layer.y}
      width={b.liquidW}
      height={layer.height}
      fill={layer.color}
      opacity="0.88"
      className="transition-all duration-500 ease-out"
    />
  ))}

  {/* Surface Meniscus Line */}
  {meniscusY !== null && (
    <rect
      x={b.liquidX}
      y={meniscusY - 1}
      width={b.liquidW}
      height={2}
      fill="#FFFFFF"
      opacity="0.25"
      className="transition-all duration-500 ease-out"
    />
  )}
</g>
```
Sifat penting:
- Seluruh balok `<rect>` terpotong rapi mengikuti lengkungan botol berkat `clipPath`.
- Animasi pengisian, penyusutan, dan pergeseran level cairan berjalan halus di 60 FPS menggunakan CSS transition `500ms ease-out`.
---

## 5. Non-Goals
- Tidak menampilkan persentase angka teks di dalam botol (menjaga estetika mewah Haute Parfumerie).
- Tidak menggunakan runtime Canvas/WebGL shader eksternal.
- Pemilihan bahan di `PyramidStep.tsx` mensyaratkan minimal 1 bahan per tier tanpa batas maksimal per kategori (`H / N` terkalibrasi dinamis untuk jumlah bahan berapa pun).

---

## 6. Verification Checklist
- [ ] **Unit Tests**:
  - `deriveStratifiedLiquidLayers` dengan 0 bahan menghasilkan 0 lapisan dan `totalFillHeight = 0`.
  - `deriveStratifiedLiquidLayers` dengan 1 bahan di 1 tier menghasilkan 1 lapisan dengan tinggi akor yang tepat.
  - `deriveStratifiedLiquidLayers` dengan 2 bahan di 1 tier membagi rata alokasi tier secara simetris ($H / 2$).
  - `deriveStratifiedLiquidLayers` dengan $\ge 3$ bahan di 1 tier membagi rata secara matematis ($H / N$).
  - Meniskus selalu berada di titik $Y$ teratas dari tumpukan lapisan aktif.
- [ ] **Architectural Invariants**:
  - `npm run drift:check` lolos (0 drift, semua berkas < 250 LOC).
  - `src/lib/bespoke.ts` < 250 LOC.
  - `src/components/bespoke/LiveBottleMockup.tsx` < 250 LOC.
- [ ] **Visual Verification**:
  - Botol tampak kosong di Tahap 01 (Bejana).
  - Cairan terisi dari dasar botol ke atas saat bahan dipilih di Tahap 02 (Piramida).
  - Setiap bahan memiliki warna khas masing-masing.
  - Perubahan kapasitas 30ml $\leftrightarrow$ 50ml tetap mulus tanpa distorsi.
- [ ] **Build Check**: `npm run build:check` lolos tanpa error TypeScript maupun kompilasi rute.
