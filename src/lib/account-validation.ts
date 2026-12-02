import type {
  BespokeAccordProfile,
  BespokeConcentration,
  BespokeFormula,
  BespokePackaging,
  BespokeRatios,
  BespokeVesselId,
  CustomerShippingDefaults,
  SaveBespokeFormulaInput,
  SignUpInput,
  UpdateOwnProfileInput,
} from '../types/index.ts';
import { sanitizeRedirectPath, validateEmail, validatePassword } from './auth-state.ts';
import { ACCORD_PRESETS } from './bespoke.ts';
import { containsEmoji } from './store-settings-validation.ts';

export const MAX_SAVED_BESPOKE_FORMULAS = 20;

export const PROFILE_WHITELISTED_UPDATE_FIELDS = [
  'full_name',
  'phone',
  'default_shipping_address',
  'default_shipping_notes',
  'updated_at',
] as const;

const CONCENTRATIONS: ReadonlyArray<BespokeConcentration> = ['EAU_DE_PARFUM', 'EXTRAIT_DE_PARFUM'];
const ACCORD_PROFILES: ReadonlyArray<BespokeAccordProfile> = [
  'FRESH_FORWARD',
  'BALANCED_HARMONY',
  'DEEP_RESINOUS',
];
const PACKAGINGS: ReadonlyArray<BespokePackaging> = ['RIGID_COFFRET', 'MAHOGANY_WOOD'];
const PHONE_FORMAT_REGEX = /^[+\d\s-]+$/;

function cleanStr(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const cleaned = cleanStr(item);
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      out.push(cleaned);
    }
  }
  return out;
}

export function validateFormulaName(
  raw: unknown
): { valid: true; value: string } | { valid: false; error: string } {
  const value = cleanStr(raw);
  if (value.length < 2 || value.length > 80) {
    return { valid: false, error: 'Formula name must be between 2 and 80 characters.' };
  }
  if (containsEmoji(value)) {
    return { valid: false, error: 'Formula name must not contain emojis.' };
  }
  return { valid: true, value };
}

export function validateProfileUpdateInput(
  input: UpdateOwnProfileInput
): { valid: true; data: CustomerShippingDefaults } | { valid: false; error: string } {
  const fullName = cleanStr(input?.fullName);
  if (fullName.length < 2 || fullName.length > 80) {
    return { valid: false, error: 'Full name must be between 2 and 80 characters.' };
  }
  if (containsEmoji(fullName)) {
    return { valid: false, error: 'Full name must not contain emojis.' };
  }

  const phone = cleanStr(input?.phone);
  if (phone) {
    if (containsEmoji(phone)) {
      return { valid: false, error: 'Phone number must not contain emojis.' };
    }
    const digitCount = phone.replace(/\D/g, '').length;
    if (phone.length < 8 || phone.length > 25 || !PHONE_FORMAT_REGEX.test(phone) || digitCount < 8 || digitCount > 15) {
      return { valid: false, error: 'Enter a valid phone number (8–25 characters).' };
    }
  }

  const shippingAddress = cleanStr(input?.shippingAddress);
  if (shippingAddress) {
    if (containsEmoji(shippingAddress)) {
      return { valid: false, error: 'Shipping address must not contain emojis.' };
    }
    if (shippingAddress.length < 10 || shippingAddress.length > 300) {
      return { valid: false, error: 'Shipping address must be between 10 and 300 characters.' };
    }
  }

  const shippingNotes = cleanStr(input?.shippingNotes);
  if (shippingNotes.length > 200) {
    return { valid: false, error: 'Shipping notes must not exceed 200 characters.' };
  }
  if (containsEmoji(shippingNotes)) {
    return { valid: false, error: 'Shipping notes must not contain emojis.' };
  }

  return {
    valid: true,
    data: { fullName, phone, shippingAddress, shippingNotes },
  };
}

export function normalizeSignUpInput(
  input: SignUpInput
):
  | { valid: true; data: { fullName: string; email: string; password: string; nextPath: string | null } }
  | { valid: false; error: string } {
  const fullName = cleanStr(input?.fullName);
  if (fullName.length < 2 || fullName.length > 80) {
    return { valid: false, error: 'Full name must be between 2 and 80 characters.' };
  }
  if (containsEmoji(fullName)) {
    return { valid: false, error: 'Full name must not contain emojis.' };
  }

  const email = cleanStr(input?.email).toLowerCase();
  if (!validateEmail(email)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  const passCheck = validatePassword(input?.password || '');
  if (!passCheck.valid) {
    return { valid: false, error: 'Password must be at least 8 characters.' };
  }
  if (input.password !== input.confirmPassword) {
    return { valid: false, error: 'Password and confirmation do not match.' };
  }

  return {
    valid: true,
    data: {
      fullName,
      email,
      password: input.password,
      nextPath: sanitizeRedirectPath(input.nextPath),
    },
  };
}

export function validateSaveBespokeFormulaInput(
  input: SaveBespokeFormulaInput
): { valid: true; formulaName: string; formula: BespokeFormula & { vesselId: BespokeVesselId } } | { valid: false; error: string } {
  const nameCheck = validateFormulaName(input?.formulaName);
  if (!nameCheck.valid) return nameCheck;

  const raw = input?.formula;
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Bespoke formula payload is required.' };
  }

  const vesselId: BespokeVesselId =
    raw.vesselId === 1 || raw.vesselId === 2 ? raw.vesselId : raw.vesselSize <= 35 ? 1 : 2;
  const vesselSize = Number.isFinite(raw.vesselSize) && raw.vesselSize > 0 ? Math.round(raw.vesselSize) : vesselId === 1 ? 30 : 50;

  if (!CONCENTRATIONS.includes(raw.concentration)) {
    return { valid: false, error: 'Invalid fragrance concentration.' };
  }
  if (!ACCORD_PROFILES.includes(raw.accordProfile)) {
    return { valid: false, error: 'Invalid accord profile.' };
  }
  if (!PACKAGINGS.includes(raw.boxPackaging)) {
    return { valid: false, error: 'Invalid box packaging selection.' };
  }

  const topNotes = cleanStringArray(raw.topNotes);
  const heartNotes = cleanStringArray(raw.heartNotes);
  const baseNotes = cleanStringArray(raw.baseNotes);
  if (topNotes.length === 0 || heartNotes.length === 0 || baseNotes.length === 0) {
    return { valid: false, error: 'Formula must include at least 1 top, heart, and base note.' };
  }

  const r = raw.ratios;
  const ratiosValid =
    r &&
    Number.isFinite(r.top) &&
    Number.isFinite(r.heart) &&
    Number.isFinite(r.base) &&
    Math.round(r.top + r.heart + r.base) === 100;
  const ratios: BespokeRatios = ratiosValid
    ? { top: Math.round(r.top), heart: Math.round(r.heart), base: Math.round(r.base) }
    : ACCORD_PRESETS[raw.accordProfile];

  return {
    valid: true,
    formulaName: nameCheck.value,
    formula: {
      vesselId,
      vesselSize,
      concentration: raw.concentration,
      topNotes,
      heartNotes,
      baseNotes,
      accordProfile: raw.accordProfile,
      ratios,
      boxPackaging: raw.boxPackaging,
    },
  };
}
