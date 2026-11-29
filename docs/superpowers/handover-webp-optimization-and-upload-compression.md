# Execution Handover: WebP Asset Optimization & Client-Side Admin Upload Compression

- **Date:** 2026-11-29
- **Branch Baseline:** `vicky` / `main` (`ee41512`)
- **ADR:** [ADR-0044](../adr/0044-webp-asset-optimization-and-client-upload-compression.md)
- **Spec:** [2026-11-29-webp-optimization-and-upload-compression-design.md](specs/2026-11-29-webp-optimization-and-upload-compression-design.md)
- **Plan:** [2026-11-29-webp-optimization-and-upload-compression.md](plans/2026-11-29-webp-optimization-and-upload-compression.md)
- **Execution Mode:** Codebase-grounded execution guide — implement in a clean coding session.

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Target File Map & Purposes

| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `src/lib/image-compression.ts` | Create | Shared zero-dependency image classification, proportional resizing, EXIF-aware `<canvas>` WebP encoder, and size guards |
| `tests/image-compression.test.ts` | Create | Pure unit tests for `.jpg`/`.jpeg`/`.png`/`.webp`/`.svg` classification, scale math, upload metadata, and size constants |
| `src/lib/i18n/admin-ops-types.ts` | Edit | Add `invalidFormatError: string` to `AdminOpsMessages['journal']` |
| `src/lib/i18n/admin-forms.ts` | Edit | Update EN/ID product image hint & validation copy (`15MB` raw -> WebP `<= 5MB`, `.jpg`/`.jpeg`/`.png`/`.webp`/`.svg`) |
| `src/lib/i18n/admin-journal.ts` | Edit | Update EN/ID journal cover upload copy & add `invalidFormatError` |
| `src/components/admin/form/ImageUploader.tsx` | Edit | Run `compressImageForUpload()` before Supabase Storage upload or `FileReader` offline fallback; preserve `< 250 LOC` |
| `src/components/admin/journal/JournalCoverImageField.tsx` | Edit | Enforce accepted formats in file input (`accept="image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg"`) and update placeholder URL to `.webp` |
| `src/components/admin/journal/JournalFormCoordinator.tsx` | Edit | Run `compressImageForUpload()` on cover upload, set `contentType`, update fallback cover URL to `.webp`, preserve `<= 237 LOC` |
| `public/images/{products,brand,hero}/*` | Replace | Convert all 20 bundled raster assets to `.webp` (EXIF-baked + RGBA-preserved) and remove superseded `.jpeg`/`.png`/`.jpg` files |
| `src/lib/{mock-data,mock-journal,highlight-data,journal-mutations}.ts` | Edit | Point seeded/fallback paths to `.webp` |
| `src/components/common/Header.tsx` | Edit | Point navbar brand logo to `/images/brand/frg-logo.webp` |
| `src/components/bespoke/LiveBottleMockup.tsx` | Edit | Point SVG `<image>` wax seal cutout to `/images/brand/wax-seal.webp` |
| `src/components/home/HeroVideoCanvas.tsx` | Edit | Point `<video poster>` to `/images/hero/hero-poster.webp` |
| `src/components/product/ProductGallery.tsx` | Edit | Point empty-gallery fallback image to `/images/products/sello-cendana-01.webp` |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Edit | Point default new-product image to `/images/products/sello-cendana-01.webp` |
| `src/components/admin/journal/JournalTable.tsx` | Edit | Point table thumbnail fallback image to `/images/products/sello-cendana-01.webp` |
| `supabase/migrations/20261129000004_migrate_seeded_images_to_webp.sql` | Create | Idempotent SQL migration converting `/images/*.jpeg|jpg|png` DB references in `product_images` and `journal_articles` to `.webp` |
| `supabase/seed.sql` & `supabase/dashboard-bootstrap.sql` | Edit | Align fresh seed/bootstrap SQL image URLs with `.webp` |

---

## 2. Explicit "Do Not Touch" List

