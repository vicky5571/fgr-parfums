# Implementation Plan: Admin Authentication, First-Run Setup & Catalog Management Dashboard

- **Status:** Approved (Execution-Ready)
- **Date:** 2026-11-16
- **Spec:** `docs/superpowers/specs/2026-11-16-admin-catalog-management-design.md`
- **Refs:** ADR-0001, Spec-0001

---

## 1. Overview & Architecture Strategy

Implementation Plan ini merinci eksekusi sistem backoffice untuk FRG Parfume. Modul mencakup pendaftaran admin perdana in-app (`/admin/setup`), login & logout berbasis Supabase Auth SSR, proteksi rute middleware, tabel katalog produk backoffice dengan sakelar status stok instan, serta form produk relasional modular (<250 LOC per file).

---

## 2. File Manifest & LOC Budget (<250 LOC Rule)

| File Path | Tanggung Jawab / Deskripsi | Estimasi LOC |
| :--- | :--- | :--- |
| `src/middleware.ts` | Next.js Middleware untuk proteksi rute sesi `/admin/*` | ~70 LOC |
| `src/actions/auth.ts` | Server actions autentikasi, setup perdana, dan session logout | ~95 LOC |
| `src/actions/catalog.ts` | Server actions mutasi produk, varian, notes, dan toggle status stok | ~140 LOC |
| `src/app/admin/setup/page.tsx` | Halaman form first-run setup wizard admin perdana | ~110 LOC |
| `src/app/admin/login/page.tsx` | Halaman form login admin (email & password) | ~90 LOC |
| `src/app/admin/layout.tsx` | Layout dashboard admin dengan header & navigasi | ~85 LOC |
| `src/app/admin/page.tsx` | Coordinator page dashboard & tabel katalog backoffice | ~115 LOC |
| `src/components/admin/CatalogTable.tsx` | Tabel katalog menampilkan status aktif, thumbnail, dan varian | ~160 LOC |
| `src/components/admin/QuickStockToggle.tsx` | Komponen interaktif toggle status stok varian (<500ms) | ~80 LOC |
| `src/components/admin/form/ProductFormCoordinator.tsx` | Coordinator form tambah & edit produk | ~180 LOC |
| `src/components/admin/form/BasicInfoFields.tsx` | Input info dasar parfum (nama, slug, tagline, deskripsi, kategori) | ~90 LOC |
| `src/components/admin/form/FragrancePyramidFields.tsx` | Tag input interaktif untuk Top, Middle, Base notes | ~110 LOC |
| `src/components/admin/form/VariantManagerTable.tsx` | Builder tabel varian ukuran (30ml/50ml), harga, dan SKU | ~130 LOC |
| `src/components/admin/form/ImageUploader.tsx` | Komponen upload foto ke Supabase Storage `product-images` | ~130 LOC |
| `src/app/admin/products/new/page.tsx` | Coordinator page tambah produk baru | ~60 LOC |
| `src/app/admin/products/[id]/edit/page.tsx` | Coordinator page edit produk yang sudah ada | ~85 LOC |
| `tests/admin-auth.test.ts` | Unit tests untuk auth validation & setup guard rules | ~65 LOC |
| `tests/admin-catalog.test.ts` | Unit tests untuk mutasi status stok dan payload validation | ~80 LOC |

---

## 3. Phased Implementation Roadmap

### Phase 1: In-App First-Run Setup & Admin Authentication
- [ ] **Task 1.1:** Buat `src/middleware.ts` untuk proteksi rute `/admin/*` (kecuali `/admin/login` dan `/admin/setup`).
- [ ] **Task 1.2:** Buat `src/actions/auth.ts`:
  - `checkAdminSetupStatus()`: Memeriksa apakah admin sudah ada.
  - `setupFirstAdminAction(formData)`: Pendaftaran admin perdana.
  - `loginAdminAction(formData)`: Login admin via email & password.
  - `logoutAdminAction()`: Sign out dan hapus cookie sesi.
- [ ] **Task 1.3:** Buat halaman `/admin/setup` (`src/app/admin/setup/page.tsx`):
  - Form setup awal (Email, Password, WhatsApp Number).
  - Proteksi: jika sudah ada admin, redirect otomatis ke `/admin/login`.
- [ ] **Task 1.4:** Buat halaman `/admin/login` (`src/app/admin/login/page.tsx`):
  - Form login dengan visual feedback loading & pesan error.
  - Tautan ke `/admin/setup` jika setup perdana belum dilakukan.
- [ ] **Task 1.5:** Buat `tests/admin-auth.test.ts` untuk memverifikasi logika setup guard dan validasi form auth.
- [ ] **Gate 1:** Jalankan `npm test` & `npm run build:check` → Lolos 0 errors.

### Phase 2: Admin Dashboard Layout & Quick Stock Toggle
- [ ] **Task 2.1:** Buat `src/app/admin/layout.tsx`:
  - Header navigasi admin, info profil toko, dan tombol logout.
- [ ] **Task 2.2:** Buat `src/actions/catalog.ts`:
  - `updateVariantStatusAction(variantId, status)`: Mutasi instan ketersediaan stok.
  - `toggleProductActiveAction(productId, isActive)`: Menyembunyikan/menampilkan produk dari etalase.
- [ ] **Task 2.3:** Buat `src/components/admin/QuickStockToggle.tsx`:
  - Komponen selector status per varian (`IN_STOCK`, `OUT_OF_STOCK`, `PRE_ORDER`) dengan instant feedback.
- [ ] **Task 2.4:** Buat `src/components/admin/CatalogTable.tsx` dan coordinator `src/app/admin/page.tsx`:
  - Tabel produk lengkap dengan filter, thumbnail, dan status varian.
- [ ] **Task 2.5:** Buat `tests/admin-catalog.test.ts` untuk memvalidasi server action mutasi stok.
- [ ] **Gate 2:** Jalankan `npm test` & `npm run drift:check` → Lolos 0 errors.

### Phase 3: Modular Product Form CRUD & Supabase Storage Uploader
- [ ] **Task 3.1:** Buat subkomponen form modular di `src/components/admin/form/`:
  - `BasicInfoFields.tsx`: Nama, slug, tagline, deskripsi, kategori, longevity, sillage.
  - `FragrancePyramidFields.tsx`: Tag input Top, Middle, Base notes dengan autocomplete.
  - `VariantManagerTable.tsx`: Tabel dinamis penambahan/penghapusan varian ukuran/harga.
  - `ImageUploader.tsx`: Upload drag-and-drop langsung ke Supabase Storage bucket `product-images`.
  - `ProductFormCoordinator.tsx`: Koordinator form perakit seluruh subkomponen.
- [ ] **Task 3.2:** Implementasikan `saveProductAction()` dan `deleteProductAction()` di `src/actions/catalog.ts`.
- [ ] **Task 3.3:** Buat halaman `/admin/products/new` (`src/app/admin/products/new/page.tsx`) dan `/admin/products/[id]/edit` (`src/app/admin/products/[id]/edit/page.tsx`).
- [ ] **Gate 3:** Jalankan `npm run build:check` → Seluruh rute `/admin/products/*` lolos kompilasi.

### Phase 4: Final Verification & Drift Audit
- [ ] **Task 4.1:** Jalankan `npm run drift:check` (memastikan seluruh file < 250 LOC).
- [ ] **Task 4.2:** Jalankan `npm test` (memastikan seluruh unit test auth & katalog lolos 100%).
- [ ] **Task 4.3:** Jalankan `npm run build:check` (memastikan Turbopack build Next.js 0 error).


