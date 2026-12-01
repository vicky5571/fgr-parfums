'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { ChangePasswordForm } from './ChangePasswordForm.tsx';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const { t } = useLanguage();
  const c = t.auth.changePassword;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)] space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--gold-strong)]">
              {c.modalEyebrow}
            </span>
            <h3 id="change-password-modal-title" className="font-serif text-xl font-bold text-[var(--ink)] mt-0.5">
              {c.modalTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={c.closeAria}
            className="touch-target rounded-lg border border-[var(--line)] p-1.5 text-[var(--muted)] hover:border-[var(--control-line)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <ChangePasswordForm />
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
