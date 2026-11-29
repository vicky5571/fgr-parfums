import type { UserProfile, UserRole } from '../types/index.ts';
import { createAdminClient, isSupabaseAdminConfigured } from './supabase/admin.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { isAdminAuthUser, isBackofficeRole } from './supabase/roles.ts';
import { normalizeUserEmail } from './user-management-utils.ts';

export interface BackofficeActor {
  id: string;
  email: string;
  role: 'superadmin' | 'admin';
}

const INITIAL_MEMORY_USERS: UserProfile[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'superadmin@frgparfume.com',
    fullName: 'Founder & Chief Perfumer',
    role: 'superadmin',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-01-15T08:00:00.000Z',
    updatedAt: '2026-01-15T08:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    email: 'admin@frgparfume.com',
    fullName: 'Store Operations Admin',
    role: 'admin',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-02-01T09:00:00.000Z',
    updatedAt: '2026-02-01T09:00:00.000Z',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    email: 'customer@frgparfume.com',
    fullName: 'Atelier Collector',
    role: 'customer',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-03-01T10:00:00.000Z',
    updatedAt: '2026-03-01T10:00:00.000Z',
  },
];

export const memoryUsersStore: UserProfile[] = INITIAL_MEMORY_USERS.map((u) => ({ ...u }));

export function resetMemoryUsers(): void {
  memoryUsersStore.splice(
    0,
    memoryUsersStore.length,
    ...INITIAL_MEMORY_USERS.map((u) => ({ ...u }))
  );
}

export function findMemoryUserByEmail(email: string): UserProfile | undefined {
  const normalized = normalizeUserEmail(email);
  return memoryUsersStore.find((u) => u.email === normalized);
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

/**
 * Resolves the authenticated, active backoffice caller on the server (fail closed).
 */
export async function resolveBackofficeActor(): Promise<BackofficeActor | null> {
  if (isSupabaseConfigured()) {
    if (!isSupabaseAdminConfigured()) return null;
    const { createServerSupabaseClient, rethrowNextError } = await import('./supabase/server.ts');
    try {
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user || !isAdminAuthUser(data.user)) return null;

      const supabaseAdmin = createAdminClient();
      const { data: profile, error: profErr } = await supabaseAdmin
        .from('profiles')
        .select('id, email, role, is_active')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profErr || !profile || !profile.is_active || !isBackofficeRole(profile.role)) {
        return null;
      }

      return {
        id: String(profile.id),
        email: String(profile.email || data.user.email || ''),
        role: profile.role as 'superadmin' | 'admin',
      };
    } catch (err) {
      rethrowNextError(err);
      return null;
    }
  }

  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    if (cookieStore.get('frg_admin_session')?.value !== 'authenticated') {
      return null;
    }

    const emailCookie = normalizeUserEmail(cookieStore.get('frg_admin_email')?.value || '');
    const roleCookie = cookieStore.get('frg_admin_role')?.value === 'admin' ? 'admin' : 'superadmin';

    const byEmail = emailCookie
      ? memoryUsersStore.find(
          (u) => u.email === emailCookie && u.isActive && isBackofficeRole(u.role)
        )
      : undefined;
    if (byEmail) {
      return {
        id: byEmail.id,
        email: byEmail.email,
        role: byEmail.role as 'superadmin' | 'admin',
      };
    }

    const fallback = memoryUsersStore.find((u) => u.isActive && u.role === roleCookie);
    if (!fallback) return null;

    return {
      id: fallback.id,
      email: fallback.email,
      role: fallback.role as 'superadmin' | 'admin',
    };
  } catch {
    return null;
  }
}

export async function fetchAllProfiles(): Promise<UserProfile[]> {
  if (isLiveUserBackend()) {
    const supabaseAdmin = createAdminClient();
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, role, is_active, must_change_password, created_at, updated_at')
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }
    return (data || []).map((row) => mapSupabaseProfileRow(row as Record<string, unknown>));
  }

  return [...memoryUsersStore]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((u) => ({ ...u }));
}
