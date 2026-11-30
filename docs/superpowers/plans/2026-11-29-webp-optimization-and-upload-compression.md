# Implementation Plan: WebP Asset Optimization & Client-Side Admin Upload Compression

- **Date:** 2026-11-29
- **ADR:** [ADR-0044](../../adr/0044-webp-asset-optimization-and-client-upload-compression.md)
- **Spec:** [2026-11-29-webp-optimization-and-upload-compression-design.md](../specs/2026-11-29-webp-optimization-and-upload-compression-design.md)
- **Status:** Implemented Locally — Awaiting Live Supabase SQL Execution (`20261129000004`) & Production Deploy

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. File Manifest & LOC Budget

| File Path | Action | Responsibility | Current / Est. LOC |
| :--- | :--- | :--- | :--- |
| `src/lib/image-compression.ts` | **Create** | Pure validation/scaling/metadata helpers + browser `<canvas>` WebP encoder (`15 MB` raw cap, `1600px`, EXIF orientation, SVG pass-through, `5 MB` upload cap) | `~115 LOC` (`< 250`) |
| `tests/image-compression.test.ts` | **Create** | Unit tests covering `.jpg`/`.jpeg`/`.png`/`.webp`/`.svg` classification, extensionless/empty-MIME cases, proportional resize math, and meta formatting | `~75 LOC` |
| `src/lib/i18n/admin-ops-types.ts` | **Modify** | Add `invalidFormatError: string` to `AdminOpsMessages['journal']` | `137 -> 138 LOC` |
| `src/lib/i18n/admin-forms.ts` | **Modify** | Update EN/ID `images` hints/errors (`JPG, JPEG, PNG, WebP, SVG`, `15MB` raw -> compressed `<= 5MB`) | `185 LOC` |
| `src/lib/i18n/admin-journal.ts` | **Modify** | Add EN/ID `invalidFormatError` & update `uploadFileLabel`/`fileTooLargeError` (`15MB` raw -> WebP) | `119 -> 121 LOC` |
| `src/components/admin/form/ImageUploader.tsx` | **Modify** | Consume `compressImageForUpload()`, widen `accept` (incl. `.jpg,.jpeg`), upload `.webp` `Blob` with `contentType`, pass compressed `Blob` to offline `FileReader` | `196 -> ~192 LOC` |
| `src/components/admin/journal/JournalCoverImageField.tsx` | **Modify** | Widen `<input accept>` to `image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg`, switch placeholder URL to `.webp` | `59 LOC` |
| `src/components/admin/journal/JournalFormCoordinator.tsx` | **Modify** | Consume `compressImageForUpload()`, upload `.webp` `Blob` with `contentType`, switch default cover image to `.webp` | `237 -> ~235 LOC` (`< 250`) |
| `public/images/{products,brand,hero}/*` | **Replace** | Convert `17` product JPEGs + `fgr-logo.jpeg` + `wax-seal.png` + `hero-poster.jpg` -> `.webp`; delete superseded masters | `20` image files |
| `src/lib/{mock-data,mock-journal,highlight-data,journal-mutations}.ts` | **Modify** | Update `/images/...` extensions to `.webp` | `80–192 LOC` |
| `src/components/common/Header.tsx`, `src/components/bespoke/LiveBottleMockup.tsx`, `src/components/home/HeroVideoCanvas.tsx`, `src/components/product/ProductGallery.tsx`, `src/components/admin/form/ProductFormCoordinator.tsx`, `src/components/admin/journal/JournalTable.tsx` | **Modify** | Update static/fallback asset paths (`fgr-logo.webp`, `wax-seal.webp`, `hero-poster.webp`, `sello-cendana-01.webp`) | `< 240 LOC` each |
| `supabase/migrations/20261129000004_migrate_seeded_images_to_webp.sql` | **Create** | Idempotent SQL migration updating `/images/...` URLs on `public.product_images` and `public.journal_articles` to `.webp` | `~15 LOC` |
| `supabase/seed.sql` & `supabase/dashboard-bootstrap.sql` | **Modify** | Update seeded product image & journal cover URLs to `.webp` | `234 / 596 LOC` |

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Pure Compression Helper, Unit Tests & EN/ID Copy
- [x] Write failing unit tests in `tests/image-compression.test.ts` covering `classifyAcceptedImageFile()` (`.jpg`, `.jpeg`, `.png`, `.webp`, `.svg`, empty `file.type` fallback, rejected `.heic`/`.mp4`), `computeTargetDimensions()` (`2268x4032 -> 900x1600`, `4032x2268 -> 1600x900`, smaller pass-through), `buildCompressedUploadMeta()`, and byte limits (`15 MB` raw / `5 MB` upload).
- [x] Implement `src/lib/image-compression.ts` (`< 250 LOC`) with pure helpers + browser `compressImageForUpload(file)` using `createImageBitmap(file, { imageOrientation: 'from-image' })` and `<canvas>.toBlob('image/webp', 0.82)` + `URL.revokeObjectURL()` cleanup.
- [x] Update `src/lib/i18n/admin-ops-types.ts`, `src/lib/i18n/admin-forms.ts`, and `src/lib/i18n/admin-journal.ts` (`invalidFormatError`, `15MB -> WebP <= 5MB` hints).
- **Verification Gate 1:** `npm test` (must pass `tests/image-compression.test.ts` + `tests/i18n.test.ts` key parity) and `npm run drift:check`.

