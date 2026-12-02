import type { ChangePasswordInput, UserRole } from '../types/index.ts';

/**
 * Helper & validator for unified authentication, password rotation, and recovery.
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

function validateNewPasswordPair(
  newPassword: string,
  confirmPassword: string
): { valid: boolean; error?: string } {
  if (!validatePassword(newPassword).valid) {
    return { valid: false, error: 'New password must be at least 8 characters.' };
  }
  if (newPassword !== confirmPassword) {
    return { valid: false, error: 'New password and confirmation do not match.' };
  }
  return { valid: true };
}

/** Validate authenticated password rotation payload requiring currentPassword. */
export function validateChangePasswordInput(
  input: ChangePasswordInput
): { valid: boolean; error?: string } {
  if (!input.currentPassword || typeof input.currentPassword !== 'string') {
    return { valid: false, error: 'Current password is required.' };
  }
  const pairCheck = validateNewPasswordPair(input.newPassword, input.confirmPassword);
  if (!pairCheck.valid) return pairCheck;
  if (input.newPassword === input.currentPassword) {
    return { valid: false, error: 'New password must be different from your current password.' };
  }
  return { valid: true };
}

/** Validate email-recovery password reset payload (no currentPassword required). */
export function validateResetPasswordInput(input: {
  newPassword: string;
  confirmPassword: string;
}): { valid: boolean; error?: string } {
  return validateNewPasswordPair(input.newPassword, input.confirmPassword);
}

/** Resolve canonical site origin from explicit env var or sanitized request headers. */
export function resolveSiteOrigin(opts: {
  envSiteUrl?: string | null;
  forwardedHost?: string | null;
  host?: string | null;
  forwardedProto?: string | null;
}): string {
  const rawEnv = opts.envSiteUrl?.trim();
  if (rawEnv) {
    try {
      const parsed = new URL(rawEnv);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fall back to request headers when NEXT_PUBLIC_SITE_URL is invalid
    }
  }
  const rawHost = (opts.forwardedHost || opts.host || '').split(',')[0]?.trim();
  if (rawHost && /^[a-z0-9.-]+(:\d{1,5})?$/i.test(rawHost)) {
    const isLocal = rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1');
    const proto = opts.forwardedProto?.split(',')[0]?.trim() === 'http' || isLocal ? 'http' : 'https';
    return `${proto}://${rawHost}`;
  }
  return 'http://localhost:3000';
}

/** Parse UI role hint cookie safely without matching unrelated cookie names. */
export function parseRoleFromCookieString(cookieHeader: string): UserRole | null {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
  const match = cookieHeader.match(/(?:^|;\s*)fgr_ui_role=(superadmin|admin|customer)(?:;|$)/);
  return match ? (match[1] as UserRole) : null;
}

/** Forward Supabase fallback recovery/confirm params arriving at `/` to `/auth/callback` or `/login?reset=error`. */
export function resolveRootRecoveryRedirectPath(
  pathname: string,
  searchParams: URLSearchParams
): string | null {
  if (pathname !== '/') return null;
  const authType = searchParams.get('type') || '';
  if (searchParams.has('code') || ['recovery', 'signup', 'email', 'magiclink'].includes(authType)) {
    const query = searchParams.toString();
    return query ? `/auth/callback?${query}` : '/auth/callback';
  }
  if (searchParams.has('error_code') || (searchParams.has('error') && searchParams.has('error_description'))) {
    return '/login?reset=error';
  }
  return null;
}

/** Determine whether an auth callback request represents password recovery or email signup/confirmation. */
export function resolveAuthCallbackRouting(params: {
  type?: string | null;
  safeNextParam?: string | null;
}): { isRecovery: boolean; defaultTarget: string; errorPath: string } {
  const isRecovery =
    params.type === 'recovery' || (!params.type && params.safeNextParam === '/reset-password');
  return {
    isRecovery,
    defaultTarget: isRecovery ? '/reset-password' : '/account',
    errorPath: isRecovery ? '/login?reset=error' : '/login?verify=error',
  };
}
