# Spec-0002: Admin Authentication, First-Run Setup & Catalog Management Dashboard

- **Status:** Approved
- **Date:** 2026-11-16
- **Refs:** ADR-0001, Spec-0001

---

## 1. Executive Summary

Spesifikasi ini mendefinisikan sistem antarmuka backoffice, alur autentikasi admin in-app, proteksi sesi middleware, manajemen katalog terintegrasi, dan sinkronisasi live database Supabase untuk **FRG Parfume**. Fitur mencakup:
1. **First-Run Setup Wizard (`/admin/setup`):** Pendaftaran akun admin perdana langsung melalui aplikasi web tanpa perlu membuka Supabase Dashboard.
2. **Autentikasi & Proteksi Sesi (`/admin/login` & Middleware):** Login email & password aman berbasis Supabase Auth SSR.
3. **Katalog Backoffice & Quick Stock Toggle (`/admin`):** Tabel produk dengan sakelar 1-klik untuk memperbarui status stok varian (`IN_STOCK`, `OUT_OF_STOCK`, `PRE_ORDER`) secara instan.
4. **Form Produk Lengkap (`/admin/products/new` & `[id]/edit`):** Input data aroma, tag piramida notes, builder varian ukuran/harga, dan upload foto langsung ke Supabase Storage.

---

## 2. End-to-End User Experience & Flow

### 2.1 First-Run Setup Wizard (`/admin/setup`)
1. **Pemeriksaan Awal (Guard Condition):**
   * Server memeriksa apakah tabel `admin_users` atau akun admin sudah terdaftar.
   * **Jika belum ada admin:** Menampilkan form setup perdana (Email Admin, Password, Nama Store, dan Nomor WhatsApp CS).
   * **Jika admin sudah ada:** Halaman `/admin/setup` **terkunci permanen** (HTTP 403 / Redirect ke `/admin/login`) guna mencegah pengambilalihan akun.
2. **Eksekusi:**
   * Membuat akun via Supabase Auth Admin API (`signUp` / `admin.createUser`).
   * Menginisialisasi pengaturan toko.
   * Auto-login atau redirect ke `/admin/login` dengan pesan sukses.

### 2.2 Login & Proteksi Sesi (`/admin/login` & Middleware)
1. **Akses Tidak Terautentikasi:** Mengakses `/admin` tanpa cookie sesi valid otomatis di-redirect ke `/admin/login`.
2. **Form Login:** Input email dan password dengan visual feedback status loading dan pesan error yang informatif.
3. **Logout:** Tombol keluar yang membersihkan session cookie dan mengarahkan kembali ke `/admin/login`.

### 2.3 Catalog Management & Instant Stock Toggle (`/admin`)
1. **Tabel Katalog Ringkas:** Menampilkan daftar parfum aktif dan non-aktif, foto thumbnail, kategori, dan daftar varian.
2. **Quick Stock Switcher:**
   * Di baris setiap varian, terdapat selector status stok (`Ready`, `Pre-Order`, `Habis`).
   * Mengubah status memicu Server Action mutasi database dalam <500ms dengan visual toast notifikasi tanpa perlu me-reload halaman penuh.
3. **Toggle Aktif/Arsip:** Switcher untuk menyembunyikan parfum dari etalase publik (`is_active = false`).

### 2.4 Form Produk Baru & Edit (`/admin/products/new` & `[id]/edit`)
1. **Informasi Dasar:** Nama, slug otomatis, tagline, deskripsi, kategori (*Unisex, Men, Women*), longevity, dan sillage.
2. **Piramida Aroma (Fragrance Pyramid Input):**
   * Tag input dinamis untuk *Top Notes, Middle Notes, Base Notes*.
   * Menyediakan rekomendasi/autocomplete dari tabel master `fragrance_notes`.
3. **Varian Ukuran & Harga:**
   * Tabel penambahan baris dinamis (Nama varian misal: `30ml`, Ukuran ML, Harga IDR, Status Ketersediaan, SKU).
