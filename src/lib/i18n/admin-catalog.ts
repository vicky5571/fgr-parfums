import type { AppLanguage } from '../../types/index.ts';
import type { AdminMessages } from './admin-types.ts';
import { ADMIN_PAGES_DICTIONARY } from './admin-pages.ts';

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
        journal: 'Journal',
        homepage: 'Homepage',
        users: 'Users',
        settings: 'Settings',
      },
      homepageSubNav: {
        hero: 'Hero Narrative',
        highlights: 'Highlights',
        guide: 'Olfactory Guide',
        teasers: 'Editorial Teasers',
      },
    },
    pages: ADMIN_PAGES_DICTIONARY.en,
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
      confirmDeleteBtn: 'Confirm Delete',
      cancelBtn: 'Cancel',
      deleteConfirm: (name: string) => `Are you sure you want to delete "${name}"? This action cannot be undone.`,
      deleteFailed: 'Failed to delete fragrance.',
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
        journal: 'Jurnal',
        homepage: 'Beranda',
        users: 'Pengguna',
        settings: 'Pengaturan',
      },
      homepageSubNav: {
        hero: 'Narasi Hero',
        highlights: 'Sorotan Koleksi',
        guide: 'Panduan Olfaktori',
        teasers: 'Sorotan Editorial',
      },
    },
    pages: ADMIN_PAGES_DICTIONARY.id,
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
      confirmDeleteBtn: 'Ya, Hapus',
      cancelBtn: 'Batal',
      deleteConfirm: (name: string) => `Yakin ingin menghapus parfum "${name}"? Tindakan ini tidak dapat dibatalkan.`,
      deleteFailed: 'Gagal menghapus wewangian.',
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
