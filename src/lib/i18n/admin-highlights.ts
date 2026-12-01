import type { AppLanguage, HighlightSlotId } from '../../types/index.ts';

export interface AdminHighlightsMessages {
  slotNames: Record<HighlightSlotId, string>;
  slotBadge: (slotId: HighlightSlotId) => string;
  statusLabels: {
    active: string;
    disabled: string;
    archivedProduct: string;
    unassigned: string;
  };
  archivedWarning: string;
  draftJournalWarning: string;
  migrationMissingWarning: string;
  autoTranslateIdToEn: string;
  autoTranslateEnToId: string;
  translatingBtn: string;
  undoDraftBtn: string;
  restoreSeedBtn: string;
  resetToProductDefaultBtn: string;
  resetToProductDefaultTitle: string;
  saveBtn: string;
  savingBtn: string;
  colIndonesian: string;
  colEnglish: string;
  badgeSaved: string;
  badgeDraftTranslated: string;
  badgeUnsaved: string;
  dismissBtn: string;
  picker: {
    heading: string;
    enableLabel: string;
    enableDescription: string;
    productLabel: string;
    productPlaceholder: string;
    archivedSuffix: string;
    journalLabel: string;
    journalNoneOption: string;
    journalDraftSuffix: string;
    liveDerivedHint: string;
  };
  fields: {
    chapterBadge: string;
    chapterBadgePlaceholder: string;
    tagline: string;
    taglinePlaceholder: string;
    storyProse: string;
    storyProsePlaceholder: string;
  };
  preview: {
    eyebrow: string;
    subtitle: string;
    hiddenNotice: string;
    emptyTitle: string;
    emptyBody: string;
  };
  notices: {
    translatedOk: (from: string, to: string) => string;
    undoneOk: string;
    resetToProductOk: (lang: string) => string;
    restoredSeed: (slotId: HighlightSlotId) => string;
    savedOk: (slotId: HighlightSlotId) => string;
    saveFooterHint: string;
  };
}

