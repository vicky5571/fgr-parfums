'use client';

import React, { useState } from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { ChangePasswordModal } from './ChangePasswordModal.tsx';

interface MustChangePasswordNoticeProps {
  showModalTrigger?: boolean;
}

export function MustChangePasswordNotice({ showModalTrigger = false }: MustChangePasswordNoticeProps) {
  const { t } = useLanguage();
  const b = t.auth.mustChangeBanner;
  const [dismissed, setDismissed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  if (dismissed && !modalOpen) return null;

  return (
    <>
      {!dismissed && (
        <div
          role="status"
          className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--gold-border)] bg-[var(--gold-soft)] px-4 py-3.5 text-[var(--gold-strong)]"
        >
          <div className="flex items-start gap-3">
            <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m0 3.75h.008v.008H12v-.008zm9.303-3.376l-7.5-13a2.077 2.077 0 00-3.606 0l-7.5 13A2.077 2.077 0 004.5 19.5h15a2.077 2.077 0 001.803-3.126z"
              />
            </svg>
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider">{b.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed opacity-90">{b.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showModalTrigger && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="rounded-lg bg-[var(--gold)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--gold-ink)] transition hover:bg-[var(--gold-strong)] cursor-pointer"
              >
                {b.actionBtn}
              </button>
            )}
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label={b.dismissAria}
              className="rounded-lg border border-[var(--gold-border)] p-1.5 hover:bg-[var(--surface)]/40 transition-colors cursor-pointer"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {showModalTrigger && (
        <ChangePasswordModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
      )}
    </>
  );
}
