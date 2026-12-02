import type { AppLanguage } from '../../types/index.ts';

export interface AdminSettingsMessages {
  migrationMissingWarning: string;
  restoreDefaultsBtn: string;
  saveBtn: string;
  savingBtn: string;
  dismissBtn: string;
  dirtyBadge: string;
  savedBadge: string;
  notices: {
    restoredDefaults: string;
    savedOk: string;
    saveFooterHint: string;
  };
  sections: {
    contactTitle: string;
    contactDesc: string;
    retailTitle: string;
    retailDesc: string;
    bespokeTitle: string;
    bespokeDesc: string;
  };
  fields: {
    phoneLabel: string;
    phonePlaceholder: string;
    phoneNormalizedPreview: string;
    phoneInvalidHint: string;
    storeNameLabel: string;
    preOrderSlaLabel: string;
    bespokeSlaLabel: string;
    slaSyncHint: string;
    singleIntroLabel: string;
    cartIntroLabel: string;
    retailClosingLabel: string;
    bespokeIntroLabel: string;
    bespokeClosingLabel: string;
    bespokeConsultLabel: string;
    lockedFieldsHint: string;
  };
  preview: {
    eyebrow: string;
    subtitle: string;
    testLinkCta: string;
    targetPhoneLabel: string;
    tabs: {
      single: string;
      cart: string;
      bespokeOrder: string;
      bespokeConsult: string;
    };
  };
}

