'use client';

import React from 'react';
import type { StoreCheckoutSettingsUpdateInput } from '../../../types/index.ts';
import type { AdminSettingsMessages } from '../../../lib/i18n/admin-settings.ts';
import {
  STORE_SETTINGS_LIMITS,
  isValidNormalizedWhatsAppPhone,
  normalizeWhatsAppPhone,
} from '../../../lib/store-settings-validation.ts';

interface StoreSettingsFormProps {
  draft: StoreCheckoutSettingsUpdateInput;
  labels: AdminSettingsMessages;
  onChangeField: (field: keyof StoreCheckoutSettingsUpdateInput, value: string) => void;
}

const INPUT_CLS =
  'w-full rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none';
const LABEL_CLS =
  'mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]';

export function StoreSettingsForm({
  draft,
  labels,
  onChangeField,
}: StoreSettingsFormProps) {
  const L = STORE_SETTINGS_LIMITS;
  const f = labels.fields;
  const s = labels.sections;
  const normalizedPhone = normalizeWhatsAppPhone(draft.phoneNumber);
  const phoneOk = isValidNormalizedWhatsAppPhone(normalizedPhone);

  return (
    <div className="space-y-5">
      {/* Contact & SLAs */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
            {s.contactTitle}
          </span>
          <p className="text-[11px] text-[var(--muted)] mt-0.5">{s.contactDesc}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLS}>
              <span>{f.phoneLabel}</span>
              <span>{draft.phoneNumber.length}/{L.phoneRawMax}</span>
            </label>
            <input
              type="text"
              maxLength={L.phoneRawMax}
              value={draft.phoneNumber}
              onChange={(e) => onChangeField('phoneNumber', e.target.value)}
              placeholder={f.phonePlaceholder}
              className={`${INPUT_CLS} font-mono`}
            />
            <p className={`mt-1 text-[11px] font-mono ${phoneOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
              {phoneOk ? `${f.phoneNormalizedPreview} wa.me/${normalizedPhone}` : f.phoneInvalidHint}
            </p>
          </div>

          <div>
            <label className={LABEL_CLS}>
              <span>{f.storeNameLabel}</span>
              <span>{draft.storeName.length}/{L.storeNameMax}</span>
            </label>
            <input
              type="text"
              maxLength={L.storeNameMax}
              value={draft.storeName}
              onChange={(e) => onChangeField('storeName', e.target.value)}
              className={INPUT_CLS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div>
            <label className={LABEL_CLS}>
              <span>{f.preOrderSlaLabel}</span>
              <span>{draft.preOrderLeadTime.length}/{L.leadTimeMax}</span>
            </label>
            <input
              type="text"
              maxLength={L.leadTimeMax}
              value={draft.preOrderLeadTime}
              onChange={(e) => onChangeField('preOrderLeadTime', e.target.value)}
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className={LABEL_CLS}>
              <span>{f.bespokeSlaLabel}</span>
              <span>{draft.bespokeLeadTime.length}/{L.leadTimeMax}</span>
            </label>
            <input
              type="text"
              maxLength={L.leadTimeMax}
              value={draft.bespokeLeadTime}
              onChange={(e) => onChangeField('bespokeLeadTime', e.target.value)}
              className={INPUT_CLS}
            />
          </div>
        </div>
        <p className="text-[11px] text-[var(--muted)]">{f.slaSyncHint}</p>
      </div>

      {/* Retail Framing */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
            {s.retailTitle}
          </span>
          <p className="text-[11px] text-[var(--muted)] mt-0.5">{s.retailDesc}</p>
        </div>

        <div>
          <label className={LABEL_CLS}>
            <span>{f.singleIntroLabel}</span>
            <span>{draft.singleOrderIntro.length}/{L.introMax}</span>
          </label>
          <input
            type="text"
            maxLength={L.introMax}
            value={draft.singleOrderIntro}
            onChange={(e) => onChangeField('singleOrderIntro', e.target.value)}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>
            <span>{f.cartIntroLabel}</span>
            <span>{draft.cartOrderIntro.length}/{L.introMax}</span>
          </label>
          <input
            type="text"
            maxLength={L.introMax}
            value={draft.cartOrderIntro}
            onChange={(e) => onChangeField('cartOrderIntro', e.target.value)}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>
            <span>{f.retailClosingLabel}</span>
            <span>{draft.retailOrderClosing.length}/{L.closingMax}</span>
          </label>
          <textarea
            rows={2}
            maxLength={L.closingMax}
            value={draft.retailOrderClosing}
            onChange={(e) => onChangeField('retailOrderClosing', e.target.value)}
            className={INPUT_CLS}
          />
        </div>
      </div>

      {/* Bespoke Framing */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)]">
            {s.bespokeTitle}
          </span>
          <p className="text-[11px] text-[var(--muted)] mt-0.5">{s.bespokeDesc}</p>
        </div>

        <div>
          <label className={LABEL_CLS}>
            <span>{f.bespokeIntroLabel}</span>
            <span>{draft.bespokeOrderIntro.length}/{L.introMax}</span>
          </label>
          <input
            type="text"
            maxLength={L.introMax}
            value={draft.bespokeOrderIntro}
            onChange={(e) => onChangeField('bespokeOrderIntro', e.target.value)}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>
            <span>{f.bespokeConsultLabel}</span>
            <span>{draft.bespokeConsultIntro.length}/{L.consultIntroMax}</span>
          </label>
          <input
            type="text"
            maxLength={L.consultIntroMax}
            value={draft.bespokeConsultIntro}
            onChange={(e) => onChangeField('bespokeConsultIntro', e.target.value)}
            className={INPUT_CLS}
          />
        </div>

        <div>
          <label className={LABEL_CLS}>
            <span>{f.bespokeClosingLabel}</span>
            <span>{draft.bespokeOrderClosing.length}/{L.closingMax}</span>
          </label>
          <textarea
            rows={2}
            maxLength={L.closingMax}
            value={draft.bespokeOrderClosing}
            onChange={(e) => onChangeField('bespokeOrderClosing', e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <p className="text-[11px] text-[var(--muted)]">{f.lockedFieldsHint}</p>
      </div>
    </div>
  );
}
