import type { AppLanguage, JournalCategory } from '../../types/index.ts';

export const JOURNAL_MONTHS: Record<AppLanguage, readonly string[]> = {
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
  id: [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ],
};

export function formatReadingTime(raw: string, lang: AppLanguage): string {
  const trimmed = raw.trim();
  if (lang === 'en') {
    return trimmed.replace(/\b(min|menit)\s+baca\b/gi, 'min read');
  }
  return trimmed.replace(/\bmin\s+read\b/gi, 'min baca');
}

export interface JournalCartMessages {
  journal: {
    eyebrow: string;
    title: string;
    subtitle: string;
    readEssay: string;
    moreArchive: string;
    essayCount: (count: number) => string;
    breadcrumbHome: string;
    breadcrumbJournal: string;
    byAuthor: (author: string) => string;
    publishedAt: (date: string) => string;
    relatedPerfumes: string;
    exploreCta: string;
    backToAll: string;
    editArticleAria: (title: string) => string;
    categories: Record<JournalCategory, string>;
  };
  cart: {
    loading: string;
    eyebrow: string;
    title: string;
    addMoreCta: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    preOrderBadge: string;
    perBottle: string;
    decreaseQtyAria: string;
    increaseQtyAria: string;
    removeAria: (name: string) => string;
    removeTitle: string;
    summaryTitle: string;
    bottleCountLabel: string;
    bottleCountValue: (count: number) => string;
    shippingLabel: string;
    shippingValue: string;
    subtotalLabel: string;
    orderAllWhatsapp: string;
    clearCart: string;
    footerNote: string;
  };
}

export const JOURNAL_CART_DICTIONARY: Record<AppLanguage, JournalCartMessages> = {
  en: {
    journal: {
      eyebrow: 'Archives & Olfactory Narratives',
      title: 'Olfactory Journal',
      subtitle: 'Formulation field notes, journeys into Indonesian raw ingredients, and guides to wearing fine perfumery.',
      readEssay: 'Read article',
      moreArchive: 'More Articles',
      essayCount: (count: number) => `${count} article${count === 1 ? '' : 's'}`,
      breadcrumbHome: 'Home',
      breadcrumbJournal: 'Journal',
      byAuthor: (author: string) => `By ${author}`,
      publishedAt: (date: string) => `Published ${date}`,
      relatedPerfumes: 'Fragrances Featured in This Article',
      exploreCta: 'Explore',
      backToAll: 'Back to All Articles',
      editArticleAria: (title: string) => `Edit ${title} in backoffice`,
      categories: {
        OLFACTIVE_GUIDE: 'OLFACTIVE GUIDE',
        RITUAL: 'RITUAL',
        CRAFT: 'CRAFT',
        PROVENANCE: 'PROVENANCE',
      },
    },
    cart: {
      loading: 'Loading Shopping Bag...',
      eyebrow: 'Order Summary',
      title: 'Shopping Bag',
      addMoreCta: 'Add More Fragrances',
      emptyTitle: 'Your Shopping Bag Is Empty',
      emptyBody: 'You have not added any fragrances yet. Explore our formula archive and discover your signature scent.',
      emptyCta: 'Explore Fragrance Catalog',
      preOrderBadge: 'Pre-Order',
      perBottle: '/ bottle',
      decreaseQtyAria: 'Decrease quantity',
      increaseQtyAria: 'Increase quantity',
      removeAria: (name: string) => `Remove ${name}`,
      removeTitle: 'Remove from bag',
      summaryTitle: 'Order Summary',
      bottleCountLabel: 'Bottle Count',
      bottleCountValue: (count: number) => `${count} bottle${count === 1 ? '' : 's'}`,
      shippingLabel: 'Shipping Cost',
      shippingValue: 'Confirmed via WA',
      subtotalLabel: 'Subtotal',
      orderAllWhatsapp: 'Order All via WhatsApp',
      clearCart: 'Empty Shopping Bag',
      footerNote:
        'Fragrance stock, official bank transfer / QRIS details, and shipping costs are confirmed directly by the FGR Parfums team via WhatsApp.',
    },
  },
  id: {
    journal: {
      eyebrow: 'Arsip & Narasi Olfaktori',
      title: 'Jurnal Wewangian',
      subtitle: 'Catatan peracikan, eksplorasi bahan mentah Nusantara, dan panduan menikmati seni wewangian.',
      readEssay: 'Baca artikel',
      moreArchive: 'Arsip Lainnya',
      essayCount: (count: number) => `${count} artikel`,
      breadcrumbHome: 'Beranda',
      breadcrumbJournal: 'Jurnal',
      byAuthor: (author: string) => `Oleh ${author}`,
      publishedAt: (date: string) => `Dipublikasikan ${date}`,
      relatedPerfumes: 'Wewangian Terkait Artikel Ini',
      exploreCta: 'Eksplorasi',
      backToAll: 'Kembali ke Seluruh Jurnal',
      editArticleAria: (title: string) => `Edit ${title} di backoffice`,
      categories: {
        OLFACTIVE_GUIDE: 'PANDUAN OLFAKTORI',
        RITUAL: 'RITUAL',
        CRAFT: 'KEAHLIAN',
        PROVENANCE: 'ASAL BAHAN',
      },
    },
    cart: {
      loading: 'Memuat Keranjang...',
      eyebrow: 'Daftar Pesanan',
      title: 'Keranjang Belanja',
      addMoreCta: 'Tambah Wewangian Lain',
      emptyTitle: 'Keranjang Belanja Kosong',
      emptyBody: 'Anda belum menambahkan wewangian ke dalam pesanan. Jelajahi arsip formula dan temukan signature scent Anda.',
      emptyCta: 'Jelajahi Koleksi Katalog',
      preOrderBadge: 'Pre-Order',
      perBottle: '/ botol',
      decreaseQtyAria: 'Kurangi kuantitas',
      increaseQtyAria: 'Tambah kuantitas',
      removeAria: (name: string) => `Hapus ${name}`,
      removeTitle: 'Hapus dari keranjang',
      summaryTitle: 'Ringkasan Pesanan',
      bottleCountLabel: 'Jumlah Botol',
      bottleCountValue: (count: number) => `${count} botol`,
      shippingLabel: 'Ongkos Kirim',
      shippingValue: 'Dikonfirmasi via WA',
      subtotalLabel: 'Subtotal',
      orderAllWhatsapp: 'Pesan Semua lewat WhatsApp',
      clearCart: 'Kosongkan Keranjang',
      footerNote:
        'Stok wewangian, nomor rekening resmi, dan total ongkos kirim akan dikonfirmasi langsung oleh tim official FGR Parfums via WhatsApp.',
    },
  },
};
