import type { AppLanguage, HeroActId } from '../../types/index.ts';

export interface AdminHeroMessages {
  actNames: Record<HeroActId, string>;
  actBadge: (actId: HeroActId) => string;
  autoTranslateIdToEn: string;
  autoTranslateEnToId: string;
  translatingBtn: string;
  undoDraftBtn: string;
  restoreSeedBtn: string;
  saveBtn: string;
  savingBtn: string;
  colIndonesian: string;
  colEnglish: string;
  badgeSaved: string;
  badgeDraftTranslated: string;
  badgeUnsaved: string;
  dismissBtn: string;
  fields: {
    eyebrow: string;
    title: string;
    spec: string;
    body: string;
    pyramid: string;
    pyramidHint: string;
    tierPlaceholder: string;
    notesPlaceholder: string;
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    sharedRoutesTitle: string;
    primaryCtaHref: string;
    secondaryCtaHref: string;
    hrefHint: string;
  };
  safety: {
    safe: string;
    nearLimit: string;
  };
  preview: {
    eyebrow: string;
    subtitle: string;
    brandTitle: string;
    signInLabel: string;
    scrollPrompt: string;
    pauseLabel: string;
    videoNotice: string;
  };
  notices: {
    translatedOk: (from: string, to: string) => string;
    undoneOk: string;
    restoredSeed: (actId: HeroActId) => string;
    savedOk: (actId: HeroActId) => string;
    saveFooterHint: string;
  };
}

