import type { UserProfile, UserRole } from '../types/index.ts';
import { normalizeUserEmail } from './user-management-utils.ts';

export const DEFAULT_OFFLINE_PASSWORD = 'password123';

const INITIAL_MEMORY_USERS: UserProfile[] = [
  { id: '00000000-0000-4000-8000-000000000001', email: 'superadmin@fgrparfums.com', fullName: 'Founder & Chief Perfumer', role: 'superadmin', isActive: true, mustChangePassword: false, createdAt: '2026-01-15T08:00:00.000Z', updatedAt: '2026-01-15T08:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000002', email: 'admin@fgrparfums.com', fullName: 'Store Operations Admin', role: 'admin', isActive: true, mustChangePassword: false, createdAt: '2026-02-01T09:00:00.000Z', updatedAt: '2026-02-01T09:00:00.000Z' },
  { id: '00000000-0000-4000-8000-000000000003', email: 'customer@fgrparfums.com', fullName: 'Atelier Collector', role: 'customer', isActive: true, mustChangePassword: false, createdAt: '2026-03-01T10:00:00.000Z', updatedAt: '2026-03-01T10:00:00.000Z' },
];

export const memoryUsersStore: UserProfile[] = INITIAL_MEMORY_USERS.map((u) => ({ ...u }));
export const memoryPasswordStore = new Map<string, string>(
  INITIAL_MEMORY_USERS.map((u) => [u.email, DEFAULT_OFFLINE_PASSWORD])
);
const memoryRecoveryTokens = new Map<string, { email: string; expiresAt: number }>();
const unconfirmedOfflineEmails = new Set<string>();
const memorySignupTokens = new Map<string, string>();

export function resetMemoryUsers(): void {
  memoryUsersStore.splice(0, memoryUsersStore.length, ...INITIAL_MEMORY_USERS.map((u) => ({ ...u })));
  memoryPasswordStore.clear();
  memoryRecoveryTokens.clear();
  unconfirmedOfflineEmails.clear();
  memorySignupTokens.clear();
  for (const user of INITIAL_MEMORY_USERS) {
    memoryPasswordStore.set(user.email, DEFAULT_OFFLINE_PASSWORD);
  }
}

export function findMemoryUserByEmail(email: string): UserProfile | undefined {
  return memoryUsersStore.find((u) => u.email === normalizeUserEmail(email));
}

export function verifyMemoryUserPassword(email: string, candidate: string): boolean {
  const stored = memoryPasswordStore.get(normalizeUserEmail(email));
  return typeof stored === 'string' && stored === candidate;
}

export function setMemoryUserPassword(email: string, nextPassword: string): void {
  memoryPasswordStore.set(normalizeUserEmail(email), nextPassword);
}

export function isOfflineUserConfirmed(email: string): boolean {
  return !unconfirmedOfflineEmails.has(normalizeUserEmail(email));
}

export function registerOfflineCustomer(
  email: string,
  fullName: string,
  password: string
): { alreadyRegistered: boolean; role: UserRole; confirmToken: string } {
  const normalized = normalizeUserEmail(email);
  const existing = findMemoryUserByEmail(normalized);
  if (existing && !unconfirmedOfflineEmails.has(normalized)) {
    return { alreadyRegistered: true, role: existing.role, confirmToken: '' };
  }
  if (!existing) {
    const now = new Date().toISOString();
    memoryUsersStore.push({ id: crypto.randomUUID(), email: normalized, fullName: fullName.trim() || null, role: 'customer', isActive: true, mustChangePassword: false, createdAt: now, updatedAt: now });
  } else {
    existing.fullName = fullName.trim() || existing.fullName;
  }
  memoryPasswordStore.set(normalized, password);
  unconfirmedOfflineEmails.add(normalized);
  const confirmToken = crypto.randomUUID().replace(/-/g, '');
  memorySignupTokens.set(confirmToken, normalized);
  return { alreadyRegistered: false, role: 'customer', confirmToken };
}

export function reissueOfflineSignupToken(email: string): string | null {
  const normalized = normalizeUserEmail(email);
  if (!unconfirmedOfflineEmails.has(normalized)) return null;
  const confirmToken = crypto.randomUUID().replace(/-/g, '');
  memorySignupTokens.set(confirmToken, normalized);
  return confirmToken;
}

export function confirmOfflineCustomer(token?: string | null): string | null {
  if (!token) return null;
  const email = memorySignupTokens.get(token);
  if (!email) return null;
  memorySignupTokens.delete(token);
  unconfirmedOfflineEmails.delete(email);
  return email;
}

export function issueMemoryRecoveryToken(email: string): string | null {
  const user = findMemoryUserByEmail(email);
  if (!user || !user.isActive) return null;
  const token = crypto.randomUUID().replace(/-/g, '');
  memoryRecoveryTokens.set(token, { email: user.email, expiresAt: Date.now() + 15 * 60 * 1000 });
  return token;
}

export function peekMemoryRecoveryTokenEmail(token?: string | null): string | null {
  if (!token) return null;
  const entry = memoryRecoveryTokens.get(token);
  if (!entry || entry.expiresAt < Date.now()) {
    if (entry) memoryRecoveryTokens.delete(token);
    return null;
  }
  const user = findMemoryUserByEmail(entry.email);
  return user && user.isActive ? user.email : null;
}

export function consumeMemoryRecoveryToken(token?: string | null): string | null {
  const email = peekMemoryRecoveryTokenEmail(token);
  if (token) memoryRecoveryTokens.delete(token);
  return email;
}
