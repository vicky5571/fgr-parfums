import type { AppLanguage, AvailabilityStatus, Gender } from '../../types/index.ts';

export interface CommonMessages {
  nav: {
    home: string;
    catalog: string;
    journal: string;
    bespoke: string;
    brandTagline: string;
    openMenuAria: string;
    backToCatalog: string;
    backToCatalogShort: string;
  };
  languageLabel: string;
  switchToId: string;
  switchToEn: string;
  switchThemeTo: (mode: string) => string;
  cartLabel: string;
  cartAria: (count: number) => string;
  itemsCount: (count: number) => string;
  adminAccessTitle: string;
  adminBackoffice: string;
  adminBadge: string;
  tickerAria: string;
  tickerText: string;
  footerRights: string;
  packaging: {
    label: string;
    title: string;
    description: string;
    imageAlt: string;
    includedBadge: string;
    complimentaryLabel: string;
  };
  recipient: {
    customerNameLabel: string;
    customerNamePlaceholder: string;
    shippingAddressLabel: string;
    shippingAddressPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
  };
  recipientErrors: {
    customerNameMin: string;
    shippingAddressMin: string;
  };
  gender: Record<'ALL' | Gender, string>;
  availabilityShort: Record<AvailabilityStatus, string>;
  availabilityFull: Record<AvailabilityStatus, string>;
}

export const COMMON_DICTIONARY: Record<AppLanguage, CommonMessages> = {
  en: {
    nav: {
      home: 'Home',
      catalog: 'Catalog',
      journal: 'Journal',
      bespoke: 'Bespoke',
      brandTagline: 'Parfumerie',
      openMenuAria: 'Open navigation menu',
      backToCatalog: 'Back to Catalog',
      backToCatalogShort: 'Catalog',
    },
    languageLabel: 'Language',
    switchToId: 'Switch language to Indonesian (ID)',
    switchToEn: 'Switch language to English (EN)',
    switchThemeTo: (mode: string) => `Switch to ${mode} mode`,
    cartLabel: 'Shopping Bag',
    cartAria: (count: number) => `Shopping Bag (${count} items)`,
    itemsCount: (count: number) => `${count} items`,
    adminAccessTitle: 'Access FGR Backoffice',
    adminBackoffice: 'FGR Backoffice',
    adminBadge: 'Admin',
    tickerAria: 'Perfume boutique announcement',
    tickerText:
      'FGR PARFUMS · INDONESIAN HAUTE PERFUMERY · CRAFTED WITH BOTANICAL PRECISION · DIRECT ORDER VIA WHATSAPP · ',
    footerRights: '© 2026 FGR Parfums. All rights reserved. Authentic Haute Perfumery.',
    packaging: {
      label: 'Packaging',
      title: 'Wooden Box Packaging',
      description: 'Handcrafted wooden keepsake box finished with the crimson FGR wax emblem seal.',
      imageAlt: 'FGR Parfums Wooden Box Packaging with crimson wax emblem seal',
      includedBadge: 'Included',
      complimentaryLabel: 'Included (Complimentary)',
    },
    recipient: {
      customerNameLabel: 'Orderer Name',
      customerNamePlaceholder: 'Example: Aditya Pratama',
      shippingAddressLabel: 'Shipping Address',
      shippingAddressPlaceholder: 'City / District / Street & complete house number',
      notesLabel: 'Additional Notes (Optional)',
      notesPlaceholder: 'Example: Leave with security desk or add gift card',
    },
    recipientErrors: {
      customerNameMin: 'Orderer name is required (minimum 2 characters).',
      shippingAddressMin:
        'Complete shipping address is required (at least City, District & Street).',
    },
    gender: {
      ALL: 'All Genders',
      UNISEX: 'Unisex',
      MEN: 'Men',
      WOMEN: 'Women',
    },
    availabilityShort: {
      IN_STOCK: 'In Stock',
      PRE_ORDER: 'Pre-Order',
      OUT_OF_STOCK: 'Out of Stock',
    },
    availabilityFull: {
      IN_STOCK: 'Available & Ready to Ship',
      PRE_ORDER: 'Pre-Order (Crafted in 3–7 Days)',
      OUT_OF_STOCK: 'Currently Out of Stock',
    },
  },
  id: {
    nav: {
      home: 'Beranda',
      catalog: 'Katalog',
      journal: 'Jurnal',
      bespoke: 'Bespoke',
      brandTagline: 'Parfumerie',
      openMenuAria: 'Buka navigasi menu',
      backToCatalog: 'Kembali ke Katalog',
      backToCatalogShort: 'Katalog',
    },
    languageLabel: 'Bahasa',
    switchToId: 'Ganti bahasa ke Bahasa Indonesia (ID)',
    switchToEn: 'Ganti bahasa ke Bahasa Inggris (EN)',
    switchThemeTo: (mode: string) => `Beralih ke mode ${mode}`,
    cartLabel: 'Keranjang Belanja',
    cartAria: (count: number) => `Keranjang Belanja (${count} item)`,
    itemsCount: (count: number) => `${count} item`,
    adminAccessTitle: 'Akses FGR Backoffice',
    adminBackoffice: 'FGR Backoffice',
    adminBadge: 'Admin',
    tickerAria: 'Pengumuman butik parfum',
    tickerText:
      'FGR PARFUMS · INDONESIAN HAUTE PERFUMERY · RACIKAN BOTANI PRESISI · PESAN LANGSUNG VIA WHATSAPP · ',
    footerRights: '© 2026 FGR Parfums. All rights reserved. Authentic Haute Perfumery.',
    packaging: {
      label: 'Kemasan',
      title: 'Wooden Box Packaging',
      description: 'Kotak kayu eksklusif buatan tangan dengan segel lilin emblem merah khas FGR Atelier.',
      imageAlt: 'Kemasan Wooden Box Packaging FGR Parfums dengan segel lilin merah',
      includedBadge: 'Termasuk',
      complimentaryLabel: 'Termasuk (Gratis)',
    },
    recipient: {
      customerNameLabel: 'Nama Pemesan',
      customerNamePlaceholder: 'Contoh: Aditya Pratama',
      shippingAddressLabel: 'Alamat Pengiriman',
      shippingAddressPlaceholder: 'Kota / Kecamatan / Jalan & nomor rumah lengkap',
      notesLabel: 'Catatan Tambahan (Opsional)',
      notesPlaceholder: 'Contoh: Titip di pos satpam atau kartu ucapan',
    },
    recipientErrors: {
      customerNameMin: 'Nama pemesan wajib diisi (minimal 2 karakter).',
      shippingAddressMin:
        'Alamat pengiriman lengkap wajib diisi (minimal Kota, Kecamatan & Jalan).',
    },
    gender: {
      ALL: 'Semua Gender',
      UNISEX: 'Unisex',
      MEN: 'Pria',
      WOMEN: 'Wanita',
    },
    availabilityShort: {
      IN_STOCK: 'Ready',
      PRE_ORDER: 'PO',
      OUT_OF_STOCK: 'Habis',
    },
    availabilityFull: {
      IN_STOCK: 'Tersedia & Siap Dikirim',
      PRE_ORDER: 'Pre-Order (Diracik 3–7 Hari)',
      OUT_OF_STOCK: 'Stok Sedang Habis',
    },
  },
};
