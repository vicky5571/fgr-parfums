# Spec-0001: Public Catalog & WhatsApp Order Generator

- **Status:** Approved
- **Date:** 2026-11-16
- **Refs:** ADR-0001

---

## 1. Executive Summary

Spesifikasi ini mendefinisikan arsitektur antarmuka publik, data contracts, dan logika pemesanan untuk **FGR Parfums**. Fitur ini mencakup katalog etalase visual berkualitas tinggi, filter kategori dan piramida aroma (*notes*), halaman detail produk dengan pemilihan varian interaktif, serta generator pesan order WhatsApp yang terstruktur dan aman.

---

## 2. End-to-End User Experience & Flow

### 2.1 Katalog & Beranda (`/`)
1. **Hero Section:** Branding premium FGR Parfums dengan *Call to Action* (CTA) langsung menuju koleksi parfum.
2. **Filter Bar:**
   * Filter Kategori: `ALL`, `UNISEX`, `MEN`, `WOMEN`.
   * Filter Fragrance Notes: Pilihan aroma populer (misal: *Bergamot*, *Vanilla*, *Rose*, *Musk*) yang memfilter produk berdasarkan relasi `product_notes`.
3. **Product Grid:**
   * Menampilkan card produk berisi: foto utama (`is_primary`), nama parfum, tagline singkat, kategori, rentang harga (*"Mulai dari Rp X"*), badge ketersediaan (misal: *Ready Stock* atau *Pre-Order*).

### 2.2 Halaman Detail Produk (`/products/[slug]`)
1. **Galeri Visual:** Menampilkan foto utama botol dan kemasan dengan thumbnail selector.
2. **Piramida Aroma (Fragrance Pyramid):** Komponen visual 3 tingkatan:
   * *Top Notes:* Aroma awal yang tercium (5-15 menit pertama).
   * *Middle / Heart Notes:* Karakter utama parfum (2-4 jam).
   * *Base Notes:* Aroma dasar yang tahan lama (4-8+ jam).
3. **Karakteristik Wewangian:** Indikator *Longevity* (ketahanan) dan *Sillage* (jejak aroma).
4. **Selector Varian Ukuran:**
   * Pilihan tombol varian (misal: `30ml`, `50ml`).
   * Mengubah harga secara instan sesuai varian terpilih.
   * Mengubah status ketersediaan secara instan.
5. **Tombol WhatsApp Order:**
   * Jika varian `IN_STOCK`: Tombol aktif berwarna hijau/aksen elegan *"Pesan Sekarang via WhatsApp"*.
   * Jika varian `PRE_ORDER`: Tombol aktif *"Pre-Order via WhatsApp (Estimasi 3-7 Hari)"*.
   * Jika varian `OUT_OF_STOCK`: Tombol disabled dengan tulisan *"Varian Ini Sedang Habis"*.

---

## 3. Data Contracts & Pure Logic Signatures

### 3.1 SSOT Entities (from `src/types/index.ts`)
Mengacu pada `src/types/index.ts` yang telah disinkronkan dengan ADR-0001:
- `Product`: ID, slug, name, tagline, description, category, longevity, sillage, isFeatured, isActive, variants, images, notes.
- `ProductVariant`: ID, productId, name, sizeMl, price, status (`IN_STOCK` | `OUT_OF_STOCK` | `PRE_ORDER`), sku, displayOrder.
- `FragrancePyramid`: `{ top: string[]; middle: string[]; base: string[] }`.
- `ProductImage`: ID, productId, imageUrl, altText, displayOrder, isPrimary.
- `WhatsAppOrderPayload`: productName, variantName, qty, unitPrice, totalPrice, isPreOrder, customerName, shippingAddress, notes.
- `WhatsAppConfig`: phoneNumber, storeName.

### 3.2 Pure Business Logic Functions (`src/lib/whatsapp.ts`)

```typescript
/**
 * Menghasilkan link WhatsApp terstruktur yang aman dari URL Encoding issue.
 */
export function generateWhatsAppOrderUrl(
  payload: WhatsAppOrderPayload,
  config: WhatsAppConfig
): string;

/**
 * Menghasilkan teks template order WhatsApp yang rapi dan terstandarisasi.
 */
export function generateWhatsAppOrderText(payload: WhatsAppOrderPayload, storeName?: string): string;
```

#### Template Teks WhatsApp Standar:
```text
Halo FGR Parfums, saya ingin memesan wewangian berikut:

*Detail Pesanan:*
• Produk: [Nama Parfum]
• Varian: [Varian Ukuran, misal 50ml]
• Jumlah: 1 botol
• Harga: Rp [Harga Terformat]
[Catatan: Status Pesanan: PRE-ORDER (jika isPreOrder)]

*Data Pembeli:*
• Nama:
• No. HP:
• Alamat Pengiriman:
• Catatan Tambahan (opsional):

Mohon info total ongkir dan instruksi pembayarannya. Terima kasih!
```

