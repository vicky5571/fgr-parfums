'use client';

import React, { useEffect } from 'react';
import type { RecipientDetails } from '../../types/index.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { useRecipientValidation } from '../../lib/recipient-store.ts';
import { RecipientDetailsForm } from '../common/RecipientDetailsForm.tsx';
import { useAccountRecipientPrefill } from '../common/useAccountRecipientPrefill.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

export interface DirectOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  variantName: string;
  quantity: number;
  totalPrice: number;
  isPreOrder: boolean;
  preOrderLeadTime?: string;
  whatsappUrl: string;
  recipient: RecipientDetails;
  onChangeRecipient: (field: keyof RecipientDetails, value: string) => void;
}

export function DirectOrderModal({
  isOpen,
  onClose,
  productName,
  variantName,
  quantity,
  totalPrice,
  isPreOrder,
  preOrderLeadTime,
  whatsappUrl,
  recipient,
  onChangeRecipient,
}: DirectOrderModalProps) {
  useAccountRecipientPrefill();
  const { t } = useLanguage();
  const m = t.product.modal;
  const {
    displayedErrors,
    nameInputRef,
    addressInputRef,
    guardOrderAction,
    resetErrors,
  } = useRecipientValidation(recipient);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        resetErrors();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, resetErrors]);

  if (!isOpen) return null;

  const handleClose = () => {
    resetErrors();
    onClose();
  };

  const handleConfirmClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (guardOrderAction(e)) {
      handleClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="direct-order-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">
              {m.eyebrow}
            </span>
            <h3 id="direct-order-modal-title" className="mt-1 font-serif text-xl font-normal text-[var(--ink)]">
              {m.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={m.closeAria}
            className="touch-target rounded-full p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Selected Order Pill */}
        <div className="my-4 space-y-2.5 rounded-2xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-serif text-sm text-[var(--ink)]">
                {quantity}x {productName} &middot; {variantName}
              </p>
              {isPreOrder && (
                <span className="mt-1 inline-block rounded-full border border-amber-500/40 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-amber-500">
                  {m.preOrderBadge(preOrderLeadTime)}
                </span>
              )}
            </div>
            <span className="shrink-0 font-mono text-sm font-semibold text-[var(--accent)]">
              {formatRupiah(totalPrice)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-[var(--line)]/70 pt-2 font-mono text-[10px]">
            <span className="text-[var(--muted)]">{t.common.packaging.title}</span>
            <span className="text-[var(--gold-strong)] uppercase tracking-wider">
              {t.common.packaging.includedBadge}
            </span>
          </div>
        </div>

        <RecipientDetailsForm
          values={recipient}
          errors={displayedErrors}
          onChange={onChangeRecipient}
          variant="atelier"
          idPrefix="pdp"
          firstInputRef={nameInputRef}
          addressInputRef={addressInputRef}
        />

        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full border border-[var(--line)] px-5 py-3 font-mono text-xs uppercase tracking-wider text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            {m.cancel}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleConfirmClick}
            className={`flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold transition shadow-lg cursor-pointer ${
              isPreOrder
                ? 'bg-amber-600 hover:bg-amber-500 text-neutral-950 shadow-amber-600/20'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
            }`}
          >
            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.888 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.487-8.414z" />
            </svg>
            <span>{m.continueWhatsapp}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
