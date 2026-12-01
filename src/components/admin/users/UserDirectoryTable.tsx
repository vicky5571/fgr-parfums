'use client';

import React from 'react';
import type { UserProfile, UserRole } from '../../../types/index.ts';
import type { BackofficeActor } from '../../../lib/users-data.ts';
import {
  canDeleteTargetUser,
  canEditTargetProfile,
  canManageTargetUser,
  canResetTargetPassword,
} from '../../../lib/user-management-utils.ts';
import { formatArticleDate } from '../../../lib/journal-utils.ts';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface UserDirectoryTableProps {
  users: UserProfile[];
  actor: BackofficeActor;
  pendingUserId: string | null;
  onEdit: (user: UserProfile) => void;
  onResetPassword: (user: UserProfile) => void;
  onToggleActive: (user: UserProfile) => void;
  onDelete: (user: UserProfile) => void;
}

const ROLE_BADGE_CLASSES: Record<UserRole, string> = {
  superadmin: 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)]',
  admin: 'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-text)]',
  customer: 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]',
};

export function UserDirectoryTable({
  users,
  actor,
  pendingUserId,
  onEdit,
  onResetPassword,
  onToggleActive,
  onDelete,
}: UserDirectoryTableProps) {
  const { lang, t } = useLanguage();
  const u = t.admin.users;
  const tbl = u.table;

  return (
    <div tabIndex={0} role="region" aria-label={t.admin.pages.users.title} className="overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 [box-shadow:var(--panel-shadow)] backdrop-blur-sm">
      <table className="w-full text-left text-xs sm:text-sm text-[var(--ink)]/85">
        <thead className="border-b border-[var(--line)] bg-[var(--surface-hover)]/75 text-[11px] uppercase tracking-wider text-[var(--muted)]">
          <tr>
            <th className="px-5 py-4">{tbl.colUser}</th>
            <th className="px-5 py-4">{tbl.colRole}</th>
            <th className="px-5 py-4 text-center">{tbl.colStatus}</th>
            <th className="px-5 py-4">{tbl.colCreated}</th>
            <th className="px-5 py-4 text-right">{tbl.colActions}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--line)]">
          {users.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-5 py-10 text-center text-xs text-[var(--muted)]">
                {tbl.emptyState}
              </td>
            </tr>
          ) : (
            users.map((item) => {
              const isSelf = item.id === actor.id;
              const isBusy = pendingUserId === item.id;
              const allowEdit = canEditTargetProfile(actor.role, actor.id, item.role, item.id);
              const allowReset = canResetTargetPassword(actor.role, actor.id, item.role, item.id);
              const allowToggle =
                !isSelf && canManageTargetUser(actor.role, actor.id, item.role, item.id);
              const allowDelete = canDeleteTargetUser(actor.role, actor.id, item.id);
              const hasAnyAction = allowEdit || allowReset || allowToggle || allowDelete;

              return (
                <tr key={item.id} className="transition hover:bg-[var(--surface-hover)]/45">
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-[var(--ink)]">{item.email}</span>
                        {isSelf && (
                          <span className="rounded bg-[var(--gold-soft)] border border-[var(--gold-border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--gold-strong)]">
                            {tbl.youBadge}
                          </span>
                        )}
                        {item.mustChangePassword && (
                          <span className="rounded border border-[var(--gold-border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--gold-strong)]">
                            {tbl.tempPasswordBadge}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-[var(--muted)]">
                        {item.fullName || tbl.noFullName}
                      </span>
                    </div>
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${ROLE_BADGE_CLASSES[item.role]}`}
                    >
                      {u.roles[item.role]}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold ${
                        item.isActive
                          ? 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
                          : 'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.isActive ? 'bg-[var(--ok-dot)]' : 'bg-[var(--danger-dot)]'
                        }`}
                      />
                      {item.isActive ? u.statusActive : u.statusInactive}
                    </span>
                  </td>

                  <td className="px-5 py-4 whitespace-nowrap font-mono text-xs text-[var(--muted)]">
                    {formatArticleDate(item.createdAt, lang)}
                  </td>

                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    {!hasAnyAction ? (
                      <span className="inline-block rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 font-mono text-[10px] text-[var(--muted)]">
                        {tbl.viewOnlyBadge}
                      </span>
                    ) : (
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {allowEdit && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onEdit(item)}
                            className="rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--ink)]/85 transition hover:border-[var(--gold)] hover:text-[var(--gold)] disabled:opacity-50 cursor-pointer"
                          >
                            {tbl.editBtn}
                          </button>
                        )}
                        {allowReset && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onResetPassword(item)}
                            className="rounded-lg border border-[var(--gold-border)] bg-[var(--gold-soft)] px-2.5 py-1 text-xs font-medium text-[var(--gold-strong)] transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                          >
                            {tbl.resetPwBtn}
                          </button>
                        )}
                        {allowToggle && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onToggleActive(item)}
                            className="rounded-lg border border-[var(--control-line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] transition hover:border-[var(--ink)]/50 hover:text-[var(--ink)] disabled:opacity-50 cursor-pointer"
                          >
                            {item.isActive ? tbl.deactivateBtn : tbl.activateBtn}
                          </button>
                        )}
                        {allowDelete && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onDelete(item)}
                            className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] transition hover:border-[var(--danger-border)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] disabled:opacity-50 cursor-pointer"
                          >
                            {tbl.deleteBtn}
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
