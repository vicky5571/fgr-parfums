# ADR-0004: Fluid Edge Editorial Layout (Solivagant-Inspired Wide Canvas & Full-Bleed Hero)

- **Status:** Accepted
- **Date:** 2026-11-18
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0002, ADR-0003, Spec-0004

---

## 1. Context & Business Problem

Pada antarmuka FRG Parfume sebelumnya, seluruh halaman dibatasi oleh kontainer `max-w-7xl mx-auto px-6` (1280px). Selain itu, komponen `HeroSection` dibungkus dalam kartu kotak melengkung (`rounded-3xl`) dengan padding internal `px-6 py-16 sm:px-12 sm:py-24`, dan teksnya dibatasi lagi ke `max-w-2xl mx-auto` (672px) rata tengah.

Kondisi "Double-Box & Triple-Padding" ini menghasilkan:
1. Ruang kosong hitam mati (*dead space*) hingga 320px di kiri dan kanan layar desktop modern (1440px–1920px).
2. Tampilan terkesan sempit, kaku, dan seperti template generik daripada butik wewangian independen bertaraf internasional.
3. Kesenjangan pengalaman visual yang tajam bila dibandingkan dengan acuan brand wewangian artisanal terkemuka (*Solivagant* - `solivagantscent.com`), yang menampilkan kanvas lebar leluasa dan hero banner *full-bleed*.

---

## 2. Options Considered

### Option A: Static Wider Container (`max-w-screen-2xl`)
* Mengganti `max-w-7xl` menjadi `max-w-screen-2xl` atau menambahkan persentase padding, namun tetap mempertahankan `HeroSection` sebagai kartu kotak melengkung.
* **Kelebihan:** Perubahan minimal pada markup.
* **Kekurangan:** Tetap menghasilkan kesan kotak bertingkat (*boxed card*) dan gagal menghadirkan kemewahan dramatis kanvas editorial wewangian artisanal.

### Option B (Dipilih): Fluid Edge Editorial Layout (Solivagant Formula)
* Mengadopsi sistem gutter tepi dinamis yang terinspirasi dari arsitektur CSS `solivagantscent.com`:
  ```css
  --page-gutter: clamp(20px, 4vw, 56px);
  --page-max: 1440px;
  --page-edge: max(var(--page-gutter), calc((100% - var(--page-max)) / 2));
  ```
* Menghilangkan pembungkus kartu kotak sempit pada `HeroSection` dan mengubahnya menjadi **Full-Bleed Editorial Hero**:
  - Lebar penuh 100% viewport.
  - Tipografi display serif berskala besar rata kiri (*"Buat yang jalan sendiri"* / *"Haute Perfumery yang Menyimpan Ingatan"*).
  - Narasi puitis bahan baku wewangian Nusantara di bawah headline.
  - Tombol aksi ganda (*Filled Primary* + *Outlined Secondary*).
  - Ornamen kompas olfaktori berputar halus di sisi kanan.
  - Indikator gulir halus `GULIR ↓` di sudut kanan bawah.
* Menerapkan `--page-edge` secara konsisten pada Header, Hero, Filter Katalog, dan Halaman Detail Produk.
* **Kelebihan:** 100% menyelesaikan masalah padding berlebih, memberikan kanvas mewah yang megah dan leluasa, serta tetap terlindungi dari distorsi di layar ultra-wide.

### Option C: 100% Fluid Tanpa Batas Maksimal
* Menggunakan `w-full px-4 sm:px-8` tanpa batas `max-width` sama sekali.
* **Kelebihan:** Sangat mudah.
* **Kekurangan:** Pada layar 27"–34" 4K, panjang baris teks (*measure*) menjadi terlalu panjang (>120 karakter per baris), merusak keterbacaan (*readability*).

---

## 3. Trade-Off Matrix

| Kriteria Evaluasi | Opsi A (Static Wide) | Opsi B (Fluid Edge Solivagant) [WINNER] | Opsi C (100% Fluid No Max) |
| :--- | :--- | :--- | :--- |
| **Keleluasaan Visual Desktop** | Sedang (Masih boxed) | **Sangat Tinggi (Full-bleed edge canvas)** | Sangat Tinggi |
| **Keterbacaan di Layar Ultra-Wide** | Terlindungi | **Terlindungi via `--page-max` (1440px)** | Buruk (Teks melar ekstrem) |
| **Karakter Brand Wewangian Mewah** | Rendah (Template-like) | **Sangat Tinggi (Editorial Haute Parfumerie)** | Sedang |
| **Kompatibilitas Mobile & Tablet** | Baik | **Sangat Baik (`clamp(20px, 4vw, 56px)`)** | Sedang |
| **Dampak Performa** | **Nol Overhead** | **Nol Overhead (CSS Native)** | **Nol Overhead** |

---

## 4. Decision & Implementation Guidelines

Diputuskan untuk menerapkan **Opsi B (Fluid Edge Editorial Layout)**.

### 4.1 Token CSS Variables (`src/app/globals.css`)
```css
:root {
  --page-gutter: clamp(20px, 4vw, 56px);
  --page-max: 1440px;
  --page-edge: max(var(--page-gutter), calc((100% - var(--page-max)) / 2));
}

.px-page-edge {
  padding-left: var(--page-edge);
  padding-right: var(--page-edge);
}
```

### 4.2 Hero Section Transformation
- Menghilangkan `rounded-3xl` card container dan border luar yang membatasi.
- Mengadopsi struktur dua kolom fleksibel:
  - Kolom Kiri: Eyebrow label, judul display serif berukuran besar rata kiri, narasi aroma, dan tombol ganda.
  - Kolom Kanan: Ornamen kompas olfaktori astronomis (*Olfactive Compass Motif*).
- Menambahkan penanda gulir `GULIR ↓` di sudut kanan bawah.

---

## 5. Consequences & Mitigations

### 5.1 Dampak Positif
1. Menghilangkan ruang kosong mati 320px di desktop, menciptakan sensasi butik parfum yang megah dan leluasa.
2. Responsif secara alami dari smartphone layar 360px hingga layar monitor 4K.
3. Tipografi dan tata letak bercerita (*editorial storytelling*) menjadi jauh lebih kuat.

### 5.2 Mitigasi
1. Pada katalog grid, pastikan jumlah kolom menyesuaikan pelebaran container (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`) agar kartu produk tidak melar terlalu lebar.


