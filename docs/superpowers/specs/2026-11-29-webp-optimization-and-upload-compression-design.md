# Technical Specification: WebP Asset Optimization & Client-Side Admin Upload Compression

- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **Date:** 2026-11-29
- **ADR:** [ADR-0044](../../adr/0044-webp-asset-optimization-and-client-upload-compression.md)
- **Refs:** ADR-0015, ADR-0016, ADR-0025, ADR-0041, ADR-0042

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Executive Summary

This specification defines:
1. Offline conversion of all **20 static image assets** in `public/images/` (`17` product photos, `fgr-logo.jpeg`, `wax-seal.png`, `hero-poster.jpg`) to EXIF-oriented, bounded `.webp` files, removing the original uncompressed raster files and updating all code, SQL seed, and live database URL references.
2. Extraction of a shared zero-dependency client compression pipeline (`src/lib/image-compression.ts`) consumed identically by [ImageUploader.tsx](../../../src/components/admin/form/ImageUploader.tsx) and [JournalFormCoordinator.tsx](../../../src/components/admin/journal/JournalFormCoordinator.tsx), enabling admins to upload `.jpg`, `.jpeg`, `.png`, `.webp`, or `.svg` files up to `15 MB` raw input, automatically resized to `<= 1600px` longest edge and WebP-compressed before Supabase Storage upload (`<= 5 MB` final output) or offline `DataURL` preview.

Hero background videos (`public/images/hero/video_1.mp4`, `video_2.mp4`) and all `<video>` paths remain untouched.

---

## 2. Static Asset Conversion & Code Reference Matrix

### 2.1 Asset Conversion Targets

| Current Asset Path | Source Dimensions / Size | Target Asset Path | Max Dimension / Resize Policy | Encoding / Color Rules | Code / SQL Callers Updated |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `public/images/products/*.jpeg` (`17` files) | `2268x4032` (`467 KB` – `1.4 MB`), `akar-bumi-03.jpeg` `4032x2268` (`Exif orientation=lower-left`) | `public/images/products/*.webp` (`17` files) | Max longest edge **`1600px`** (`900x1600`), preserve aspect ratio | Lossy WebP `q=0.82`; **bake EXIF orientation into pixels before stripping metadata** so `akar-bumi-03.webp` renders upright (`900x1600`) | `mock-data.ts`, `mock-journal.ts`, `highlight-data.ts`, `journal-mutations.ts`, `ProductGallery.tsx`, `ProductFormCoordinator.tsx`, `JournalTable.tsx`, `JournalCoverImageField.tsx`, `JournalFormCoordinator.tsx`, `seed.sql`, `dashboard-bootstrap.sql` |
| `public/images/brand/fgr-logo.jpeg` | `904x1280` (`24 KB`) | `public/images/brand/fgr-logo.webp` | Max longest edge **`256px`** (`181x256`) | Lossy WebP `q=0.85` (rendered at `36x36` in navbar) | `src/components/common/Header.tsx` (`#L48`) |
| `public/images/brand/wax-seal.png` | `553x601 RGBA` (`382 KB`) | `public/images/brand/wax-seal.webp` | Keep **`553x601`** (no resize) | **Lossless or high-quality RGBA WebP** preserving full 8-bit alpha channel cleanly | `src/components/bespoke/LiveBottleMockup.tsx` (`#L191`) |
| `public/images/hero/hero-poster.jpg` | `1280x720` (`169 KB`) | `public/images/hero/hero-poster.webp` | Keep **`1280x720`** | Lossy WebP `q=0.82` | `src/components/home/HeroVideoCanvas.tsx` (`#L124`) |

