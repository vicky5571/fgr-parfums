import type { AppLanguage, NoteLayer } from '../../types/index.ts';

export interface ProductMessages {
  gallery: {
    viewImageAria: (index: number, name: string) => string;
  };
  notesTable: {
    whatIsPyramid: string;
    longevity: string;
    sillage: string;
  };
  pyramid: {
    title: string;
    eyebrow: string;
    topTitle: string;
    topWindow: string;
    heartTitle: string;
    heartWindow: string;
    baseTitle: string;
    baseWindow: string;
    longevity: string;
    sillage: string;
  };
  scrollytelling: {
    title: string;
    subtitle: (name: string) => string;
    sectionAria: (name: string) => string;
    stageLayerLabel: Record<NoteLayer, string>;
  };
  variant: {
    sizeLabel: string;
    preOrderTag: string;
    outOfStockTag: string;
  };
  detail: {
    priceLabel: string;
    quantityLabel: string;
    decreaseQtyAria: string;
    increaseQtyAria: string;
    addToBag: string;
    whatsappFootnote: string;
    addedToast: (qty: number, name: string) => string;
  };
  orderButton: {
    outOfStock: string;
    preOrder: (leadTime?: string) => string;
    orderNow: string;
  };
  modal: {
    eyebrow: string;
    title: string;
    closeAria: string;
    preOrderBadge: (leadTime?: string) => string;
    cancel: string;
    continueWhatsapp: string;
  };
}

export const PRODUCT_DICTIONARY: Record<AppLanguage, ProductMessages> = {
  en: {
    gallery: {
      viewImageAria: (index: number, name: string) => `View image ${index} of ${name}`,
    },
    notesTable: {
      whatIsPyramid: 'What are top, heart, and base notes?',
      longevity: 'Longevity',
      sillage: 'Sillage',
    },
    pyramid: {
      title: 'Fragrance Pyramid',
      eyebrow: 'Olfactive Structure',
      topTitle: 'Top Notes',
      topWindow: '5 – 15 First Minutes',
      heartTitle: 'Heart Notes',
      heartWindow: '2 – 4 Hours Core Character',
      baseTitle: 'Base Notes',
      baseWindow: '4 – 8+ Hours Drydown Trail',
      longevity: 'Longevity:',
      sillage: 'Sillage:',
    },
    scrollytelling: {
      title: 'From opening sparkle to lingering wake',
      subtitle: (name: string) => `The note progression of ${name}, from luminous top facets to warmth on skin.`,
      sectionAria: (name: string) => `Note journey of ${name}`,
      stageLayerLabel: { top: 'Top notes', middle: 'Heart notes', base: 'Base notes' },
    },
    variant: {
      sizeLabel: 'Size',
      preOrderTag: 'PO',
      outOfStockTag: 'Sold Out',
    },
    detail: {
      priceLabel: 'Formula Price',
      quantityLabel: 'Quantity',
      decreaseQtyAria: 'Decrease quantity',
      increaseQtyAria: 'Increase quantity',
      addToBag: 'Add to Bag',
      whatsappFootnote: 'Orders are confirmed directly with the official FGR Parfums concierge via WhatsApp.',
      addedToast: (qty: number, name: string) => `${qty}x ${name} added to bag`,
    },
    orderButton: {
      outOfStock: 'This Variant Is Out of Stock',
      preOrder: (leadTime?: string) => `Pre-Order via WhatsApp (${leadTime || '3–7 Days'})`,
      orderNow: 'Order Now via WhatsApp',
    },
    modal: {
      eyebrow: 'Shipping Confirmation',
      title: 'Complete Shipping Details',
      closeAria: 'Close modal',
      preOrderBadge: (leadTime?: string) => `Pre-Order ${leadTime || '3–7 Days'}`,
      cancel: 'Cancel',
      continueWhatsapp: 'Continue to WhatsApp',
    },
  },
  id: {
    gallery: {
      viewImageAria: (index: number, name: string) => `Lihat gambar ${index} ${name}`,
    },
    notesTable: {
      whatIsPyramid: 'Apa itu top, heart, dan base?',
      longevity: 'Longevity',
      sillage: 'Sillage',
    },
    pyramid: {
      title: 'Piramida Aroma (Fragrance Pyramid)',
      eyebrow: 'Olfactive Structure',
      topTitle: 'Top Notes',
      topWindow: '5 - 15 Menit Pertama',
      heartTitle: 'Heart Notes',
      heartWindow: '2 - 4 Jam Karakter Utama',
      baseTitle: 'Base Notes',
      baseWindow: '4 - 8+ Jam Jejak Aroma',
      longevity: 'Longevity:',
      sillage: 'Sillage:',
    },
    scrollytelling: {
      title: 'Dari awal sampai jejak akhir',
      subtitle: (name: string) => `Urutan notes ${name}, dari kepala penuh sampai hangat di kulit.`,
      sectionAria: (name: string) => `Perjalanan notes ${name}`,
      stageLayerLabel: { top: 'Top notes', middle: 'Heart notes', base: 'Base notes' },
    },
    variant: {
      sizeLabel: 'Ukuran',
      preOrderTag: 'PO',
      outOfStockTag: 'Habis',
    },
    detail: {
      priceLabel: 'Harga Formulasi',
      quantityLabel: 'Kuantitas',
      decreaseQtyAria: 'Kurangi kuantitas',
      increaseQtyAria: 'Tambah kuantitas',
      addToBag: 'Tambah ke Keranjang',
      whatsappFootnote: 'Pemesanan diproses langsung oleh tim official FGR Parfums via WhatsApp.',
      addedToast: (qty: number, name: string) => `${qty}x ${name} dimasukkan ke keranjang`,
    },
    orderButton: {
      outOfStock: 'Varian Ini Sedang Habis',
      preOrder: (leadTime?: string) => `Pre-Order via WhatsApp (${leadTime || '3-7 Hari'})`,
      orderNow: 'Pesan Sekarang via WhatsApp',
    },
    modal: {
      eyebrow: 'Konfirmasi Pengiriman',
      title: 'Lengkapi Data Pengiriman',
      closeAria: 'Tutup modal',
      preOrderBadge: (leadTime?: string) => `Pre-Order ${leadTime || '3-7 Hari'}`,
      cancel: 'Batal',
      continueWhatsapp: 'Lanjutkan ke WhatsApp',
    },
  },
};