export const ADMIN_HIGHLIGHTS_DICTIONARY: Record<AppLanguage, AdminHighlightsMessages> = {
  en: {
    slotNames: {
      1: 'Slot 01 · Chapter 1',
      2: 'Slot 02 · Chapter 2',
      3: 'Slot 03 · Chapter 3',
      4: 'Slot 04 · Chapter 4',
    },
    slotBadge: (slotId) => `SLOT 0${slotId} OF 04`,
    statusLabels: {
      active: 'Active on /',
      disabled: 'Disabled',
      archivedProduct: 'Hidden (Archived Fragrance)',
      unassigned: 'No Fragrance',
    },
    archivedWarning:
      'This slot links to an archived fragrance. Visitors will not see it on the homepage until you activate the fragrance or choose an active one.',
    draftJournalWarning:
      'The linked journal article is currently a draft. "Read its story" will stay hidden until the article is published.',
    migrationMissingWarning:
      'Supabase table public.highlight_slots has not been created yet. Run supabase/migrations/20261201000001_create_highlight_slots.sql in your Supabase SQL Editor so slot assignments and journal links can be saved.',
    autoTranslateIdToEn: 'Auto-Translate ID -> EN',
    autoTranslateEnToId: 'Auto-Translate EN -> ID',
    translatingBtn: 'Translating...',
    undoDraftBtn: 'Undo Auto-Translate',
    restoreSeedBtn: 'Restore Seed Default',
    resetToProductDefaultBtn: 'Reset to Default',
    resetToProductDefaultTitle: 'Reset Short Tagline & Full Description to selected product detail',
    saveBtn: 'Save Slot & Publish',
    savingBtn: 'Publishing...',
    colIndonesian: 'Bahasa Indonesia (ID)',
    colEnglish: 'English (EN · Default)',
    badgeSaved: 'Saved Copy',
    badgeDraftTranslated: 'Draft Translated',
    badgeUnsaved: 'Unsaved Edit',
    dismissBtn: 'Dismiss',
    picker: {
      heading: 'Slot Assignment & Storefront Visibility',
      enableLabel: 'Show this slot on Homepage Showcase',
      enableDescription: 'Enabled slots with active fragrances appear in order 01 to 04.',
      productLabel: 'Featured Fragrance *',
      productPlaceholder: 'Select a fragrance...',
      archivedSuffix: '(Archived)',
      journalLabel: 'Linked Journal Article (Optional)',
      journalNoneOption: 'None — hide "Read its story" link',
      journalDraftSuffix: '(Draft)',
      liveDerivedHint:
        'Price, bottle volume, main photo, notes accord, and ambient color sync automatically from the selected fragrance.',
    },
    fields: {
      chapterBadge: 'Chapter Badge Label',
      chapterBadgePlaceholder: 'Leave blank to use default chapter label',
      tagline: 'Short Tagline',
      taglinePlaceholder: 'Leave blank to inherit product short tagline',
      storyProse: 'Full Description',
      storyProsePlaceholder: 'Leave blank to inherit product full description',
    },
    preview: {
      eyebrow: 'Live Storefront Preview',
      subtitle: 'Inspect bilingual rendering before publishing to /:',
      hiddenNotice: 'Preview only — currently hidden on / until enabled with an active fragrance.',
      emptyTitle: 'No Fragrance Selected',
      emptyBody: 'Choose a fragrance from the assignment selector to preview the live chromatic stage.',
    },
    notices: {
      translatedOk: (from, to) =>
        `Draft translated ${from.toUpperCase()} -> ${to.toUpperCase()} via MyMemory ($0). Review tone before saving.`,
      undoneOk: 'Restored pre-translation draft copy.',
      resetToProductOk: (lang) => `Reset ${lang.toUpperCase()} Short Tagline & Full Description to product default.`,
      restoredSeed: (slotId) => `Loaded seeded default copy for Slot 0${slotId}. Click Save to publish changes.`,
      savedOk: (slotId) => `Saved Highlight Slot 0${slotId} and revalidated homepage (/).`,
      saveFooterHint: 'Changes sync live pricing, imagery, and EN/ID narrative on `/` once saved.',
    },
  },
  id: {
    slotNames: {
      1: 'Slot 01 · Babak 1',
      2: 'Slot 02 · Babak 2',
      3: 'Slot 03 · Babak 3',
      4: 'Slot 04 · Babak 4',
    },
    slotBadge: (slotId) => `SLOT 0${slotId} DARI 04`,
    statusLabels: {
      active: 'Aktif di /',
      disabled: 'Nonaktif',
      archivedProduct: 'Tersembunyi (Arsip)',
      unassigned: 'Belum Dipilih',
    },
    archivedWarning:
      'Slot ini terhubung ke parfum berstatus Arsip. Pengunjung tidak akan melihatnya di beranda sampai parfum diaktifkan atau Anda memilih parfum aktif.',
    draftJournalWarning:
      'Artikel jurnal tertaut masih berstatus Draf. Tautan "Baca ceritanya" disembunyikan hingga artikel diterbitkan.',
    migrationMissingWarning:
      'Tabel Supabase public.highlight_slots belum dibuat. Jalankan supabase/migrations/20261201000001_create_highlight_slots.sql di Supabase SQL Editor agar penetapan slot dan tautan jurnal bisa disimpan.',
    autoTranslateIdToEn: 'Terjemah Otomatis ID -> EN',
    autoTranslateEnToId: 'Terjemah Otomatis EN -> ID',
    translatingBtn: 'Menerjemahkan...',
    undoDraftBtn: 'Batalkan Terjemahan',
    restoreSeedBtn: 'Kembalikan Bawaan',
    resetToProductDefaultBtn: 'Reset ke Default',
    resetToProductDefaultTitle: 'Kembalikan Tagline Singkat & Deskripsi Lengkap ke bawaan detail produk',
    saveBtn: 'Simpan & Publikasikan',
    savingBtn: 'Menyimpan...',
    colIndonesian: 'Bahasa Indonesia (ID)',
    colEnglish: 'Bahasa Inggris (EN · Utama)',
    badgeSaved: 'Tersimpan',
    badgeDraftTranslated: 'Draf Terjemahan',
    badgeUnsaved: 'Belum Disimpan',
    dismissBtn: 'Tutup',
    picker: {
      heading: 'Penetapan Slot & Visibilitas Etalase',
      enableLabel: 'Tampilkan slot ini di Showcase Beranda',
      enableDescription: 'Slot aktif dengan parfum tersedia tampil berurutan 01 hingga 04.',
      productLabel: 'Parfum Unggulan *',
      productPlaceholder: 'Pilih parfum...',
      archivedSuffix: '(Arsip)',
      journalLabel: 'Artikel Jurnal Terkait (Opsional)',
      journalNoneOption: 'Tidak ada — sembunyikan tautan cerita',
      journalDraftSuffix: '(Draf)',
      liveDerivedHint:
        'Harga, volume botol, foto utama, catatan aroma, dan warna latar sinkron otomatis dari data parfum terpilih.',
    },
    fields: {
      chapterBadge: 'Label Babak',
      chapterBadgePlaceholder: 'Kosongkan untuk label babak bawaan',
      tagline: 'Tagline Singkat',
      taglinePlaceholder: 'Kosongkan untuk memakai tagline singkat produk',
      storyProse: 'Deskripsi Lengkap',
      storyProsePlaceholder: 'Kosongkan untuk memakai deskripsi lengkap produk',
    },
    preview: {
      eyebrow: 'Pratinjau Etalase Langsung',
      subtitle: 'Tinjau tampilan bilingual sebelum dipublikasikan ke /:',
      hiddenNotice: 'Hanya pratinjau — saat ini tersembunyi di / sampai diaktifkan dengan parfum aktif.',
      emptyTitle: 'Belum Ada Parfum Dipilih',
      emptyBody: 'Pilih parfum pada panel penetapan di sebelah kiri untuk melihat pratinjau panggung.',
    },
    notices: {
      translatedOk: (from, to) =>
        `Draf diterjemahkan ${from.toUpperCase()} -> ${to.toUpperCase()} via MyMemory ($0). Tinjau redaksi sebelum menyimpan.`,
      undoneOk: 'Mengembalikan teks draf sebelum terjemahan otomatis.',
      resetToProductOk: (lang) => `Tagline Singkat & Deskripsi Lengkap (${lang.toUpperCase()}) dikembalikan ke default produk.`,
      restoredSeed: (slotId) => `Teks bawaan awal dimuat untuk Slot 0${slotId}. Klik Simpan untuk mempublikasikan.`,
      savedOk: (slotId) => `Highlight Slot 0${slotId} tersimpan dan halaman utama (/) diperbarui.`,
      saveFooterHint: 'Perubahan menyinkronkan harga langsung, foto, dan narasi EN/ID di `/` setelah disimpan.',
    },
  },
};
