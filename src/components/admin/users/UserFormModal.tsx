'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { UserProfile, UserRole } from '../../../types/index.ts';
import { canChangeUserRole, canManageTargetUser } from '../../../lib/user-management-utils.ts';
import { createManagedUserAction, updateManagedUserAction } from '../../../actions/users.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';
import { UserFormFields } from './UserFormFields.tsx';

interface UserFormModalProps {
  isOpen: boolean;
  actorId: string;
  actorRole: 'superadmin' | 'admin';
  editingUser: UserProfile | null;
  onClose: () => void;
  onCreated: (user: UserProfile, generatedPassword?: string) => void;
  onUpdated: (user: UserProfile) => void;
}

export function UserFormModal({
  isOpen,
  actorId,
  actorRole,
  editingUser,
  onClose,
  onCreated,
  onUpdated,
}: UserFormModalProps) {
  const { t } = useLanguage();
  const u = t.admin.users;
  const f = u.formModal;

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('customer');
  const [isActive, setIsActive] = useState(true);
  const [autoGeneratePassword, setAutoGeneratePassword] = useState(true);
  const [manualPassword, setManualPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEmail(editingUser ? editingUser.email : '');
    setFullName(editingUser?.fullName ?? '');
    setRole(editingUser ? editingUser.role : 'customer');
    setIsActive(editingUser ? editingUser.isActive : true);
    setAutoGeneratePassword(true);
    setManualPassword('');
    setError(null);
  }, [editingUser, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const isEdit = editingUser !== null;
  const canToggleActive =
    isEdit &&
    actorId !== editingUser.id &&
    canManageTargetUser(actorRole, actorId, editingUser.role, editingUser.id);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSaving(true);

    if (editingUser) {
      const res = await updateManagedUserAction({
        userId: editingUser.id,
        fullName,
        ...(canChangeUserRole(actorRole) ? { role } : {}),
        ...(canToggleActive ? { isActive } : {}),
      });
      setIsSaving(false);
      if (!res.success || !res.data) {
        setError(res.error || 'Failed to update user.');
        return;
      }
      onUpdated(res.data);
      onClose();
      return;
    }

    const res = await createManagedUserAction({
      email,
      fullName: fullName.trim() || undefined,
      role,
      autoGeneratePassword,
      manualPassword: autoGeneratePassword ? undefined : manualPassword,
    });
    setIsSaving(false);
    if (!res.success || !res.data) {
      setError(res.error || 'Failed to create user.');
      return;
    }
    onCreated(res.data, res.generatedPassword);
    onClose();
  }

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-form-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)]">
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
          <h3 id="user-form-modal-title" className="font-serif text-lg font-medium text-[var(--gold)]">
            {isEdit ? f.editTitle : f.addTitle}
          </h3>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label={f.closeAria}
            className="touch-target rounded p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-50"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <UserFormFields
            messages={u}
            isEdit={isEdit}
            canEditRole={canChangeUserRole(actorRole)}
            canToggleActive={canToggleActive}
            actorRole={actorRole}
            email={email}
            fullName={fullName}
            role={role}
            isActive={isActive}
            autoGeneratePassword={autoGeneratePassword}
            manualPassword={manualPassword}
            onEmailChange={setEmail}
            onFullNameChange={setFullName}
            onRoleChange={setRole}
            onActiveChange={setIsActive}
            onAutoGenerateChange={setAutoGeneratePassword}
            onManualPasswordChange={setManualPassword}
          />

          <div className="flex justify-end gap-3 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg px-4 py-2 text-xs font-medium text-[var(--muted)] hover:bg-[var(--surface-hover)] cursor-pointer disabled:opacity-50"
            >
              {f.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[var(--gold)] px-5 py-2 text-xs font-medium text-[var(--gold-ink)] hover:bg-[var(--gold-strong)] disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? f.savingBtn : isEdit ? f.saveBtn : f.createBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
