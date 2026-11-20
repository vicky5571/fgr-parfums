# Implementation Plan: Product Note Storytelling Section

- **Status:** Implemented & Verified
- **Date:** 2026-11-20 (Updated 2026-11-21)
- **Refs:** ADR-0010, Spec `2026-11-20-product-note-storytelling-design.md`

---

## Dependencies & Guards

1. **Env:** Supabase belum terkonfigurasi. Seluruh jalur data harus tetap bekerja lewat `MOCK_PRODUCTS`. Jangan menambah env var baru.
2. **SSR-first:** step pertama harus tampil di HTML prerender. `IntersectionObserver` hanya enhancement client-side.
3. **LOC:** semua file yang disentuh < 250 baris. `FragrancePyramidFields.tsx` → ekstrak `NoteStoryFields.tsx` bila melewati batas.
4. **SSOT:** tidak ada inline interface untuk `NoteStory`; import dari `src/types/index.ts`.
5. **Zero emoji:** ornamen SVG only.
6. **Warna dinamis:** inline `style` dengan `suppressHydrationWarning`, bukan dynamic Tailwind class.

---

## Phase 1 — Foundation (SSOT + DB + data layer)

- [x] `src/types/index.ts`
  - Tambah `export type NoteLayer = 'top' | 'middle' | 'base'`
  - Tambah `export interface NoteStory { note; layer; tagline; paragraph }`
  - Tambah `noteStories?: NoteStory[]` ke `Product`
- [x] `supabase/migrations/20261120000001_add_product_note_stories.sql`
  - `ALTER TABLE public.product_notes ADD COLUMN IF NOT EXISTS story_tagline TEXT, ADD COLUMN IF NOT EXISTS story_paragraph TEXT;`
- [x] `src/lib/catalog.ts`
  - `SupabaseProductRow.product_notes[]`: tambah `story_tagline: string | null`, `story_paragraph: string | null`
  - Nested select: sertakan kedua kolom
  - `mapSupabaseRowToProduct`: bangun `noteStories` mengikuti urutan `notes.top → notes.middle → notes.base`
- [x] `src/lib/mock-data.ts`
  - Tambah `noteStories` untuk 6 produk (seed 42 story di `src/lib/mock-note-stories.ts`)
- [x] `tests/catalog.test.ts`
  - Test mapper dengan story columns lengkap, partial, dan null
- **Gate:** `npm test` 0 failures · `npm run build:check` sukses

---

## Phase 2 — Pure logic

- [x] `src/lib/note-story.ts`
  - `getNoteStory(product, note, layer): NoteStory` — cari di `product.noteStories` (case-insensitive); fallback generik bila tidak ada / kosong
  - Fallback: tagline `"{Top|Heart|Base} · {note}"`, paragraf pendek Bahasa Indonesia sesuai peran layer
- [x] `src/lib/story-sky-colors.ts` (menggantikan rancangan awal `product-story-colors.ts`)
  - `getSkyPalette(progress) → { background, foreground, contrastRatio }`
  - Fixed 5-stop Rhen ramp (`#C9A3C1` s.d. `#3B2159`)
  - Foreground dihitung dari luminansi (contrast ≥ 4.5:1)
- [x] `tests/note-story.test.ts`
  - Custom story, story kosong, partial (hanya tagline), nama beda huruf
  - Test stabilitas palet langit (`getSkyPalette` start/end and monotonic darkening)
- **Gate:** `npm test` 0 failures

---

## Phase 3 — Admin authoring

- [x] `src/lib/catalog-mutations.ts` & `src/lib/note-persistence.ts`
  - `AdminProductInput.noteStories: NoteStory[]`
  - Tulis `story_tagline` / `story_paragraph` saat upsert `product_notes`
  - Jalur mock ikut memperbarui `noteStories`
- [x] `src/components/admin/form/NoteStoryFields.tsx` (baru, 90 LOC)
  - Textarea `Tagline` + `Paragraf` per note
- [x] `src/components/admin/form/FragrancePyramidFields.tsx`
  - State story sinkron dengan tambah/hapus note; render `<NoteStoryFields>`
- [x] `src/components/admin/form/ProductFormCoordinator.tsx`
  - State `noteStories`, kirim di payload
- **Gate:** `npm run build:check` sukses · cek manual form admin (tambah/hapus note)

---

## Phase 4 — UI section

- [x] `src/components/product/NoteStoryStage.tsx` (baru, 102 LOC)
  - Label layer, nama note serif besar, tagline italic, paragraf
- [x] `src/components/product/NoteStorySky.tsx` (baru, 89 LOC)
  - Kanvas langit kontinu, orb sun busur parabolik dinamis, wave SVG, `suppressHydrationWarning`
- [x] `src/components/product/NoteStoryScrollytelling.tsx` (baru, 222 LOC)
  - Step dari `notes.top/middle/base` (tanpa dedup antar layer)
  - `IntersectionObserver` satu instance + passive scroll listener untuk `sunProgress`
  - `prefers-reduced-motion` + `lg:` breakpoint → mode statis
  - Kanvas langit terpadu tanpa pemisah gelap
- [x] `src/app/products/[slug]/page.tsx`
  - Pasang `<NoteStoryScrollytelling product={product} />` setelah grid 2-kolom, sebelum footer
  - `ProductNotesTable` tidak diubah
- **Gate:** `npm run build:check` sukses · runtime HTML memuat section & tabel notes lama

---

## Phase 5 — Final verification & handoff

- [x] `npm run drift:check` → No drift detected
- [x] `npm test` → pass, fail 0 (40/40 tests)
- [x] `npm run build:check` → 0 error (30/30 pages)
- [x] Cek runtime `/products/sello-cendana`
- [x] Update `docs/SESSION_STATE.md`
- [x] Tulis `docs/superpowers/plans/handover-product-note-storytelling.md`

---

## File Manifest

| File | Aksi | LOC est. |
| :--- | :--- | :--- |
| `src/types/index.ts` | edit | +8 |
| `supabase/migrations/20261120000001_add_product_note_stories.sql` | new | ~5 |
| `src/lib/catalog.ts` | edit | +15 |
| `src/lib/mock-data.ts` | edit | +40 |
| `src/lib/mock-note-stories.ts` | new | 148 |
| `src/lib/note-persistence.ts` | new | 88 |
| `src/lib/note-story.ts` | new | 73 |
| `src/lib/story-sky-colors.ts` | new | 76 |
| `src/lib/catalog-mutations.ts` | edit | +20 |
| `src/components/admin/form/NoteStoryFields.tsx` | new | 90 |
| `src/components/admin/form/FragrancePyramidFields.tsx` | edit | ±20 |
| `src/components/admin/form/ProductFormCoordinator.tsx` | edit | +10 |
| `src/components/product/NoteStoryStage.tsx` | new | 102 |
| `src/components/product/NoteStorySky.tsx` | new | 89 |
| `src/components/product/NoteStoryScrollytelling.tsx` | new | 222 |
| `src/app/products/[slug]/page.tsx` | edit | +3 |
| `tests/catalog.test.ts`, `tests/note-story.test.ts` | edit/new | +65 |

---
