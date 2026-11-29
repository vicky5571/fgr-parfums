import {
  USER_ROLES,
  type CreateUserInput,
  type UserProfile,
  type UserRole,
} from '../types/index.ts';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPER_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER_CHARS = 'abcdefghijkmnpqrstuvwxyz';
const DIGIT_CHARS = '23456789';
const SYMBOL_CHARS = '!@#$%&*?+-=';
const ALL_PASSWORD_CHARS = `${UPPER_CHARS}${LOWER_CHARS}${DIGIT_CHARS}${SYMBOL_CHARS}`;

/**
 * Normalizes a user email to canonical trimmed lowercase form.
 */
export function normalizeUserEmail(email: string): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/**
 * Strict lower-tier RBAC check: superadmin manages all accounts; admin manages only customers.
 */
export function canManageTargetUser(
  actorRole: UserRole,
  actorId: string,
  targetRole: UserRole,
  targetId: string
): boolean {
  void actorId;
  void targetId;
  if (actorRole === 'superadmin') return true;
  if (actorRole === 'admin') return targetRole === 'customer';
  return false;
}

/**
 * Profile fullName edits follow lower-tier permissions plus self profile editing for backoffice staff.
 */
export function canEditTargetProfile(
  actorRole: UserRole,
  actorId: string,
  targetRole: UserRole,
  targetId: string
): boolean {
  if (actorRole === 'superadmin') return true;
  if (actorRole === 'admin') return actorId === targetId || targetRole === 'customer';
  return false;
}

/**
 * Role transitions are reserved exclusively for superadmin actors.
 */
export function canChangeUserRole(actorRole: UserRole): boolean {
  return actorRole === 'superadmin';
}

/**
 * Strict lower-tier + self password reset: admin may reset customers or own password, never peer admin/superadmin.
 */
export function canResetTargetPassword(
  actorRole: UserRole,
  actorId: string,
  targetRole: UserRole,
  targetId: string
): boolean {
  if (actorRole === 'superadmin') return true;
  if (actorRole === 'admin') return actorId === targetId || targetRole === 'customer';
  return false;
}

/**
 * Only superadmin may hard-delete accounts, and never themselves.
 */
export function canDeleteTargetUser(
  actorRole: UserRole,
  actorId: string,
  targetId: string
): boolean {
  return actorRole === 'superadmin' && actorId !== targetId;
}

/**
 * Guards against demoting, deactivating, or deleting the final active superadmin account.
 */
export function isLastActiveSuperAdmin(profiles: UserProfile[], targetId: string): boolean {
  const target = profiles.find((p) => p.id === targetId);
  if (!target || target.role !== 'superadmin' || !target.isActive) {
    return false;
  }
  const remainingActiveSuperadmins = profiles.filter(
    (p) => p.id !== targetId && p.role === 'superadmin' && p.isActive
  );
  return remainingActiveSuperadmins.length === 0;
}

function getUnbiasedRandomInt(maxExclusive: number): number {
  const rangeLimit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive;
  const buffer = new Uint32Array(1);
  let candidate = 0;
  do {
    globalThis.crypto.getRandomValues(buffer);
    candidate = buffer[0];
  } while (candidate >= rangeLimit);
  return candidate % maxExclusive;
}

/**
 * Generates an unambiguous high-entropy temporary password using CSPRNG across all 4 character classes.
 */
export function generateSecureTemporaryPassword(length = 16): string {
  if (!Number.isInteger(length) || length < 12) {
    throw new Error('Temporary password length must be an integer >= 12');
  }

  const required = [
    UPPER_CHARS[getUnbiasedRandomInt(UPPER_CHARS.length)],
    LOWER_CHARS[getUnbiasedRandomInt(LOWER_CHARS.length)],
    DIGIT_CHARS[getUnbiasedRandomInt(DIGIT_CHARS.length)],
    SYMBOL_CHARS[getUnbiasedRandomInt(SYMBOL_CHARS.length)],
  ];

  const chars = [...required];
  for (let i = chars.length; i < length; i += 1) {
    chars.push(ALL_PASSWORD_CHARS[getUnbiasedRandomInt(ALL_PASSWORD_CHARS.length)]);
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const swapIdx = getUnbiasedRandomInt(i + 1);
    const tmp = chars[i];
    chars[i] = chars[swapIdx];
    chars[swapIdx] = tmp;
  }

  return chars.join('');
}

/**
 * Validates create-user payloads prior to Supabase Auth or mock store persistence.
 */
export function validateCreateUserInput(
  input: CreateUserInput
): { valid: boolean; error?: string } {
  const normalizedEmail = normalizeUserEmail(input.email);
  if (!EMAIL_PATTERN.test(normalizedEmail)) {
    return { valid: false, error: 'Invalid email format.' };
  }

  if (!USER_ROLES.includes(input.role)) {
    return { valid: false, error: 'Invalid user role.' };
  }

  if (!input.autoGeneratePassword) {
    const manual = input.manualPassword ?? '';
    if (manual.length < 8) {
      return { valid: false, error: 'Password must be at least 8 characters.' };
    }
  }

  return { valid: true };
}
