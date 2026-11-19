# Implementation Plan: Product Note Storytelling Section

- **Status:** Ready for execution
- **Date:** 2026-11-20
- **Refs:** ADR-0010, Spec `2026-11-20-product-note-storytelling-design.md`

---

## Dependencies & Guards

1. **Env:** Supabase belum terkonfigurasi. Seluruh jalur data harus tetap bekerja lewat `MOCK_PRODUCTS`. Jangan menambah env var baru.
2. **SSR-first:** step pertama harus tampil di HTML prerender. `IntersectionObserver` hanya enhancement client-side.
3. **LOC:** semua file yang disentuh < 250 baris. `FragrancePyramidFields.tsx` → ekstrak `NoteStoryFields.tsx` bila melewati batas.
4. **SSOT:** tidak ada inline interface untuk `NoteStory`; import dari `src/types/index.ts`.
5. **Zero emoji:** ornamen SVG only.
6. **Warna dinamis:** inline `style`, bukan dynamic Tailwind class.

---

## Phase 1 — Foundation (SSOT + DB + data layer)

- [ ] `src/types/index.ts`
  - Tambah `export type NoteLayer = 'top' | 'middle' | 'base'`
  - Tambah `export interface NoteStory { note; layer; tagline; paragraph }`
  - Tambah `noteStories?: NoteStory[]` ke `Product`
- [ ] `supabase/migrations/20261120000001_add_product_note_stories.sql`
  - `ALTER TABLE public.product_notes ADD COLUMN IF NOT EXISTS story_tagline TEXT, ADD COLUMN IF NOT EXISTS story_paragraph TEXT;`
- [ ] `src/lib/catalog.ts`
  - `SupabaseProductRow.product_notes[]`: tambah `story_tagline: string | null`, `story_paragraph: string | null`
  - Nested select: sertakan kedua kolom
  - `mapSupabaseRowToProduct`: bangun `noteStories` mengikuti urutan `notes.top → notes.middle → notes.base`
- [ ] `src/lib/mock-data.ts`
  - Tambah `noteStories` untuk 6 produk (boleh sebagian kosong untuk menguji fallback)
- [ ] `tests/catalog.test.ts`
  - Test mapper dengan story columns lengkap, partial, dan null
- **Gate:** `npm test` 0 failures · `npm run build:check` sukses

---

## Phase 2 — Pure logic

- [ ] `src/lib/note-story.ts`
  - `getNoteStory(product, note, layer): NoteStory` — cari di `product.noteStories` (case-insensitive); fallback generik bila tidak ada / kosong
  - Fallback: tagline `"{Top|Heart|Base} · {note}"`, paragraf pendek Bahasa Indonesia sesuai peran layer
- [ ] `src/lib/product-story-colors.ts`
  - `getStoryStepPalette(baseColor, layer) → { background, foreground }`
  - Gradasi terang→gelap: top → middle → base
  - Foreground dihitung dari luminansi (contrast ≥ 4.5:1)
- [ ] `tests/note-story.test.ts`
  - Custom story, story kosong, partial (hanya tagline), nama beda huruf
- **Gate:** `npm test` 0 failures

---

## Phase 3 — Admin authoring

- [ ] `src/lib/catalog-mutations.ts`
  - `AdminProductInput.noteStories: NoteStory[]`
  - Tulis `story_tagline` / `story_paragraph` saat upsert `product_notes`
  - Jalur mock ikut memperbarui `noteStories`
- [ ] `src/components/admin/form/NoteStoryFields.tsx` (baru, < 120 LOC)
  - Textarea `Tagline` + `Paragraf` per note
- [ ] `src/components/admin/form/FragrancePyramidFields.tsx`
  - State story sinkron dengan tambah/hapus note; render `<NoteStoryFields>`
- [ ] `src/components/admin/form/ProductFormCoordinator.tsx`
  - State `noteStories`, kirim di payload
- **Gate:** `npm run build:check` sukses · cek manual form admin (tam­bah/hapus note)

---

## Phase 4 — UI section

- [ ] `src/components/product/NoteStoryStage.tsx` (baru, < 120 LOC)
  - Label layer, nama note serif besar, tagline italic, paragraf, orb SVG, wave SVG
- [ ] `src/components/product/NoteStoryScrollytelling.tsx` (baru, < 200 LOC)
  - Step dari `notes.top/middle/base` (tanpa dedup antar layer)
  - `IntersectionObserver` satu instance; step aktif pertama tampil di SSR
  - `prefers-reduced-motion` + `lg:` breakpoint → mode statis
  - Palet dari `getStoryStepPalette(getProductThemeColor(product), layer)`
- [ ] `src/app/products/[slug]/page.tsx`
  - Pasang `<NoteStoryScrollytelling product={product} />` setelah grid 2-kolom, sebelum footer
  - `ProductNotesTable` tidak diubah
- **Gate:** `npm run build:check` sukses · runtime HTML memuat section & tabel notes lama

---

## Phase 5 — Final verification & handoff

- [ ] `npm run drift:check` → ✅ No drift detected
- [ ] `npm test` → pass, fail 0
- [ ] `npm run build:check` → 0 error
- [ ] Cek runtime `/products/crimson-amber`
- [ ] Update `docs/SESSION_STATE.md`
- [ ] Tulis `docs/superpowers/plans/handover-product-note-storytelling.md`

---

## File Manifest

| File | Aksi | LOC est. |
| :--- | :--- | :--- |
| `src/types/index.ts` | edit | +8 |
| `supabase/migrations/20261120000001_add_product_note_stories.sql` | new | ~5 |
| `src/lib/catalog.ts` | edit | +15 |
| `src/lib/mock-data.ts` | edit | +40 |
| `src/lib/note-story.ts` | new | < 80 |
| `src/lib/product-story-colors.ts` | new | < 70 |
| `src/lib/catalog-mutations.ts` | edit | +20 |
| `src/components/admin/form/NoteStoryFields.tsx` | new | < 120 |
| `src/components/admin/form/FragrancePyramidFields.tsx` | edit | ±20 |
| `src/components/admin/form/ProductFormCoordinator.tsx` | edit | +10 |
| `src/components/product/NoteStoryStage.tsx` | new | < 120 |
| `src/components/product/NoteStoryScrollytelling.tsx` | new | < 200 |
| `src/app/products/[slug]/page.tsx` | edit | +3 |
| `tests/catalog.test.ts`, `tests/note-story.test.ts` | edit/new | +40 |

---
