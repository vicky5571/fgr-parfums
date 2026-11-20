# Spec: Product Note Storytelling Section

- **Status:** Draft
- **Date:** 2026-11-20
- **Refs:** ADR-0010, ADR-0001, ADR-0003

---

## 1. Executive Summary

Menambahkan section *scrollytelling* pada halaman detail produk yang bercerita satu aroma note per viewport. Section ini bersifat **komplemen** — tabel `ProductNotesTable` yang sudah ada tidak dihapus atau diganti. Copy story dikelola per parfum melalui form admin dan disimpan pada kolom baru di tabel pivot `product_notes` (ADR-0010).

Section dirender **full-width di bawah checkout section**, memakai `position: sticky` + `IntersectionObserver` native (tanpa dependency baru), dengan palet langit kontinu fixed ramp ala Rhen (`#C9A3C1` s.d. `#3B2159`) dan busur matahari (`sunProgress` 0.0 s.d. 1.0).

---

## 2. UX Flow

1. Pembeli membuka `/products/[slug]`, melihat galeri + deskripsi + tabel notes + dua CTA checkout seperti saat ini.
2. Melanjutkan scroll ke bawah grid produk → masuk ke panel storytelling.
3. Panel sticky menempati viewport; rail navigasi kiri dan stage kanan berbagi satu kanvas langit terpadu (tanpa pemisah gelap), menampilkan urutan Top → Heart → Base.
4. Stage kanan menampilkan satu note aktif: label layer, nama note besar serif, tagline italic, paragraf narasi.
5. Saat pembeli scroll, step aktif berganti: underline pada rail kiri berpindah, teks stage berganti, warna latar langit bertransisi kontinu mengikuti scroll progress linier, dan sun orb bergerak melengkung mengikuti busur matahari senja.
6. Wave layer di dasar panel memberi kesan horizon.
7. Setelah note terakhir, panel dilepas dan halaman berlanjut ke footer.

**Non-goal interaksi:** tidak ada drag, tidak ada tombol navigasi manual, tidak ada autoplay. Scroll adalah satu-satunya pemicu.

---

## 3. Data Contract & Invariants

### 3.1 SSOT (`src/types/index.ts`)

```typescript
export type NoteLayer = 'top' | 'middle' | 'base';

export interface NoteStory {
  note: string;
  layer: NoteLayer;
  tagline: string;
  paragraph: string;
}

// Product ditambah:
noteStories?: NoteStory[];
```

`FragrancePyramid` tidak berubah. Field baru bersifat opsional dan additive.

### 3.2 SQL

```sql
ALTER TABLE public.product_notes
  ADD COLUMN IF NOT EXISTS story_tagline TEXT,
  ADD COLUMN IF NOT EXISTS story_paragraph TEXT;
```

- Nullable, tanpa backfill wajib.
- Tidak ada tabel baru, tidak ada RLS policy baru.
- Primary key pivot tetap `(product_id, note_id, note_type)`.

### 3.3 Invariants yang harus dipertahankan

- Satu `NoteStory` per kombinasi `(note, layer)` pada satu produk.
- Note kembar pada layer berbeda = dua entri terpisah.
- Urutan `noteStories` mengikuti `notes.top → notes.middle → notes.base`.
- Tidak ada inline interface duplikat di komponen — semua lewat SSOT.
- Semua file yang disentuh tetap < 250 LOC.
- Zero emoji; ornamen memakai SVG.

---

## 4. Pure Logic Signatures

```typescript
// src/lib/note-story.ts
export function getNoteStory(
  product: Product,
  note: string,
  layer: NoteLayer
): NoteStory;
```

- Mengembalikan entri `product.noteStories` yang cocok (`note` + `layer`, case-insensitive).
- Jika tidak ada, atau `tagline`/`paragraph` kosong → mengembalikan object dengan:
  - `tagline`: `"{Layer} · {note}"` (Layer: `Top` / `Heart` / `Base`)
  - `paragraph`: kalimat generik berbahasa Indonesia berdasarkan peran layer:
    - `top`: kesan pertama / pembuka
    - `middle`: karakter utama / jantung aroma
    - `base`: jejak hangat yang tertinggal di kulit
- Fungsi murni, tanpa efek samping, dapat di-unit-test.

```typescript
// src/lib/story-sky-colors.ts
export interface SkyPalette {
  background: string;
  foreground: string;
  contrastRatio: number;
}

export function getSkyPalette(progress: number): SkyPalette;
```

- Progress dinormalisasi antara `0.0` (awal scroll) s.d. `1.0` (akhir scroll).
- Menginterpolasi warna secara linier melintasi 5-stop fixed ramp:
  - Stop 0.00: `#C9A3C1` (Lilac senja awal)
  - Stop 0.25: `#C884A2` (Rose plum)
  - Stop 0.50: `#A64EA4` (Amethyst)
  - Stop 0.75: `#743B94` (Deep violet)
  - Stop 1.00: `#3B2159` (Night sky)