4. **Upload Foto Produk:**
   * Komponen upload drag-and-drop dengan validasi ukuran file (maks 5MB) dan tipe (*JPEG, PNG, WebP*).
   * Upload langsung ke bucket Supabase Storage `product-images`.
   * Penandaan gambar utama (`is_primary`).

---

## 3. Data Contracts & Server Action Signatures

### 3.1 Auth & Setup Actions (`src/actions/auth.ts`)

```typescript
export interface SetupAdminInput {
  email: string;
  password: string;
  storeName?: string;
  whatsappPhone?: string;
}

/**
 * Memeriksa apakah sistem sudah memiliki setidaknya 1 admin.
 */
export async function checkAdminSetupStatus(): Promise<{ isSetupComplete: boolean }>;

/**
 * Pendaftaran admin perdana (hanya diizinkan jika belum ada akun admin).
 */
export async function setupFirstAdminAction(
  formData: FormData
): Promise<{ success: boolean; error?: string }>;

/**
 * Autentikasi login admin via email & password.
 */
export async function loginAdminAction(
  formData: FormData
): Promise<{ success: boolean; error?: string }>;

/**
 * Sign out dan membersihkan session cookie.
 */
export async function logoutAdminAction(): Promise<void>;
```

### 3.2 Catalog Mutation Actions (`src/actions/catalog.ts`)

```typescript
import { AvailabilityStatus, GenderCategory, NoteType } from '../types/index.ts';

export interface AdminProductInput {
  id?: string; // opsional, diisi saat edit
  name: string;
  slug?: string;
  tagline?: string;
  description: string;
  category: GenderCategory;
  longevity?: string;
  sillage?: string;
  isFeatured: boolean;
  isActive: boolean;
  notes: {
    top: string[];
    middle: string[];
    base: string[];
  };
  variants: Array<{
    id?: string;
    name: string;
    sizeMl?: number;
    price: number;
    status: AvailabilityStatus;
    sku?: string;
    displayOrder: number;
  }>;
  images: Array<{
    id?: string;
    imageUrl: string;
    altText?: string;
    displayOrder: number;
    isPrimary: boolean;
  }>;
}

/**
 * Memperbarui status ketersediaan varian produk secara instan (<500ms).
 */
export async function updateVariantStatusAction(
  variantId: string,
  status: AvailabilityStatus
): Promise<{ success: boolean; error?: string }>;

/**
 * Toggle status aktif/publik suatu parfum di katalog.
 */
export async function toggleProductActiveAction(
  productId: string,
  isActive: boolean
): Promise<{ success: boolean; error?: string }>;

/**
 * Menyimpan / memperbarui produk, varian, dan relasi notes secara atomik.
 */
export async function saveProductAction(
  input: AdminProductInput
): Promise<{ success: boolean; productId?: string; error?: string }>;

/**
 * Menghapus produk beserta seluruh relasi varian dan fotonya (cascade).
 */
export async function deleteProductAction(
  productId: string
): Promise<{ success: boolean; error?: string }>;
```

---

## 4. Component Decomposition (<250 LOC Invariant)

Semua file coordinator dan subkomponen dipecah secara ketat agar tidak melebihi 250 baris kode:

### 4.1 Modul Admin Layout & Dashboard (`/admin`)
- `src/app/admin/layout.tsx`: Layout dashboard berbalut sidebar/header navigasi admin (<120 LOC).
- `src/app/admin/page.tsx`: Coordinator halaman katalog backoffice (<150 LOC).
- `src/components/admin/CatalogTable.tsx`: Tabel daftar produk (<200 LOC).
- `src/components/admin/QuickStockToggle.tsx`: Komponen tombol status reaktif (<100 LOC).

