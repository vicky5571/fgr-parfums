'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import type {
  StoreCheckoutSettings,
  StoreCheckoutSettingsUpdateInput,
} from '../../../types/index.ts';
import { buildDefaultStoreCheckoutSettings } from '../../../lib/store-settings-defaults.ts';
import {
  cloneStoreCheckoutSettings,
  normalizeStoreCheckoutSettingsInput,
} from '../../../lib/store-settings-validation.ts';
import { saveStoreCheckoutSettingsAction } from '../../../actions/store-settings.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';
import { StoreSettingsForm } from './StoreSettingsForm.tsx';
import { WhatsAppPreviewPanel } from './WhatsAppPreviewPanel.tsx';

interface StoreSettingsEditorClientProps {
  initialConfig: StoreCheckoutSettings;
  migrationMissing?: boolean;
}

function toInput(cfg: StoreCheckoutSettings): StoreCheckoutSettingsUpdateInput {
  return {
    phoneNumber: cfg.phoneNumber,
    storeName: cfg.storeName,
    preOrderLeadTime: cfg.preOrderLeadTime,
    bespokeLeadTime: cfg.bespokeLeadTime,
    singleOrderIntro: cfg.singleOrderIntro,
    cartOrderIntro: cfg.cartOrderIntro,
    retailOrderClosing: cfg.retailOrderClosing,
    bespokeOrderIntro: cfg.bespokeOrderIntro,
    bespokeOrderClosing: cfg.bespokeOrderClosing,
    bespokeConsultIntro: cfg.bespokeConsultIntro,
  };
}

export function StoreSettingsEditorClient({
  initialConfig,
  migrationMissing = false,
}: StoreSettingsEditorClientProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const labels = t.admin.ops.settings;

  const [saved, setSaved] = useState<StoreCheckoutSettingsUpdateInput>(() => toInput(cloneStoreCheckoutSettings(initialConfig)));
  const [draft, setDraft] = useState<StoreCheckoutSettingsUpdateInput>(() => toInput(cloneStoreCheckoutSettings(initialConfig)));
  const [isSaving, setIsSaving] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'danger' | 'info'; msg: string } | null>(null);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const handleFieldChange = (field: keyof StoreCheckoutSettingsUpdateInput, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleRestoreDefaults = () => {
    setDraft(toInput(buildDefaultStoreCheckoutSettings()));
    setStatus({ kind: 'info', msg: labels.notices.restoredDefaults });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const clientCheck = normalizeStoreCheckoutSettingsInput(draft);
    if (!clientCheck.valid) {
      setStatus({ kind: 'danger', msg: clientCheck.error });
      return;
    }

    setIsSaving(true);
    setStatus(null);
    const res = await saveStoreCheckoutSettingsAction(draft);
    setIsSaving(false);

    if (!res.success || !res.data) {
      setStatus({ kind: 'danger', msg: res.error || 'Failed to save settings.' });
      return;
    }

    const updatedInput = toInput(res.data);
    setSaved(updatedInput);
    setDraft(updatedInput);
    setStatus({ kind: 'ok', msg: labels.notices.savedOk });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {migrationMissing && (
        <div
          className="rounded-xl border px-4 py-3 text-xs leading-relaxed"
          style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger-text)', borderColor: 'var(--danger-border)' }}
        >
          {labels.migrationMissingWarning}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSave} className="lg:col-span-7 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
            <span
              className={`font-mono text-[10px] px-2.5 py-0.5 rounded border ${
                isDirty
                  ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]'
                  : 'border-[var(--line)] text-[var(--muted)]'
              }`}
            >
              {isDirty ? labels.dirtyBadge : labels.savedBadge}
            </span>
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              {labels.restoreDefaultsBtn}
            </button>
          </div>

          <StoreSettingsForm
            draft={draft}
            labels={labels}
            onChangeField={handleFieldChange}
          />

          {status && (
            <div
              className="flex items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs"
              style={{
                backgroundColor: `var(--${status.kind}-bg)`,
                color: `var(--${status.kind}-text)`,
                borderColor: `var(--${status.kind}-border)`,
              }}
            >
              <span>{status.msg}</span>
              <button type="button" onClick={() => setStatus(null)} className="font-mono text-[10px] uppercase hover:underline cursor-pointer">
                {labels.dismissBtn}
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[var(--muted)]">{labels.notices.saveFooterHint}</span>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? labels.savingBtn : labels.saveBtn}
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 lg:sticky lg:top-6">
          <WhatsAppPreviewPanel draft={draft} labels={labels.preview} />
        </div>
      </div>
    </div>
  );
}
