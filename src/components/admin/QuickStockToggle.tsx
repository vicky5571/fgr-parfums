'use client';

import React, { useState, useTransition } from 'react';
import type { AvailabilityStatus } from '../../types/index.ts';
import { updateVariantStatusAction } from '../../actions/catalog.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface QuickStockToggleProps {
  variantId: string;
  initialStatus: AvailabilityStatus;
  variantName: string;
}

const STATUS_OPTIONS: Array<{
  value: AvailabilityStatus;
  colorClass: string;
}> = [
  { value: 'IN_STOCK', colorClass: 'text-[var(--ok-text)] bg-[var(--ok-bg)] border-[var(--ok-border)]' },
  { value: 'PRE_ORDER', colorClass: 'text-[var(--gold-strong)] bg-[var(--gold-soft)] border-[var(--gold-border)]' },
  { value: 'OUT_OF_STOCK', colorClass: 'text-[var(--danger-text)] bg-[var(--danger-bg)] border-[var(--danger-border)]' },
];

export function QuickStockToggle({
  variantId,
  initialStatus,
  variantName,
}: QuickStockToggleProps) {
  const { t } = useLanguage();
  const c = t.admin.catalog;
  const [status, setStatus] = useState<AvailabilityStatus>(initialStatus);
  const [isPending, startTransition] = useTransition();

  function handleStatusChange(newStatus: AvailabilityStatus) {
    if (newStatus === status) return;
    const previousStatus = status;
    setStatus(newStatus);

    startTransition(async () => {
      const res = await updateVariantStatusAction(variantId, newStatus);
      if (!res.success) {
        setStatus(previousStatus);
        alert(res.error || c.stockUpdateFailed);
      }
    });
  }

  return (
    <div className="flex items-center gap-1.5 bg-[var(--bg)]/90 rounded-xl p-1 border border-[var(--line)]">
      <span className="text-[11px] font-mono text-[var(--muted)] px-1.5">{variantName}</span>
      <div className="flex items-center gap-1">
        {STATUS_OPTIONS.map((opt) => {
          const isSelected = status === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={isPending}
              onClick={() => handleStatusChange(opt.value)}
              className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer border ${
                isSelected
                  ? opt.colorClass
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)]'
              } ${isPending ? 'opacity-50' : ''}`}
            >
              {c.stockShort[opt.value]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
