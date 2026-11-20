# ADR 0010: Per-Product Note Storytelling Storage on the product_notes Pivot

- **Status:** Accepted
- **Date:** 2026-11-20
- **Deciders:** User & OpenCode AI
- **Refs:** ADR-0001, ADR-0003, ADR-0006

---

## 1. Context & Business Problem

FRG Parfume ingin menambahkan section *scrollytelling* pada halaman detail produk (inspirasi Rhen Atelier): satu panel sticky yang bercerita satu note aroma per viewport, dengan urutan Top → Heart → Base, perubahan warna latar, dan orb mengikuti perjalanan aroma. Section ini **melengkapi**, bukan menggantikan, tabel `ProductNotesTable` yang sudah ada.

Kebutuhan datanya berbeda dari data notes saat ini. `FragrancePyramid` hanya menyimpan **nama** note (`top: string[]`, `middle: string[]`, `base: string[]`). Storytelling membutuhkan, untuk setiap note pada setiap parfum:

- `tagline` — frasa puitis pendek (mis. "Kepala penuh di tengah macet")
- `paragraph` — narasi 2–3 kalimat tentang karakter aroma tersebut

Kendala arsitektur dari ADR yang sudah ada:

1. **ADR-0001** memilih skema *fully normalized*: `fragrance_notes` adalah tabel master global (`name TEXT UNIQUE`), dan `product_notes` adalah pivot `(product_id, note_id, note_type)`.
2. Story harus **spesifik per parfum** — dua parfum yang sama-sama memakai "Amber" harus bisa punya cerita berbeda.
3. **ADR-0006** sebelumnya menolak menambah field SSOT hanya untuk warna visual; keputusan ini harus tetap proporsional.
4. Lingkungan saat ini **belum terhubung Supabase** (hanya `.env.example`); `catalog.ts` memakai `MOCK_PRODUCTS` dan `catalog-mutations.ts` hanya mengubah data mock in-memory.

Masalah keputusan: di mana menyimpan copy story per-note-per-parfum tanpa merusak normalisasi ADR-0001, tanpa duplikasi data, dan tanpa menambah kompleksitas yang tidak perlu.

---

## 2. Options Considered

### Option 1 (Dipilih): Kolom pada tabel pivot `product_notes`
Menambahkan `story_tagline TEXT` dan `story_paragraph TEXT` (nullable) langsung ke baris pivot yang sudah merepresentasikan hubungan `(product, note, layer)`.

- **Kelebihan**
  - Story secara alami ter-scoping per parfum **dan** per layer — persis dengan granularitas yang dibutuhkan.
  - Konsisten dengan ADR-0001; tidak ada tabel baru, tidak ada RLS policy baru (kolom mewarisi policy pivot yang ada).
  - Saat admin menghapus sebuah note dari piramida, baris pivot terhapus dan story ikut hilang otomatis — tidak ada orphan record.
  - Jalur baca sudah ada: nested select `product_notes → fragrance_notes` tinggal menambah dua kolom.
- **Kekurangan**
  - Copy tidak dapat dipakai ulang antar parfum; "Amber" di dua parfum perlu ditulis dua kali.
  - Dua kolom nullable pada tabel pivot yang sebelumnya murni relasional.

### Option 2: Tabel baru `product_note_stories`
Tabel editorial terpisah dengan FK ke `(product_id, note_id, note_type)`.

- **Kelebihan:** Pemisahan bersih antara relasi dan konten; mudah menambah field di masa depan (gambar, audio, urutan kustom).
- **Kekurangan:** Join tambahan, migrasi + RLS policy baru, dan lebih banyak kode untuk kasus yang saat ini hanya dua field teks. Melanggar YAGNI.

### Option 3: Kolom pada master `fragrance_notes`
Menaruh `tagline` dan `paragraph` di tabel master note.

- **Kelebihan:** Copy ditulis sekali, dipakai semua parfum.
- **Kekurangan:** **Bertentangan langsung** dengan requirement — semua parfum yang memakai "Amber" akan menampilkan cerita identik. Menjadikan master data global sebagai konten editorial juga merusak invariant ADR-0001.

### Option 4: JSONB `note_stories` pada `products`
Menyimpan seluruh story dalam satu kolom JSON di baris produk.

- **Kelebihan:** Payload form admin paling sederhana (satu submit).
- **Kekurangan:** Melanggar keputusan fully-normalized ADR-0001, kehilangan foreign key, dan menduplikasi key note yang sudah ada di pivot. Rawan drift saat note diubah.

---

## 3. Trade-Off Matrix

| Kriteria | Opsi 1: Kolom pivot [WINNER] | Opsi 2: Tabel baru | Opsi 3: Master note | Opsi 4: JSONB produk |
| :--- | :--- | :--- | :--- | :--- |
| **Scope per parfum** | **Tepat (per product + layer)** | Tepat | **Salah (global)** | Tepat |
| **Konsistensi ADR-0001** | **Tinggi** | Tinggi | Sedang | Rendah |
| **Integritas saat note dihapus** | **Otomatis (cascade baris pivot)** | Perlu FK cascade | Tidak relevan | Rentan orphan |
| **Kompleksitas migrasi & RLS** | **Rendah (ALTER TABLE saja)** | Sedang | Rendah | Rendah |
| **Reusable copy antar parfum** | Tidak | Tidak | **Ya** | Tidak |
| **Beban kode admin & mapper** | **Rendah** | Sedang | Rendah | Sedang |

---

