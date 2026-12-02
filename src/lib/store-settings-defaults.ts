import type { StoreCheckoutSettings } from '../types/index.ts';

export function buildDefaultStoreCheckoutSettings(): StoreCheckoutSettings {
  return {
    phoneNumber: '6282313307542',
    storeName: 'FGR Parfums Official',
    preOrderLeadTime: '3-7 Hari',
    bespokeLeadTime: '3-7 Hari Kerja',
    singleOrderIntro: 'saya ingin memesan wewangian berikut:',
    cartOrderIntro: 'saya ingin memesan:',
    retailOrderClosing: 'Mohon konfirmasi ketersediaan, ongkir, dan rincian pembayarannya. Terima kasih!',
    bespokeOrderIntro: 'saya ingin memesan wewangian racikan kustom:',
    bespokeOrderClosing: 'Mohon konfirmasi ketersediaan bahan mentah dan jadwal peracikan botol saya. Terima kasih.',
    bespokeConsultIntro: 'saya ingin berkonsultasi mengenai layanan Bespoke Perfumery untuk pembuatan wewangian kustom.',
  };
}
