'use client';

import React from 'react';
import { getIngredientColor } from '../../../lib/bespoke-colors.ts';
import { formatRupiah } from '../../../lib/formatters.ts';
import { Checkbox } from '../../ui/Checkbox.tsx';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

export interface NoteBespokeFieldsProps {
  noteName: string;
  olfactoryFamily: string;
  bespokeSurcharge: number;
  liquidColor: string | null;
  isBespokeActive: boolean;
  onChangeSurcharge: (value: number) => void;
  onChangeColor: (hex: string | null) => void;
  onChangeBespokeActive: (active: boolean) => void;
}

const PRESET_SWATCHES = ['#F59E0B', '#BE185D', '#92400E', '#4D7C0F', '#1C1917'] as const;

export function NoteBespokeFields({
  noteName,
  olfactoryFamily,
  bespokeSurcharge,
  liquidColor,
  isBespokeActive,
  onChangeSurcharge,
  onChangeColor,
  onChangeBespokeActive,
}: NoteBespokeFieldsProps) {
  const { t } = useLanguage();
  const b = t.admin.ops.notes.bespokeFields;
  const effectiveColor = getIngredientColor(noteName || 'preview', [
    { id: '', name: noteName || 'preview', olfactoryFamily, liquidColor },
  ]);

  return (
    <div className="space-y-3.5 rounded-xl border border-[var(--line)] bg-[var(--bg)]/80 p-3.5">
      <div className="flex items-center justify-between border-b border-[var(--line)] pb-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--gold)]">
          {b.sectionTitle}
        </span>
      </div>

      <Checkbox
        checked={isBespokeActive}
        onChange={(e) => onChangeBespokeActive(e.target.checked)}
        label={b.activeLabel}
        description={b.activeDescription}
      />

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="font-mono text-xs text-[var(--muted)]">
            {b.surchargeLabel}
          </label>
          {bespokeSurcharge > 0 && (
            <span className="font-mono text-[10px] text-[var(--gold)]">
              +{formatRupiah(bespokeSurcharge)} {b.perFormulaSuffix}
            </span>
          )}
        </div>
        <input
          type="number"
          min={0}
          step={5000}
          value={bespokeSurcharge}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChangeSurcharge(Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0);
          }}
          placeholder="0"
          className="w-full rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="font-mono text-xs text-[var(--muted)]">
            {b.liquidColorLabel}
          </label>
          <button
            type="button"
            disabled={liquidColor === null}
            onClick={() => onChangeColor(null)}
            className="font-mono text-[10px] text-[var(--muted)] hover:text-[var(--gold)] disabled:opacity-40 disabled:cursor-default cursor-pointer"
          >
            {b.autoBtn}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="color"
            value={effectiveColor}
            onChange={(e) => onChangeColor(e.target.value.toUpperCase())}
            aria-label={b.colorInputAria}
            className="h-8 w-10 cursor-pointer rounded border border-[var(--control-line)] bg-[var(--surface)] p-0.5"
          />

          <div className="flex items-center gap-1.5">
            {PRESET_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onChangeColor(hex)}
                aria-label={b.swatchAria(hex)}
                className={`h-6 w-6 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                  liquidColor?.toUpperCase() === hex
                    ? 'border-[var(--gold)] ring-2 ring-[var(--gold-border)]'
                    : 'border-[var(--ink)]/20'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          <span className="ml-auto font-mono text-[10px] text-[var(--muted)]">
            {liquidColor ? b.customHex(liquidColor) : b.autoHex(effectiveColor)}
          </span>
        </div>
      </div>
    </div>
  );
}
