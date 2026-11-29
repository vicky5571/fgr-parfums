'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { UserProfile, UserRole } from '../../../types/index.ts';
import type { BackofficeActor } from '../../../lib/users-data.ts';
import {
  deleteManagedUserAction,
  resetUserPasswordAction,
  updateManagedUserAction,
} from '../../../actions/users.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';
import { UserDirectoryTable } from './UserDirectoryTable.tsx';
import { UserFormModal } from './UserFormModal.tsx';
import { OneTimePasswordModal } from './OneTimePasswordModal.tsx';

interface UserManagementClientProps {
  initialUsers: UserProfile[];
  actor: BackofficeActor | null;
  initialError?: string | null;
}

export function UserManagementClient({
  initialUsers,
  actor,
  initialError = null,
}: UserManagementClientProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const u = t.admin.users;

  const [users, setUsers] = useState<UserProfile[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [errorBanner, setErrorBanner] = useState<string | null>(initialError);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [issuedSecret, setIssuedSecret] = useState<{ email: string; password: string } | null>(
    null
  );

  const filteredUsers = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    return users.filter((item) => {
      if (roleFilter !== 'ALL' && item.role !== roleFilter) return false;
      if (statusFilter === 'ACTIVE' && !item.isActive) return false;
      if (statusFilter === 'INACTIVE' && item.isActive) return false;
      if (!term) return true;
      return (
        item.email.toLowerCase().includes(term) ||
        (item.fullName && item.fullName.toLowerCase().includes(term))
      );
    });
  }, [users, searchQuery, roleFilter, statusFilter]);

  if (!actor) {
    return (
      <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs text-[var(--danger-text)]">
        {errorBanner || 'Unauthorized backoffice session.'}
      </div>
    );
  }

  const activeActor = actor;

  const handleCreated = (created: UserProfile, generatedPassword?: string) => {
    setUsers((prev) => [...prev, created]);
    setErrorBanner(null);
    if (generatedPassword) {
      setIssuedSecret({ email: created.email, password: generatedPassword });
    }
    router.refresh();
  };

  const handleUpdated = (updated: UserProfile) => {
    setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setErrorBanner(null);
    router.refresh();
  };

  const handleResetPassword = async (target: UserProfile) => {
    if (!confirm(u.confirmations.resetPassword(target.email))) return;
    setPendingUserId(target.id);
    setErrorBanner(null);
    const res = await resetUserPasswordAction(target.id);
    setPendingUserId(null);

    if (!res.success || !res.data || !res.generatedPassword) {
      setErrorBanner(res.error || 'Failed to generate reset password.');
      return;
    }
    handleUpdated(res.data);
    setIssuedSecret({ email: res.data.email, password: res.generatedPassword });
  };

  const handleToggleActive = async (target: UserProfile) => {
    if (target.isActive && !confirm(u.confirmations.deactivateUser(target.email))) return;
    setPendingUserId(target.id);
    setErrorBanner(null);
    const res = await updateManagedUserAction({
      userId: target.id,
      isActive: !target.isActive,
    });
    setPendingUserId(null);

    if (!res.success || !res.data) {
      setErrorBanner(res.error || 'Failed to update status.');
      return;
    }
    handleUpdated(res.data);
  };

  const handleDelete = async (target: UserProfile) => {
    if (!confirm(u.confirmations.deleteUser(target.email))) return;
    setPendingUserId(target.id);
    setErrorBanner(null);
    const res = await deleteManagedUserAction(target.id);
    setPendingUserId(null);

    if (!res.success) {
      setErrorBanner(res.error || 'Failed to delete user.');
      return;
    }
    setUsers((prev) => prev.filter((item) => item.id !== target.id));
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)]/75 px-4 py-2.5 text-xs text-[var(--muted)]">
        <span>{u.actorBanner(activeActor.email, u.roles[activeActor.role])}</span>
        <span className="font-mono">{u.totalCount(filteredUsers.length)}</span>
      </div>

      {errorBanner && (
        <div className="flex items-center justify-between rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs text-[var(--danger-text)]">
          <span>{errorBanner}</span>
          <button
            type="button"
            onClick={() => setErrorBanner(null)}
            className="ml-4 font-mono text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            {u.dismissBtn}
          </button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={u.searchPlaceholder}
            className="w-full sm:w-64 rounded-xl border border-[var(--control-line)] bg-[var(--bg)] px-4 py-2 text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--gold)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 text-xs">
            {(['ALL', 'superadmin', 'admin', 'customer'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  roleFilter === r
                    ? 'bg-[var(--gold-soft)] text-[var(--gold-strong)] border border-[var(--gold-border)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {r === 'ALL' ? u.allRoles : u.roles[r]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 text-xs">
            {(['ALL', 'ACTIVE', 'INACTIVE'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[var(--surface-hover)] text-[var(--ink)] font-semibold border border-[var(--line)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {st === 'ALL'
                  ? u.allStatuses
                  : st === 'ACTIVE'
                    ? u.statusActive
                    : u.statusInactive}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setIsFormOpen(true);
          }}
          className="inline-flex items-center justify-center rounded-xl bg-[var(--gold)] px-4 py-2 text-xs font-semibold text-[var(--gold-ink)] hover:bg-[var(--gold-strong)] transition cursor-pointer shrink-0"
        >
          {u.addBtn}
        </button>
      </div>

      <UserDirectoryTable
        users={filteredUsers}
        actor={activeActor}
        pendingUserId={pendingUserId}
        onEdit={(target) => {
          setEditingUser(target);
          setIsFormOpen(true);
        }}
        onResetPassword={handleResetPassword}
        onToggleActive={handleToggleActive}
        onDelete={handleDelete}
      />

      <UserFormModal
        isOpen={isFormOpen}
        actorId={activeActor.id}
        actorRole={activeActor.role}
        editingUser={editingUser}
        onClose={() => setIsFormOpen(false)}
        onCreated={handleCreated}
        onUpdated={handleUpdated}
      />

      <OneTimePasswordModal
        isOpen={issuedSecret !== null}
        email={issuedSecret?.email ?? ''}
        password={issuedSecret?.password ?? ''}
        onClose={() => setIssuedSecret(null)}
      />
    </div>
  );
}
