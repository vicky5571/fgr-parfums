'use client';

import React from 'react';
import {
  HIGHLIGHT_SLOT_IDS,
  type HighlightSlotConfig,
  type HighlightSlotId,
  type Product,
} from '../../../types/index.ts';
import type { AdminHighlightsMessages } from '../../../lib/i18n/admin-highlights.ts';

interface HighlightSlotSelectorProps {
  drafts: HighlightSlotConfig[];
  activeSlotId: HighlightSlotId;
  products: Product[];
  labels: AdminHighlightsMessages;
  isDirty: (slotId: HighlightSlotId) => boolean;
  onSelect: (slotId: HighlightSlotId) => void;
}

function getSlotStatusBadge(
  slot: HighlightSlotConfig,
  products: Product[],
  labels: AdminHighlightsMessages
) {
  if (!slot.productId) return { text: labels.statusLabels.unassigned, tone: 'text-[var(--muted)]' };
  const prod = products.find((p) => p.id === slot.productId);
  if (!prod || !prod.isActive) return { text: labels.statusLabels.archivedProduct, tone: 'text-[var(--danger-text)]' };
  if (!slot.isEnabled) return { text: labels.statusLabels.disabled, tone: 'text-[var(--muted)]' };
  return { text: labels.statusLabels.active, tone: 'text-[var(--ok-text)]' };
}

export function HighlightSlotSelector({
  drafts,
  activeSlotId,
  products,
  labels,
  isDirty,
  onSelect,
}: HighlightSlotSelectorProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
      {HIGHLIGHT_SLOT_IDS.map((slotId) => {
        const slot = drafts.find((s) => s.id === slotId);
        if (!slot) return null;
        const badge = getSlotStatusBadge(slot, products, labels);
        const prodName = products.find((p) => p.id === slot.productId)?.name;
        return (
          <button
            key={slotId}
            type="button"
            onClick={() => onSelect(slotId)}
            className={`flex flex-col items-start gap-1 rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
              slotId === activeSlotId
                ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2 font-mono text-[11px] font-semibold">
              <span>{labels.slotNames[slotId]}</span>
              {isDirty(slotId) && <span className="h-1.5 w-1.5 rounded-full bg-[var(--gold)]" />}
            </div>
            <span className="truncate w-full text-xs font-serif text-[var(--ink)]">
              {prodName || labels.statusLabels.unassigned}
            </span>
            <span className={`font-mono text-[10px] uppercase tracking-wider ${badge.tone}`}>
              {badge.text}
            </span>
          </button>
        );
      })}
    </div>
  );
}
