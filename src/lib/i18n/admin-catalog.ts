import type { AppLanguage } from '../../types/index.ts';
import type { AdminMessages } from './admin-types.ts';

type AdminCoreSlice = Pick<AdminMessages, 'header' | 'pages' | 'auth' | 'catalog'>;

export const ADMIN_CORE_DICTIONARY: Record<AppLanguage, AdminCoreSlice> = {
  en: {
    header: {
      badge: 'Catalog & Stock',
      viewPublicStore: 'View Public Store ↗',
      signOut: 'Sign Out',
      footer: 'FGR Parfums Backoffice Management System © 2026',
      tabs: {
        catalog: 'Fragrance Catalog',
        notes: 'Fragrance Notes',
        vessels: 'Bespoke Vessels',
        journal: 'Journal & Essays',
        users: 'Users',
        hero: 'Homepage Hero',
        highlights: 'Highlights',
      },
    },
    pages: {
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
        title: 'Olfactory Journal & Essays',
        subtitle: 'Manage editorial narratives, Indonesian ingredient stories, and fragrance wearing rituals.',
        ctaLabel: '+ Write New Article',
      },
      users: {
        title: 'Users & Access Roles',
        subtitle: 'Provision customer and staff accounts, inspect directory roles, and issue one-time temporary passwords.',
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
        breadcrumbParent: 'Journal & Essays',
        breadcrumbCurrent: 'Write New Article',
        title: 'Write New Editorial Essay',
        subtitle: 'Craft an artisanal essay to deepen reader appreciation for fine perfumery.',
      },
      editJournal: {
        breadcrumbParent: 'Journal & Essays',
        breadcrumbCurrent: 'Edit Article',
        title: 'Edit Editorial Essay',
        subtitle: 'Update essay prose, excerpt metadata, or linked fragrances for:',
      },
    },
    auth: {
      emailLabel: 'Admin Email',
      passwordLabel: 'Password',
      loginBtn: 'Sign In to Dashboard',
      verifyingBtn: 'Verifying...',
      loginErrorFallback: 'Invalid email or password.',
    },
    catalog: {
      searchPlaceholder: 'Search fragrance or gender...',
      totalCount: (count: number) => `${count} fragrance${count === 1 ? '' : 's'}`,
      headers: {
        fragrance: 'Fragrance',
        gender: 'Gender',
        variantStatus: 'Variant Stock Status',
        storefrontVisible: 'Storefront Visibility',
        actions: 'Actions',
      },
      activeBadge: 'Active',
      archivedBadge: 'Archived',
      editBtn: 'Edit',
      deleteBtn: 'Delete',
      deleteConfirm: (name: string) => `Are you sure you want to delete "${name}"? This action cannot be undone.`,
      stockShort: {
        IN_STOCK: 'Ready',
        PRE_ORDER: 'PO',
        OUT_OF_STOCK: 'Out',
      },
      stockFull: {
        IN_STOCK: 'Ready Stock',
        PRE_ORDER: 'Pre-Order',
        OUT_OF_STOCK: 'Out of Stock',
      },
      stockUpdateFailed: 'Failed to update stock status.',
      highlightSlotBadge: (slot: number) => `Slot 0${slot}`,
    },
  },
  id: {
    header: {
      badge: 'Katalog & Stok',
      viewPublicStore: 'Lihat Etalase Publik ↗',
      signOut: 'Keluar',
      footer: 'FGR Parfums Backoffice Management System © 2026',
      tabs: {
        catalog: 'Katalog Wewangian',
        notes: 'Catatan Aroma',
        vessels: 'Bejana Bespoke',
        journal: 'Jurnal & Esai',
        users: 'Pengguna',
        hero: 'Hero Beranda',
        highlights: 'Sorotan Koleksi',
      },
    },
    pages: {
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
        title: 'Jurnal & Esai Olfaktori',
        subtitle: 'Kelola narasi editorial, panduan bahan baku Nusantara, dan ritual wewangian.',
        ctaLabel: '+ Tulis Artikel Baru',
      },
      users: {
        title: 'Pengguna & Hak Akses',
        subtitle: 'Kelola akun pelanggan dan staf backoffice, peran RBAC, serta penerbitan kata sandi sementara.',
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
        breadcrumbParent: 'Jurnal & Esai',
        breadcrumbCurrent: 'Tulis Artikel Baru',
        title: 'Tulis Narasi Editorial Baru',
        subtitle: 'Buat esai artisanal baru untuk memperdalam apresiasi pembaca terhadap seni parfum.',
      },
      editJournal: {
        breadcrumbParent: 'Jurnal & Esai',
        breadcrumbCurrent: 'Edit Artikel',
        title: 'Edit Narasi Editorial',
        subtitle: 'Perbarui konten narasi, kutipan, atau wewangian terkait untuk:',
      },
    },
    auth: {
      emailLabel: 'Email Admin',
      passwordLabel: 'Password',
      loginBtn: 'Masuk ke Dashboard',
      verifyingBtn: 'Memverifikasi...',
      loginErrorFallback: 'Email atau password salah.',
    },
    catalog: {
      searchPlaceholder: 'Cari parfum atau gender...',
      totalCount: (count: number) => `${count} wewangian`,
      headers: {
        fragrance: 'Wewangian',
        gender: 'Gender',
        variantStatus: 'Status Stok Varian',
        storefrontVisible: 'Tampil di Etalase',
        actions: 'Aksi',
      },
      activeBadge: 'Aktif',
      archivedBadge: 'Arsip',
      editBtn: 'Edit',
      deleteBtn: 'Hapus',
      deleteConfirm: (name: string) => `Yakin ingin menghapus parfum "${name}"? Tindakan ini tidak dapat dibatalkan.`,
      stockShort: {
        IN_STOCK: 'Ready',
        PRE_ORDER: 'PO',
        OUT_OF_STOCK: 'Habis',
      },
      stockFull: {
        IN_STOCK: 'Ready Stock',
        PRE_ORDER: 'Pre-Order',
        OUT_OF_STOCK: 'Habis',
      },
      stockUpdateFailed: 'Gagal memperbarui status.',
      highlightSlotBadge: (slot: number) => `Slot 0${slot}`,
    },
  },
};
