import type { AppLanguage } from '../../types/index.ts';

export interface AdminTeasersMessages {
  migrationMissingWarning: string;
  draftPinWarning: string;
  autoTranslateIdToEn: string;
  autoTranslateEnToId: string;
  translatingBtn: string;
  undoDraftBtn: string;
  restoreSeedBtn: string;
  saveBtn: string;
  savingBtn: string;
  dismissBtn: string;
  colIndonesian: string;
  colEnglish: string;
  badgeSaved: string;
  badgeDraftTranslated: string;
  badgeUnsaved: string;
  pinHeading: string;
  pinSubheading: string;
  pinSelectLabel: string;
  pinAutoOption: string;
  pinDraftOptionSuffix: string;
  pinEditLink: string;
  journalCtaHrefLabel: string;
  bespokeCtaHrefLabel: string;
  ctaHrefHint: string;
  leftCardHeading: string;
  rightCardHeading: string;
  fields: {
    eyebrow: string;
    eyebrowPlaceholder: string;
    fallbackTitle: string;
    fallbackTitlePlaceholder: string;
    fallbackExcerpt: string;
    fallbackExcerptPlaceholder: string;
    bespokeTitle: string;
    bespokeTitlePlaceholder: string;
    bespokeBody: string;
    bespokeBodyPlaceholder: string;
    ctaLabel: string;
    ctaLabelPlaceholder: string;
  };
  preview: {
    eyebrow: string;
    subtitle: string;
  };
  notices: {
    translatedOk: (from: string, to: string) => string;
    undoneOk: string;
    restoredSeed: string;
    savedOk: string;
    saveFooterHint: string;
  };
}