> **Untouched Assets:** `public/images/hero/video_1.mp4` (`4.5 MB`), `public/images/hero/video_2.mp4` (`4.2 MB`), and root `public/*.svg` icons (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`).
> **Removal Contract:** Once verified visually and dimensionally upright, delete the 20 superseded `.jpeg` / `.png` / `.jpg` master files so only `.webp` assets remain in `public/images/`.

## 3. Database Migration & Seed Alignment Contract

### 3.1 Idempotent Migration: `supabase/migrations/20261129000004_migrate_seeded_images_to_webp.sql`
To keep existing Supabase rows (`13` rows in `public.product_images`, `4` rows in `public.journal_articles`) synchronized without touching external uploaded URLs (`https://*.supabase.co/...`):

```sql
BEGIN;

UPDATE public.product_images
SET image_url = regexp_replace(image_url, '^(/images/.+)\.(jpe?g|png)$', '\1.webp', 'i')
WHERE image_url ~* '^/images/.+\.(jpe?g|png)$';

UPDATE public.journal_articles
SET cover_image = regexp_replace(cover_image, '^(/images/.+)\.(jpe?g|png)$', '\1.webp', 'i')
WHERE cover_image ~* '^/images/.+\.(jpe?g|png)$';

COMMIT;
```

- **Invariants:**
  - Idempotent across repeated runs (`WHERE` matches `0` rows after first execution).
  - Never mutates `https://` Supabase Storage URLs, SVG paths, or video paths.
- **Seed & Bootstrap Parity:** Update all `/images/products/*.jpeg` values in [supabase/seed.sql](../../../supabase/seed.sql) and [supabase/dashboard-bootstrap.sql](../../../supabase/dashboard-bootstrap.sql) to `.webp`.

---

## 4. Client Upload Compression Architecture & Failure Modes

### 4.1 Pure Helper Module: `src/lib/image-compression.ts` (`< 120 LOC`)

**Constants & Types (exported for pure unit testing):**
```ts
export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;    // 15 MB pre-compression cap
export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024;  // 5 MB post-compression upload cap
export const MAX_IMAGE_EDGE_PX = 1600;
export const DEFAULT_WEBP_QUALITY = 0.82;

export type AcceptedImageKind = 'jpeg' | 'png' | 'webp' | 'svg';

export interface CompressedImageResult {
  file: Blob;              // WebP Blob (or original File on SVG / pass-through fallback)
  contentType: string;     // 'image/webp' | 'image/jpeg' | 'image/png' | 'image/svg+xml'
  extension: string;       // 'webp' | 'jpg' | 'jpeg' | 'png' | 'svg'
  wasCompressed: boolean;
}
```

**Pure Functions (testable in Node `--experimental-strip-types` without DOM):**
1. `classifyAcceptedImageFile(file: { name: string; type: string }): AcceptedImageKind | null`
   - Normalizes lowercase `file.type` and extension:
     - `'jpeg'`: `type === 'image/jpeg' || type === 'image/jpg'` OR (`!type && /\.(jpe?g)$/i.test(name)`), explicitly supporting both **`.jpg`** and **`.jpeg`**!
     - `'png'`: `type === 'image/png'` OR (`!type && /\.png$/i.test(name)`).
     - `'webp'`: `type === 'image/webp'` OR (`!type && /\.webp$/i.test(name)`).
     - `'svg'`: `type === 'image/svg+xml'` OR (`!type && /\.svg$/i.test(name)`).
     - Otherwise returns `null` (rejects videos, `.heic`, `.tiff`, `.gif`, non-image files).
2. `computeTargetDimensions(width: number, height: number, maxEdge?: number): { width: number; height: number }`
   - If `Math.max(width, height) <= maxEdge` (`1600`), returns integer `{ width, height }` unchanged (no upscaling).
   - Otherwise scales proportionally so longest edge `=== maxEdge` and `Math.max(1, Math.round(...))`.
3. `buildCompressedUploadMeta(originalName: string, contentType: string, fallbackExt: string): { extension: string; contentType: string }`
   - Produces `{ extension: 'webp', contentType: 'image/webp' }` when WebP encoded; preserves safe sanitized extension + MIME type when SVG or non-WebP pass-through occurs.
4. `compressImageForUpload(file: File, options?): Promise<CompressedImageResult>` (browser runtime):
   - **Pre-validation:** If `classifyAcceptedImageFile(file) === null` → throw typed `'INVALID_FORMAT'`. If `file.size > MAX_RAW_IMAGE_BYTES` (`15 MB`) → throw typed `'RAW_TOO_LARGE'`.
   - **SVG Bypass:** `kind === 'svg'` returns `{ file, contentType: 'image/svg+xml', extension: 'svg', wasCompressed: false }` immediately (checks `file.size <= MAX_UPLOAD_IMAGE_BYTES`).
   - **Decode + Resize:** Prefer `createImageBitmap(file, { imageOrientation: 'from-image' })`; fall back cleanly to `new Image()` + `URL.createObjectURL(file)` (`try/finally` with `bitmap.close()` / `URL.revokeObjectURL(url)` so zero object URLs leak).
   - **Encode:** Draw onto 2D `<canvas>` at `computeTargetDimensions(...)` dimensions and call `canvas.toBlob(cb, 'image/webp', 0.82)`.
   - **Guardrails & Pass-Through:**
     - If `toBlob` returns `null` (legacy browser without WebP encoder) or `kind === 'webp'` and compressed blob is `>= file.size` while dimensions didn't shrink: pass through original `file` if `file.size <= MAX_UPLOAD_IMAGE_BYTES`; otherwise throw `'UPLOAD_TOO_LARGE'`.
     - If compressed WebP blob still exceeds `MAX_UPLOAD_IMAGE_BYTES` (`5 MB`), throw `'UPLOAD_TOO_LARGE'`.

### 4.2 Upload Consumers, State Transitions & Failure Modes

- **Shared `<input accept>` Contract:**
  - Both [ImageUploader.tsx](../../../src/components/admin/form/ImageUploader.tsx#L175) and [JournalCoverImageField.tsx](../../../src/components/admin/journal/JournalCoverImageField.tsx#L37) expose `accept="image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg"`.
- **Upload Lifecycle State Machine:**
  - `idle` → (`file selected`) → `uploading / isUploading = true` + clear prior error → run `compressImageForUpload(file)` →
    - **Online (`isSupabaseConfigured()`):** upload compressed `Blob` (`contentType: result.contentType`, extension `result.extension`) to `product-images` (`products/${ts}-${rand}.${ext}` or `journal/journal-${ts}-${rand}.${ext}`).
    - **Offline Mock Fallback:** pass `result.file` (`Blob`) to `FileReader.readAsDataURL(result.file)` so offline previews reflect the actual `.webp` Data URL.
  - `finally`: always reset `uploading / isUploading = false` and clear `e.target.value = ''` (allowing immediate re-selection of the same file after retry).
- **Failure & Recovery Behavior:**
  - `INVALID_FORMAT` → display localized format error (`JPEG, JPG, PNG, WebP, or SVG`), keep existing gallery/cover URL and unsaved form fields untouched.
  - `RAW_TOO_LARGE` (`> 15 MB`) or `UPLOAD_TOO_LARGE` (`> 5 MB` compressed) → display localized max-size error, abort upload cleanly before hitting Supabase Storage.
  - Canvas decode failure on corrupt/unsupported image → map cleanly to localized format/decode error without hanging spinner.

---

## 5. Localization Copy Parity (EN & ID)

Update EN/ID dictionaries synchronously (`tests/i18n.test.ts` key-parity enforced):
- [src/lib/i18n/admin-forms.ts](../../../src/lib/i18n/admin-forms.ts) (`images`):
  - Reflect `JPG, JPEG, PNG, WebP, or SVG` in `invalidFormatError` & `uploadHint` (`Max 15MB raw -> auto-compressed to WebP <= 5MB` / concise equivalent).
  - Reflect `15MB` raw input / `5MB` upload limit cleanly in `maxSizeError`.
- [src/lib/i18n/admin-ops-types.ts](../../../src/lib/i18n/admin-ops-types.ts) & [src/lib/i18n/admin-journal.ts](../../../src/lib/i18n/admin-journal.ts) (`journal`):
  - Add `invalidFormatError: string` to `AdminOpsMessages['journal']` + EN/ID entries (`Allowed formats: JPG, JPEG, PNG, WebP, or SVG.` / `Format file harus JPG, JPEG, PNG, WebP, atau SVG.`).
  - Update `uploadFileLabel` and `fileTooLargeError` in EN/ID to reflect `15MB` max input / auto-WebP compression.

---

## 6. Acceptance Criteria & Verification Gates

- [ ] All 20 image files in `public/images/{products,brand,hero}/` converted to `.webp` (`akar-bumi-03.webp` upright `900x1600`; `wax-seal.webp` `553x601` RGBA; `fgr-logo.webp` `<= 256px`; `hero-poster.webp` `1280x720`), with legacy `.jpeg`/`.png`/`.jpg` removed and hero `.mp4` videos untouched.
- [ ] Zero stale `/images/...jpeg`, `wax-seal.png`, or `hero-poster.jpg` references remain in `src/` or `supabase/` (verified via `rg`).
- [ ] Idempotent SQL migration (`20261129000004_migrate_seeded_images_to_webp.sql`) updates seeded `/images/` rows in `public.product_images` and `public.journal_articles` cleanly and preserves any custom `https://` URLs.
- [ ] Shared helper `src/lib/image-compression.ts` (`< 120 LOC`) handles `.jpg`, `.jpeg`, `.png`, `.webp`, `.svg`, `15 MB` raw cap, `1600px` resize, EXIF orientation, SVG bypass, and `5 MB` compressed upload cap without any new npm packages.
- [ ] All source files strictly `< 250 LOC` (`npm run drift:check` clean), `npm test` (`0` fail including new `tests/image-compression.test.ts`), targeted ESLint (`0` errors), and `npm run build:check` (`0` errors) pass.

