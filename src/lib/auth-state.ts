import type { ChangePasswordInput, UserRole } from '../types/index.ts';

/**
 * Helper & validator for unified authentication and password rotation.
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

export function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password wajib diisi.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password minimal harus 8 karakter.' };
  }
  return { valid: true };
}

/** Reject external/protocol-relative redirect targets and unsafe control characters. */
export function sanitizeRedirectPath(rawNext?: string | null): string | null {
  if (!rawNext || typeof rawNext !== 'string') return null;
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/')) return null;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null;
  if (/[\r\n\t\0]/.test(trimmed)) return null;
  const pathOnly = trimmed.split(/[?#]/, 1)[0];
  if (pathOnly.includes(':') || pathOnly.includes('\\')) return null;
  return trimmed;
}

/** Resolve role-aware post-login redirect destination safely. */
export function resolvePostLoginRedirect(role: UserRole, rawNext?: string | null): string {
  const safeNext = sanitizeRedirectPath(rawNext);
  if (role === 'admin' || role === 'superadmin') {
    return safeNext ?? '/admin';
  }
  if (!safeNext || safeNext.startsWith('/admin')) {
    return '/account';
  }
  return safeNext;
}

/** Validate client/server change-password payload before verifying current credentials. */
export function validateChangePasswordInput(
  input: ChangePasswordInput
): { valid: boolean; error?: string } {
  if (!input.currentPassword || typeof input.currentPassword !== 'string') {
    return { valid: false, error: 'Current password is required.' };
  }
  if (!validatePassword(input.newPassword).valid) {
    return { valid: false, error: 'New password must be at least 8 characters.' };
  }
  if (input.newPassword !== input.confirmPassword) {
    return { valid: false, error: 'New password and confirmation do not match.' };
  }
  if (input.newPassword === input.currentPassword) {
    return { valid: false, error: 'New password must be different from your current password.' };
  }
  return { valid: true };
}

/** Parse UI role hint cookie safely without matching unrelated cookie names. */
export function parseRoleFromCookieString(cookieHeader: string): UserRole | null {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
  const match = cookieHeader.match(/(?:^|;\s*)frg_ui_role=(superadmin|admin|customer)(?:;|$)/);
  return match ? (match[1] as UserRole) : null;
}
