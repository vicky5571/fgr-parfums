'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '../lib/supabase/env.ts';
import { isSupabaseAdminConfigured } from '../lib/supabase/admin.ts';
import { isAdminAuthUser, isBackofficeRole } from '../lib/supabase/roles.ts';
import { normalizeUserEmail } from '../lib/user-management-utils.ts';
import { findMemoryUserByEmail } from '../lib/users-data.ts';

/**
 * Authenticates a backoffice administrator (superadmin or admin) via email & password.
 */
export async function loginAdminAction(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const email = (formData.get('email') as string)?.trim() || '';
  const password = (formData.get('password') as string) || '';

  if (!email || !password) {
    return { success: false, error: 'Email and password are required.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('../lib/supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        return { success: false, error: 'Invalid email or password.' };
      }

      if (!isAdminAuthUser(data.user)) {
        await supabase.auth.signOut();
        return {
          success: false,
          error: 'This account does not carry backoffice privileges (admin / superadmin).',
        };
      }

      if (isSupabaseAdminConfigured()) {
        const { createAdminClient } = await import('../lib/supabase/admin.ts');
        const supabaseAdmin = createAdminClient();
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('is_active')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile && profile.is_active === false) {
          await supabase.auth.signOut();
          return {
            success: false,
            error: 'This account has been deactivated. Contact a superadmin.',
          };
        }
      }

      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach authentication server.';
      return { success: false, error: msg };
    }
  }

  // Offline dev/mock authentication fallback when Supabase env vars are absent
  if (password.length < 8) {
    return { success: false, error: 'Password must be at least 8 characters.' };
  }

  const normalizedEmail = normalizeUserEmail(email);
  const matchedProfile = findMemoryUserByEmail(normalizedEmail);
  if (matchedProfile) {
    if (!isBackofficeRole(matchedProfile.role)) {
      return {
        success: false,
        error: 'This account does not carry backoffice privileges (admin / superadmin).',
      };
    }
    if (!matchedProfile.isActive) {
      return {
        success: false,
        error: 'This account has been deactivated. Contact a superadmin.',
      };
    }
  }

  const offlineRole = matchedProfile?.role === 'admin' ? 'admin' : 'superadmin';
  const cookieOpts = {
    path: '/',
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  };

  const cookieStore = await cookies();
  cookieStore.set('frg_admin_session', 'authenticated', cookieOpts);
  cookieStore.set('frg_admin_role', offlineRole, cookieOpts);
  cookieStore.set('frg_admin_email', normalizedEmail, cookieOpts);
  return { success: true };
}

/**
 * Signs out cleanly and clears all backoffice session cookies.
 */
export async function logoutAdminAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('../lib/supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore signOut errors on redirect
    }
  }

  const cookieStore = await cookies();
  cookieStore.delete('frg_admin_session');
  cookieStore.delete('frg_admin_role');
  cookieStore.delete('frg_admin_email');

  redirect('/admin/login');
}
