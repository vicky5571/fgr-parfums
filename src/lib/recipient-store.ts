'use client';

import { useCallback, useRef, useState, useSyncExternalStore } from 'react';
import {
  DEFAULT_LANGUAGE,
  type AppLanguage,
  type CustomerShippingDefaults,
  type RecipientDetails,
  type RecipientValidationErrors,
  type RecipientValidationResult,
} from '../types/index.ts';
import { COMMON_DICTIONARY } from './i18n/common.ts';
import { useLanguage } from './i18n/language-context.ts';

export const RECIPIENT_STORAGE_KEY = 'fgr_perfums_recipient_v1';
const EMPTY_RECIPIENT: RecipientDetails = {
  customerName: '',
  shippingAddress: '',
  notes: '',
};

const FIELD_LIMITS: Record<keyof RecipientDetails, number> = {
  customerName: 80,
  shippingAddress: 300,
  notes: 200,
};

let memoryRecipient: RecipientDetails = EMPTY_RECIPIENT;
let listeners: Array<() => void> = [];

function notify() {
  listeners.forEach((listener) => listener());
}

/**
 * Truncates recipient field input to its configured character ceiling.
 */
export function sanitizeRecipientInput(value: string, maxLength: number): string {
  return value.slice(0, maxLength);
}

/** Pure helper that fills only empty recipient fields from signed-in account defaults. */
export function mergeRecipientDefaults(
  current: RecipientDetails,
  defaults: Partial<CustomerShippingDefaults>
): RecipientDetails {
  const nextName =
    current.customerName.trim() === '' && defaults.fullName?.trim()
      ? sanitizeRecipientInput(defaults.fullName.trim(), FIELD_LIMITS.customerName)
      : current.customerName;
  const nextAddress =
    current.shippingAddress.trim() === '' && defaults.shippingAddress?.trim()
      ? sanitizeRecipientInput(defaults.shippingAddress.trim(), FIELD_LIMITS.shippingAddress)
      : current.shippingAddress;
  const currentNotes = current.notes || '';
  const nextNotes =
    currentNotes.trim() === '' && defaults.shippingNotes?.trim()
      ? sanitizeRecipientInput(defaults.shippingNotes.trim(), FIELD_LIMITS.notes)
      : currentNotes;

  return { customerName: nextName, shippingAddress: nextAddress, notes: nextNotes };
}

export function hydrateEmptyRecipientFields(defaults: Partial<CustomerShippingDefaults>): void {
  const merged = mergeRecipientDefaults(memoryRecipient, defaults);
  if (
    merged.customerName !== memoryRecipient.customerName ||
    merged.shippingAddress !== memoryRecipient.shippingAddress ||
    (merged.notes || '') !== (memoryRecipient.notes || '')
  ) {
    saveToSession(merged);
  }
}

/**
 * Validates required recipient checkout fields before allowing WhatsApp handoff.
 */
export function validateRecipientDetails(
  details: RecipientDetails,
  lang: AppLanguage = DEFAULT_LANGUAGE
): RecipientValidationResult {
  const errors: RecipientValidationErrors = {};
  const messages = COMMON_DICTIONARY[lang].recipientErrors;
  const trimmedName = (details.customerName || '').trim();
  const trimmedAddress = (details.shippingAddress || '').trim();

  if (trimmedName.length < 2) {
    errors.customerName = messages.customerNameMin;
  }
  if (trimmedAddress.length < 10) {
    errors.shippingAddress = messages.shippingAddressMin;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Moves keyboard focus to the first invalid recipient form field.
 */
function focusFirstInvalidRecipientField(
  errors: RecipientValidationErrors,
  nameInput: HTMLInputElement | null,
  addressInput: HTMLTextAreaElement | null
): void {
  if (errors.customerName) {
    nameInput?.focus();
  } else if (errors.shippingAddress) {
    addressInput?.focus();
  }
}

function loadFromSession(): RecipientDetails {
  if (typeof window === 'undefined') return EMPTY_RECIPIENT;
  try {
    const raw = window.sessionStorage.getItem(RECIPIENT_STORAGE_KEY);
    if (!raw) return EMPTY_RECIPIENT;
    const parsed = JSON.parse(raw) as Partial<RecipientDetails>;
    return {
      customerName:
        typeof parsed.customerName === 'string'
          ? parsed.customerName.slice(0, FIELD_LIMITS.customerName)
          : '',
      shippingAddress:
        typeof parsed.shippingAddress === 'string'
          ? parsed.shippingAddress.slice(0, FIELD_LIMITS.shippingAddress)
          : '',
      notes:
        typeof parsed.notes === 'string'
          ? parsed.notes.slice(0, FIELD_LIMITS.notes)
          : '',
    };
  } catch {
    return EMPTY_RECIPIENT;
  }
}

function saveToSession(next: RecipientDetails) {
  memoryRecipient = next;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(RECIPIENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private mode blocks
    }
    window.dispatchEvent(new Event('recipient-updated'));
  }
  notify();
}

if (typeof window !== 'undefined') {
  memoryRecipient = loadFromSession();
  window.addEventListener('recipient-updated', notify);
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

const getSnapshot = () => memoryRecipient;
const getServerSnapshot = () => EMPTY_RECIPIENT;
const subscribeHydration = () => () => {};
const getHydratedSnapshot = () => true;
const getServerHydratedSnapshot = () => false;

/**
 * React hook for reading and updating session-scoped recipient shipping details.
 */
export function useRecipientDetails() {
  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getHydratedSnapshot,
    getServerHydratedSnapshot
  );
  const recipient = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setField = (field: keyof RecipientDetails, value: string) => {
    const next: RecipientDetails = {
      ...memoryRecipient,
      [field]: sanitizeRecipientInput(value, FIELD_LIMITS[field]),
    };
    saveToSession(next);
  };

  const clearRecipient = () => saveToSession(EMPTY_RECIPIENT);

  return {
    recipient: isHydrated ? recipient : EMPTY_RECIPIENT,
    isHydrated,
    setField,
    clearRecipient,
  };
}

/**
 * Provides refs, error visibility state, and native anchor guard for recipient checkout triggers.
 */
export function useRecipientValidation(recipient: RecipientDetails) {
  const [showErrors, setShowErrors] = useState(false);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const addressInputRef = useRef<HTMLTextAreaElement>(null);
  const { lang } = useLanguage();

  const validation = validateRecipientDetails(recipient, lang);
  const displayedErrors = showErrors ? validation.errors : undefined;

  const guardOrderAction = (e: { preventDefault: () => void }): boolean => {
    if (!validation.valid) {
      e.preventDefault();
      setShowErrors(true);
      focusFirstInvalidRecipientField(
        validation.errors,
        nameInputRef.current,
        addressInputRef.current
      );
      return false;
    }
    setShowErrors(false);
    return true;
  };

  const resetErrors = useCallback(() => setShowErrors(false), []);

  return {
    displayedErrors,
    nameInputRef,
    addressInputRef,
    guardOrderAction,
    resetErrors,
  };
}