### 3.3 Helper Functions (`src/lib/formatters.ts`)

```typescript
/**
 * Format mata uang Rupiah Indonesia (contoh: 189000 -> "Rp 189.000")
 */
export function formatRupiah(amount: number): string;

/**
 * Menentukan harga termurah dari daftar varian untuk ditampilkan di katalog ("Mulai dari...")
 */
export function getStartingPrice(variants?: ProductVariant[]): number;

/**
 * Menentukan status ketersediaan agregat produk (misal: jika minimal 1 varian in stock -> IN_STOCK)
 */
export function getOverallProductStatus(variants?: ProductVariant[]): AvailabilityStatus;
```

---

## 4. Component Decomposition (<250 LOC Invariant)

Untuk mencegah timbulnya *God Components* dan mematuhi aturan < 250 LOC per file, arsitektur UI dibagi menjadi subkomponen atomik:

### 4.1 Halaman Beranda (`src/app/page.tsx`)
- `HeroSection.tsx`: Banner branding dan tagline FGR Parfums.
- `CategoryFilter.tsx`: Tab navigasi kategori (Unisex, Men, Women, All).
- `FragranceNoteFilter.tsx`: Selector filter piramida aroma.
- `ProductCard.tsx`: Card item parfum individual (foto, harga terendah, badge).

### 4.2 Halaman Detail (`src/app/products/[slug]/page.tsx`)
- `ProductGallery.tsx`: Thumbnail dan preview foto botol/kemasan.
- `FragrancePyramidVisual.tsx`: Visualisasi piramida Top, Middle, dan Base Notes.
- `VariantSelector.tsx`: Selector ukuran botol (30ml, 50ml) dengan harga reaktif.
- `WhatsAppOrderButton.tsx`: Tombol aksi langsung yang membuka WhatsApp dengan payload terformat.

---

## 5. Edge Cases & Resilience

1. **Nomor WhatsApp Tidak Terisi / Malformed:**
   * Jika konfigurasi nomor WhatsApp salah atau kosong, sistem fallback ke nomor default cadangan dan mencatat peringatan di server log.
2. **Karakter Khusus pada Nama Produk / Alamat:**
   * Semua string yang masuk ke link WhatsApp di-encode menggunakan `encodeURIComponent` agar tidak merusak format URL query di perangkat Android, iOS, maupun Web WhatsApp.
3. **Produk Tanpa Varian / Varian Kosong:**
   * Jika produk tidak memiliki varian aktif, tombol otomatis dinonaktifkan dengan status *"Belum Tersedia"*.
4. **Varian Campuran (Ada yang In Stock, Ada yang Out of Stock):**
   * Di card katalog beranda, selama masih ada 1 varian `IN_STOCK`, badge tetap menampilkan *"Tersedia"*.
   * Di detail produk, tombol WhatsApp langsung menyesuaikan dengan status varian yang sedang aktif dipilih.

---

## 6. Acceptance Criteria

- [ ] **AC-1 (Katalog Rendering):** Halaman `/` berhasil merender daftar parfum dengan foto, nama, kategori, dan harga awal yang benar.
- [ ] **AC-2 (Filter Kategori & Notes):** Mengklik kategori atau note tertentu berhasil menyaring daftar produk secara responsif tanpa reload halaman penuh.
- [ ] **AC-3 (Detail Produk):** Halaman `/products/[slug]` berhasil menampilkan piramida aroma lengkap dan detail spesifikasi parfum.
- [ ] **AC-4 (Pemilihan Varian):** Mengubah pilihan varian (misal: 30ml -> 50ml) langsung memperbarui harga dan status ketersediaan di layar secara real-time.
- [ ] **AC-5 (WhatsApp Integration):** Tombol order menghasilkan link `https://wa.me/...` valid dengan teks pesan rapi berisi nama produk, varian, dan harga yang dipilih.
- [ ] **AC-6 (Pre-Order Handling):** Varian dengan status `PRE_ORDER` menghasilkan teks pesan bertanda `[PRE-ORDER]` di WhatsApp.
- [ ] **AC-7 (Out of Stock Handling):** Varian dengan status `OUT_OF_STOCK` menonaktifkan tombol pemesanan.
- [ ] **AC-8 (LOC Constraint):** Semua file kode baru berada di bawah 250 baris kode (`npm run drift:check` lolos).
- [ ] **AC-9 (Unit Tests):** Semua pure function WhatsApp generator dan formatters memiliki unit test dengan 0 kegagalan (`npm test` lolos).

---

## 7. Explicit Non-Goals (Out of Scope)

- Halaman Admin Dashboard dan proteksi login (dikerjakan di Spec-0002).
- Form tambah/edit/hapus produk dari antarmuka web (dikerjakan di Spec-0002).
- Gateway pembayaran online otomatis (Midtrans/Xendit) — pemesanan sepenuhnya via WhatsApp.



