'use client';

import React, { useState } from 'react';
import {
  deleteCustomerFormulaAction,
  renameCustomerFormulaAction,
} from '../../actions/account.ts';
import { validateFormulaName } from '../../lib/account-validation.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import type { SavedBespokeFormulaRecord } from '../../types/index.ts';

interface AccountSavedFormulaActionsProps {
  record: SavedBespokeFormulaRecord;
  canReorder: boolean;
  whatsAppUrl: string;
  onEditInStudio: () => void;
  onRenamed: (updated: SavedBespokeFormulaRecord) => void;
  onDeleted: (id: string) => void;
}

export function AccountSavedFormulaActions({
  record,
  canReorder,
  whatsAppUrl,
  onEditInStudio,
  onRenamed,
  onDeleted,
}: AccountSavedFormulaActionsProps) {
  const { t } = useLanguage();
  const f = t.auth.portal.formulasSection;

  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState(record.formulaName);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSaveRename(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const check = validateFormulaName(nameInput);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setBusy(true);
    const res = await renameCustomerFormulaAction(record.id, check.value);
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error || 'Failed to rename formula.');
      return;
    }
    setRenaming(false);
    onRenamed(res.data);
  }

  async function handleDelete() {
    setError(null);
    setBusy(true);
    const res = await deleteCustomerFormulaAction(record.id);
    setBusy(false);
    if (!res.success) {
      setError(res.error || 'Failed to delete formula.');
      return;
    }
    onDeleted(record.id);
  }

  return (
    <div className="space-y-2.5 pt-1">
      {renaming && (
        <form onSubmit={handleSaveRename} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            maxLength={80}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            aria-label={f.renameBtn}
            className="min-w-0 flex-1 rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--ink)] focus:border-[var(--gold)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[var(--gold)] px-3 py-1.5 text-xs font-semibold text-[var(--gold-ink)] cursor-pointer disabled:opacity-50"
          >
            {f.saveRenameBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              setRenaming(false);
              setNameInput(record.formulaName);
              setError(null);
            }}
            className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            {f.cancelBtn}
          </button>
        </form>
      )}

      {error && (
        <div className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEditInStudio}
            className="rounded-lg border border-[var(--control-line)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--ink)] transition hover:border-[var(--gold)] hover:text-[var(--gold-strong)] cursor-pointer"
          >
            {f.editInStudioBtn}
          </button>

          {canReorder && (
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-white transition"
            >
              {f.reorderWhatsappBtn} &rarr;
            </a>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!renaming && (
            <button
              type="button"
              onClick={() => setRenaming(true)}
              className="text-xs text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer px-2 py-1"
            >
              {f.renameBtn}
            </button>
          )}
          {confirmingDelete ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="rounded-lg bg-[var(--danger-bg)] border border-[var(--danger-border)] px-2.5 py-1 text-xs font-semibold text-[var(--danger-text)] cursor-pointer"
              >
                {f.confirmDeleteBtn}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="text-xs text-[var(--muted)] hover:text-[var(--ink)] px-1.5 py-1 cursor-pointer"
              >
                {f.cancelBtn}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="text-xs text-[var(--danger-text)]/80 hover:text-[var(--danger-text)] transition cursor-pointer px-2 py-1"
            >
              {f.deleteBtn}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
