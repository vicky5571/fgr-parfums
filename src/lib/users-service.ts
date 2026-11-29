import type {
  AuthenticatedActor,
  ChangePasswordInput,
  ChangePasswordResult,
  CreateUserInput,
  UpdateUserInput,
  UserMutationResult,
  UserProfile,
} from '../types/index.ts';
import { validateChangePasswordInput } from './auth-state.ts';
import { isBackofficeRole } from './supabase/roles.ts';
import {
  canChangeUserRole,
  canDeleteTargetUser,
  canEditTargetProfile,
  canManageTargetUser,
  canResetTargetPassword,
  generateSecureTemporaryPassword,
  isLastActiveSuperAdmin,
  normalizeUserEmail,
  validateCreateUserInput,
} from './user-management-utils.ts';
import {
  fetchAllProfiles,
  isLiveUserBackend,
  memoryUsersStore,
  setMemoryUserPassword,
  verifyMemoryUserPassword,
  type BackofficeActor,
} from './users-data.ts';
import {
  insertSupabaseManagedUser,
  patchSupabaseManagedUser,
  removeSupabaseUser,
  rotateOwnSupabasePassword,
  updateSupabaseUserPassword,
} from './users-supabase.ts';

const fail = (error: string): UserMutationResult => ({ success: false, error });
const hasActor = (actor: BackofficeActor | null): actor is BackofficeActor =>
  Boolean(actor && isBackofficeRole(actor.role));

export async function performListUsersDirectory(
  actor: BackofficeActor | null
): Promise<{ success: boolean; data?: UserProfile[]; actor?: BackofficeActor; error?: string }> {
  if (!hasActor(actor)) return { success: false, error: 'Unauthorized backoffice session.' };
  return { success: true, data: await fetchAllProfiles(), actor };
}

