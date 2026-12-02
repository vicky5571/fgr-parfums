'use client';

import React, { useState } from 'react';
import type { AuthenticatedActor, CustomerShippingDefaults } from '../../types/index.ts';
import { updateOwnProfileAction } from '../../actions/account.ts';
import { validateProfileUpdateInput } from '../../lib/account-validation.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { hydrateEmptyRecipientFields } from '../../lib/recipient-store.ts';

interface AccountProfileFormProps {
  initialProfile: AuthenticatedActor;
  onSaved: (next: CustomerShippingDefaults) => void;
}

export function AccountProfileForm({ initialProfile, onSaved }: AccountProfileFormProps) {
  const { t } = useLanguage();
  const p = t.auth.portal.profileSection;

  const [fullName, setFullName] = useState(initialProfile.fullName || '');
  const [phone, setPhone] = useState(initialProfile.phone || '');
  const [shippingAddress, setShippingAddress] = useState(
    initialProfile.defaultShippingAddress || ''
  );
  const [shippingNotes, setShippingNotes] = useState(initialProfile.defaultShippingNotes || '');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const check = validateProfileUpdateInput({
      fullName,
      phone,
      shippingAddress,
      shippingNotes,
    });
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSaving(true);
    const res = await updateOwnProfileAction(check.data);
    setSaving(false);

    if (!res.success || !res.data) {
      setError(res.error || 'Failed to save profile.');
      return;
    }

    setFullName(res.data.fullName);
    setPhone(res.data.phone);
    setShippingAddress(res.data.shippingAddress);
    setShippingNotes(res.data.shippingNotes);
    setSuccess(p.savedSuccess);
    onSaved(res.data);
    hydrateEmptyRecipientFields(res.data);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fgr-profile-updated', { detail: res.data }));
    }
  }

  return (
    <section
      id="account-profile-section"
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-6 [box-shadow:var(--panel-shadow)] space-y-5"
    >
      <div className="border-b border-[var(--line)] pb-4">
        <h2 className="font-serif text-lg font-bold text-[var(--ink)]">{p.title}</h2>
        <p className="mt-1 text-xs text-[var(--muted)]">{p.subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-3 text-xs text-[var(--ok-text)]">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="acct-fullname"
              className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
            >
              {p.fullNameLabel} <span className="text-[var(--gold)]">*</span>
            </label>
            <input
              id="acct-fullname"
              type="text"
              maxLength={80}
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={p.fullNamePlaceholder}
              className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="acct-phone"
              className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
            >
              {p.phoneLabel}
            </label>
            <input
              id="acct-phone"
              type="tel"
              maxLength={25}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={p.phonePlaceholder}
              className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[var(--muted)]">{p.phoneHint}</p>
          </div>
        </div>

        <div>
          <label
            htmlFor="acct-address"
            className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
          >
            {p.addressLabel}
          </label>
          <textarea
            id="acct-address"
            rows={3}
            maxLength={300}
            value={shippingAddress}
            onChange={(e) => setShippingAddress(e.target.value)}
            placeholder={p.addressPlaceholder}
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none resize-none"
          />
        </div>

        <div>
          <label
            htmlFor="acct-notes"
            className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] mb-1.5"
          >
            {p.notesLabel}
          </label>
          <input
            id="acct-notes"
            type="text"
            maxLength={200}
            value={shippingNotes}
            onChange={(e) => setShippingNotes(e.target.value)}
            placeholder={p.notesPlaceholder}
            className="w-full rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-[var(--muted)]">{p.prefillNote}</p>
          <button
            type="submit"
            disabled={saving}
            className="shrink-0 rounded-xl bg-[var(--gold)] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
          >
            {saving ? p.savingBtn : p.saveBtn}
          </button>
        </div>
      </form>
    </section>
  );
}