- **`public/images/hero/video_1.mp4` & `public/images/hero/video_2.mp4`:** Excluded per user scope (`"yes for files other than video"`). Keep binary files and `<source src=... type="video/mp4">` untouched.
- **`public/*.svg` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`):** Already vector SVGs; do not rasterize.
- **`package.json` & `package-lock.json`:** Do NOT install `sharp`, `browser-image-compression`, or other runtime dependencies (violates zero-dependency invariant). If an ephemeral CLI is needed to run the one-off local asset conversion, execute without writing to `package.json` and clean up any temporary scratch script.
- **`next.config.ts`:** Keep `cacheComponents: true`, `partialPrefetching: true`, and `images.remotePatterns` intact.
- **Any external `https://...` image URLs in live DB:** Migration `20261129000004` regex-anchors to `^/images/` so custom Supabase Storage uploads are never corrupted.
- **Unrelated UI files with pre-existing `eslint` React Compiler warnings (`MasterNotePalette.tsx`, `ThemeSwitcher.tsx`, `cart-store.ts`, etc.):** Keep refactor strictly scoped to image optimization and upload compression.

## 3. Codebase-Grounded Implementation Specs & Exact Changes

### Step 1: Create `src/lib/image-compression.ts` & Unit Tests (`tests/image-compression.test.ts`)

Create **`src/lib/image-compression.ts`** (`< 120 LOC`):
- Export constants:
  - `MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024`
  - `MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024`
  - `MAX_IMAGE_EDGE_PX = 1600`
  - `DEFAULT_WEBP_QUALITY = 0.82`
- Export `ImageCompressionError` (subclass of `Error` with `code: 'INVALID_FORMAT' | 'RAW_TOO_LARGE' | 'UPLOAD_TOO_LARGE' | 'DECODE_FAILED'`) so UI callers map errors deterministically to EN/ID copy.
- Export pure functions (`classifyAcceptedImageFile`, `computeTargetDimensions`, `buildCompressedUploadMeta`):
  - `classifyAcceptedImageFile({ name, type })` MUST match `image/jpeg`, `image/jpg`, `image/png`, `image/webp`, `image/svg+xml`, OR when `type === ''` fall back to `/\.(jpe?g|png|webp|svg)$/i` on `name` (explicitly allowing both `.jpg` and `.jpeg`).
  - `computeTargetDimensions(width, height, maxEdge = MAX_IMAGE_EDGE_PX)` preserves exact original dimensions when `Math.max(width, height) <= maxEdge` and scales proportionally otherwise (`Math.max(1, Math.round(...))`).
- Export `compressImageForUpload(file: File, options?: { maxEdge?: number; quality?: number }): Promise<CompressedImageResult>`:
  1. Classify file; throw `ImageCompressionError('INVALID_FORMAT')` if unsupported.
  2. Check `file.size > MAX_RAW_IMAGE_BYTES`; throw `ImageCompressionError('RAW_TOO_LARGE')`.
  3. If SVG (`kind === 'svg'`), enforce `file.size <= MAX_UPLOAD_IMAGE_BYTES` (else throw `UPLOAD_TOO_LARGE`) and return `{ file, contentType: 'image/svg+xml', extension: 'svg', wasCompressed: false }`.
  4. Decode with `createImageBitmap(file, { imageOrientation: 'from-image' })` when available, else fallback to `new Image()` loaded from `URL.createObjectURL(file)` (`try/finally` closing bitmap / revoking object URL).
  5. Draw to `document.createElement('canvas')` at `computeTargetDimensions(srcWidth, srcHeight, maxEdge)` and encode via `canvas.toBlob(..., 'image/webp', quality)`.
  6. If `toBlob` returns `null` OR (`kind === 'webp'` && `blob.size >= file.size` && dimensions unchanged), keep original `file` only if `file.size <= MAX_UPLOAD_IMAGE_BYTES` (`buildCompressedUploadMeta` returns original MIME/ext); else throw `UPLOAD_TOO_LARGE`.
  7. If `blob.size > MAX_UPLOAD_IMAGE_BYTES`, throw `UPLOAD_TOO_LARGE`. Otherwise return `{ file: blob, contentType: 'image/webp', extension: 'webp', wasCompressed: true }`.

