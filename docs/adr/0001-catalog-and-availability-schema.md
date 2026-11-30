# ADR-0001: Relational Schema for Perfume Catalog, Normalized Fragrance Notes, and Variant Availability

- **Status:** Accepted
- **Date:** 2026-11-16
- **Deciders:** User & Antigravity AI

---

## 1. Context & Business Problem

FGR Parfums adalah brand parfum B2C lokal yang menjual wewangian secara daring dengan alur checkout via WhatsApp. Produk parfum memiliki karakteristik domain unik:
1. **Fragrance Pyramid (Piramida Aroma):** Terdiri dari Top Notes, Middle/Heart Notes, dan Base Notes. Konsumen parfum sering mencari wewangian berdasarkan bahan aroma tertentu (misalnya "cari parfum dengan note Vanilla atau Bergamot").
2. **Varian Ukuran & Harga:** Satu formula parfum dapat dijual dalam berbagai botol ukuran (30ml, 50ml, Discovery Set) dengan harga dan ketersediaan stok yang berbeda.
3. **Status Ketersediaan Stok:** Karena transaksi final terjadi di WhatsApp tanpa integrasi langsung ke stok gudang, sistem tidak menggunakan counter kuantitas numerik, melainkan status ketersediaan di level varian (`IN_STOCK`, `OUT_OF_STOCK`, `PRE_ORDER`).

Kebutuhan arsitektur: Memodelkan data ini di PostgreSQL (Supabase) dengan integritas data tinggi, mendukung filter aroma lintas produk, dan tetap efisien saat di-query oleh Next.js Server Components.

---

## 2. Options Considered

### Option A: Relasional Produk & Varian + JSONB untuk Fragrance Notes
- `products`: data inti + kolom `notes JSONB` (`{"top": [...], "middle": [...], "base": [...]}`).
- `product_variants`: tabel relasional (product_id, size, price, status).
- **Kelebihan:** CRUD di admin sangat sederhana (1 form submit langsung menyimpan notes sebagai array JSON).
- **Kekurangan:** Sulit melakukan indexing dan query pencarian lintas produk berbasis note (misal: "tampilkan semua produk yang memiliki note Bergamot di Top Note").

### Option B (Dipilih): Fully Normalized Relational Tables
- Tabel Master: `products`, `product_variants`, `fragrance_notes`, `product_images`.
- Tabel Pivot: `product_notes` (`product_id`, `note_id`, `note_type: 'TOP' | 'MIDDLE' | 'BASE'`).
- **Kelebihan:**
  - Standarisasi nama notes (menghindari duplikasi ejaan seperti "Bergamot", "bergamotte", "Bergamote").
  - Membuka kapabilitas query relasional tingkat tinggi (rekomendasi parfum dengan aroma serupa, filter katalog berdasarkan note aroma).
  - Integritas data terjamin via database foreign keys (`ON DELETE CASCADE`).
- **Kekurangan:**
  - Mutasi data di admin membutuhkan operasi multi-tabel (insert master notes jika belum ada, lalu link ke tabel pivot).
  - Query pembacaan katalog membutuhkan join atau nested query PostgREST.

### Option C: Single Document JSONB
- Semua data varian dan notes disimpan dalam 1 baris di tabel `products`.
- **Kelebihan:** Skema sangat ringkas.
- **Kekurangan:** Rawan korupsi data, tidak ada validasi tipe kolom dari Postgres, dan query filter varian/harga sangat tidak efisien.

---

## 3. Trade-Off Matrix

| Kriteria Evaluasi | Opsi A (Hybrid JSONB) | Opsi B (Fully Normalized) [WINNER] | Opsi C (Single Document) |
| :--- | :--- | :--- | :--- |
| **Integritas Relasional** | Sedang (JSONB unconstrained) | **Tinggi (Foreign Keys & Constraints)** | Rendah |
| **Kemampuan Filter Aroma** | Terbatas (JSONB contains query) | **Sangat Baik (Relational JOIN / Indexing)** | Sangat Terbatas |
| **Konsistensi Nama Notes** | Rendah (Free-text per produk) | **Tinggi (Tabel Master Unik)** | Rendah |
| **Kompleksitas Admin Form** | **Rendah (Single payload)** | Sedang (Perlu Autocomplete / Upsert) | Rendah |
| **Kesiapan Skalabilitas** | Sedang | **Tinggi (Bisa mendukung Perfume Finder)**| Rendah |

