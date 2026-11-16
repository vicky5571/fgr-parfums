'use client';

import React, { useState, useTransition } from 'react';
import type { AvailabilityStatus } from '../../types/index.ts';
import { updateVariantStatusAction } from '../../actions/catalog.ts';

interface QuickStockToggleProps {
  variantId: string;
  initialStatus: AvailabilityStatus;
  variantName: string;
}

const STATUS_OPTIONS: Array<{
  value: AvailabilityStatus;
  label: string;
  colorClass: string;
}> = [
  { value: 'IN_STOCK', label: 'Ready', colorClass: 'text-emerald-400 bg-emerald-950/80 border-emerald-500/30' },
  { value: 'PRE_ORDER', label: 'PO', colorClass: 'text-amber-400 bg-amber-950/80 border-amber-500/30' },
  { value: 'OUT_OF_STOCK', label: 'Habis', colorClass: 'text-rose-400 bg-rose-950/80 border-rose-500/30' },
];

export function QuickStockToggle({
  variantId,
  initialStatus,
  variantName,
}: QuickStockToggleProps) {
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
        alert(res.error || 'Gagal memperbarui status.');
      }
    });
  }

  return (
    <div className="flex items-center gap-1.5 bg-neutral-950/80 rounded-xl p-1 border border-neutral-800">
      <span className="text-[11px] font-mono text-neutral-400 px-1.5">{variantName}</span>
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
                  : 'border-transparent text-neutral-500 hover:text-neutral-300 hover:bg-neutral-900'
              } ${isPending ? 'opacity-50' : ''}`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