export const ADMIN_SETTINGS_DICTIONARY: Record<AppLanguage, AdminSettingsMessages> = {
  en: {
    migrationMissingWarning:
      'Supabase table public.store_checkout_settings is missing. Run supabase/migrations/20261202000003_create_store_checkout_settings.sql in Supabase SQL Editor so changes persist.',
    restoreDefaultsBtn: 'Restore Defaults',
    saveBtn: 'Save Settings',
    savingBtn: 'Saving...',
    dismissBtn: 'Dismiss',
    dirtyBadge: 'Unsaved Edit',
    savedBadge: 'Live Config',
    notices: {
      restoredDefaults: 'Loaded default WhatsApp checkout settings. Click Save Settings to publish.',
      savedOk: 'Saved store checkout settings and refreshed storefront WhatsApp links.',
      saveFooterHint: 'Zero-emoji and 62... international phone rules are verified automatically before saving.',
    },
    sections: {
      contactTitle: 'WhatsApp Concierge & SLA Lead Times',
      contactDesc: 'Single destination WhatsApp number, display name, and synced Storefront SLA timelines.',
      retailTitle: 'Retail Checkout Framing (Single Product & Cart)',
      retailDesc: 'Itemized product rows, Rupiah totals, and buyer address blocks remain locked in code for safety.',
      bespokeTitle: 'Bespoke Atelier Framing (Custom Order & Consultation)',
      bespokeDesc: 'Customize opener and confirmation notes while preserving automated fragrance pyramid breakdowns.',
    },
    fields: {
      phoneLabel: 'WhatsApp CS Phone Number',
      phonePlaceholder: 'e.g. 6282313307542 or 082313307542',
      phoneNormalizedPreview: 'Normalized URL Target:',
      phoneInvalidHint: 'Enter 10–15 numeric digits (local 08... automatically converts to 628...).',
      storeNameLabel: 'Store Display Name',
      preOrderSlaLabel: 'Pre-Order Lead Time',
      bespokeSlaLabel: 'Bespoke Maceration SLA',
      slaSyncHint: 'Syncs with WhatsApp checkout text and UI SLA labels on /products/[slug] and /bespoke.',
      singleIntroLabel: 'Single Product Greeting',
      cartIntroLabel: 'Shopping Cart Greeting',
      retailClosingLabel: 'Retail Closing Instruction',
      bespokeIntroLabel: 'Bespoke Formula Order Greeting',
      bespokeClosingLabel: 'Bespoke Closing Instruction',
      bespokeConsultLabel: 'Atelier Consultation Greeting',
      lockedFieldsHint: 'Product details, perfume pyramid ratios, pricing, and shipping address lines are inserted automatically by code.',
    },
    preview: {
      eyebrow: 'Live WhatsApp Checkout Preview',
      subtitle: 'Inspect generated message payloads and test the wa.me target before publishing:',
      testLinkCta: 'Test wa.me Link ↗',
      targetPhoneLabel: 'Destination Number',
      tabs: {
        single: 'Single PO',
        cart: 'Cart Order',
        bespokeOrder: 'Bespoke Order',
        bespokeConsult: 'Consult',
      },
    },
  },
  id: {
    migrationMissingWarning:
      'Tabel Supabase public.store_checkout_settings belum dibuat. Jalankan supabase/migrations/20261202000003_create_store_checkout_settings.sql di Supabase SQL Editor agar pengaturan tersimpan.',
    restoreDefaultsBtn: 'Kembalikan Bawaan',
    saveBtn: 'Simpan Pengaturan',
    savingBtn: 'Menyimpan...',
    dismissBtn: 'Tutup',
    dirtyBadge: 'Belum Disimpan',
    savedBadge: 'Konfigurasi Aktif',
    notices: {
      restoredDefaults: 'Pengaturan bawaan checkout WhatsApp dimuat. Klik Simpan untuk mempublikasikan.',
      savedOk: 'Pengaturan checkout toko disimpan & seluruh tautan WhatsApp etalase telah diperbarui.',
      saveFooterHint: 'Aturan bebas emoji dan format nomor 62... divalidasi otomatis sebelum disimpan.',
    },
    sections: {
      contactTitle: 'Nomor WhatsApp Concierge & Estimasi Waktu (SLA)',
      contactDesc: 'Nomor WhatsApp tujuan utama, nama toko, dan estimasi waktu pengerjaan tersinkron ke etalase.',
      retailTitle: 'Framing Checkout Ritel (Produk Satuan & Keranjang)',
      retailDesc: 'Daftar item, total Rupiah, dan data alamat pembeli dikunci oleh sistem agar selalu presisi.',
      bespokeTitle: 'Framing Atelier Bespoke (Racikan Kustom & Konsultasi)',
      bespokeDesc: 'Atur sapaan dan instruksi penutup sambil menjaga rincian piramida aroma otomatis.',
    },
    fields: {
      phoneLabel: 'Nomor WhatsApp CS Toko',
      phonePlaceholder: 'mis. 6282313307542 atau 082313307542',
      phoneNormalizedPreview: 'Target URL Ternormalisasi:',
      phoneInvalidHint: 'Masukkan 10–15 digit angka (awalan 08... otomatis dikonversi ke 628...).',
      storeNameLabel: 'Nama Tampilan Toko',
      preOrderSlaLabel: 'Estimasi Waktu Pre-Order',
      bespokeSlaLabel: 'Estimasi Maserasi Bespoke',
      slaSyncHint: 'Tersinkron langsung ke pesan WhatsApp dan label SLA di /products/[slug] serta /bespoke.',
      singleIntroLabel: 'Sapaan Pembuka (Produk Satuan)',
      cartIntroLabel: 'Sapaan Pembuka (Keranjang)',
      retailClosingLabel: 'Instruksi Penutup Ritel',
      bespokeIntroLabel: 'Sapaan Pembuka (Formula Bespoke)',
      bespokeClosingLabel: 'Instruksi Penutup Bespoke',
      bespokeConsultLabel: 'Sapaan Konsultasi Atelier',
      lockedFieldsHint: 'Rincian produk, rasio piramida parfum, harga, dan data pengiriman disisipkan otomatis oleh kode.',
    },
    preview: {
      eyebrow: 'Pratinjau Pesan WhatsApp Langsung',
      subtitle: 'Periksa hasil pesan di setiap kanal dan uji tautan wa.me sebelum menyimpan:',
      testLinkCta: 'Uji Tautan wa.me ↗',
      targetPhoneLabel: 'Nomor Tujuan',
      tabs: {
        single: 'PO Satuan',
        cart: 'Keranjang',
        bespokeOrder: 'Order Bespoke',
        bespokeConsult: 'Konsultasi',
      },
    },
  },
};
