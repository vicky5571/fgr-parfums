'use client';

import React from 'react';
import type { AvailabilityStatus } from '../../../types/index.ts';
import { Select } from '../../ui/Select.tsx';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

export interface FormVariantItem {
  id?: string;
  name: string;
  sizeMl?: number;
  price: number;
  status: AvailabilityStatus;
  sku?: string;
  displayOrder: number;
}

interface VariantManagerTableProps {
  variants: FormVariantItem[];
  onChange: (variants: FormVariantItem[]) => void;
}

export function VariantManagerTable({
  variants,
  onChange,
}: VariantManagerTableProps) {
  const { t } = useLanguage();
  const vText = t.admin.productForm.variants;
  const stockLabels = t.admin.catalog.stockFull;
  const statusOptions = [
    { value: 'IN_STOCK', label: stockLabels.IN_STOCK },
    { value: 'PRE_ORDER', label: stockLabels.PRE_ORDER },
    { value: 'OUT_OF_STOCK', label: stockLabels.OUT_OF_STOCK },
  ];

  function handleAddVariant() {
    const nextOrder = variants.length + 1;
    const newVariant: FormVariantItem = {
      name: `${nextOrder * 30}ml`,
      sizeMl: nextOrder * 30,
      price: 189000,
      status: 'IN_STOCK',
      sku: '',
      displayOrder: nextOrder,
    };
    onChange([...variants, newVariant]);
  }

  function handleRemoveVariant(idx: number) {
    if (variants.length <= 1) {
      alert(vText.minOneAlert);
      return;
    }
    onChange(variants.filter((_, i) => i !== idx));
  }

  function handleUpdateVariant(idx: number, patch: Partial<FormVariantItem>) {
    const updated = variants.map((item, i) => (i === idx ? { ...item, ...patch } : item));
    onChange(updated);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] [box-shadow:var(--panel-shadow)] p-6 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
        <div>
          <h3 className="font-serif text-base font-bold text-[var(--ink)]">{vText.heading}</h3>
          <p className="text-xs text-[var(--muted)]">{vText.subheading}</p>
        </div>
        <button
          type="button"
          onClick={handleAddVariant}
          className="rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--gold-strong)] hover:opacity-90 cursor-pointer"
        >
          {vText.addBtn}
        </button>
      </div>

      <div tabIndex={0} role="region" aria-label={vText.heading} className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[var(--ink)]">
          <thead className="border-b border-[var(--line)] bg-[var(--bg)] uppercase tracking-wider text-[10px] text-[var(--muted)]">
            <tr>
              <th className="px-3 py-2.5">{vText.colName}</th>
              <th className="px-3 py-2.5">{vText.colSize}</th>
              <th className="px-3 py-2.5">{vText.colPrice}</th>
              <th className="px-3 py-2.5">{vText.colStatus}</th>
              <th className="px-3 py-2.5">{vText.colSku}</th>
              <th className="px-3 py-2.5 text-right">{vText.colAction}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {variants.map((v, idx) => (
              <tr key={idx}>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    required
                    value={v.name}
                    onChange={(e) => handleUpdateVariant(idx, { name: e.target.value })}
                    placeholder={vText.namePlaceholder}
                    className="w-24 rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    value={v.sizeMl || ''}
                    onChange={(e) =>
                      handleUpdateVariant(idx, { sizeMl: Number(e.target.value) || undefined })
                    }
                    placeholder="30"
                    className="w-16 rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    required
                    min={0}
                    step={1000}
                    value={v.price}
                    onChange={(e) =>
                      handleUpdateVariant(idx, { price: Number(e.target.value) || 0 })
                    }
                    className="w-28 rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-mono text-[var(--gold-strong)] focus:border-[var(--gold)] focus:outline-none"
                  />
                </td>
                <td className="px-3 py-2">
                  <Select
                    portalMenu
                    size="sm"
                    value={v.status}
                    onChange={(val) =>
                      handleUpdateVariant(idx, { status: val as AvailabilityStatus })
                    }
                    options={statusOptions}
                    className="w-32"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={v.sku || ''}
                    onChange={(e) => handleUpdateVariant(idx, { sku: e.target.value })}
                    placeholder={vText.skuPlaceholder}
                    className="w-24 rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
                  />
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(idx)}
                    className="text-[var(--muted)] hover:text-[var(--danger-text)] transition cursor-pointer text-xs"
                  >
                    {vText.removeBtn}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
