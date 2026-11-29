import { USER_ROLES, type UserRole } from '../../types/index.ts';

export interface SupabaseAuthUserLike {
  app_metadata?: Record<string, unknown> | null;
  banned_until?: string | null;
}

/**
 * Extracts validated UserRole from an authenticated Supabase user's immutable app_metadata claim.
 */
export function getUserRole(user?: SupabaseAuthUserLike | null): UserRole | null {
  const raw = user?.app_metadata?.role;
  if (typeof raw !== 'string') return null;
  return USER_ROLES.includes(raw as UserRole) ? (raw as UserRole) : null;
}

/**
 * Checks whether a role string grants backoffice (/admin) access.
 */
export function isBackofficeRole(role?: string | null): boolean {
  return role === 'admin' || role === 'superadmin';
}

/** Checks whether an auth user is currently under an active Supabase ban window. */
export function isUserBanned(user?: SupabaseAuthUserLike | null): boolean {
  const bannedUntil = user?.banned_until;
  if (!bannedUntil || typeof bannedUntil !== 'string') return false;
  const parsed = Date.parse(bannedUntil);
  return Number.isFinite(parsed) && parsed > Date.now();
}

/**
 * Checks whether a Supabase user carries an active backoffice claim ('admin' | 'superadmin').
 */
export function isAdminAuthUser(user?: SupabaseAuthUserLike | null): boolean {
  if (!user || isUserBanned(user)) return false;
  return isBackofficeRole(getUserRole(user));
}

/**
 * Checks whether a Supabase user holds the highest non-banned 'superadmin' role.
 */
export function isSuperAdminUser(user?: SupabaseAuthUserLike | null): boolean {
  if (!user || isUserBanned(user)) return false;
  return getUserRole(user) === 'superadmin';
}
