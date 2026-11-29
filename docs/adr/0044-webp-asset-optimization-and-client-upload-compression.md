# ADR-0044: WebP Static Asset Optimization and Client-Side Admin Upload Compression

- **Status:** Accepted
- **Date:** 2026-11-29
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0015, ADR-0016, ADR-0025, ADR-0041, ADR-0042

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Context & Business Problem

FRG Parfume delivers visual editorial storytelling across the storefront (`/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/journal`) and manages media uploads through `/admin/products/*` and `/admin/journal/*`. Auditing the live repository and Supabase database reveals four concrete asset and operational gaps:

1. **Bloated Static Masters (`public/images/`):** All 17 product photos (`public/images/products/*.jpeg`, `467 KB`–`1.4 MB` at `2268x4032`), `frg-logo.jpeg` (`904x1280`, `24 KB`), `wax-seal.png` (`553x601 RGBA`, `382 KB`), and `hero-poster.jpg` (`1280x720`, `169 KB`) are uncompressed non-WebP sources (~15.8 MB total excluding hero videos).
2. **`/_next/image` Bypass Assets:** Inline SVG `<image href="/images/brand/wax-seal.png">` in [LiveBottleMockup.tsx](../../src/components/bespoke/LiveBottleMockup.tsx) (`382 KB`) and `<video poster="/images/hero/hero-poster.jpg">` in [HeroVideoCanvas.tsx](../../src/components/home/HeroVideoCanvas.tsx) (`169 KB`) bypass Next.js Image Optimization entirely, shipping raw payloads to customers.
3. **Orientation & Alpha Risks (`akar-bumi-03.jpeg`, `wax-seal.png`):** `public/images/products/akar-bumi-03.jpeg` stores pixels as `4032x2268` with `Exif orientation=lower-left` (Orientation 8), while `wax-seal.png` carries `8-bit RGBA` transparency. Unoriented conversion breaks bottle rotation or loses transparent edges.
4. **Uncompressed Admin Storage Uploads & Hard `5 MB` Pre-Check:** [ImageUploader.tsx](../../src/components/admin/form/ImageUploader.tsx) (`196` LOC) and [JournalFormCoordinator.tsx](../../src/components/admin/journal/JournalFormCoordinator.tsx) (`237` LOC) reject raw photos `> 5 MB` and upload untouched raw camera files to Supabase Storage bucket `product-images`, inflating bucket storage/CDN transfer and blocking high-res mobile admin photos.

### Constraints
- Zero new runtime npm dependencies in `package.json` (`ADR-0013`–`ADR-0043`).
- Strict `< 250 LOC` per source file (`scripts/drift-check.ts`).
- Video assets (`/images/hero/video_1.mp4`, `video_2.mp4`) stay excluded from image compression rules and size caps.
- Live Supabase DB (`public.product_images` 13 rows, `public.journal_articles` 4 rows) must stay aligned with `.webp` paths via idempotent SQL migration.

---

## 2. Options Considered

### Option 1 (Chosen): Pre-Baked `.webp` Static Assets + SQL URL Migration + Shared Zero-Dep Client `<canvas>` Compression
- **Static Assets:** Batch-convert all 20 static images in `public/images/` (`products/*.jpeg`, `brand/frg-logo.jpeg`, `brand/wax-seal.png`, `hero/hero-poster.jpg`) to EXIF-baked `.webp` (`<= 1600px` @ `q=0.82` for products, `<= 256px` for `frg-logo.webp`, `553x601` lossless/high-quality RGBA for `wax-seal.webp`, `1280x720` @ `q=0.82` for `hero-poster.webp`), update all TypeScript/TSX/SQL seed references, and add an idempotent SQL migration rewriting seeded `.jpeg` URLs in `public.product_images` and `public.journal_articles` to `.webp`.
- **Admin Upload Compression:** Extract a shared zero-dependency client helper (`src/lib/image-compression.ts`, `< 120 LOC`) consumed by both `ImageUploader.tsx` and `JournalFormCoordinator.tsx` (`<= 15 MB` raw image input limit, EXIF-oriented `createImageBitmap(..., { imageOrientation: 'from-image' })`, bounded `1600px` resize, `<canvas>.toBlob('image/webp', 0.82)`, `<= 5 MB` compressed upload limit, explicit `image/svg+xml` bypass, safe non-WebP/larger-output fallback, `.webp` filename & `contentType: 'image/webp'` Supabase upload option).

### Option 2: Static Asset WebP Conversion Only (No Client Upload Compression)
- Convert `public/images/` to `.webp` and run SQL URL migration, while uploading untouched raw JPEG/PNG files in admin forms and delegating optimization to Next.js `/_next/image`.
- *Pros:* Smallest JS surface; zero `<canvas>` memory concerns.
- *Cons:* Leaves multi-MB camera photos stored permanently in Supabase Storage, stresses mobile operator upload bandwidth, and rejects >5 MB mobile shots before upload.

### Option 3: Server-Side `sharp` Route Handler Re-Encoding
- Introduce `sharp` in `package.json` and proxy admin uploads through a Next.js Route Handler for server-side `libwebp` conversion before forwarding to Supabase Storage.
- *Pros:* Identical server-side WebP encoding independent of browser WebP support.
- *Cons:* Adds heavy native dependency (`sharp`), violates zero-runtime-dep policy, hits Vercel Serverless `4.5 MB` body limits before compression runs, and adds a double network hop.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Pre-Baked `.webp` + Shared `<canvas>` Helper **(Selected)** | Option 2: Static WebP Only | Option 3: Server-Side `sharp` Proxy |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** — Smaller repo, instant direct SVG/`poster` savings, smaller Supabase Storage uploads, idempotent SQL URL migration | Partial — Static assets shrink, admin storage stays bloated | Vulnerable to Vercel 4.5 MB payload rejection |
| **Engineering Cost & `< 250 LOC` Compliance** | **Clean** — Single shared helper keeps `JournalFormCoordinator.tsx` (`237` LOC) & `ImageUploader.tsx` (`196` LOC) well below `250` LOC | Lowest JS delta | High (`sharp` binary packaging + new API route + auth checks) |
| **Data Integrity & Visual Fidelity** | **Strong** — EXIF orientation baked into pixels (`akar-bumi-03`), RGBA preserved (`wax-seal`), SVG bypassed cleanly | Static EXIF safe; admin uploads unoptimized | Strong server encoding, weak pre-upload limits |

---

## 4. Decision & Explicit Consequences

We adopt **Option 1** (`public/images/` pre-baked `.webp` + idempotent SQL migration + `src/lib/image-compression.ts`).

### Accepted Technical Debt & Operational Constraints
- **SQL Migration Sequencing:** Before or concurrently with deploying the `.webp` static asset commit to production, operators must execute the new idempotent SQL migration (`20261129000004_migrate_seeded_images_to_webp.sql`) in Supabase SQL Editor so existing `product_images` and `journal_articles` rows resolve to `.webp` without 404s.
- **Browser WebP `<canvas>` Dependency:** Client compression relies on native browser `HTMLCanvasElement.toBlob('image/webp')` (supported across Chrome, Edge, Firefox, and Safari 14+). Legacy browsers where WebP encoding returns `null` or produces a larger buffer gracefully retain the original file (subject to the `5 MB` upload cap).
- **Direct Video Assets Excluded:** `public/images/hero/video_1.mp4` and `video_2.mp4` remain untouched by image compression rules.
