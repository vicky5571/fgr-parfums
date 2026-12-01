'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface OneTimePasswordModalProps {
  isOpen: boolean;
  email: string;
  password: string;
  onClose: () => void;
}

/**
 * Portaled one-time temporary password dialog.
 * Backdrop dismissal is intentionally disabled so secrets are copied before closing.
 */
export function OneTimePasswordModal({
  isOpen,
  email,
  password,
  onClose,
}: OneTimePasswordModalProps) {
  const { t } = useLanguage();
  const s = t.admin.users.secretModal;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
  }, [isOpen, password]);

  if (!isOpen || !password) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="one-time-password-title"
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)] space-y-4">
        <div className="border-b border-[var(--line)] pb-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--gold-strong)]">
            {s.eyebrow}
          </span>
          <h3 id="one-time-password-title" className="font-serif text-xl font-bold text-[var(--ink)] mt-0.5">
            {s.title}
          </h3>
        </div>

        <div className="space-y-3">
          <div>
            <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1">
              {s.targetLabel}
            </span>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs font-mono text-[var(--ink)] break-all">
              {email}
            </div>
          </div>

          <div>
            <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1">
              {s.passwordLabel}
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={password}
                onClick={(e) => e.currentTarget.select()}
                aria-label={s.passwordLabel}
                className="flex-1 rounded-lg border border-[var(--gold-border)] bg-[var(--bg)] px-3 py-2.5 font-mono text-sm font-semibold tracking-wider text-[var(--gold-strong)] focus:outline-none select-all"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="shrink-0 rounded-lg border border-[var(--control-line)] bg-[var(--surface-hover)] px-3.5 py-2.5 font-mono text-xs font-medium text-[var(--ink)] hover:border-[var(--gold)] hover:text-[var(--gold-strong)] transition-colors cursor-pointer"
              >
                {copied ? s.copiedBtn : s.copyBtn}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--gold-border)] bg-[var(--gold-soft)] p-3.5 text-xs leading-relaxed text-[var(--gold-strong)]">
          {s.warningNote}
        </div>

        <div className="pt-2 flex justify-end border-t border-[var(--line)]">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto rounded-lg bg-[var(--gold)] px-5 py-2.5 font-mono text-xs font-semibold text-[var(--gold-ink)] hover:bg-[var(--gold-strong)] cursor-pointer transition-colors"
          >
            {s.doneBtn}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
