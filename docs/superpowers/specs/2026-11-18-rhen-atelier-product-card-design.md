# Spec-0006: Rhen Atelier Minimalist Product Card System

- **Status:** Approved
- **Date:** 2026-11-18
- **Refs:** ADR-0005, Spec-0004, Spec-0005

---

## 1. Executive Summary

Spesifikasi ini menetapkan perombakan desain kartu produk pada katalog **FGR Parfums** berbasis acuan estetika butik parfum independen (*Rhen Atelier* - `rhenatelier.store`). 

Perubahan inti:
1. **Borderless Card Framing:** Menghilangkan kontainer kotak kaku bergaris tebal di sekeliling kartu. Teks mengalir bersih di bawah foto botol wewangian secara bebas (*free-floating editorial text*).
2. **Atmospheric Mood Spotlight:** Wadah foto botol rasio 4:5 dengan efek pencahayaan radial lembut (*ambient radial glow*) otomatis yang selaras dengan karakter aroma.
3. **Hirarki 4 Baris Minimalis:**
   - **Baris 1:** Kategori & Target Gender (`Eau de Parfum · Unisex`).
   - **Baris 2:** Nama Wewangian (`Playfair Display`, `font-serif text-xl sm:text-2xl text-[var(--ink)]`).
   - **Baris 3:** Format Konsentrasi & Harga (`Eau de Parfum 30 ml · Rp 350.000` atau `Mulai Rp 350.000`).
   - **Baris 4:** Tautan Aksi Anggun (`Lihat produk` dengan warna signature Atelier Blue `#1A00AA` / `#8F80FF`).

---

## 2. Visual Anatomy & Mood Spotlight Architecture

### 2.1 Image Container & Spotlight Geometry
* **Aspek Rasio:** 4:5 (`aspect-4/5 w-full relative overflow-hidden rounded-xl`).
* **Kebersihan Visual:** 100% bebas dari stiker atau badge mengambang di atas gambar agar fokus pengguna tertuju penuh pada botol wewangian.
* **Ambient Mood Spotlight (CSS Radial Gradient):**
  Latar belakang wadah foto botol diatur secara dinamis berdasarkan dominant olfactive family dari aroma wewangian:
  - *Citrus / Fresh:* `radial-gradient(circle at 50% 65%, rgba(26, 0, 170, 0.3) 0%, rgba(10, 10, 15, 0.95) 75%)`
  - *Floral / Rose:* `radial-gradient(circle at 50% 65%, rgba(154, 116, 224, 0.3) 0%, rgba(15, 10, 18, 0.95) 75%)`
  - *Woody / Oud:* `radial-gradient(circle at 50% 65%, rgba(222, 126, 82, 0.3) 0%, rgba(20, 12, 8, 0.95) 75%)`
  - *Sweet / Amber:* `radial-gradient(circle at 50% 65%, rgba(190, 144, 195, 0.3) 0%, rgba(18, 10, 18, 0.95) 75%)`
* **Hover Interaction:** Foto botol membesar secara sangat halus saat kursor diarahkan ke kartu: `group-hover:scale-105 transition-transform duration-500 ease-out`.

---

## 3. 4-Line Typography Hierarchy & Formatting Engine

Struktur markup di bawah gambar disusun dalam blok teks mengalir:

### 3.1 Baris 1: Kategori & Gender (+ Status Flag)
```tsx
<p className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
  Eau de Parfum · {product.category}
  {status === 'PRE_ORDER' && <span className="ml-1.5 text-amber-500 font-semibold">[PO]</span>}
  {status === 'OUT_OF_STOCK' && <span className="ml-1.5 text-rose-500 font-semibold">[Habis]</span>}
</p>
```

### 3.2 Baris 2: Nama Produk
```tsx
<h3 className="font-serif text-xl sm:text-2xl font-normal text-[var(--ink)] tracking-tight leading-snug">
  {product.name}
</h3>
```

### 3.3 Baris 3: Format & Harga
Format harga disajikan secara elegan dalam satu baris bersih:
```tsx
<p className="font-sans text-xs text-[var(--muted)] font-light">
  Eau de Parfum {primaryVariant?.size || '30 ml'} · {hasMultipleVariants ? 'Mulai ' : ''}{formatRupiah(startingPrice)}
</p>
```

### 3.4 Baris 4: Tautan Aksi Signature Atelier
```tsx
<span className="inline-block font-sans text-xs font-medium text-[var(--accent)] group-hover:underline transition-all">
  Lihat produk
</span>
```

---

## 4. Acceptance Criteria

- [ ] **AC-1 (Borderless Card Structure):** Kartu produk tidak lagi menggunakan pembungkus berborder kotak tebal (`border-line rounded-2xl`), melainkan struktur frameless dengan foto potret di atas dan teks mengalir di bawah.
- [ ] **AC-2 (Ambient Mood Spotlight):** Wadah foto botol memiliki pencahayaan radial gradient halus berbasis aroma wewangian secara native CSS.
- [ ] **AC-3 (Uncluttered Imagery):** Tidak ada badge/stiker yang menutupi bagian atas foto botol.
- [ ] **AC-4 (4-Line Typography Standard):** Kartu produk menyajikan tepat 4 baris informasi: Kategori/Gender, Nama Parfum Serif, Format & Harga, dan link `Lihat produk`.
- [ ] **AC-5 (Atelier Accent Link):** Tautan `Lihat produk` menggunakan warna signature Atelier Blue (`#1A00AA` di Light, `#8F80FF` di Dark) dengan hover underline.
- [ ] **AC-6 (Verification Gates):**
  - `npm run drift:check` lolos (semua file < 250 LOC).
  - `npm test` lolos (19/19 tests).
  - `npm run build:check` lolos 0 error.

---

## 5. Explicit Non-Goals
- Tidak mengubah tata letak halaman detail `/products/[slug]`.
- Tidak mengubah skema data SSOT di `src/types/index.ts`.
- Detail piramida notes (Top/Heart/Base) tetap disajikan lengkap pada visual piramida 3 lapis di halaman detail wewangian.