### Phase 2: Admin Upload Wiring
- [x] Update `src/components/admin/form/ImageUploader.tsx` to call `compressImageForUpload()`, map typed compression errors (`INVALID_FORMAT`, `RAW_TOO_LARGE`, `UPLOAD_TOO_LARGE`) to localized strings, upload compressed `Blob` to Supabase Storage (`contentType: result.contentType`) or pass `result.file` to `FileReader`, and widen `accept` with `.jpg,.jpeg`.
- [x] Update `src/components/admin/journal/JournalCoverImageField.tsx` `<input accept>` + placeholder and integrate `compressImageForUpload()` inside `src/components/admin/journal/JournalFormCoordinator.tsx` (`< 250 LOC`).
- **Verification Gate 2:** `npx eslint` on modified files (`0` errors), `npm run drift:check`, and `npm test`.

### Phase 3: Static Asset Conversion, Code Reference Migration & SQL Migration
- [x] Run one-off local EXIF-aware WebP conversion on all 20 bundled assets in `public/images/` (`17` products `<= 1600px` @ `q=0.82`, `fgr-logo.webp` `<= 256px` @ `q=0.85`, `wax-seal.webp` `553x601` RGBA preserving alpha, `hero-poster.webp` `1280x720` @ `q=0.82`).
- [x] Verify dimensions and upright orientation on `public/images/products/akar-bumi-03.webp` (`900x1600`) and alpha channel on `public/images/brand/wax-seal.webp` (`553x601 RGBA`), then delete the 20 raw `.jpeg`/`.png`/`.jpg` masters.
- [x] Update all `/images/...` references in `src/` (`mock-data.ts`, `mock-journal.ts`, `highlight-data.ts`, `journal-mutations.ts`, `Header.tsx`, `LiveBottleMockup.tsx`, `HeroVideoCanvas.tsx`, `ProductGallery.tsx`, `ProductFormCoordinator.tsx`, `JournalTable.tsx`, `JournalCoverImageField.tsx`, `JournalFormCoordinator.tsx`).
- [x] Update `supabase/seed.sql`, `supabase/dashboard-bootstrap.sql`, and create `supabase/migrations/20261129000004_migrate_seeded_images_to_webp.sql`.
- **Verification Gate 3:** `rg "/images/.*\.(jpe?g|png)" src/ supabase/` returns zero matches.

### Phase 4: Full Verification & Deployment Cutover
- [x] Run `npm run drift:check`, `npm test`, targeted `eslint` on all touched files, and `npm run build:check`.
- [ ] Execute `supabase/migrations/20261129000004_migrate_seeded_images_to_webp.sql` against live Supabase concurrently with deploying `.webp` assets to Vercel.
- **Verification Gate 4:** `0` build/test/drift failures and `200 OK` on `/`, `/bespoke`, `/catalog`, `/journal`, and `/images/products/*.webp` + `/images/brand/wax-seal.webp`.

---

## 3. Risks, Mitigations & Dependencies

| Risk / Dependency | Mitigation |
| :--- | :--- |
| **`akar-bumi-03.jpeg` EXIF orientation `lower-left`** | Bake EXIF orientation into pixels during Phase 3 batch conversion (`imageOrientation` / auto-orient) and inspect `file`/`sips` pixel width `< height` (`900x1600`) before deleting source `.jpeg`. |
| **`JournalFormCoordinator.tsx` (`237` LOC) exceeding `250 LOC`** | Keep all validation, resize math, and `<canvas>` logic inside `src/lib/image-compression.ts` so `JournalFormCoordinator.tsx` stays `<= 237 LOC`. |
| **Live DB 404 window during deployment** | Keep Phase 3 SQL migration `20261129000004` idempotent and apply it in Supabase SQL Editor in lockstep with Vercel deploy. |
| **Local missing `cwebp`/`ffmpeg`/`magick`/`PIL`** | Use a clean ephemeral local converter (without modifying `package.json`) during Phase 3 execution and remove any temporary helper after verifying `.webp` outputs. |