## 4. Decision: Option 1 — Kolom pada pivot `product_notes`

Diputuskan menambahkan dua kolom nullable pada tabel pivot yang sudah ada. Tidak ada tabel baru, tidak ada RLS policy baru.

### 4.1 SQL Migration (file baru)

```sql
-- supabase/migrations/20261120000001_add_product_note_stories.sql
ALTER TABLE public.product_notes
  ADD COLUMN IF NOT EXISTS story_tagline TEXT,
  ADD COLUMN IF NOT EXISTS story_paragraph TEXT;
```

Kedua kolom bersifat opsional. Baris lama bernilai `NULL` dan tetap valid tanpa backfill.

### 4.2 SSOT Contract (`src/types/index.ts`)

```typescript
export type NoteLayer = 'top' | 'middle' | 'base';

export interface NoteStory {
  note: string;
  layer: NoteLayer;
  tagline: string;
  paragraph: string;
}

// Ditambahkan ke Product:
noteStories?: NoteStory[];
```

`noteStories` bersifat **additive** — `FragrancePyramid` tidak diubah, sehingga seluruh konsumer existing (`catalog.ts` filter, `getProductThemeColor`, `ProductNotesTable`, admin form) tetap kompatibel.

### 4.3 Data contract di mapper

`SupabaseProductRow.product_notes[].story_tagline` / `story_paragraph` dipetakan menjadi `NoteStory[]`. Karena primary key pivot adalah `(product_id, note_id, note_type)`, urutan hasil query harus dinormalisasi mengikuti urutan `notes.top → notes.middle → notes.base`.

---

## 5. Failure & Recovery Rules

| Kondisi | Perilaku sistem |
| :--- | :--- |
| `story_tagline` atau `story_paragraph` kosong / `NULL` | Step **tetap tampil** dengan copy generik dari `getNoteStory(product, note, layer)` — tidak ada step yang hilang. |
| Admin menghapus note dari piramida | Baris pivot terhapus → story ikut terhapus via relasi yang sama. Tidak perlu cleanup manual. |
| Nama note diubah | Dianggap sebagai note baru; story lama tidak otomatis pindah. Admin harus mengisi ulang (fallback generik menutupi). |
| Supabase belum terkonfigurasi | Data berasal dari `MOCK_PRODUCTS`; story yang diedit admin hanya tersimpan di memory dan **reset saat server restart**. Ini keterbatasan lingkungan saat ini, bukan desain. |
| `prefers-reduced-motion: reduce` | Section dirender sebagai panel statis bertumpuk, tanpa scroll-driven swap. |
| Layar mobile | Panel sticky dinonaktifkan; tiap note dirender sebagai blok statis agar tidak memakan viewport penuh. |

---

## 6. Consequences

### 6.1 Dampak positif
- Storytelling benar-benar milik tiap parfum, bukan teks generik global.
- Perubahan skema minimal: satu `ALTER TABLE`, tanpa tabel/RLS baru.
- Konsisten dengan ADR-0001 dan ADR-0006 (tidak menambah SSOT untuk keperluan visual semata, melainkan untuk konten yang memang dikelola).
- Fallback generik menjaga pengalaman tetap utuh sebelum admin mengisi seluruh copy.

### 6.2 Dampak negatif yang diterima (accepted debt)
- Copy harus ditulis ulang untuk note yang sama pada parfum berbeda — ada potensi duplikasi teks.
- Dua kolom nullable menambah sedikit kompleksitas pada mapper dan form admin.
- Sampai Supabase terhubung, edit story dari admin bersifat sementara (in-memory mock).
- `NoteStory` menambah satu interface di SSOT; ini disengaja karena berbeda dengan kasus warna di ADR-0006 — story adalah **konten bisnis yang dikelola**, bukan derivasi visual.

---

## 7. Post-Implementation Visual Refinement (Addendum 2026-11-21)

Selama implementasi dan pengujian visual, arsitektur visual scrollytelling disempurnakan dengan keputusan berikut:

1. **Fixed Sky Ramp (`getSkyPalette`) Menggantikan `getProductThemeColor`**:
   - *Problem*: Mengaitkan warna langit dengan `getProductThemeColor()` menghasilkan warna yang tidak terprediksi, potensi kegagalan kontras teks (< 4.5:1), serta "dark blink" / kedip hitam saat transisi antar note.
   - *Decision*: Menggunakan fixed 5-stop Rhen sky ramp (`#C9A3C1` -> `#C884A2` -> `#A64EA4` -> `#743B94` -> `#3B2159`) di `src/lib/story-sky-colors.ts`. Warna awal dan akhir identik untuk semua wewangian, menjamin atmosfer senja atelier yang seragam dan kontras teks yang selalu terjaga. Modul lama `product-story-colors.ts` dihapus.
2. **Continuous Sun Arc (`sunProgress`)**:
   - Posisi matahari tidak lagi melompat per-layer, melainkan mengikuti scroll progress linier (0.0 s.d. 1.0) dengan kurva parabola (`top: 15% + 40% * sin(progress * PI)`).
3. **Unified Sky Canvas (`NoteStorySky.tsx`)**:
   - Rail navigasi kiri dan stage narasi kanan disatukan dalam satu kanvas langit penuh tanpa pemisah latar gelap (`1ff33f5`), menciptakan kedalaman visual atmosferik yang bersih.
   - Penambahan `suppressHydrationWarning` pada elemen dynamic style untuk mencegah warning rekonsiliasi DOM (hex vs rgb).

---
