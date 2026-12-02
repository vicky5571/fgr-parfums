'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { BespokeFormula } from '../../types/index.ts';
import { saveCustomerFormulaAction } from '../../actions/account.ts';
import { validateFormulaName } from '../../lib/account-validation.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { useBrowserAuthState } from '../../lib/use-backoffice-auth.ts';

interface SaveBespokeFormulaButtonProps {
  formula: BespokeFormula;
}

export function SaveBespokeFormulaButton({ formula }: SaveBespokeFormulaButtonProps) {
  const { t } = useLanguage();
  const b = t.auth.portal.bespokeSave;
  const { role } = useBrowserAuthState();

  const [open, setOpen] = useState(false);
  const [formulaName, setFormulaName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedState, setSavedState] = useState<{ name: string; signature: string } | null>(null);

  const formulaSignature = JSON.stringify(formula);
  const savedName = savedState?.signature === formulaSignature ? savedState.name : null;

  if (!role) {
    return (
      <div className="space-y-1.5">
        <Link
          href="/login?mode=signup&next=/bespoke"
          className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--gold-border)] bg-[var(--gold-soft)] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--gold-strong)] transition hover:border-[var(--gold)] hover:bg-[var(--gold)] hover:text-[var(--gold-ink)] text-center"
        >
          {b.guestBtn}
        </Link>
        <p className="text-center text-[11px] text-[var(--muted)]">{b.guestHint}</p>
      </div>
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const check = validateFormulaName(formulaName);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSaving(true);
    const res = await saveCustomerFormulaAction({ formulaName: check.value, formula });
    setSaving(false);

    if (!res.success || !res.data) {
      setError(res.error || 'Failed to save formula.');
      return;
    }

    setSavedState({ name: res.data.formulaName, signature: formulaSignature });
    setFormulaName('');
    setOpen(false);
  }

  if (savedName) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] px-4 py-3 text-xs text-[var(--ok-text)]">
        <span className="font-medium">
          {b.savedBadge}: {savedName}
        </span>
        <Link href="/account" className="font-mono text-[11px] font-semibold underline">
          {b.viewArchiveLink}
        </Link>
      </div>
    );
  }

  if (open) {
    return (
      <form
        onSubmit={handleSave}
        className="rounded-xl border border-[var(--line)] bg-[var(--bg)] p-4 space-y-3"
      >
        <p className="font-serif text-sm font-semibold text-[var(--ink)]">{b.modalTitle}</p>
        {error && (
          <div className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]">
            {error}
          </div>
        )}
        <div>
          <label
            htmlFor="bespoke-save-name"
            className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1"
          >
            {b.nameLabel}
          </label>
          <input
            id="bespoke-save-name"
            type="text"
            maxLength={80}
            required
            autoFocus
            value={formulaName}
            onChange={(e) => setFormulaName(e.target.value)}
            placeholder={b.namePlaceholder}
            className="w-full rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setError(null);
            }}
            className="rounded-lg border border-[var(--line)] px-3.5 py-2 text-xs text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            {b.cancelBtn}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[var(--gold)] px-4 py-2 text-xs font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
          >
            {saving ? b.savingBtn : b.saveBtn}
          </button>
        </div>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--control-line)] bg-[var(--surface)] px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)] transition hover:border-[var(--gold)] hover:text-[var(--gold-strong)] cursor-pointer"
    >
      {b.signedInBtn}
    </button>
  );
}
