import type { AppLanguage } from '../../types/index.ts';
import type { AdminMessages } from './admin-types.ts';

export const ADMIN_PAGES_DICTIONARY: Record<AppLanguage, AdminMessages['pages']> = {
  en: {
    dashboard: {
      title: 'Catalog & Stock Status',
      subtitle: 'Manage instant availability for 30ml/50ml bottle variants and your product archive.',
      ctaLabel: '+ Add Fragrance',
    },
    notes: {
      title: 'Master Fragrance Notes',
      subtitle: 'Manage master raw olfactory notes, scent families, and live product pyramid usage.',
    },
    vessels: {
      title: 'Bespoke Vessel Management',
      subtitle: 'Configure bottle sizes, vessel names, glass flacon stock readiness, and atelier base pricing on /bespoke.',
    },
    journal: {
      title: 'Olfactory Journal',
      subtitle: 'Manage editorial narratives, Indonesian ingredient stories, and fragrance wearing rituals.',
      ctaLabel: '+ Write New Article',
    },
    journalGuide: {
      title: 'Homepage Olfactory Guide',
      subtitle: 'Curate the 3 featured beginner guide articles and bilingual EN/ID intro copy on /.',
    },
    editorialTeasers: {
      title: 'Homepage Editorial Teasers',
      subtitle: 'Manage bilingual copy, featured Journal pin, and CTA links for the Journal & Private Atelier footer section on /.',
    },
    users: {
      title: 'Users & Access Roles',
      subtitle: 'Provision customer and staff accounts, inspect directory roles, and issue one-time temporary passwords.',
    },
    settings: {
      title: 'Store & WhatsApp Settings',
      subtitle: 'Manage active concierge phone number, store display name, SLA lead times, and checkout message framing across the storefront.',
    },
    hero: {
      title: 'Homepage Hero Narrative',
      subtitle: 'Edit Act 1–3 bilingual copy, Act 3 pyramid notes, and CTA routes without touching video or poster assets.',
    },
    highlights: {
      title: 'Homepage Highlight Collection',
      subtitle: 'Curate up to 4 homepage showcase chapters with live catalog pricing, journal links, and bilingual copy.',
    },
    login: {
      badge: 'Backoffice Access',
      title: 'FGR Parfums Admin',
      subtitle: 'Sign in to manage catalog items, fragrance pyramids, and live stock status.',
    },
    newProduct: {
      breadcrumbParent: 'Catalog',
      breadcrumbCurrent: 'Add New Fragrance',
      title: 'Add New Fragrance',
      subtitle: 'Complete the form below to publish a new perfume formulation and variants to the catalog.',
    },
    editProduct: {
      breadcrumbParent: 'Catalog',
      breadcrumbCurrent: 'Edit:',
      title: 'Edit Fragrance:',
      subtitle: 'Update formulation copy, bottle variants, pricing, or olfactory pyramid layers.',
    },
    newJournal: {
      breadcrumbParent: 'Journal',
      breadcrumbCurrent: 'Write New Article',
      title: 'Write New Article',
      subtitle: 'Craft an artisanal article to deepen reader appreciation for fine perfumery.',
    },
    editJournal: {
      breadcrumbParent: 'Journal',
      breadcrumbCurrent: 'Edit Article',
      title: 'Edit Article',
      subtitle: 'Update article prose, excerpt metadata, or linked fragrances for:',
    },
  },
  id: {
    dashboard: {
      title: 'Katalog & Status Stok',
      subtitle: 'Kelola ketersediaan stok varian 30ml/50ml secara instan dan arsip produk.',
      ctaLabel: '+ Tambah Wewangian',
    },
    notes: {
      title: 'Master Catatan Aroma',
      subtitle: 'Kelola master data aroma olfaktori Nusantara dan dunia, famili aroma, serta penggunaannya di piramida produk.',
    },
    vessels: {
      title: 'Manajemen Bejana Bespoke',
      subtitle: 'Atur ukuran botol, nama bejana, ketersediaan flacon kaca, serta harga dasar atelier (EDP & Extrait) yang tampil di /bespoke.',
    },
    journal: {
      title: 'Jurnal Olfaktori',
      subtitle: 'Kelola narasi editorial, panduan bahan baku Nusantara, dan ritual wewangian.',
      ctaLabel: '+ Tulis Artikel Baru',
    },
    journalGuide: {
      title: 'Panduan Olfaktori Beranda',
      subtitle: 'Pilih hingga 3 artikel panduan utama dan kelola narasi bilingual EN/ID di halaman utama /.',
    },
    editorialTeasers: {
      title: 'Sorotan Editorial Beranda',
      subtitle: 'Kelola narasi bilingual, pin artikel Jurnal utama, serta rute CTA untuk bagian Jurnal & Layanan Privat di beranda /.',
    },
    users: {
      title: 'Pengguna & Hak Akses',
      subtitle: 'Kelola akun pelanggan dan staf backoffice, peran RBAC, serta penerbitan kata sandi sementara.',
    },
    settings: {
      title: 'Pengaturan Toko & WhatsApp',
      subtitle: 'Kelola nomor WhatsApp concierge aktif, nama toko, estimasi SLA, serta framing pesan checkout di seluruh etalase.',
    },
    hero: {
      title: 'Narasi Hero Beranda',
      subtitle: 'Kelola teks bilingual Babak 1–3, baris piramida Babak 3, serta rute CTA tanpa mengubah aset video maupun poster.',
    },
    highlights: {
      title: 'Koleksi Sorotan Beranda',
      subtitle: 'Atur hingga 4 babak unggulan di beranda dengan harga katalog langsung, tautan jurnal, dan narasi bilingual.',
    },
    login: {
      badge: 'Backoffice Access',
      title: 'FGR Parfums Admin',
      subtitle: 'Masuk untuk mengelola katalog, piramida aroma, dan ketersediaan stok.',
    },
    newProduct: {
      breadcrumbParent: 'Katalog',
      breadcrumbCurrent: 'Tambah Wewangian Baru',
      title: 'Tambah Wewangian Baru',
      subtitle: 'Lengkapi formulir untuk menambahkan varian parfum baru ke katalog dan database.',
    },
    editProduct: {
      breadcrumbParent: 'Katalog',
      breadcrumbCurrent: 'Edit:',
      title: 'Edit Wewangian:',
      subtitle: 'Perbarui data formula, varian botol, harga, atau piramida aroma.',
    },
    newJournal: {
      breadcrumbParent: 'Jurnal',
      breadcrumbCurrent: 'Tulis Artikel Baru',
      title: 'Tulis Artikel Baru',
      subtitle: 'Buat artikel artisanal baru untuk memperdalam apresiasi pembaca terhadap seni parfum.',
    },
    editJournal: {
      breadcrumbParent: 'Jurnal',
      breadcrumbCurrent: 'Edit Artikel',
      title: 'Edit Artikel',
      subtitle: 'Perbarui konten artikel, ringkasan, atau wewangian terkait untuk:',
    },
  },
};
