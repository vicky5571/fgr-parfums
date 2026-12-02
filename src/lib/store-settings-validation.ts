import type {
  StoreCheckoutSettings,
  StoreCheckoutSettingsUpdateInput,
} from '../types/index.ts';
import { buildDefaultStoreCheckoutSettings } from './store-settings-defaults.ts';

export const STORE_SETTINGS_LIMITS = {
  phoneRawMax: 25,
  storeNameMin: 2,
  storeNameMax: 60,
  leadTimeMin: 2,
  leadTimeMax: 40,
  introMin: 4,
  introMax: 140,
  consultIntroMax: 200,
  closingMin: 4,
  closingMax: 240,
} as const;

export interface RawStoreCheckoutSettingsRow {
  id?: number | string | null;
  whatsapp_phone?: string | null;
  store_name?: string | null;
  pre_order_lead_time?: string | null;
  bespoke_lead_time?: string | null;
  single_order_intro?: string | null;
  cart_order_intro?: string | null;
  retail_order_closing?: string | null;
  bespoke_order_intro?: string | null;
  bespoke_order_closing?: string | null;
  bespoke_consult_intro?: string | null;
  updated_at?: string | null;
}

const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/u;
const VALID_PHONE_PATTERN = /^[1-9][0-9]{9,14}$/;
const cleanStr = (val: unknown): string => (typeof val === 'string' ? val.trim() : '');

export function containsEmoji(value: string): boolean {
  return EMOJI_PATTERN.test(value);
}

/** Strips formatting characters and converts Indonesian local 08... numbers to 628... */
export function normalizeWhatsAppPhone(raw: string): string {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (digits.startsWith('08')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function isValidNormalizedWhatsAppPhone(digits: string): boolean {
  return VALID_PHONE_PATTERN.test(digits);
}

export function cloneStoreCheckoutSettings(config: StoreCheckoutSettings): StoreCheckoutSettings {
  return { ...config };
}

function validateTextField(
  label: string,
  raw: unknown,
  minLen: number,
  maxLen: number
): { valid: true; value: string } | { valid: false; error: string } {
  const value = cleanStr(raw);
  if (value.length < minLen) {
    return { valid: false, error: `${label} must be at least ${minLen} characters.` };
  }
  if (value.length > maxLen) {
    return { valid: false, error: `${label} must not exceed ${maxLen} characters.` };
  }
  if (containsEmoji(value)) {
    return { valid: false, error: `${label} must not contain emojis.` };
  }
  return { valid: true, value };
}

export function normalizeStoreCheckoutSettingsInput(
  input: StoreCheckoutSettingsUpdateInput
): { valid: true; data: StoreCheckoutSettings } | { valid: false; error: string } {
  const rawPhone = cleanStr(input?.phoneNumber);
  if (!rawPhone || rawPhone.length > STORE_SETTINGS_LIMITS.phoneRawMax) {
    return { valid: false, error: 'WhatsApp phone number is required and must be <= 25 chars.' };
  }
  if (containsEmoji(rawPhone)) {
    return { valid: false, error: 'WhatsApp phone number must not contain emojis.' };
  }
  const phoneNumber = normalizeWhatsAppPhone(rawPhone);
  if (!isValidNormalizedWhatsAppPhone(phoneNumber)) {
    return { valid: false, error: 'Enter a valid international WhatsApp number (10–15 digits, e.g. 62831... or 0831...).' };
  }

  const L = STORE_SETTINGS_LIMITS;
  const checks: Array<[keyof StoreCheckoutSettingsUpdateInput, string, number, number]> = [
    ['storeName', 'Store Display Name', L.storeNameMin, L.storeNameMax],
    ['preOrderLeadTime', 'Pre-Order SLA', L.leadTimeMin, L.leadTimeMax],
    ['bespokeLeadTime', 'Bespoke SLA', L.leadTimeMin, L.leadTimeMax],
    ['singleOrderIntro', 'Single Product Greeting', L.introMin, L.introMax],
    ['cartOrderIntro', 'Cart Greeting', L.introMin, L.introMax],
    ['retailOrderClosing', 'Retail Closing Note', L.closingMin, L.closingMax],
    ['bespokeOrderIntro', 'Bespoke Order Greeting', L.introMin, L.introMax],
    ['bespokeOrderClosing', 'Bespoke Closing Note', L.closingMin, L.closingMax],
    ['bespokeConsultIntro', 'Atelier Consultation Greeting', L.introMin, L.consultIntroMax],
  ];

  const normalized = { ...buildDefaultStoreCheckoutSettings(), phoneNumber };
  for (const [key, label, min, max] of checks) {
    const res = validateTextField(label, input?.[key], min, max);
    if (!res.valid) return res;
    normalized[key] = res.value;
  }

  return { valid: true, data: normalized };
}

export function mapDbRowToStoreCheckoutSettings(row: RawStoreCheckoutSettingsRow): StoreCheckoutSettings {
  const fb = buildDefaultStoreCheckoutSettings();
  const normalizedPhone = normalizeWhatsAppPhone(cleanStr(row.whatsapp_phone));
  return {
    phoneNumber: isValidNormalizedWhatsAppPhone(normalizedPhone) ? normalizedPhone : fb.phoneNumber,
    storeName: cleanStr(row.store_name) || fb.storeName,
    preOrderLeadTime: cleanStr(row.pre_order_lead_time) || fb.preOrderLeadTime,
    bespokeLeadTime: cleanStr(row.bespoke_lead_time) || fb.bespokeLeadTime,
    singleOrderIntro: cleanStr(row.single_order_intro) || fb.singleOrderIntro,
    cartOrderIntro: cleanStr(row.cart_order_intro) || fb.cartOrderIntro,
    retailOrderClosing: cleanStr(row.retail_order_closing) || fb.retailOrderClosing,
    bespokeOrderIntro: cleanStr(row.bespoke_order_intro) || fb.bespokeOrderIntro,
    bespokeOrderClosing: cleanStr(row.bespoke_order_closing) || fb.bespokeOrderClosing,
    bespokeConsultIntro: cleanStr(row.bespoke_consult_intro) || fb.bespokeConsultIntro,
    updatedAt: row.updated_at || undefined,
  };
}