export const ADMIN_TEASERS_DICTIONARY: Record<AppLanguage, AdminTeasersMessages> = {
  en: {
    migrationMissingWarning:
      'Supabase table public.editorial_teasers_settings is missing. Run supabase/migrations/20261202000002_create_editorial_teasers_settings.sql in Supabase SQL Editor so changes persist.',
    draftPinWarning:
      'Pinned article is currently Draft or unavailable. Storefront `/` automatically displays the newest published article until republished or changed.',
    autoTranslateIdToEn: 'Auto-Translate ID -> EN',
    autoTranslateEnToId: 'Auto-Translate EN -> ID',
    translatingBtn: 'Translating...',
    undoDraftBtn: 'Undo Translation',
    restoreSeedBtn: 'Restore Defaults',
    saveBtn: 'Save & Publish',
    savingBtn: 'Saving...',
    dismissBtn: 'Dismiss',
    colIndonesian: 'Bahasa Indonesia (ID)',
    colEnglish: 'English (EN · Primary)',
    badgeSaved: 'Saved Copy',
    badgeDraftTranslated: 'Translated Draft',
    badgeUnsaved: 'Unsaved Edit',
    pinHeading: 'Featured Journal Selection & CTA Routes',
    pinSubheading: 'Choose Automatic (latest published article) or pin a specific published article alongside valid internal CTA paths.',
    pinSelectLabel: 'Featured Journal Article',
    pinAutoOption: 'Auto — Latest Published Article',
    pinDraftOptionSuffix: '(Draft — Auto-Latest Active on /)',
    pinEditLink: 'Edit Article ↗',
    journalCtaHrefLabel: 'Journal Card CTA Route',
    bespokeCtaHrefLabel: 'Bespoke Card CTA Route',
    ctaHrefHint: 'Internal app path starting with "/" (e.g. /journal, /bespoke, /catalog)',
    leftCardHeading: 'Left Card — Olfactory Journal',
    rightCardHeading: 'Right Card — Bespoke Perfumery',
    fields: {
      eyebrow: 'Eyebrow Label',
      eyebrowPlaceholder: 'Blank uses default label',
      fallbackTitle: 'Fallback Headline (Shown if 0 Published Articles)',
      fallbackTitlePlaceholder: 'Blank uses default fallback headline',
      fallbackExcerpt: 'Fallback Excerpt',
      fallbackExcerptPlaceholder: 'Blank uses default fallback summary',
      bespokeTitle: 'Heading Title',
      bespokeTitlePlaceholder: 'Blank uses default bespoke heading',
      bespokeBody: 'Editorial Description',
      bespokeBodyPlaceholder: 'Blank uses default bespoke narrative',
      ctaLabel: 'CTA Link Label',
      ctaLabelPlaceholder: 'Blank uses default CTA label',
    },
    preview: {
      eyebrow: 'Live Storefront Preview',
      subtitle: 'Inspect EN & ID rendering of EditorialTeasers before publishing:',
    },
    notices: {
      translatedOk: (from, to) => `Draft translated ${from.toUpperCase()} -> ${to.toUpperCase()} via MyMemory ($0). Review tone before saving.`,
      undoneOk: 'Restored pre-translation draft copy.',
      restoredSeed: 'Loaded default Editorial Teasers copy and Auto-Latest mode. Click Save to publish.',
      savedOk: 'Saved Editorial Teasers settings and revalidated homepage (/).',
      saveFooterHint: 'Changes sync EN/ID teaser copy, featured article, and CTA routes on `/` once saved.',
    },
  },
  id: {
    migrationMissingWarning:
      'Tabel Supabase public.editorial_teasers_settings belum dibuat. Jalankan supabase/migrations/20261202000002_create_editorial_teasers_settings.sql di Supabase SQL Editor agar pengaturan tersimpan.',
    draftPinWarning:
      'Artikel yang dipin berstatus Draf atau tidak tersedia. Halaman `/` otomatis menampilkan artikel terbit terbaru sampai diterbitkan ulang atau diganti.',
    autoTranslateIdToEn: 'Terjemah Otomatis ID -> EN',
    autoTranslateEnToId: 'Terjemah Otomatis EN -> ID',
    translatingBtn: 'Menerjemahkan...',
    undoDraftBtn: 'Batalkan Terjemahan',
    restoreSeedBtn: 'Kembalikan Bawaan',
    saveBtn: 'Simpan & Publikasikan',
    savingBtn: 'Menyimpan...',
    dismissBtn: 'Tutup',
    colIndonesian: 'Bahasa Indonesia (ID)',
    colEnglish: 'Bahasa Inggris (EN · Utama)',
    badgeSaved: 'Tersimpan',
    badgeDraftTranslated: 'Draf Terjemahan',
    badgeUnsaved: 'Belum Disimpan',
    pinHeading: 'Artikel Jurnal Unggulan & Rute CTA',
    pinSubheading: 'Pilih Otomatis (artikel terbit terbaru) atau sematkan artikel terbit pilihan serta rute CTA internal yang valid.',
    pinSelectLabel: 'Artikel Jurnal Utama',
    pinAutoOption: 'Otomatis — Artikel Terbit Terbaru',
    pinDraftOptionSuffix: '(Draf — Otomatis Terbaru di /)',
    pinEditLink: 'Edit Artikel ↗',
    journalCtaHrefLabel: 'Rute CTA Kartu Jurnal',
    bespokeCtaHrefLabel: 'Rute CTA Kartu Bespoke',
    ctaHrefHint: 'Path internal diawali "/" (mis. /journal, /bespoke, /catalog)',
    leftCardHeading: 'Kartu Kiri — Jurnal Olfaktori',
    rightCardHeading: 'Kartu Kanan — Bespoke Perfumery',
    fields: {
      eyebrow: 'Label Eyebrow',
      eyebrowPlaceholder: 'Kosongkan untuk label bawaan',
      fallbackTitle: 'Judul Cadangan (Jika 0 Artikel Terbit)',
      fallbackTitlePlaceholder: 'Kosongkan untuk judul cadangan bawaan',
      fallbackExcerpt: 'Ringkasan Cadangan',
      fallbackExcerptPlaceholder: 'Kosongkan untuk ringkasan cadangan bawaan',
      bespokeTitle: 'Judul Utama',
      bespokeTitlePlaceholder: 'Kosongkan untuk judul bawaan bespoke',
      bespokeBody: 'Paragraf Narasi Bespoke',
      bespokeBodyPlaceholder: 'Kosongkan untuk narasi bespoke bawaan',
      ctaLabel: 'Teks Tombol CTA',
      ctaLabelPlaceholder: 'Kosongkan untuk teks tautan bawaan',
    },
    preview: {
      eyebrow: 'Pratinjau Etalase Langsung',
      subtitle: 'Periksa tampilan EN & ID EditorialTeasers sebelum publikasi:',
    },
    notices: {
      translatedOk: (from, to) => `Draf diterjemahkan ${from.toUpperCase()} -> ${to.toUpperCase()} via MyMemory ($0). Tinjau kembali sebelum menyimpan.`,
      undoneOk: 'Draf sebelum terjemahan telah dipulihkan.',
      restoredSeed: 'Teks bawaan & mode Otomatis Terbaru dimuat. Klik Simpan untuk mempublikasikan.',
      savedOk: 'Pengaturan Sorotan Editorial disimpan & beranda (/) telah diperbarui.',
      saveFooterHint: 'Perubahan menyinkronkan teks EN/ID, artikel pilihan, dan rute CTA di `/` setelah disimpan.',
    },
  },
};
