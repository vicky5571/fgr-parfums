# Architecture & System Invariants — FRG Parfume

## 1. High-Level Architecture & Tech Stack

```
+--------------------------------------------------------------+
|                        Next.js (App Router)                  |
|  - Public Catalog & Showcase (SSR/SSG, SEO & Image Opt)       |
|  - WhatsApp Message Generator (Client / Dynamic Action)      |
|  - Admin Dashboard (/admin/*) (Protected SSR & Client UI)    |
+--------------------------------------------------------------+
                               |
                               v
+--------------------------------------------------------------+
|                           Supabase                           |
|  - PostgreSQL: Catalog, Variants, Fragrance Notes, Settings  |
|  - Supabase Auth: Role-based admin access                    |
|  - Supabase Storage: Product images CDN                      |
+--------------------------------------------------------------+
```

- **Frontend Framework:** Next.js (App Router) with TypeScript.
- **Styling:** Tailwind CSS + shadcn/ui.
- **Backend & Database:** Supabase (PostgreSQL, Supabase Auth, Supabase Storage).
- **Package Manager:** npm.

---

## 2. Core Invariants (Non-Negotiable)

### 2.1 Single Source of Truth (SSOT) for Types
- Semua entity domain (Product, ProductVariant, FragranceNotes, ProductStatus, AdminUser, dll.) **WAJIB** didefinisikan secara sentral di `src/types/index.ts` atau re-exported dari `src/types/`.
- Dilarang membuat inline interface entity duplikat di file komponen, API route, atau hook.

### 2.2 File Size & Complexity Constraint (< 250 LOC)
- Tidak boleh ada file koordinator, page, atau komponen yang melebihi **250 baris kode (LOC)**.
- Gunakan *Strangler Pattern* atau modular subcomponents/hooks jika file mulai mendekati batas ini.

### 2.3 Stock & Availability Discipline
- Stock model menggunakan status enum:
  ```typescript
  export type AvailabilityStatus = 'IN_STOCK' | 'OUT_OF_STOCK' | 'PRE_ORDER';
  ```
- Tidak ada kuantitas integer stok yang dikurangi otomatis oleh aksi klik WhatsApp.

### 2.4 WhatsApp Order Formatting Invariant
- Link WhatsApp harus menggunakan generator fungsi murni (*pure function*) yang aman dari URL-encoding issue.
- Format pesan WhatsApp harus seragam dan memuat:
  1. Header pesanan FRG Parfume.
  2. Nama produk & varian terpilih.
  3. Jumlah (qty) & harga satuan / total.
  4. Template pengisian data customer (Nama & Alamat Pengiriman).

### 2.5 Security & Data Access
- Supabase Row Level Security (RLS) **wajib aktif** di semua tabel.
  - Public Read: Katalog produk, varian, dan catatan aroma (hanya untuk item yang berstatus publik/aktif).
  - Admin Read/Write: Dilindungi kebijakan RLS berbasis Supabase Auth role admin.
- Kredensial service-role tidak boleh pernah bocor ke client-side (`NEXT_PUBLIC_`).

### 2.6 Zero-Emoji Aesthetic Constraint
- Sesuai identitas brand Haute Perfumery & Atelier, **dilarang menggunakan emoji** dalam kode aplikasi, komponen UI, notifikasi toast, maupun template pesan WhatsApp.
- Representasi visual wajib menggunakan icon SVG minimalis atau tipografi/simbol editorial.
