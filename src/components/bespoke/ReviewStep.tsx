'use client';

import React from 'react';
import type {
  BespokeFormula,
  BespokePackaging,
  BespokePriceBreakdown,
  RecipientDetails,
} from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { useRecipientValidation } from '../../lib/recipient-store.ts';
import { RecipientDetailsForm } from '../common/RecipientDetailsForm.tsx';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { SaveBespokeFormulaButton } from './SaveBespokeFormulaButton.tsx';

interface ReviewStepProps {
  formula: BespokeFormula;
  pricing: BespokePriceBreakdown;
  onSelectPackaging: (packaging: BespokePackaging) => void;
  onPrev: () => void;
  whatsAppOrderUrl: string;
  whatsAppInquiryUrl: string;
  recipient: RecipientDetails;
  onChangeRecipient: (field: keyof RecipientDetails, value: string) => void;
  vesselLabel?: string;
  vesselDisplayName?: string;
  bespokeLeadTime?: string;
}

export function ReviewStep({
  formula,
  pricing,
  onSelectPackaging,
  onPrev,
  whatsAppOrderUrl,
  whatsAppInquiryUrl,
  recipient,
  onChangeRecipient,
  vesselLabel,
  vesselDisplayName,
  bespokeLeadTime,
}: ReviewStepProps) {
  const { t } = useLanguage();
  const rv = t.bespoke.review;
  const { displayedErrors, nameInputRef, addressInputRef, guardOrderAction } =
    useRecipientValidation(recipient);

  const concLabel =
    formula.concentration === 'EXTRAIT_DE_PARFUM'
      ? rv.extraitLabel
      : rv.edpLabel;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--gold)]">
          {rv.stageTag}
        </span>
        <h2 className="mt-1 font-serif text-2xl font-normal text-[var(--ink)] sm:text-3xl">
          {rv.heading}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[var(--muted)] sm:text-sm">
          {rv.intro}
        </p>
      </div>

      {/* Packaging Selection */}
      <div className="space-y-3">
        <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink)]/80">
          {rv.packagingLabel}
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSelectPackaging('RIGID_COFFRET')}
            className={`rounded-lg border p-3.5 text-left transition-all cursor-pointer ${
              formula.boxPackaging === 'RIGID_COFFRET'
                ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-sm font-medium text-[var(--ink)]">{rv.rigidTitle}</span>
              <span className="font-mono text-[10px] text-[var(--muted)]">{rv.includedBadge}</span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--muted)] leading-relaxed">
              {rv.rigidDesc}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onSelectPackaging('MAHOGANY_WOOD')}
            className={`rounded-lg border p-3.5 text-left transition-all cursor-pointer ${
              formula.boxPackaging === 'MAHOGANY_WOOD'
                ? 'border-[var(--gold)] bg-[var(--gold-soft)]'
                : 'border-[var(--line)] bg-[var(--bg)] hover:border-[var(--muted)]/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-sm font-medium text-[var(--ink)]">{rv.mahoganyTitle}</span>
              <span className={`font-mono text-[10px] font-semibold ${formula.boxPackaging === 'MAHOGANY_WOOD' ? 'text-[var(--gold-strong)]' : 'text-[var(--gold)]'}`}>+Rp 75.000</span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--muted)] leading-relaxed">
              {rv.mahoganyDesc}
            </p>
          </button>
        </div>
      </div>

      {/* Recipe Details Card */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-2.5">
          <span className="font-mono text-xs uppercase tracking-wider text-[var(--gold)]">
            {rv.formulaSummaryTitle}
          </span>
          <span className="font-mono text-[10px] text-[var(--muted)]">
            {vesselLabel?.trim() || `${formula.vesselSize}ml`} | {concLabel}
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex gap-2">
            <span className="font-mono text-[var(--muted)] w-28 shrink-0">Top ({formula.ratios.top}%):</span>
            <span className="text-[var(--ink)]/90">{formula.topNotes.join(', ') || '-'}</span>
          </div>
          <div className="flex gap-2">
            <span className="font-mono text-[var(--muted)] w-28 shrink-0">Heart ({formula.ratios.heart}%):</span>
            <span className="text-[var(--ink)]/90">{formula.heartNotes.join(', ') || '-'}</span>
          </div>
          <div className="flex gap-2">
            <span className="font-mono text-[var(--muted)] w-28 shrink-0">Base ({formula.ratios.base}%):</span>
            <span className="text-[var(--ink)]/90">{formula.baseNotes.join(', ') || '-'}</span>
          </div>
        </div>
      </div>

      {/* Itemized Price Breakdown */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-4 space-y-2.5">
        <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--muted)] border-b border-[var(--line)] pb-2">
          {rv.priceBreakdownTitle}
        </span>

        <div className="flex justify-between text-xs text-[var(--ink)]/80">
          <span>{vesselDisplayName?.trim() || `${formula.vesselSize}ml`}</span>
          <span className="font-mono">{formatRupiah(pricing.basePrice)}</span>
        </div>

        {pricing.concentrationSurcharge > 0 && (
          <div className="flex justify-between text-xs text-[var(--ink)]/80">
            <span>{rv.extraitSurcharge}</span>
            <span className="font-mono text-[var(--gold)]">+{formatRupiah(pricing.concentrationSurcharge)}</span>
          </div>
        )}

        {pricing.preciousNotesSurcharges.map((p, idx) => (
          <div key={`${p.noteName}-${idx}`} className="flex justify-between text-xs text-[var(--ink)]/80">
            <span>{rv.preciousNote(p.noteName)}</span>
            <span className="font-mono text-[var(--gold)]">+{formatRupiah(p.surcharge)}</span>
          </div>
        ))}

        {pricing.packagingSurcharge > 0 && (
          <div className="flex justify-between text-xs text-[var(--ink)]/80">
            <span>{rv.mahoganyItem}</span>
            <span className="font-mono text-[var(--gold)]">+{formatRupiah(pricing.packagingSurcharge)}</span>
          </div>
        )}

        <div className="flex justify-between text-xs text-[var(--muted)]">
          <span>{rv.recipeCardItem}</span>
          <span className="font-mono text-[var(--muted)]">{rv.recipeCardFree}</span>
        </div>

        <div className="flex justify-between pt-3 border-t border-[var(--line)] font-serif text-base text-[var(--ink)]">
          <span>{rv.estimatedTotal}</span>
          <span className="font-mono text-lg text-[var(--gold)] font-semibold">
            {formatRupiah(pricing.totalPrice)}
          </span>
        </div>
      </div>

      {/* Maturation Notice */}
      <div className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] p-3.5 text-xs text-[var(--ink)]/80">
        <span className="font-mono text-[10px] uppercase tracking-wider font-semibold text-[var(--gold-strong)] block mb-1">
          {rv.coldAgingTitle(bespokeLeadTime)}
        </span>
        {rv.coldAgingBody}
      </div>

      {/* Recipient & Shipping Details */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] p-4 space-y-3">
        <span className="block font-mono text-[11px] uppercase tracking-wider text-[var(--ink)]/80 border-b border-[var(--line)] pb-2">
          {rv.recipientHeading}
        </span>
        <RecipientDetailsForm
          values={recipient}
          errors={displayedErrors}
          onChange={onChangeRecipient}
          variant="bespoke"
          idPrefix="bespoke"
          firstInputRef={nameInputRef}
          addressInputRef={addressInputRef}
        />
      </div>

      {/* Action Buttons */}
      <div className="space-y-3 pt-2">
        <a
          href={whatsAppOrderUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={guardOrderAction}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--gold-ink)] transition-transform hover:scale-[1.01] hover:bg-[var(--gold-strong)] text-center"
        >
          {rv.orderCta}
          <span aria-hidden="true">&rarr;</span>
        </a>

        <SaveBespokeFormulaButton formula={formula} />

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onPrev}
            className="font-mono text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)]"
          >
            &larr; {rv.prevCta}
          </button>

          <a
            href={whatsAppInquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)] hover:text-[var(--gold)] transition-colors"
          >
            {rv.consultCta} &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}
