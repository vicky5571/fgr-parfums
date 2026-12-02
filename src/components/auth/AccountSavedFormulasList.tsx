'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type {
  BespokeVesselConfig,
  FragranceNote,
  RecipientDetails,
  SavedBespokeFormulaRecord,
} from '../../types/index.ts';
import { MAX_SAVED_BESPOKE_FORMULAS } from '../../lib/account-validation.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { AccountSavedFormulaCard } from './AccountSavedFormulaCard.tsx';

interface AccountSavedFormulasListProps {
  initialFormulas: SavedBespokeFormulaRecord[];
  migrationMissing?: boolean;
  activeNotes: FragranceNote[];
  vessels: BespokeVesselConfig[];
  recipient: RecipientDetails;
  onGoToProfile: () => void;
}

export function AccountSavedFormulasList({
  initialFormulas,
  migrationMissing = false,
  activeNotes,
  vessels,
  recipient,
  onGoToProfile,
}: AccountSavedFormulasListProps) {
  const { t } = useLanguage();
  const f = t.auth.portal.formulasSection;
  const [formulas, setFormulas] = useState<SavedBespokeFormulaRecord[]>(initialFormulas);

  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-6 [box-shadow:var(--panel-shadow)] space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div>
          <h2 className="font-serif text-lg font-bold text-[var(--ink)]">{f.title}</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">{f.subtitle}</p>
        </div>
        <span className="rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--gold-strong)]">
          {f.countLabel(formulas.length, MAX_SAVED_BESPOKE_FORMULAS)}
        </span>
      </div>

      {migrationMissing && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-500">
          {f.migrationWarning}
        </div>
      )}

      {formulas.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--bg)]/60 p-8 text-center space-y-3">
          <p className="font-serif text-base font-medium text-[var(--ink)]">{f.emptyTitle}</p>
          <p className="mx-auto max-w-md text-xs text-[var(--muted)] leading-relaxed">{f.emptyDesc}</p>
          <div className="pt-1">
            <Link
              href="/bespoke"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--gold)] px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)]"
            >
              {f.exploreBespokeBtn} &rarr;
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {formulas.map((record) => (
            <AccountSavedFormulaCard
              key={record.id}
              record={record}
              activeNotes={activeNotes}
              vessels={vessels}
              recipient={recipient}
              onGoToProfile={onGoToProfile}
              onRenamed={(updated) =>
                setFormulas((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
              }
              onDeleted={(id) =>
                setFormulas((prev) => prev.filter((item) => item.id !== id))
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