Create **`tests/image-compression.test.ts`**:
- Test `.jpg` (`image/jpeg`, `image/jpg`, and empty MIME `""` with `photo.JPG` / `photo.jpeg`), `.png`, `.webp`, `.svg`, and rejections (`.heic`, `.mp4`, `.pdf`).
- Test `computeTargetDimensions` for portrait `2268x4032 -> 900x1600`, landscape `4032x2268 -> 1600x900`, and smaller `800x1200 -> 800x1200`.
- Test `buildCompressedUploadMeta` and byte limit constants (`15MB` raw / `5MB` final).

---

### Step 2: Update EN/ID Dictionaries (`admin-ops-types.ts`, `admin-forms.ts`, `admin-journal.ts`)

1. **`src/lib/i18n/admin-ops-types.ts`** (`lines 132-135` current):
```ts
    fileTooLargeError: string;
    uploadFailed: (msg: string) => string;
    saveFailedFallback: string;
```
-> Add `invalidFormatError: string;` right next to `fileTooLargeError`.

2. **`src/lib/i18n/admin-forms.ts`** (`lines 76-84` & `166-174` current):
```ts
      maxSizeError: 'Maximum file size is 5MB.',
      invalidFormatError: 'Allowed formats are JPEG, PNG, WebP, or SVG.',
      uploadFailed: 'Failed to upload image.',
      primaryBadge: 'Primary',
      setPrimaryBtn: 'Set Primary',
      uploadLabel: 'Upload Photo',
      uploadingLabel: 'Uploading...',
      uploadHint: 'Max 5MB (JPG, PNG, WebP)',
```
and ID:
```ts
      maxSizeError: 'Ukuran file maksimal 5MB.',
      invalidFormatError: 'Format file harus JPEG, PNG, WebP, atau SVG.',
      uploadFailed: 'Gagal mengunggah foto.',
      primaryBadge: 'Utama',
      setPrimaryBtn: 'Set Utama',
      uploadLabel: 'Upload Foto',
      uploadingLabel: 'Mengunggah...',
      uploadHint: 'Maks. 5MB (JPG, PNG, WebP)',
```
-> Update EN/ID `maxSizeError` (`15MB` raw / `5MB` compressed WebP), `invalidFormatError` (`JPG, JPEG, PNG, WebP, or SVG` / `atau SVG`), and `uploadHint` (`Max 15MB -> WebP <= 5MB (JPG, JPEG, PNG, WebP)` / `Maks. 15MB -> WebP <= 5MB (JPG, JPEG, PNG, WebP)`).

3. **`src/lib/i18n/admin-journal.ts`** (`lines 20`, `52-53`, `77`, `109-110` current):
- EN:
```ts
    uploadFileLabel: 'Upload Image File (Max 5MB)',
...
    fileTooLargeError: 'Maximum image file size is 5MB.',
    uploadFailed: (msg: string) => `Image upload failed: ${msg}`,
```
- ID:
```ts
    uploadFileLabel: 'Unggah File Gambar (Maks 5MB)',
...
    fileTooLargeError: 'Ukuran file gambar maksimal 5MB.',
    uploadFailed: (msg: string) => `Gagal mengunggah gambar: ${msg}`,
```
-> Update EN/ID `uploadFileLabel` (reflect `Max 15MB -> auto-WebP` / `Maks 15MB -> otomatis WebP`), `fileTooLargeError` (`Maximum image file size is 15MB (5MB after WebP compression).` / `Ukuran file gambar maksimal 15MB (5MB setelah kompresi WebP).`), and add `invalidFormatError` (`Allowed formats: JPG, JPEG, PNG, WebP, or SVG.` / `Format file harus JPG, JPEG, PNG, WebP, atau SVG.`).

