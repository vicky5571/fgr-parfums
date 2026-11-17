# Spec-0004: Adaptive Atelier Design System

- **Status:** Draft
- **Date:** 2026-11-18
- **Refs:** ADR-0003, Spec-0003, Spec-0001

---

## 1. Executive Summary

Spesifikasi ini menetapkan arsitektur desain visual menyeluruh untuk **FRG Parfume** yang mengadaptasi bahasa desain butik parfum independen berstandar internasional (*Rhen Atelier*). 

Sistem ini mencakup:
1. **Adaptive Dual-Canvas Foundation:** Sistem token CSS adaptif yang mendukung transisi mulus antara *Light Atelier Canvas* (`#FFFFFF`) dan *Dark Noir Canvas* (`#000000`).
2. **Signature Atelier Accents & Scent Family Tokens:** Aksen utama biru atelier (`#1A00AA` / `#8F80FF`) serta palet warna semantik keluarga aroma wewangian (Citrus, Green, Spice, Floral, Woody, Sweet).
3. **Haute Perfumery Micro-Components:**
   - *Apothecary Running Ticker:* Ticker monospaced berlatar aksen biru di bawah header navigasi.
   - *Hairline Editorial Product Card:* Grid produk dengan batas garis 1px (`--line`), kartu rasio tinggi, dan efek hover botol halus.
   - *Fragrance Pyramid Visualizer:* Visualisasi piramida aroma 3 lapis (*Top, Heart, Base*) dengan chip keluarga aroma.
   - *Theme Switcher & Zero-FOUC Guarantee:* Pengalih tema instan dengan persistensi `localStorage` dan script inline anti-kedip pada tag `<head>`.

---

## 2. Dual-Canvas CSS Token Architecture

Sistem token diimplementasikan murni menggunakan native CSS Variables di `src/app/globals.css` yang dipetakan ke `@theme inline` Tailwind CSS v4.

### 2.1 CSS Variables Contract

| Variable Name | Light Atelier | Dark Noir | Deskripsi / Penggunaan |
| :--- | :--- | :--- | :--- |
| `--bg` | `#FFFFFF` | `#000000` | Latar belakang kanvas utama halaman |
| `--surface` | `#F6F6F7` | `#111113` | Latar kartu, container, panel input |
| `--surface-hover` | `#EEEEF0` | `#1A1A1D` | State hover elemen interaktif |
| `--ink` | `#000000` | `#FFFFFF` | Teks utama, judul, dan icon aktif |
| `--muted` | `#6B6B6A` | `#A3A3A2` | Teks sekunder, label netral, deskripsi |
| `--line` | `#E2E2E2` | `#2A2A2C` | Garis batas tipis (*hairline 1px*) kartu & pemisah |
| `--accent` | `#1A00AA` | `#8F80FF` | Signature Atelier Blue (ticker, highlight) |
| `--accent-soft` | `#E9E6F8` | `#1D1640` | Background chip aksen / selected state |
| `--danger` | `#B3261E` | `#F2B8B5` | Status habis (*out of stock*), peringatan |

### 2.2 Scent Family & Pyramid Tokens

```css
/* Scent Family Tokens (Hex identik di kedua tema untuk konsistensi memori aroma) */
--f-citrus: #E0B232;
--f-green: #86B46C;
--f-spice: #DE7E52;
--f-floral: #E08AA6;
--f-woody: #B08A66;
--f-sweet: #BE90C3;

/* Fragrance Pyramid Layer Indicators */
--l-top: #D3CCFF;
--l-heart: #9A74E0;
--l-base: #5A45E6;
```

---

## 3. Zero-FOUC Theme Switcher Contract

### 3.1 Head Inline Script (`src/app/layout.tsx`)
Untuk mencegah *Flash of Unstyled Theme* (FOUC), script inline dieksekusi sinkron sebelum DOM dirender:

