import type { AppLanguage, OlfactoryGuideSlotNumber } from '../../types/index.ts';

export interface AdminGuideMessages {
  migrationMissingWarning: string;
  hiddenSectionNotice: string;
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
  introHeading: string;
  fields: {
    eyebrow: string;
    eyebrowPlaceholder: string;
    heading: string;
    headingPlaceholder: string;
    body: string;
    bodyPlaceholder: string;
    ctaLabel: string;
    ctaLabelPlaceholder: string;
    ctaHref: string;
    ctaHrefHint: string;
    ctaShortcutJournal: string;
  };
  slots: {
    heading: string;
    subheading: string;
    slotTitle: (slot: OlfactoryGuideSlotNumber) => string;
    emptyOption: string;
    inOtherSlotSuffix: (slot: OlfactoryGuideSlotNumber) => string;
    draftHiddenWarning: string;
    moveUpBtn: string;
    moveDownBtn: string;
    clearBtn: string;
    editArticleLink: string;
  };
  preview: {
    eyebrow: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
  };
  notices: {
    translatedOk: (from: string, to: string) => string;
    undoneOk: string;
    restoredSeed: string;
    savedOk: string;
    saveFooterHint: string;
  };
}

export const ADMIN_GUIDE_DICTIONARY: Record<AppLanguage, AdminGuideMessages> = {
  en: {
    migrationMissingWarning:
      'Supabase table public.olfactory_guide_settings has not been created yet. Run supabase/migrations/20261202000001_create_olfactory_guide_settings.sql in your Supabase SQL Editor so guide curation changes persist.',
    hiddenSectionNotice:
      'Homepage Olfactory Guide is currently hidden on / because no published articles are assigned to Slots 01–03.',
    autoTranslateIdToEn: 'Auto-Translate ID -> EN',
    autoTranslateEnToId: 'Auto-Translate EN -> ID',
    translatingBtn: 'Translating...',
    undoDraftBtn: 'Undo Auto-Translate',
    restoreSeedBtn: 'Reset to Default',
    saveBtn: 'Save Guide & Publish',
    savingBtn: 'Publishing...',
    dismissBtn: 'Dismiss',
    colIndonesian: 'Bahasa Indonesia (ID)',
    colEnglish: 'English (EN · Default)',
    badgeSaved: 'Saved Copy',
    badgeDraftTranslated: 'Draft Translated',
    badgeUnsaved: 'Unsaved Edit',
    introHeading: 'Editorial Introduction & CTA Route',
    fields: {
      eyebrow: 'Section Eyebrow',
      eyebrowPlaceholder: 'Leave blank to use default eyebrow',
      heading: 'Display Heading',
      headingPlaceholder: 'Leave blank to use default heading',
      body: 'Introductory Copy',
      bodyPlaceholder: 'Leave blank to use default guide summary',
      ctaLabel: 'CTA Button Label',
      ctaLabelPlaceholder: 'Leave blank to use default CTA label',
      ctaHref: 'CTA Destination Route',
      ctaHrefHint: 'Internal route starting with "/" (e.g. /journal, /catalog, /bespoke)',
      ctaShortcutJournal: 'Use /journal',
    },
    slots: {
      heading: 'Curated Articles (Slots 01–03)',
      subheading: 'Only published articles appear on /. Leaving all 3 slots empty automatically hides this section.',
      slotTitle: (slot) => `Guide Slot 0${slot}`,
      emptyOption: 'None — Leave Slot Empty',
      inOtherSlotSuffix: (slot) => `(In Slot 0${slot} — Swap)`,
      draftHiddenWarning: 'Currently a Draft — hidden on / until republished or replaced.',
      moveUpBtn: 'Move Up',
      moveDownBtn: 'Move Down',
      clearBtn: 'Clear',
      editArticleLink: 'Edit Article ↗',
    },
    preview: {
      eyebrow: 'Live Homepage Preview',
      subtitle: 'Inspect EN & ID rendering of OlfactoryGuideSection before publishing:',
      emptyTitle: 'Section Hidden on Homepage',
      emptyBody: 'Assign at least 1 published article to Slots 01–03 above to display the Olfactory Guide on /.',
    },
    notices: {
      translatedOk: (from, to) =>
        `Draft translated ${from.toUpperCase()} -> ${to.toUpperCase()} via MyMemory ($0). Review tone before saving.`,
      undoneOk: 'Restored pre-translation draft copy.',
      restoredSeed: 'Loaded default Olfactory Guide copy and seed slots. Click Save to publish changes.',
      savedOk: 'Saved Olfactory Guide settings and revalidated homepage (/).',
      saveFooterHint: 'Changes sync EN/ID intro copy, CTA route, and Slots 01–03 on `/` once saved.',
    },
  },
  id: {
    migrationMissingWarning:
      'Tabel Supabase public.olfactory_guide_settings belum dibuat. Jalankan supabase/migrations/20261202000001_create_olfactory_guide_settings.sql di Supabase SQL Editor agar kurasi panduan tersimpan.',
    hiddenSectionNotice:
      'Bagian Panduan Olfaktori saat ini tersembunyi di / karena belum ada artikel terbit yang ditetapkan pada Slot 01–03.',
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
    introHeading: 'Pengantar Editorial & Rute CTA',
    fields: {
      eyebrow: 'Label Eyebrow',
      eyebrowPlaceholder: 'Kosongkan untuk label bawaan',
      heading: 'Judul Utama',
      headingPlaceholder: 'Kosongkan untuk judul bawaan',
      body: 'Paragraf Pengantar',
      bodyPlaceholder: 'Kosongkan untuk ringkasan panduan bawaan',
      ctaLabel: 'Teks Tombol CTA',
      ctaLabelPlaceholder: 'Kosongkan untuk teks tombol bawaan',
      ctaHref: 'Rute Tujuan CTA',
      ctaHrefHint: 'Path internal diawali "/" (mis. /journal, /catalog, /bespoke)',
      ctaShortcutJournal: 'Pakai /journal',
    },
    slots: {
      heading: 'Artikel Pilihan (Slot 01–03)',
      subheading: 'Hanya artikel terbit yang tampil di /. Jika semua slot kosong, bagian ini otomatis disembunyikan.',
      slotTitle: (slot) => `Slot Panduan 0${slot}`,
      emptyOption: 'Tidak ada — Kosongkan Slot',
      inOtherSlotSuffix: (slot) => `(Di Slot 0${slot} — Tukar)`,
      draftHiddenWarning: 'Saat ini berstatus Draf — tersembunyi di / hingga diterbitkan ulang atau diganti.',
      moveUpBtn: 'Naikkan',
      moveDownBtn: 'Turunkan',
      clearBtn: 'Kosongkan',
      editArticleLink: 'Edit Artikel ↗',
    },
    preview: {
      eyebrow: 'Pratinjau Beranda Langsung',
      subtitle: 'Periksa tampilan EN & ID OlfactoryGuideSection sebelum publikasi:',
      emptyTitle: 'Bagian Tersembunyi di Beranda',
      emptyBody: 'Tetapkan minimal 1 artikel terbit pada Slot 01–03 di atas agar Panduan Olfaktori tampil di /.',
    },
    notices: {
      translatedOk: (from, to) =>
        `Draf diterjemahkan ${from.toUpperCase()} -> ${to.toUpperCase()} via MyMemory ($0). Tinjau redaksi sebelum menyimpan.`,
      undoneOk: 'Mengembalikan teks draf sebelum terjemahan otomatis.',
      restoredSeed: 'Teks & slot bawaan Panduan Olfaktori dimuat. Klik Simpan untuk mempublikasikan.',
      savedOk: 'Pengaturan Panduan Olfaktori tersimpan dan halaman utama (/) diperbarui.',
      saveFooterHint: 'Perubahan menyinkronkan pengantar EN/ID, rute CTA, dan Slot 01–03 di `/` setelah disimpan.',
    },
  },
};