---

## 4. Decision: Option B (Fully Normalized Schema)

Diputuskan untuk menggunakan **Opsi B** dengan skema PostgreSQL ternormalisasi penuh di Supabase.

### 4.1 SQL Schema Definition

```sql
-- 1. Enum Types (atau CHECK constraints)
-- Catatan: CHECK constraints dianjurkan untuk kemudahan migrasi dan kesesuaian TypeScript

-- 2. Master Table: products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('UNISEX', 'MEN', 'WOMEN')),
  longevity TEXT,
  sillage TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexing for catalog queries
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);

-- 3. Variants: product_variants
CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,          -- e.g. "30ml", "50ml", "Discovery Set"
  size_ml INT,                 -- e.g. 30, 50 (null untuk set sampel)
  price INT NOT NULL CHECK (price >= 0),
  status TEXT NOT NULL DEFAULT 'IN_STOCK' CHECK (status IN ('IN_STOCK', 'OUT_OF_STOCK', 'PRE_ORDER')),
  sku TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_status ON public.product_variants(status);

-- 4. Master Fragrance Notes: fragrance_notes
CREATE TABLE IF NOT EXISTS public.fragrance_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,   -- e.g. "Bergamot", "Rose", "Musk"
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fragrance_notes_name ON public.fragrance_notes(name);

-- 5. Pivot: product_notes
CREATE TABLE IF NOT EXISTS public.product_notes (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  note_id UUID NOT NULL REFERENCES public.fragrance_notes(id) ON DELETE CASCADE,
  note_type TEXT NOT NULL CHECK (note_type IN ('TOP', 'MIDDLE', 'BASE')),
  PRIMARY KEY (product_id, note_id, note_type)
);

CREATE INDEX IF NOT EXISTS idx_product_notes_note_id ON public.product_notes(note_id);
CREATE INDEX IF NOT EXISTS idx_product_notes_type ON public.product_notes(note_type);

-- 6. Images: product_images
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id);
```

---

## 5. Consequences & Mitigations

### 5.1 Dampak Positif
1. **Fitur Rekomendasi & Filter Aroma:** Pengguna dapat memfilter katalog berdasarkan note aroma tertentu ("Tampilkan parfum dengan Top Note: Bergamot"), atau fitur "Parfum Serupa" berbasis aroma yang tumpang tindih.
2. **Kerapian Data Master:** Nama notes terstandarisasi di database, mencegah variasi ejaan salah ketik dari admin.
3. **Status Ketersediaan Independen:** Status ketersediaan melekat pada botol varian (`product_variants.status`), sehingga akurat jika varian 50ml habis namun varian 30ml masih siap kirim.

### 5.2 Dampak Negatif & Mitigasi (Accepted Technical Debt)
1. **Kompleksitas Query PostgREST:**
   * *Risiko:* Query produk membutuhkan nested join yang dalam (`products -> product_variants, product_notes -> fragrance_notes, product_images`).
   * *Mitigasi:* Gunakan PostgREST nested select bawaan Supabase:
     ```typescript
     supabase.from('products').select(`
       *,
       variants:product_variants(*),
       images:product_images(*),
       notes:product_notes(
         note_type,
         note:fragrance_notes(id, name)
       )
     `);
     ```
2. **Kompleksitas Form Admin:**
   * *Risiko:* Admin harus memilih/menginput banyak note ke tabel pivot.
   * *Mitigasi:* Buat UI tag-input dengan fitur autocomplete dari tabel `fragrance_notes` dan auto-insert (upsert) jika ada note baru yang diketikkan admin.