### Step 3: Wire `compressImageForUpload` into `src/components/admin/form/ImageUploader.tsx`

- **Exact Current Code (`src/components/admin/form/ImageUploader.tsx`, lines 27-77):**
```tsx
  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);

    if (file.size > 5 * 1024 * 1024) {
      setUploadError(m.maxSizeError);
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError(m.invalidFormatError);
      return;
    }

    setUploading(true);

    try {
      let finalUrl = '';

      if (isSupabaseConfigured()) {
        const { createClient } = await import('../../../lib/supabase/client.ts');
        const supabase = createClient();
        const ext = file.name.split('.').pop() || 'png';
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = `products/${fileName}`;

        const { error: uploadErr } = await supabase.storage
          .from('product-images')
          .upload(filePath, file, { cacheControl: '3600', upsert: false });

        if (uploadErr) {
          throw new Error(uploadErr.message);
        }

        const { data: publicData } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);

        finalUrl = publicData.publicUrl;
      } else {
        // Fallback: Data URL reader untuk dev/mock
        finalUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      }
```
and `<input>` at lines 173-179:
```tsx
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
          />
```

- **Exact Replacement Instructions:**
  1. Import `{ compressImageForUpload, ImageCompressionError } from '../../../lib/image-compression.ts'`.
  2. Delete the inline `file.size > 5 * 1024 * 1024` and `allowedTypes` guards in `handleFileSelect`; call `const compressed = await compressImageForUpload(file)` inside `try` after `setUploading(true)` (with catch mapping `INVALID_FORMAT` / `DECODE_FAILED` -> `m.invalidFormatError`, `RAW_TOO_LARGE` / `UPLOAD_TOO_LARGE` -> `m.maxSizeError`).
  3. Upload `compressed.file` to `products/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${compressed.extension}` with `{ cacheControl: '3600', contentType: compressed.contentType, upsert: false }`.
  4. In offline mock mode, pass `compressed.file` (`reader.readAsDataURL(compressed.file)`).
  5. Update `accept` to `"image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg"`.

---

### Step 4: Wire `compressImageForUpload` into Journal Upload (`JournalCoverImageField.tsx` & `JournalFormCoordinator.tsx`)

- **Exact Current Code (`src/components/admin/journal/JournalCoverImageField.tsx`, lines 35-54):**
```tsx
            <input
              type="file"
              accept="image/*"
              onChange={onImageUpload}
              disabled={isUploading}
              className="text-xs text-[var(--muted)] file:mr-3 file:rounded-lg file:border file:border-[var(--control-line)] file:bg-[var(--surface-hover)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--ink)] hover:file:opacity-85 cursor-pointer"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
              {j.urlFallbackLabel}
            </label>
            <input
              type="text"
              value={coverImage}
              onChange={(e) => onCoverImageChange(e.target.value)}
              placeholder="/images/products/sello-cendana-01.jpeg"
```
-> Change `accept` to `"image/jpeg,image/png,image/webp,image/svg+xml,.jpg,.jpeg"` and placeholder to `"/images/products/sello-cendana-01.webp"`.

- **Exact Current Code (`src/components/admin/journal/JournalFormCoordinator.tsx`, lines 44 & 90-134):**
```tsx
  const [coverImage, setCoverImage] = useState(initialArticle?.coverImage || '/images/products/sello-cendana-01.jpeg');
```
```tsx
  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(j.fileTooLargeError);
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);

    try {
      if (isSupabaseConfigured()) {
        const { createClient } = await import('../../../lib/supabase/client.ts');
        const supabase = createClient();
        const ext = file.name.split('.').pop() || 'jpeg';
        const fileName = `journal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;
        const filePath = `journal/${fileName}`;

        const { error: uploadErr } = await supabase.storage
          .from('product-images')
          .upload(filePath, file, { cacheControl: '3600', upsert: false });

        if (uploadErr) throw new Error(uploadErr.message);

        const { data: pubData } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);

        setCoverImage(pubData.publicUrl);
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) setCoverImage(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setErrorMessage(j.uploadFailed(msg));
    } finally {
      setIsUploading(false);
    }
  }
