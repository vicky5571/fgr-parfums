# ADR 0020: Catalog Instant Multi-Field Search & Filter Architecture

- **Status:** Accepted
- **Date:** 2026-11-22
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0003, ADR-0005, ADR-0007

---

## 1. Context & Business Problem

The fragrance catalog page (`/catalog`) displays FGR Parfums's artisan collections. Calon pembeli B2C menjelajahi katalog untuk menemukan parfum berdasarkan nama, karakter aroma, maupun piramida notes tertentu (misal: "cendana", "vanilla", "citrus", "evening").

Saat ini, navigasi produk di `CatalogViewer.tsx` hanya memiliki filter statis:
1. `CategoryFilter`: Filter gender (`ALL`, `UNISEX`, `MEN`, `WOMEN`).
2. `FragranceNoteFilter`: Pill horizontal berdasarkan satu aroma tunggal yang dipilih.

Ketiadaan input pencarian teks (*search bar*) menimbulkan friction operasional:
1. **Pencarian Spesifik Terhambat**: Pengunjung yang sudah mengetahui nama parfum tertentu (misal: "Noir Mystique" atau "Sello Cendana") harus men-scroll manual mencari kartu produk.
2. **Pencarian Lintas Olfaktori**: Pengunjung tidak dapat mencari kata kunci bebas di deskripsi, tagline, maupun aroma piramida (top, middle, base) sekaligus.
3. **Penyimpanan URL & Berbagi Link**: Filter saat ini disimpan dalam local component state tanpa sinkronisasi URL parameter (`?q=...`), sehingga tautan hasil pencarian tidak dapat di-bookmark atau dibagikan ke customer service via WhatsApp.

---

## 2. Options Considered

### Option 1 (Selected): Client-Side Multi-Field Search with Debounced URL Sync
Implementasi search bar atomik `CatalogSearchBar.tsx` yang terintegrasi di `CatalogViewer.tsx`.
- **Mekanisme**:
  - Filter instan 60fps di memori client pada array `initialProducts` (mencakup pencarian substring case-insensitive pada `name`, `tagline`, `description`, serta array `notes.top`, `notes.middle`, `notes.base`).
  - Menggunakan hybrid state: local typing state untuk zero input lag, dipadukan dengan debounced (300ms) URL search param sync (`?q=...`) via `useRouter` / `useSearchParams`.
- **Trade-offs**:
  - *Pros*: Respon pengetikan instan tanpa roundtrip network, URL bookmarkable/shareable via WhatsApp, 100% mempertahankan static prerendering katalog.
  - *Cons*: Pencarian terbatas pada data katalog yang telah di-fetch ke client (sempurna untuk ukuran katalog parfum saat ini).

### Option 2: Server-Side Query Execution via Database Full-Text Search
Mengirim setiap kata kunci pencarian ke Supabase PostgreSQL query menggunakan `websearch_to_tsquery` atau `ilike`.
- **Trade-offs**:
  - *Pros*: Mampu menangani ribuan SKU.
  - *Cons*: Menghancurkan performa statis SSG halaman `/catalog`, menimbulkan latency network 200-500ms setiap kali mengetik, dan menambah konsumsi quota Supabase API secara drastis untuk fitur pencarian dasar.

### Option 3: External Search Indexing Engine (Algolia / Meilisearch)
Mengintegrasikan layanan pencarian pihak ketiga berbasis cloud.
- **Trade-offs**:
  - *Pros*: Mendukung typo-tolerance tingkat lanjut dan analytics kata kunci.
  - *Cons*: Extreme over-engineering untuk katalog parfum artisan (< 100 SKU), biaya langganan SaaS tambahan, dan ketergantungan API pihak ketiga.

---

## 3. Deep Trade-Off Matrix

| Kriteria Evaluasi | Option 1: Client Multi-Field + URL Sync [WINNER] | Option 2: Server DB Query | Option 3: External Search SaaS |
| :--- | :--- | :--- | :--- |
| **Typing Latency & Responsiveness** | **0ms (Instant 60fps in-memory)** | 200–500ms network roundtrip | 50–150ms API network roundtrip |
| **Dampak Caching SSG / Edge** | **100% Statis (0 beban server)** | Terdegradasi ke Dynamic SSR | Statis dengan API external |
| **Sharable Link via WhatsApp** | **Ya (`?q=...` tersinkronisasi)** | Ya | Ya |
| **Kompleksitas & Biaya Operasional** | **Zero additional cost / dependency** | Beban database bertambah | Biaya langganan SaaS bulanan |
| **LOC & Invariant Compliance** | **Header & Viewer tetap < 220 LOC** | Memerlukan API Route tambahan | Memerlukan client SDK & webhook sync |

---

## 4. Decision: Option 1 — Client-Side Multi-Field Search with Debounced URL Sync

Kami mengadopsi Option 1. Search bar dibangun sebagai komponen atomik `src/components/catalog/CatalogSearchBar.tsx` dan dikonsumsi oleh `CatalogViewer.tsx`.

### 4.1 Structural & Technical Contracts

1. **Subkomponen Atomik (`src/components/catalog/CatalogSearchBar.tsx`)**:
   - Membatasi kompleksitas `CatalogViewer.tsx` agar tetap di bawah 150 LOC (< 250 LOC invariant).
   - Props: `value: string`, `onChange: (query: string) => void`, `onClear: () => void`.
   - Visual: Input bergaya dark atelier dengan icon search SVG minimalis, clear button (`✕`), dan focus ring amber halus.
   - Zero Emoji Invariant: Dilarang menggunakan emoji kaca pembesar (`🔍`). Wajib menggunakan icon SVG editorial clean.

2. **Multi-Field Matching Algorithm**:
   Pencarian mencocokkan query normalisasi (`query.trim().toLowerCase()`) terhadap:
   - `product.name.toLowerCase()`
   - `product.tagline?.toLowerCase()`
   - `product.description.toLowerCase()`
   - Seluruh aroma piramida: `[...notes.top, ...notes.middle, ...notes.base].some(n => n.toLowerCase().includes(q))`

3. **Komposabilitas Filter (AND Logic)**:
   Hasil pencarian berinteraksi secara komposit dengan filter yang sudah ada:
   `Matches Search Query AND Matches Category AND Matches Fragrance Note`.

4. **Empty State Interactivity**:
   Jika hasil filter menghasilkan 0 produk, tombol reset mereset `query`, `selectedCategory`, dan `selectedNote` kembali ke status awal.

---

## 5. Failure & Edge-Case Behavior

| Kasus Tepi / Skenario | Penanganan Sistem |
| :--- | :--- |
| Pengguna memasukkan karakter regex/simbol | Sanitasi string dengan perlakuan plain string substring (`includes()`); tidak menggunakan `RegExp` dinamis untuk mencegah ReDoS. |
| URL diakses dengan query param `?q=cendana` | Komponen membaca `useSearchParams` saat mount dan menginisialisasi query pencarian otomatis. |
| Pengguna menekan tombol back browser | `useSearchParams` tersinkronisasi kembali dengan riwayat navigasi tanpa reload. |

---

## 6. Consequences

### Positif
- Pengalaman pencarian secepat kilat (*instant 60fps*) bagi pembeli parfum.
- URL hasil pencarian dapat disalin dan dibagikan langsung ke customer service via WhatsApp.
- Menjaga seluruh halaman etalase tetap 100% statis (SSG) tanpa beban database.

### Trade-Off yang Diterima
- Typo tolerance otomatis (misal: "cendana" vs "tsendana") tidak didukung pada pencarian substring sederhana; pembeli perlu mengetik potongan kata yang akurat.