export const ADMIN_HERO_DICTIONARY: Record<AppLanguage, AdminHeroMessages> = {
  en: {
    actNames: {
      1: 'Act 01 · Brand Opening',
      2: 'Act 02 · Featured Line',
      3: 'Act 03 · Olfactory Pyramid',
    },
    actBadge: (actId) => `ACT 0${actId} OF 03`,
    autoTranslateIdToEn: 'Auto-Translate ID -> EN',
    autoTranslateEnToId: 'Auto-Translate EN -> ID',
    translatingBtn: 'Translating...',
    undoDraftBtn: 'Undo Auto-Translate',
    restoreSeedBtn: 'Restore Seed Default',
    saveBtn: 'Save Hero Act & Publish',
    savingBtn: 'Publishing...',
    colIndonesian: 'Bahasa Indonesia (ID)',
    colEnglish: 'English (EN · Default)',
    badgeSaved: 'Saved Copy',
    badgeDraftTranslated: 'Draft Translated',
    badgeUnsaved: 'Unsaved Edit',
    dismissBtn: 'Dismiss',
    fields: {
      eyebrow: 'Eyebrow Label',
      title: 'Headline Title',
      spec: 'Bottle / Spec Line',
      body: 'Narrative Body',
      pyramid: 'Olfactory Pyramid Rows (Fixed 3)',
      pyramidHint: 'Top / Heart / Base',
      tierPlaceholder: 'Tier',
      notesPlaceholder: 'Notes list',
      primaryCtaLabel: 'Primary CTA Label',
      secondaryCtaLabel: 'Secondary CTA Label',
      sharedRoutesTitle: 'Shared CTA Destination Routes & Viewport Fit',
      primaryCtaHref: 'Primary CTA Route',
      secondaryCtaHref: 'Secondary CTA Route',
      hrefHint: 'Internal app path starting with "/" (e.g. /catalog, /journal, /bespoke)',
    },
    safety: {
      safe: 'Safe within 100dvh viewport',
      nearLimit: 'Near char limit — check mobile wrap',
    },
    preview: {
      eyebrow: 'Live Storefront Preview',
      subtitle: 'Switch preview language to verify EN & ID before publishing:',
      brandTitle: 'FGR PARFUMS',
      signInLabel: 'SIGN IN',
      scrollPrompt: 'SCROLL TO CONTINUE',
      pauseLabel: 'PAUSE VIDEO ||',
      videoNotice: 'Background .mp4 videos and poster remain fixed to preserve 300vh scrollytelling timing.',
    },
    notices: {
      translatedOk: (from, to) =>
        `Draft translated ${from.toUpperCase()} -> ${to.toUpperCase()} via MyMemory ($0). Review tone before saving.`,
      undoneOk: 'Restored pre-translation draft copy.',
      restoredSeed: (actId) => `Loaded seeded default copy for Act 0${actId}. Click Save to publish changes.`,
      savedOk: (actId) => `Saved Act 0${actId} (EN & ID) and revalidated homepage (/).`,
      saveFooterHint: 'Changes sync both EN and ID on `/` once saved.',
    },
  },
  id: {
    actNames: {
      1: 'Babak 01 · Pembuka Brand',
      2: 'Babak 02 · Lini Unggulan',
      3: 'Babak 03 · Piramida Aroma',
    },
    actBadge: (actId) => `BABAK 0${actId} DARI 03`,
    autoTranslateIdToEn: 'Terjemah Otomatis ID -> EN',
    autoTranslateEnToId: 'Terjemah Otomatis EN -> ID',
    translatingBtn: 'Menerjemahkan...',
    undoDraftBtn: 'Batalkan Terjemahan',
    restoreSeedBtn: 'Kembalikan Bawaan',
    saveBtn: 'Simpan & Publikasikan',
    savingBtn: 'Menyimpan...',
    colIndonesian: 'Bahasa Indonesia (ID)',
    colEnglish: 'Bahasa Inggris (EN · Utama)',
    badgeSaved: 'Tersimpan',
    badgeDraftTranslated: 'Draf Terjemahan',
    badgeUnsaved: 'Belum Disimpan',
    dismissBtn: 'Tutup',
    fields: {
      eyebrow: 'Label Eyebrow',
      title: 'Judul Utama',
      spec: 'Spesifikasi Botol',
      body: 'Narasi Utama',
      pyramid: 'Baris Piramida Aroma (Tetap 3)',
      pyramidHint: 'Top / Heart / Base',
      tierPlaceholder: 'Lapisan',
      notesPlaceholder: 'Daftar aroma',
      primaryCtaLabel: 'Teks Tombol Utama',
      secondaryCtaLabel: 'Teks Tombol Sekunder',
      sharedRoutesTitle: 'Rute Tujuan Tombol CTA & Batas Layar',
      primaryCtaHref: 'Rute Tombol Utama',
      secondaryCtaHref: 'Rute Tombol Sekunder',
      hrefHint: 'Path internal diawali "/" (mis. /catalog, /journal, /bespoke)',
    },
    safety: {
      safe: 'Aman dalam tinggi layar 100dvh',
      nearLimit: 'Mendekati batas huruf — cek tampilan ponsel',
    },
    preview: {
      eyebrow: 'Pratinjau Etalase Langsung',
      subtitle: 'Ganti bahasa pratinjau untuk memeriksa EN & ID sebelum publikasi:',
      brandTitle: 'FGR PARFUMS',
      signInLabel: 'MASUK',
      scrollPrompt: 'GULIR UNTUK MELANJUTKAN',
      pauseLabel: 'JEDA VIDEO ||',
      videoNotice: 'Video latar .mp4 dan poster tetap statis agar sinkronisasi scrollytelling 300vh tetap terjaga.',
    },
    notices: {
      translatedOk: (from, to) =>
        `Draf diterjemahkan ${from.toUpperCase()} -> ${to.toUpperCase()} via MyMemory ($0). Tinjau redaksi sebelum menyimpan.`,
      undoneOk: 'Mengembalikan teks draf sebelum terjemahan otomatis.',
      restoredSeed: (actId) => `Teks bawaan awal dimuat untuk Babak 0${actId}. Klik Simpan untuk mempublikasikan.`,
      savedOk: (actId) => `Babak 0${actId} (EN & ID) tersimpan dan halaman utama (/) diperbarui.`,
      saveFooterHint: 'Perubahan menyinkronkan versi EN & ID di `/` setelah disimpan.',
    },
  },
};
