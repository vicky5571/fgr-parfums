# Handover: Admin Authentication, First-Run Setup & Catalog Dashboard

- **Status:** Execution-Ready
- **Date:** 2026-11-16
- **Spec:** `docs/superpowers/specs/2026-11-16-admin-catalog-management-design.md`
- **Plan:** `docs/superpowers/plans/2026-11-16-admin-catalog-management.md`
- **Refs:** ADR-0001, Spec-0001

---

## 1. Executive Handover Summary

Dokumen ini adalah cetak biru eksekusi untuk sesi implementasi backoffice **FGR Parfums**. Seluruh spesifikasi telah dikunci:
- Admin didaftarkan pertama kali secara in-app via `/admin/setup` (tanpa perlu membuka Supabase Dashboard).
- Proteksi sesi menggunakan Supabase Auth SSR cookies dan Next.js Middleware.
- Halaman katalog admin `/admin` menyediakan tombol sakelar instan untuk stok varian (`IN_STOCK` ↔ `OUT_OF_STOCK` ↔ `PRE_ORDER`).
- Form produk dipecah menjadi subkomponen modular mematuhi batas ketat < 250 LOC per file.

---

## 2. File Manifest & One-Line Purpose

1. `src/middleware.ts` — Middleware proteksi sesi cookie untuk seluruh rute `/admin/*`.
2. `src/actions/auth.ts` — Server actions pendaftaran admin perdana, login email/password, dan logout.
3. `src/actions/catalog.ts` — Server actions mutasi database produk, varian, dan status stok.
4. `src/app/admin/setup/page.tsx` — Wizard UI setup admin perdana in-app.
5. `src/app/admin/login/page.tsx` — Form UI login admin.
6. `src/app/admin/layout.tsx` — Layout wrapper dashboard backoffice dengan navigasi.
7. `src/app/admin/page.tsx` — Coordinator page daftar katalog backoffice.
8. `src/components/admin/CatalogTable.tsx` — Komponen tabel katalog backoffice.
9. `src/components/admin/QuickStockToggle.tsx` — Komponen toggle status stok varian reaktif.
10. `src/components/admin/form/ProductFormCoordinator.tsx` — Form coordinator penangan create & edit produk.
11. `src/components/admin/form/BasicInfoFields.tsx` — Input nama, slug, deskripsi, dan kategori.
12. `src/components/admin/form/FragrancePyramidFields.tsx` — Input tag interaktif untuk piramida aroma.
13. `src/components/admin/form/VariantManagerTable.tsx` — Builder baris varian ukuran (30ml/50ml) dan harga.
14. `src/components/admin/form/ImageUploader.tsx` — Uploader foto produk langsung ke Supabase Storage.
15. `src/app/admin/products/new/page.tsx` — Coordinator page form tambah produk.
16. `src/app/admin/products/[id]/edit/page.tsx` — Coordinator page form edit produk.
17. `tests/admin-auth.test.ts` — Unit test logika proteksi setup dan validasi login.
18. `tests/admin-catalog.test.ts` — Unit test mutasi stok dan operasi CRUD produk.

---

## 3. Implementation Details & Blueprint

### 3.1 Next.js Middleware (`src/middleware.ts`)
* **Responsibility:** Menjaga agar rute `/admin/*` hanya bisa diakses user yang memiliki cookie sesi Supabase Auth yang valid.
* **Exceptions:** Rute `/admin/login` dan `/admin/setup` (hanya jika belum ada admin) diizinkan lewat tanpa autentikasi.

### 3.2 In-App Setup Wizard (`src/app/admin/setup/page.tsx`)
* **Keamanan:** Memanggil `checkAdminSetupStatus()` di server component. Jika `isSetupComplete === true`, langsung panggil `redirect('/admin/login')`.
* **Form:** Input email admin, password (minimal 8 karakter), nama store, dan nomor WhatsApp.
* **Action:** Memanggil `setupFirstAdminAction(formData)` yang mendaftarkan user ke Supabase Auth dan mencatat flag setup selesai.

### 3.3 Quick Stock Switcher (`src/components/admin/QuickStockToggle.tsx`)
* Menggunakan dropdown interaktif dengan opsi:
  - 🟢 `IN_STOCK` (Ready Stock)
  - 🟡 `PRE_ORDER` (Pre-Order)
  - 🔴 `OUT_OF_STOCK` (Habis)
* Memanggil server action `updateVariantStatusAction(variantId, status)` dengan optimistic state update pada UI.

---

## 4. Explicit "Do Not Touch" List

| File / Folder | Alasan Dilindungi |
| :--- | :--- |
| `src/types/index.ts` | SSOT Domain types — semua tipe harus diimpor dari sini. |
| `src/app/page.tsx` & `/products/[slug]` | Halaman publik etalase parfum yang sudah stabil dan lolos audit. |
| `src/lib/whatsapp.ts` | Pure function WhatsApp link generator yang sudah lolos 100% unit tests. |
| `scripts/drift-check.ts` | Invariant validator. |
| `supabase/migrations/20261116000001_create_catalog_schema.sql` | Skema database relasional yang sudah disetujui. |

---

## 5. Numbered Execution Order

1. **Phase 1: Setup & Autentikasi**
   * Buat `src/middleware.ts` untuk proteksi rute.
   * Buat `src/actions/auth.ts` dengan fungsi setup, login, dan logout.
   * Buat halaman `/admin/setup` dan `/admin/login`.
   * Buat `tests/admin-auth.test.ts` dan jalankan `npm test`.
2. **Phase 2: Dashboard Backoffice & Instant Stock Toggle**
   * Buat `src/app/admin/layout.tsx` (sidebar + header admin).
   * Buat `src/actions/catalog.ts` untuk mutasi status varian.
   * Buat `src/components/admin/QuickStockToggle.tsx` dan `CatalogTable.tsx`.
   * Buat `src/app/admin/page.tsx`.
   * Buat `tests/admin-catalog.test.ts` dan jalankan `npm test`.
3. **Phase 3: Form Produk Modular & Storage Uploader**
   * Buat subkomponen di `src/components/admin/form/`:
     - `BasicInfoFields.tsx`
     - `FragrancePyramidFields.tsx`
     - `VariantManagerTable.tsx`
     - `ImageUploader.tsx`
     - `ProductFormCoordinator.tsx`
   * Implementasikan `saveProductAction` dan `deleteProductAction` di `src/actions/catalog.ts`.
   * Buat route `/admin/products/new` dan `/admin/products/[id]/edit`.
4. **Phase 4: Final Verification & Commit**
   * Jalankan `npm run drift:check && npm test && npm run build:check`.
   * Pastikan pass 100% dan commit.

---

## 6. Acceptance Criteria Checklist

- [ ] Halaman `/admin/setup` memungkinkan pembuatan admin pertama kali dan terkunci jika admin sudah ada.
- [ ] Login `/admin/login` berhasil memvalidasi kredensial dan mengeset cookie sesi.
- [ ] Middleware mengalihkan user tak terautentikasi dari `/admin/*` ke `/admin/login`.
- [ ] Tabel katalog menampilkan daftar produk dan sakelar status stok varian berfungsi instan.
- [ ] Form produk baru berhasil mengunggah foto ke Supabase Storage dan menyimpan seluruh relasi secara atomik.
- [ ] Seluruh file kode berada di bawah 250 baris kode (`npm run drift:check` lolos).
- [ ] Seluruh unit tests lolos tanpa error (`npm test` 0 failures).
- [ ] Build Turbopack Next.js sukses tanpa error TypeScript (`npm run build:check`).


