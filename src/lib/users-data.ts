import { USER_ROLES, type AuthenticatedActor, type UserProfile, type UserRole } from '../types/index.ts';
import { createAdminClient, isSupabaseAdminConfigured } from './supabase/admin.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { isBackofficeRole, isUserBanned } from './supabase/roles.ts';
import { normalizeUserEmail } from './user-management-utils.ts';

export interface BackofficeActor {
  id: string;
  email: string;
  role: 'superadmin' | 'admin';
}

export const DEFAULT_OFFLINE_PASSWORD = 'password123';

const INITIAL_MEMORY_USERS: UserProfile[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'superadmin@fgrparfums.com',
    fullName: 'Founder & Chief Perfumer',
    role: 'superadmin',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    email: 'admin@fgrparfums.com',
    fullName: 'Store Operations Admin',
    role: 'admin',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-02-01T09:00:00.000Z',
    updatedAt: '2026-02-01T09:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    email: 'customer@fgrparfums.com',
    fullName: 'Atelier Collector',
    role: 'customer',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-03-01T10:00:00.000Z',
    updatedAt: '2026-03-01T10:00:00.000Z',
  },
];

export const memoryUsersStore: UserProfile[] = INITIAL_MEMORY_USERS.map((u) => ({ ...u }));
export const memoryPasswordStore = new Map<string, string>(
  INITIAL_MEMORY_USERS.map((u) => [u.email, DEFAULT_OFFLINE_PASSWORD])
);
const memoryRecoveryTokens = new Map<string, { email: string; expiresAt: number }>();

export function resetMemoryUsers(): void {
  memoryUsersStore.splice(
    0,
    memoryUsersStore.length,
    ...INITIAL_MEMORY_USERS.map((u) => ({ ...u }))
  );
  memoryPasswordStore.clear();
  memoryRecoveryTokens.clear();
  for (const user of INITIAL_MEMORY_USERS) {
    memoryPasswordStore.set(user.email, DEFAULT_OFFLINE_PASSWORD);
  }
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

export function verifyMemoryUserPassword(email: string, candidate: string): boolean {
  const stored = memoryPasswordStore.get(normalizeUserEmail(email));
  return typeof stored === 'string' && stored === candidate;
}

export function setMemoryUserPassword(email: string, nextPassword: string): void {
  memoryPasswordStore.set(normalizeUserEmail(email), nextPassword);
}

export function findMemoryUserByEmail(email: string): UserProfile | undefined {
  return memoryUsersStore.find((u) => u.email === normalizeUserEmail(email));
}

export function mapSupabaseProfileRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    email: String(row.email || ''),
    fullName: row.full_name ? String(row.full_name) : null,
    role: (row.role as UserRole) || 'customer',
    isActive: Boolean(row.is_active ?? true),
    mustChangePassword: Boolean(row.must_change_password ?? false),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || row.created_at || new Date().toISOString()),
  };
}

export function isLiveUserBackend(): boolean {
  return isSupabaseConfigured() && isSupabaseAdminConfigured();
}

function toAuthenticatedActor(profile: UserProfile): AuthenticatedActor {
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    role: profile.role,
    isActive: profile.isActive,
    mustChangePassword: profile.mustChangePassword,
  };
}

/** Resolves any active signed-in user across superadmin, admin, and customer (fail closed). */
export async function resolveAuthenticatedActor(): Promise<AuthenticatedActor | null> {
  if (isSupabaseConfigured()) {
    if (!isSupabaseAdminConfigured()) return null;
    const { createServerSupabaseClient, rethrowNextError } = await import('./supabase/server.ts');
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user || isUserBanned(data.user)) return null;

      const supabaseAdmin = createAdminClient();
      const { data: profile, error: profErr } = await supabaseAdmin
        .from('profiles')
        .select('id, email, full_name, role, is_active, must_change_password')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profErr || !profile || !profile.is_active) return null;

      const role = USER_ROLES.includes(profile.role as UserRole)
        ? (profile.role as UserRole)
        : 'customer';
      return {
        id: String(profile.id),
        email: String(profile.email || data.user.email || ''),
        fullName: profile.full_name ? String(profile.full_name) : null,
        role,
        isActive: Boolean(profile.is_active),
        mustChangePassword: Boolean(profile.must_change_password ?? false),
      };
    } catch (err) {
      rethrowNextError(err);
      return null;
    }
  }

  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    if (cookieStore.get('fgr_admin_session')?.value !== 'authenticated') return null;

    const emailCookie = normalizeUserEmail(cookieStore.get('fgr_admin_email')?.value || '');
    const rawRole = cookieStore.get('fgr_auth_role')?.value || cookieStore.get('fgr_admin_role')?.value;
    const targetRole: UserRole =
      rawRole === 'customer' || rawRole === 'admin' || rawRole === 'superadmin' ? rawRole : 'superadmin';

    if (emailCookie) {
      const matched = memoryUsersStore.find((u) => u.email === emailCookie);
      if (matched) return matched.isActive ? toAuthenticatedActor(matched) : null;
    }

    const fallback = memoryUsersStore.find((u) => u.isActive && u.role === targetRole);
    return fallback ? toAuthenticatedActor(fallback) : null;
  } catch {
    return null;
  }
}

/** Resolves the authenticated, active backoffice caller on the server (fail closed). */
export async function resolveBackofficeActor(): Promise<BackofficeActor | null> {
  const actor = await resolveAuthenticatedActor();
  if (!actor || !isBackofficeRole(actor.role)) return null;
  return { id: actor.id, email: actor.email, role: actor.role as 'superadmin' | 'admin' };
}

export async function fetchAllProfiles(): Promise<UserProfile[]> {
  if (isLiveUserBackend()) {
    const supabaseAdmin = createAdminClient();
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, role, is_active, must_change_password, created_at, updated_at')
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []).map((row) => mapSupabaseProfileRow(row as Record<string, unknown>));
  }

  return [...memoryUsersStore]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((u) => ({ ...u }));
}
