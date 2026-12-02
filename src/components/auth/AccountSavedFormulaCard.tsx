'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import type {
  BespokeVesselConfig,
  FragranceNote,
  RecipientDetails,
  SavedBespokeFormulaRecord,
} from '../../types/index.ts';
import {
  buildBespokeDraftStateFromSaved,
  evaluateSavedFormulaHealth,
} from '../../lib/account-formulas.ts';
import { saveBespokeDraft } from '../../lib/bespoke-draft-store.ts';
import { formatRupiah } from '../../lib/formatters.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { generateBespokeOrderUrl } from '../../lib/whatsapp.ts';
import { useStoreConfig } from '../common/StoreConfigProvider.tsx';
import { AccountSavedFormulaActions } from './AccountSavedFormulaActions.tsx';

interface AccountSavedFormulaCardProps {
  record: SavedBespokeFormulaRecord;
  activeNotes: FragranceNote[];
  vessels: BespokeVesselConfig[];
  recipient: RecipientDetails;
  onGoToProfile: () => void;
  onRenamed: (updated: SavedBespokeFormulaRecord) => void;
  onDeleted: (id: string) => void;
}

export function AccountSavedFormulaCard({
  record,
  activeNotes,
  vessels,
  recipient,
  onGoToProfile,
  onRenamed,
  onDeleted,
}: AccountSavedFormulaCardProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const f = t.auth.portal.formulasSection;
  const storeConfig = useStoreConfig();

  const health = evaluateSavedFormulaHealth(record, activeNotes, vessels);
  const isReady = health.status === 'ready';
  const hasShipping =
    recipient.customerName.trim().length >= 2 && recipient.shippingAddress.trim().length >= 10;

  const statusBadge =
    health.status === 'ready'
      ? { label: f.statusReady, cls: 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]' }
      : health.status === 'vessel_unavailable'
        ? { label: f.statusVesselUnavailable, cls: 'border-amber-500/40 bg-amber-500/10 text-amber-500' }
        : { label: f.statusNotesArchived, cls: 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]' };

  const whatsAppUrl =
    isReady && hasShipping
      ? generateBespokeOrderUrl(
          {
            vesselId: record.vesselId,
            vesselSize: health.resolvedVesselSize,
            concentration: record.concentration,
            topNotes: record.topNotes,
            heartNotes: record.heartNotes,
            baseNotes: record.baseNotes,
            accordProfile: record.accordProfile,
            ratios: record.ratios,
            boxPackaging: record.boxPackaging,
          },
          health.pricing,
          storeConfig,
          recipient,
          health.vesselDisplayName
        )
      : '';

  function handleEditInStudio() {
    const draft = buildBespokeDraftStateFromSaved(record, activeNotes, vessels);
    if (draft) saveBespokeDraft(draft);
    router.push('/bespoke');
  }

  return (
    <article className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-base font-bold text-[var(--ink)] truncate">
            {record.formulaName}
          </h3>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">
            {health.vesselDisplayName} &middot;{' '}
            {record.concentration === 'EXTRAIT_DE_PARFUM' ? f.concExtrait : f.concEdp} &middot;{' '}
            {record.boxPackaging === 'MAHOGANY_WOOD' ? f.packagingMahogany : f.packagingRigid}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${statusBadge.cls}`}>
            {statusBadge.label}
          </span>
          <span className="font-mono text-sm font-semibold text-[var(--gold)]">
            {formatRupiah(health.currentTotal)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-lg border border-[var(--line)]/70 bg-[var(--surface)]/50 p-3 text-xs">
        <div>
          <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
            {f.topLabel} ({record.ratios.top}%):
          </span>
          <p className="mt-0.5 text-[var(--ink)]">{record.topNotes.join(', ')}</p>
        </div>
        <div>
          <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
            {f.heartLabel} ({record.ratios.heart}%):
          </span>
          <p className="mt-0.5 text-[var(--ink)]">{record.heartNotes.join(', ')}</p>
        </div>
        <div>
          <span className="font-mono text-[10px] uppercase text-[var(--muted)]">
            {f.baseLabel} ({record.ratios.base}%):
          </span>
          <p className="mt-0.5 text-[var(--ink)]">{record.baseNotes.join(', ')}</p>
        </div>
      </div>

      {health.status === 'notes_archived' && (
        <div className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]">
          {f.missingNotesWarning(health.missingNotes)}
        </div>
      )}
      {health.status === 'vessel_unavailable' && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
          {f.vesselUnavailableWarning}
        </div>
      )}
      {isReady && !hasShipping && (
        <p className="text-[11px] text-[var(--muted)]">
          <button
            type="button"
            onClick={onGoToProfile}
            className="underline hover:text-[var(--gold-strong)] cursor-pointer"
          >
            {f.missingShippingNotice}
          </button>
        </p>
      )}

      <AccountSavedFormulaActions
        record={record}
        canReorder={isReady && hasShipping}
        whatsAppUrl={whatsAppUrl}
        onEditInStudio={handleEditInStudio}
        onRenamed={onRenamed}
        onDeleted={onDeleted}
      />
    </article>
  );
}
