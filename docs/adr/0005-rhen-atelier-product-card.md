# ADR-0005: Rhen Atelier Minimalist Product Card Architecture

- **Status:** Accepted
- **Date:** 2026-11-18
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0002, ADR-0003, ADR-0004

---

## 1. Context & Business Problem

Kartu produk FGR Parfums sebelumnya masih mengadopsi struktur marketplace generik (dibungkus border kotak tebal, stiker badge ketersediaan dan gender mengambang di atas foto botol, chips aroma yang padat, dan tombol checkout bertumpuk). 

Berdasarkan acuan butik wewangian independen bertaraf internasional (*Rhen Atelier* - `rhenatelier.store`), estetika *haute perfumery* mengutamakan kebersihan visual (*quiet luxury*), fokus absolut pada karya seni fotografi botol parfum dengan *ambient mood lighting*, dan hirarki tipografi 4 baris yang tenang dan berwibawa.

Masalah keputusan: Bagaimana mentransformasikan komponen `ProductCard.tsx` menjadi kartu *borderless* dengan pencahayaan *ambient spotlight* dan struktur 4 baris minimalis tanpa merusak informasi esensial (nama, harga, varian, dan status ketersediaan)?

---

## 2. Options Considered

### Option A (Dipilih): Pure Rhen Atelier Mirroring (100% Minimalis 4 Baris)
* Menghilangkan kotak kartu tebal (`border border-[var(--line)] rounded-2xl`).
* Wadah foto botol potret (4:5) dengan latar belakang *ambient radial glow* otomatis berbasis mood aroma:
  - *Citrus/Fresh:* Deep Cyan / Midnight Blue
  - *Floral/Rose:* Violet / Soft Rose
  - *Woody/Oud:* Warm Amber / Bronze
  - *Spice/Sweet:* Terracotta / Plum
* Tepat 4 baris teks bersih di bawah gambar tanpa elemen mengambang:
  1. Baris 1: Edisi / Koleksi & Kategori: `Signature Line 01 · Unisex` *(font-mono text-[11px] muted)*. Bila Pre-Order/Habis, ditambahkan penanda halus `· [PO]`.
  2. Baris 2: Nama Parfum: `font-serif text-xl sm:text-2xl text-[var(--ink)]`.
  3. Baris 3: Format & Harga: `Eau de Parfum 30 ml · Rp 350.000` *(font-sans text-xs text-[var(--muted)])*.
  4. Baris 4: Tautan Aksi: `Lihat produk` beraksen biru signature atelier (`#1A00AA` / `#8F80FF`).
* Detail piramida aroma dipusatkan di halaman detail wewangian (yang telah dilengkapi visual piramida 3 lapis).

### Option B: Hybrid Card dengan Chips Aroma Tetap Tampak
* Menampilkan chips notes aroma di kartu katalog di bawah baris harga.
* **Tradeoff:** Visual kartu menjadi lebih padat dan kehilangan kemurnian ketenangan Rhen Atelier.

### Option C: Progressive Hover Preview
* Default 4 baris, chips aroma muncul saat hover di desktop.
* **Tradeoff:** Ditimbang terlalu kompleks untuk kebutuhan katalog minimalis murni.

---

## 3. Trade-Off Matrix

| Kriteria Evaluasi | Opsi A (Pure Rhen Mirroring) [WINNER] | Opsi B (Hybrid Chips) | Opsi C (Progressive Hover) |
| :--- | :--- | :--- | :--- |
| **Karakter Haute Perfumery** | **Sangat Tinggi (100% Rhen Atelier)** | Sedang (Agak padat) | Tinggi |
| **Ketenangan Visual (*Clutter-Free*)** | **Maksimal (0 badge menutupi botol)**| Sedang | Tinggi di mobile |
| **Keterbacaan Informasi Utama** | **Instan (Nama, Harga, Edisi)** | Baik | Baik |
| **Beban Kognitif Pengguna** | **Sangat Rendah** | Sedang | Rendah |
| **Kompleksitas Kode & LOC** | **Sangat Rendah (< 90 LOC)** | Rendah (~120 LOC) | Sedang (~140 LOC) |

---

## 4. Decision: Option A (Pure Rhen Atelier Mirroring)

Diputuskan untuk menerapkan **Opsi A** sebagai arsitektur kartu produk standar FGR Parfums:

### 4.1 Mood Spotlight Mapping
Latar belakang foto botol diberikan efek ambient radial glow CSS otomatis berdasarkan kata kunci aroma produk:
```typescript
function getMoodAmbient(category: string, notes?: FragrancePyramid): string {
  // Menghasilkan background radial gradient dramatis sesuai karakter wewangian
  // misal: radial-gradient(circle at 50% 60%, rgba(26, 0, 170, 0.25) 0%, #0d0d0d 75%)
}
```

### 4.2 Struktur Tipografi 4 Baris
1. **Baris 1:** `<span className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">`
2. **Baris 2:** `<h3 className="font-serif text-xl sm:text-2xl font-normal text-[var(--ink)]">`
3. **Baris 3:** `<p className="font-sans text-xs text-[var(--muted)]">`
4. **Baris 4:** `<span className="font-sans text-xs font-medium text-[var(--accent)] hover:underline">Lihat produk</span>`

---

## 5. Consequences & Invariant Protections

1. **Peningkatan Kualitas Visual Drastis:** Menghilangkan kesan e-commerce template dan menyajikan wewangian sebagai karya seni yang bernilai tinggi.
2. **Pengurangan Kompleksitas File:** `ProductCard.tsx` menyusut dari ~140 LOC menjadi < 90 LOC, jauh di bawah batas invariant arsitektur 250 LOC.
3. **SSOT Terjaga:** Tidak ada perubahan pada `src/types/index.ts`. Seluruh data tetap bersumber dari interface `Product`.