- `foreground` ditentukan dari luminansi `background` (kontras teks ≥ 4.5:1 untuk menjamin keterbacaan WCAG AA).
- Warna langit identik dan stabil untuk semua parfum; tidak bergantung pada warna tema produk per-botol.

---

## 5. Component Architecture

| File | Peran | LOC estimate |
| :--- | :--- | :--- |
| `src/components/product/NoteStoryScrollytelling.tsx` | Coordinator: sticky panel, rail kiri, stage kanan, IntersectionObserver, scroll progress listener, state step aktif | < 200 |
| `src/components/product/NoteStoryStage.tsx` | Presentasional: label, nama note, tagline, paragraf (menerima `sunProgress`) | < 120 |
| `src/components/product/NoteStorySky.tsx` | Kanvas visual langit: background dinamis, sun orb parabolik, wave horizon SVG (`suppressHydrationWarning`) | < 100 |
| `src/lib/story-sky-colors.ts` | Pure helper fixed sky ramp + penghitung luminansi/kontras | < 80 |
| `src/lib/note-story.ts` | Pure helper `getNoteStory` + fallback generator | < 80 |

**Perilaku:**
- Coordinator menerima `product: Product`. Jika `!product.notes` → return `null`.
- Daftar step dibangun dari `notes.top`, `notes.middle`, `notes.base` (tanpa deduplikasi antar layer).
- `IntersectionObserver` memantau step aktif; event scroll pasif menghitung progress linier `sunProgress` (0.0 ke 1.0).
- `prefers-reduced-motion` → semua step dirender statis bertumpuk, observer tidak dipasang.
- Mobile (`< lg`) → panel sticky dimatikan; tiap step blok statis.
- Rail navigasi kiri dan stage kanan disatukan di atas kanvas `NoteStorySky` tanpa pemisah latar belakang hitam.

---

## 6. API & Admin Contract

### 6.1 `AdminProductInput` (`src/lib/catalog-mutations.ts`)

Ditambah:

```typescript
noteStories: NoteStory[];
```

### 6.2 Form admin (`FragrancePyramidFields.tsx`)

- State story mengikuti state notes: saat note ditambah → entri story kosong dibuat; saat note dihapus → entri story ikut terhapus.
- Tiap note memiliki textarea `Tagline` dan `Paragraf` (opsional).
- Jika `FragrancePyramidFields.tsx` melewati 250 LOC, ekstrak `NoteStoryFields.tsx`.

### 6.3 Mapper (`src/lib/catalog.ts`)

- `SupabaseProductRow.product_notes[]` ditambah `story_tagline: string | null`, `story_paragraph: string | null`.
- `mapSupabaseRowToProduct` membangun `noteStories` dari kolom tersebut, mengikuti urutan piramida.
- Jalur fallback mock memakai `noteStories` dari `MOCK_PRODUCTS`.

### 6.4 Halaman (`src/app/products/[slug]/page.tsx`)

- `<NoteStoryScrollytelling product={product} />` dipasang **setelah** `</div>` grid 2-kolom, sebelum `<footer>`.
- Tidak ada perubahan pada `<ProductNotesTable>`.

---

## 7. Acceptance Criteria

- [x] `NoteStory` dan `noteStories` tersedia di `src/types/index.ts`.
- [x] Migrasi SQL menambah dua kolom nullable di `product_notes`.
- [x] Mapper menghasilkan `noteStories` dengan urutan Top → Heart → Base.
- [x] `getNoteStory` mengembalikan story kustom bila ada, fallback generik bila kosong.
- [x] Section storytelling tampil di bawah checkout, tabel notes lama tetap ada.
- [x] Sticky panel + pergantian step aktif berjalan di desktop.
- [x] Sun orb bergerak melengkung parabolik & warna latar langit bertransisi kontinu via fixed sky ramp.
- [x] Rail navigasi dan stage narasi berbagi satu kanvas visual langit tanpa pemisah gelap.
- [x] `prefers-reduced-motion` dan mobile menampilkan versi statis tanpa observer.
- [x] Admin dapat mengisi tagline & paragraf per note; penghapusan note menghapus story.
- [x] Kontras teks ≥ 4.5:1 pada semua tahap palet langit.
- [x] Zero hydration mismatch warning pada initial SSR render.
- [x] `npm run drift:check`, `npm test`, `npm run build:check` lolos.

---

## 8. Verification Checklist

- [x] Unit test: `getNoteStory` custom, kosong, dan partial (hanya tagline).
- [x] Unit test: `mapSupabaseRowToProduct` dengan story columns.
- [x] Unit test: `getSkyPalette` start/end stability dan monotonic darkening dengan kontras ≥ 4.5:1.
- [x] `npm run drift:check` → No drift detected.
- [x] `npm test` → 0 failures (40/40 tests).
- [x] `npm run build:check` → build sukses, 0 error (30/30 pages).
- [x] Runtime HTML: section hadir di `/products/sello-cendana`, tabel notes lama masih ada.

---