export async function performCreateManagedUser(
  actor: BackofficeActor | null,
  input: CreateUserInput
): Promise<UserMutationResult> {
  if (!hasActor(actor)) return fail('Unauthorized backoffice session.');
  const validation = validateCreateUserInput(input);
  if (!validation.valid) return fail(validation.error || 'Invalid input.');
  if (actor.role !== 'superadmin' && input.role !== 'customer') {
    return fail('Only superadmins can create admin or superadmin users.');
  }

  const email = normalizeUserEmail(input.email);
  const fullName = input.fullName?.trim() || null;
  const generatedPassword = input.autoGeneratePassword ? generateSecureTemporaryPassword(16) : undefined;
  const password = generatedPassword ?? (input.manualPassword ?? '');

  if (isLiveUserBackend()) {
    const res = await insertSupabaseManagedUser({
      email,
      password,
      role: input.role,
      fullName,
      mustChangePassword: input.autoGeneratePassword,
    });
    return res.error || !res.data
      ? fail(res.error || 'Failed to create user.')
      : { success: true, data: res.data, generatedPassword };
  }

  if (memoryUsersStore.some((u) => u.email === email)) {
    return fail('A user with this email already exists.');
  }

  const nowIso = new Date().toISOString();
  const created: UserProfile = {
    id: crypto.randomUUID(),
    email,
    fullName,
    role: input.role,
    isActive: true,
    mustChangePassword: input.autoGeneratePassword,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  memoryUsersStore.push(created);
  setMemoryUserPassword(email, password);
  return { success: true, data: { ...created }, generatedPassword };
}

export async function performUpdateManagedUser(
  actor: BackofficeActor | null,
  input: UpdateUserInput
): Promise<UserMutationResult> {
  if (!hasActor(actor)) return fail('Unauthorized backoffice session.');

  const profiles = await fetchAllProfiles();
  const target = profiles.find((p) => p.id === input.userId);
  if (!target) return fail('User profile not found.');

  const roleChanged = input.role !== undefined && input.role !== target.role;
  const activeChanged = input.isActive !== undefined && input.isActive !== target.isActive;
  if (roleChanged && !canChangeUserRole(actor.role)) {
    return fail('Only superadmins can change user roles.');
  }
  if (input.fullName !== undefined && !canEditTargetProfile(actor.role, actor.id, target.role, target.id)) {
    return fail('Forbidden to edit this user profile.');
  }
  if (activeChanged) {
    if (actor.id === target.id && input.isActive === false) {
      return fail('You cannot deactivate your own active account.');
    }
    if (!canManageTargetUser(actor.role, actor.id, target.role, target.id)) {
      return fail('Forbidden to change status for this user tier.');
    }
  }

  const nextRole = input.role ?? target.role;
  const nextIsActive = input.isActive ?? target.isActive;
  const nextFullName = input.fullName !== undefined ? input.fullName.trim() || null : target.fullName;

  if ((nextRole !== 'superadmin' || !nextIsActive) && isLastActiveSuperAdmin(profiles, target.id)) {
    return fail('Cannot demote or deactivate the last active superadmin.');
  }

  if (isLiveUserBackend()) {
    const res = await patchSupabaseManagedUser({
      userId: target.id,
      fullName: nextFullName,
      role: nextRole,
      isActive: nextIsActive,
      revokeSessions: (roleChanged || !nextIsActive) && target.id !== actor.id,
    });
    return res.error || !res.data ? fail(res.error || 'Failed to update user.') : { success: true, data: res.data };
  }

  const idx = memoryUsersStore.findIndex((p) => p.id === target.id);
  memoryUsersStore[idx] = {
    ...memoryUsersStore[idx],
    fullName: nextFullName,
    role: nextRole,
    isActive: nextIsActive,
    updatedAt: new Date().toISOString(),
  };
  return { success: true, data: { ...memoryUsersStore[idx] } };
}

export async function performResetUserPassword(
  actor: BackofficeActor | null,
  userId: string
): Promise<UserMutationResult> {
  if (!hasActor(actor)) return fail('Unauthorized backoffice session.');

  const profiles = await fetchAllProfiles();
  const target = profiles.find((p) => p.id === userId);
  if (!target) return fail('User profile not found.');

  if (!canResetTargetPassword(actor.role, actor.id, target.role, target.id)) {
    return fail('Forbidden to reset password for this account tier.');
  }

  const generatedPassword = generateSecureTemporaryPassword(16);

  if (isLiveUserBackend()) {
    const res = await updateSupabaseUserPassword({
      userId: target.id,
      newPassword: generatedPassword,
      revokeSessions: target.id !== actor.id,
    });
    return res.error || !res.data
      ? fail(res.error || 'Failed to reset password.')
      : { success: true, data: res.data, generatedPassword };
  }

  const idx = memoryUsersStore.findIndex((p) => p.id === target.id);
  memoryUsersStore[idx] = {
    ...memoryUsersStore[idx],
    mustChangePassword: true,
    updatedAt: new Date().toISOString(),
  };
  setMemoryUserPassword(target.email, generatedPassword);
  return { success: true, data: { ...memoryUsersStore[idx] }, generatedPassword };
}

export async function performDeleteManagedUser(
  actor: BackofficeActor | null,
  userId: string
): Promise<{ success: boolean; error?: string }> {
  if (!hasActor(actor)) return { success: false, error: 'Unauthorized backoffice session.' };

  const profiles = await fetchAllProfiles();
  const target = profiles.find((p) => p.id === userId);
  if (!target) return { success: false, error: 'User profile not found.' };

  if (!canDeleteTargetUser(actor.role, actor.id, target.id)) {
    return { success: false, error: 'Only superadmins can delete other user accounts.' };
  }
  if (isLastActiveSuperAdmin(profiles, target.id)) {
    return { success: false, error: 'Cannot delete the last active superadmin.' };
  }

  if (isLiveUserBackend()) {
    return removeSupabaseUser(target.id);
  }

  const idx = memoryUsersStore.findIndex((p) => p.id === target.id);
  if (idx !== -1) memoryUsersStore.splice(idx, 1);
  return { success: true };
}

/** Rotate own password for any active user across superadmin, admin, and customer roles. */
export async function performChangeOwnPassword(
  actor: AuthenticatedActor | null,
  input: ChangePasswordInput
): Promise<ChangePasswordResult> {
  if (!actor || !actor.isActive) return { success: false, error: 'Session expired or unauthorized.' };
  const validation = validateChangePasswordInput(input);
  if (!validation.valid) return { success: false, error: validation.error || 'Invalid password input.' };

  if (isLiveUserBackend()) {
    return rotateOwnSupabasePassword({
      userId: actor.id,
      email: actor.email,
      currentPassword: input.currentPassword,
      newPassword: input.newPassword,
    });
  }

  if (!verifyMemoryUserPassword(actor.email, input.currentPassword)) {
    return { success: false, error: 'Current password is incorrect.' };
  }
  setMemoryUserPassword(actor.email, input.newPassword);
  const idx = memoryUsersStore.findIndex((p) => p.id === actor.id || p.email === normalizeUserEmail(actor.email));
  if (idx !== -1) {
    memoryUsersStore[idx] = { ...memoryUsersStore[idx], mustChangePassword: false, updatedAt: new Date().toISOString() };
  }
  return { success: true };
}
