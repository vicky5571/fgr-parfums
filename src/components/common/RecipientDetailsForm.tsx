'use client';

import React from 'react';
import type { RecipientDetails, RecipientValidationErrors } from '../../types/index.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export interface RecipientDetailsFormProps {
  values: RecipientDetails;
  errors?: RecipientValidationErrors;
  onChange: (field: keyof RecipientDetails, value: string) => void;
  variant?: 'atelier' | 'bespoke';
  idPrefix?: string;
  firstInputRef?: React.RefObject<HTMLInputElement | null>;
  addressInputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const VARIANT_STYLES = {
  atelier: {
    label: 'font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]',
    required: 'text-[var(--accent)]',
    baseInput:
      'rounded-xl border bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none transition-colors',
    validBorder: 'border-[var(--control-line)] focus:border-[var(--accent)]',
    invalidBorder: 'border-[var(--danger)] focus:border-[var(--danger)]',
    errorText: 'text-[11px] text-[var(--danger)]',
  },
  bespoke: {
    label: 'font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]',
    required: 'text-[var(--gold)]',
    baseInput:
      'rounded-lg border bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none transition-colors',
    validBorder: 'border-[var(--control-line)] focus:border-[var(--gold)]',
    invalidBorder: 'border-[var(--danger)] focus:border-[var(--danger)]',
    errorText: 'text-[11px] text-[var(--danger)]',
  },
} as const;

export function RecipientDetailsForm({
  values,
  errors,
  onChange,
  variant = 'atelier',
  idPrefix = 'checkout',
  firstInputRef,
  addressInputRef,
}: RecipientDetailsFormProps) {
  const { t } = useLanguage();
  const labels = t.common.recipient;
  const styles = VARIANT_STYLES[variant];
  const nameId = `${idPrefix}-customer-name`;
  const addressId = `${idPrefix}-shipping-address`;
  const notesId = `${idPrefix}-order-notes`;
  const nameErrorId = `${nameId}-error`;
  const addressErrorId = `${addressId}-error`;

  return (
    <div className="flex flex-col gap-3.5 text-xs">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={nameId} className={styles.label}>
          {labels.customerNameLabel} <span className={styles.required} aria-hidden="true">*</span>
        </label>
        <input
          ref={firstInputRef}
          id={nameId}
          type="text"
          maxLength={80}
          autoComplete="name"
          required
          aria-required="true"
          aria-invalid={Boolean(errors?.customerName)}
          aria-describedby={errors?.customerName ? nameErrorId : undefined}
          value={values.customerName}
          onChange={(e) => onChange('customerName', e.target.value)}
          placeholder={labels.customerNamePlaceholder}
          className={`${styles.baseInput} ${
            errors?.customerName ? styles.invalidBorder : styles.validBorder
          }`}
        />
        {errors?.customerName && (
          <p id={nameErrorId} role="alert" className={styles.errorText}>
            {errors.customerName}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={addressId} className={styles.label}>
          {labels.shippingAddressLabel} <span className={styles.required} aria-hidden="true">*</span>
        </label>
        <textarea
          ref={addressInputRef}
          id={addressId}
          rows={3}
          maxLength={300}
          autoComplete="street-address"
          required
          aria-required="true"
          aria-invalid={Boolean(errors?.shippingAddress)}
          aria-describedby={errors?.shippingAddress ? addressErrorId : undefined}
          value={values.shippingAddress}
          onChange={(e) => onChange('shippingAddress', e.target.value)}
          placeholder={labels.shippingAddressPlaceholder}
          className={`${styles.baseInput} resize-none ${
            errors?.shippingAddress ? styles.invalidBorder : styles.validBorder
          }`}
        />
        {errors?.shippingAddress && (
          <p id={addressErrorId} role="alert" className={styles.errorText}>
            {errors.shippingAddress}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={notesId} className={styles.label}>
          {labels.notesLabel}
        </label>
        <input
          id={notesId}
          type="text"
          maxLength={200}
          value={values.notes || ''}
          onChange={(e) => onChange('notes', e.target.value)}
          placeholder={labels.notesPlaceholder}
          className={`${styles.baseInput} ${styles.validBorder}`}
        />
      </div>
    </div>
  );
}