```html
<script
  dangerouslySetInnerHTML={{
    __html: `(function(){try{var t=localStorage.getItem('frg_theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
  }}
/>
```

### 3.2 Theme Switcher Component (`src/components/common/ThemeSwitcher.tsx`)
* Mengontrol toggle `data-theme="light"` dan `data-theme="dark"` pada `<html>`.
* Menyimpan pilihan ke `localStorage.setItem('frg_theme', nextTheme)`.
* Menampilkan icon minimalist (Sun / Moon) dengan transisi halus tanpa me-refresh halaman.

---

## 4. Micro-Components Specifications

### 4.1 Apothecary Running Ticker (`src/components/common/ApothecaryTicker.tsx`)
* **Visual:** Bar tipis (tinggi ~34px) di bawah header dengan `bg-[var(--accent)]` dan teks putih `text-[var(--bg)]` (atau kontras tajam).
* **Typography:** `font-mono text-[11px] uppercase tracking-[0.25em] font-medium`.
* **Motion:** Animasi CSS native `@keyframes ticker` (durasi 25s, linear, infinite) tanpa dependensi library JS eksternal. Pause saat cursor diarahkan ke banner (`hover:[animation-play-state:paused]`).
* **Konten Ticker:**
  *"FRG PARFUME · INDONESIAN HAUTE PERFUMERY · CRAFTED WITH BOTANICAL PRECISION · DIRECT ORDER VIA WHATSAPP · "*

### 4.2 Hairline Editorial Product Card (`src/components/catalog/ProductCard.tsx`)
* **Frame & Border:** Menggunakan `border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] transition-colors duration-200`.
* **Image Presentation:** Container gambar rasio 4:5 berlatar belakang kontras bersih dengan animasi zoom botol halus saat card di-hover (`group-hover:scale-105 transition-transform duration-500 ease-out`).
* **Header & Identity:**
  - Nama Brand / Seri: `text-[10px] uppercase font-mono tracking-[0.2em] text-[var(--muted)]`.
  - Nama Parfum: `font-serif text-xl sm:text-2xl text-[var(--ink)]`.
  - Scent Family Pill: Chip warna aroma dari token `--f-*` (misal *Woody* dengan `--f-woody`).
* **Pricing & Apothecary Stock:**
  - Harga dengan format rapi IDR: `font-sans font-medium text-[var(--ink)]`.
  - Badge Varian: `font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] border border-[var(--line)] px-1.5 py-0.5`.

### 4.3 Fragrance Pyramid Layers (`src/components/product/FragrancePyramidVisual.tsx`)
* **Struktur:** 3 card berjenjang berturut-turut untuk *Top Notes*, *Heart Notes*, dan *Base Notes*.
* **Aksen Layer:**
  - *Top Notes:* Indikator visual aksen warna `--l-top` dengan deskripsi nada pembuka (*volatile, fresh*).
  - *Heart Notes:* Indikator visual aksen warna `--l-heart` dengan deskripsi karakter utama formula.
  - *Base Notes:* Indikator visual aksen warna `--l-base` dengan deskripsi aroma memori pengikat yang tahan lama.
* **Scent Notes Badges:** Setiap bahan (misal Bergamot, Clove, Sandalwood) ditampilkan sebagai badge bergaris tepi tipis dengan dot warna keluarga aroma terkait.

### 4.4 Header & Hero Realignment
* **Header:** Menampilkan brand logo `FRG PARFUME` (`font-serif tracking-widest text-lg sm:text-xl text-[var(--ink)]`), tombol navigasi katalog, dan komponen `ThemeSwitcher`.
* **Hero Section:** Menampilkan headline editorial megah (`font-serif text-4xl sm:text-6xl font-normal leading-tight text-[var(--ink)]`), deskripsi atelier (`text-[var(--muted)] font-sans`), serta call-to-action button bergaya butik minimalis.

---

## 5. Acceptance Criteria

- [ ] **AC-1 (CSS Variables Theme System):** Token `--bg`, `--surface`, `--ink`, `--muted`, `--line`, `--accent` didefinisikan untuk mode terang dan gelap di `src/app/globals.css`.
- [ ] **AC-2 (Zero-FOUC Guarantee):** Script inline pada `<head>` di `src/app/layout.tsx` mengeksekusi penentuan tema sebelum render awal sehingga tidak ada kedipan warna putih/hitam saat halaman di-refresh.
- [ ] **AC-3 (Theme Switcher Interaction):** Pengguna dapat mengubah tema secara instan, dan status tersimpan di `localStorage`.
- [ ] **AC-4 (Apothecary Running Ticker):** Ticker berjalan mulus di bawah header dengan CSS native dan berhenti saat di-hover.
- [ ] **AC-5 (Editorial Hairline Cards):** Kartu katalog menggunakan border 1px `--line`, efek zoom halus botol saat hover, dan chip warna keluarga aroma.
- [ ] **AC-6 (Fragrance Pyramid Visualizer):** Halaman detail wewangian menyajikan piramida aroma 3 lapis dengan indikator visual dan token warna notes.
- [ ] **AC-7 (Invariants & Verification Gates):**
  - `npm run drift:check` lolos (semua file <250 LOC).
  - `npm test` lolos (19/19 tests pass).
  - `npm run build:check` lolos tanpa error typecheck atau build.

---

## 6. Explicit Non-Goals (Out of Scope)
- Mengubah alur order WhatsApp atau kalkulasi harga varian.
- Mengubah skema database Supabase atau sistem autentikasi admin.
- Menambahkan dependensi NPM baru (seluruh ticker dan switching menggunakan Tailwind v4 dan Web API standar).