### 4.2 Modul Form Produk (`/admin/products/[action]`)
- `src/components/admin/form/ProductFormCoordinator.tsx`: Form coordinator pengatur state dan submit (<220 LOC).
- `src/components/admin/form/BasicInfoFields.tsx`: Input nama, slug, tagline, deskripsi, kategori (<120 LOC).
- `src/components/admin/form/FragrancePyramidFields.tsx`: Tag input Top, Middle, Base notes (<150 LOC).
- `src/components/admin/form/VariantManagerTable.tsx`: Tabel penambahan/pengurangan baris varian (<180 LOC).
- `src/components/admin/form/ImageUploader.tsx`: Upload drag-and-drop ke Supabase Storage (<180 LOC).

### 4.3 Modul Auth & Setup
- `src/app/admin/login/page.tsx`: Halaman login admin (<120 LOC).
- `src/app/admin/setup/page.tsx`: Halaman first-run setup wizard (<150 LOC).
- `src/middleware.ts`: Next.js middleware session protection (<80 LOC).

---

## 5. Security & Edge Cases Resilience

1. **Pencegahan Eksploitasi First-Run Setup:**
   * Pemeriksaan keberadaan admin dilakukan secara langsung di sisi server via Service Role Client (`auth.admin.listUsers` atau tabel relasi admin).
   * Segera setelah admin terdaftar, rute `/admin/setup` memblokir seluruh request baru dengan HTTP 403.
2. **Validasi File Upload Foto:**
   * Di sisi client: Validasi ukuran file (maksimal 5MB) dan MIME type (`image/jpeg`, `image/png`, `image/webp`).
   * Di sisi Supabase Storage: Dilindungi policy RLS storage yang mewajibkan autentikasi admin.
3. **Penyusutan Pivot Notes Tanpa Menghapus Master Notes:**
   * Saat admin menghapus note dari form produk, sistem hanya menghapus relasi di tabel `product_notes`. Master note di `fragrance_notes` tetap utuh agar tidak merusak produk lain.
4. **Token Refresh Otomatis:**
   * Middleware Next.js secara otomatis merefresh access token Supabase yang kedaluwarsa menggunakan refresh token di cookie HTTP-only.

---

## 6. Acceptance Criteria

- [ ] **AC-1 (First-Run Setup):** Halaman `/admin/setup` mengizinkan pembuatan admin perdana jika sistem belum memiliki admin. Setelah admin pertama dibuat, halaman setup terkunci permanen.
- [ ] **AC-2 (Admin Login & Logout):** Kredensial email/password yang valid berhasil login dan mengeset session cookie. Tombol logout membersihkan sesi.
- [ ] **AC-3 (Middleware Session Guard):** Mengakses `/admin` tanpa login otomatis dialihkan ke `/admin/login`.
- [ ] **AC-4 (Catalog Backoffice View):** Menampilkan daftar produk lengkap dengan status aktif, foto thumbnail, dan daftar varian.
- [ ] **AC-5 (Instant Stock Toggle):** Mengubah status stok varian dari tabel langsung memperbarui database secara instan (<500ms).
- [ ] **AC-6 (Product Form CRUD):** Menambah atau mengedit produk berhasil menyimpan data produk, varian ukuran/harga, dan piramida aroma secara atomik.
- [ ] **AC-7 (Image Upload ke Supabase):** Mengunggah foto produk berhasil menyimpannya di bucket `product-images` dan mengaitkan URL-nya ke produk.
- [ ] **AC-8 (LOC Constraint):** Semua file kode di bawah 250 LOC (`npm run drift:check` lolos).
- [ ] **AC-9 (Unit Tests):** Semua pure logic, mapper, dan helper tervalidasi dengan unit test (`npm test` lolos).

---

## 7. Explicit Non-Goals (Out of Scope)

- Registrasi akun publik untuk customer umum (pemesanan tetap via WhatsApp direct).
- Multi-role permissions bertingkat (Finance, Warehouse, Cashier).
- Integrasi pembayaran otomatis online (Midtrans/Xendit).