```
-> **Exact Changes:**
1. Import `{ compressImageForUpload, ImageCompressionError } from '../../../lib/image-compression.ts'`.
2. Change fallback cover default on line 44 to `'/images/products/sello-cendana-01.webp'`.
3. Replace raw `file.size > 5 * 1024 * 1024` check with `const compressed = await compressImageForUpload(file)` inside `try`, map `ImageCompressionError` cleanly (`INVALID_FORMAT`/`DECODE_FAILED` -> `j.invalidFormatError`, `RAW_TOO_LARGE`/`UPLOAD_TOO_LARGE` -> `j.fileTooLargeError`), upload `compressed.file` as `journal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${compressed.extension}` with `{ cacheControl: '3600', contentType: compressed.contentType, upsert: false }`, pass `compressed.file` to `FileReader` in offline mode, and add `e.target.value = ''` in `finally`. Keep total file lines `< 250 LOC` (`237` currently).

### Step 5: Convert Static `public/images/` Assets & Update All `src/` Path References

1. **Convert all 20 bundled raster files** (with EXIF auto-orientation baked into pixels and alpha transparency preserved; never touch `package.json`, `video_1.mp4`, or `video_2.mp4`):
   - `public/images/products/*.jpeg` (`17` files) -> `public/images/products/*.webp` (`<= 1600px` longest edge, `q=0.82`; verify `akar-bumi-03.webp` pixel width `<` height = `900x1600`).
   - `public/images/brand/frg-logo.jpeg` -> `public/images/brand/frg-logo.webp` (`<= 256px` longest edge = `181x256`, `q=0.85`).
   - `public/images/brand/wax-seal.png` -> `public/images/brand/wax-seal.webp` (`553x601`, lossless or high-quality RGBA preserving 8-bit transparency).
   - `public/images/hero/hero-poster.jpg` -> `public/images/hero/hero-poster.webp` (`1280x720`, `q=0.82`).
   - Remove the 20 original `.jpeg`, `.png`, and `.jpg` files only after inspecting `file` / dimensions & alpha on all 20 `.webp` outputs.

2. **Exact Code Snippets to Update across `src/`:**
   - **`src/components/common/Header.tsx` (line 48):**
     - Current: `src="/images/brand/frg-logo.jpeg"` -> Replace with: `src="/images/brand/frg-logo.webp"`
   - **`src/components/bespoke/LiveBottleMockup.tsx` (line 191):**
     - Current: `href="/images/brand/wax-seal.png"` -> Replace with: `href="/images/brand/wax-seal.webp"`
   - **`src/components/home/HeroVideoCanvas.tsx` (line 124):**
     - Current: `poster={idx === 0 ? '/images/hero/hero-poster.jpg' : undefined}` -> Replace with: `poster={idx === 0 ? '/images/hero/hero-poster.webp' : undefined}`
   - **`src/components/product/ProductGallery.tsx` (line 23):**
     - Current: `imageUrl: '/images/products/sello-cendana-01.jpeg',` -> Replace with: `imageUrl: '/images/products/sello-cendana-01.webp',`
   - **`src/components/admin/form/ProductFormCoordinator.tsx` (line 104):**
     - Current: `imageUrl: '/images/products/sello-cendana-01.jpeg',` -> Replace with: `imageUrl: '/images/products/sello-cendana-01.webp',`
   - **`src/components/admin/journal/JournalTable.tsx` (line 87):**
     - Current: `src={article.coverImage || '/images/products/sello-cendana-01.jpeg'}` -> Replace with: `src={article.coverImage || '/images/products/sello-cendana-01.webp'}`
   - **`src/lib/journal-mutations.ts` (line 70):**
     - Current: `coverImage: input.coverImage || '/images/products/sello-cendana-01.jpeg',` -> Replace with: `coverImage: input.coverImage || '/images/products/sello-cendana-01.webp',`
   - **`src/lib/mock-data.ts` (lines 31–33, 62–63, 92–93, 122–123, 152–153, 182–183):**
     - Update all 13 `imageUrl: '/images/products/*.jpeg'` strings -> `.webp`.
   - **`src/lib/mock-journal.ts` (lines 16, 35, 54, 73):**
     - Update all 4 `coverImage: '/images/products/*.jpeg'` strings -> `.webp`.
   - **`src/lib/highlight-data.ts` (lines 16–17, 34–35, 52–53, 70–71):**
     - Update all `heroImage` and `thumbnailImage` `.jpeg` strings -> `.webp`.

---

### Step 6: Create SQL Migration & Align Seed Files

1. **Create `supabase/migrations/20261129000004_migrate_seeded_images_to_webp.sql`:**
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
2. **Update `supabase/seed.sql`** (`lines 147–159, 184, 198, 212, 226`) and **`supabase/dashboard-bootstrap.sql`** (`lines 552–564, 581–584`): change `/images/products/*.jpeg` references -> `.webp`.

---

### Step 7: Numbered Execution Order & Acceptance Checklist

**Execution Order:**
1. Create `tests/image-compression.test.ts` + `src/lib/image-compression.ts`; update EN/ID dictionaries (`admin-ops-types.ts`, `admin-forms.ts`, `admin-journal.ts`). Run `npm test` & `npm run drift:check`.
2. Update `ImageUploader.tsx`, `JournalCoverImageField.tsx`, and `JournalFormCoordinator.tsx`. Run targeted `eslint`, `npm run drift:check`, `npm test`.
3. Convert the 20 files in `public/images/` to `.webp`, inspect `akar-bumi-03.webp` (`900x1600`) & `wax-seal.webp` (`553x601 RGBA`), delete legacy `.jpeg`/`.png`/`.jpg` masters.
4. Update all `/images/...` path references in `src/`, `supabase/seed.sql`, and `supabase/dashboard-bootstrap.sql`, and create `supabase/migrations/20261129000004_migrate_seeded_images_to_webp.sql`.
5. Run `rg "/images/.*\.(jpe?g|png)" src/ supabase/` (must return `0` matches), `npm run drift:check`, `npm test`, targeted `eslint`, and `npm run build:check`.
6. Execute migration `20261129000004` in Supabase SQL Editor alongside deploying the `.webp` commit to Vercel.

**Acceptance Criteria Checklist:**
- [ ] `public/images/` contains `.webp` assets only (hero `.mp4` videos and root `.svg` files untouched).
- [ ] `file public/images/products/akar-bumi-03.webp` reports upright width < height (`900x1600`) and `public/images/brand/wax-seal.webp` preserves alpha (`RGBA`).
- [ ] `rg "/images/.*\.(jpe?g|png)" src/ supabase/` returns zero stale references.
- [ ] `.jpg`, `.jpeg`, `.png`, `.webp`, `.svg` accepted; `.heic`/`.mp4`/other non-supported files rejected cleanly in EN & ID.
- [ ] Raw images up to `15 MB` are accepted and compressed client-side to `<= 1600px` WebP (`<= 5 MB` upload cap) before Supabase Storage upload (`contentType: 'image/webp'`) or offline `DataURL` fallback.
- [ ] Every source file in `src/` strictly `< 250 LOC` (`npm run drift:check` -> `No drift detected`).
- [ ] `npm test` (`0` fail), targeted `eslint` (`0` errors), and `npm run build:check` (`0` errors) pass.
- [ ] Live Supabase migration `20261129000004` executed idempotently and verified against production `/`, `/bespoke`, `/catalog`, and `/journal`.

