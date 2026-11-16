# Business Context — FRG Parfume

## 1. Overview & Vision
FRG Parfume adalah brand parfum lokal (B2C) yang berfokus pada produk wewangian berkualitas dengan estetika elegan. Platform web ini berfungsi sebagai **Digital Showcase & High-Converting Catalog** untuk memfasilitasi penemuan produk, edukasi fragrance notes kepada calon pembeli, serta mengalirkan order secara terstruktur ke WhatsApp Customer Service (CS).

---

## 2. Target Users & Stakeholders
1. **End-Customer (B2C Buyers):**
   - Menjelajahi katalog parfum berdasarkan kategori (Men, Women, Unisex) atau aroma.
   - Mempelajari piramida aroma (*Top Notes, Middle/Heart Notes, Base Notes*) serta karakteristik parfum (Longevity, Sillage, Occasion).
   - Memilih varian ukuran (misal: 30ml, 50ml, Discovery Set).
   - Mengirim pesanan langsung ke WhatsApp CS dengan format pre-filled yang terstruktur rapi.
2. **Operations & Customer Service (CS):**
   - Menerima format pesan pesanan di WhatsApp.
   - Mengonfirmasi ketersediaan fisik stok di toko/gudang.
   - Menghitung ongkos kirim dan memproses pembayaran manual (Transfer Bank / QRIS).
   - Mengirimkan nomor resi pengiriman.
3. **Store Admin / Brand Owner:**
   - Mengelola katalog produk (CRUD parfum, deskripsi, piramida notes, foto, varian ukuran, dan harga).
   - Mengontrol status ketersediaan produk/varian secara instan (`IN_STOCK`, `OUT_OF_STOCK`, `PRE_ORDER`).
   - Mengatur nomor WhatsApp tujuan dan format pesan template.

---

## 3. Core Business & Operational Realities

### Why WhatsApp Checkout?
- Transaksi parfum lokal di Indonesia sangat mengandalkan interaksi personal (konsultasi aroma, rekomendasi varian, dan pemilihan kurir).
- Checkout melalui WhatsApp menekan friksi registrasi akun dan kerumitan payment gateway di tahap awal.

### Inventory & Stock Philosophy (Pragmatic / YAGNI)
- **Tidak ada counter angka stok otomatis di website** (misal: tidak ada pelacakan "tersisa 12 botol").
- Alasan: Website tidak terintegrasi langsung dengan payment gateway maupun stok gudang offline. Auto-decrement saat klik tombol WA akan menyebabkan *phantom stockout*, sedangkan decrement manual angka oleh CS rentan *human error / data drift*.
- **Solusi Operasional:**
  - Status ketersediaan per produk/varian: `IN_STOCK`, `OUT_OF_STOCK`, `PRE_ORDER`.
  - Admin/CS dapat mengubah status produk/varian kapan saja melalui tombol toggle di dashboard admin.
  - Jika `OUT_OF_STOCK`, tombol pemesanan dinonaktifkan atau memberikan label status yang jelas agar customer tidak menanyakan barang yang kosong.
  - Jika `PRE_ORDER`, tombol pemesanan mengindikasikan waktu tunggu/estimasi pengiriman.

---

## 4. Product Catalog Structure
Setiap produk parfum memiliki data esensial:
- **Identitas:** Nama parfum, slug, tagline, deskripsi naratif.
- **Kategori & Karakter:** Gender target (Unisex, Men, Women), Occasion (Daily, Evening, Formal), Longevity & Sillage rating.
- **Fragrance Pyramid (Notes):**
  - *Top Notes:* Aroma pembuka (misal: Bergamot, Lemon, Pink Pepper).
  - *Middle / Heart Notes:* Aroma inti (misal: Jasmine, Cedarwood, Rose).
  - *Base Notes:* Aroma dasar yang bertahan lama (misal: Amber, Vanilla, Musk).
- **Varian & Harga:** Satu produk dapat memiliki beberapa varian (misal: 30ml, 50ml) dengan harga dan status ketersediaan masing-masing.
- **Media:** Galeri foto produk berkualitas tinggi.
