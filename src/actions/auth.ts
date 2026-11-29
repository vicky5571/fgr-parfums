'use server';

import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  USER_ROLES,
  type ChangePasswordInput,
  type ChangePasswordResult,
  type CompletePasswordResetInput,
  type CompletePasswordResetResult,
  type LoginActionResult,
  type PasswordResetRequestResult,
  type UserRole,
} from '../types/index.ts';
import { resolvePostLoginRedirect, resolveSiteOrigin } from '../lib/auth-state.ts';
import { performCompletePasswordReset, performRequestPasswordReset } from '../lib/auth-recovery-service.ts';
import { isSupabaseAdminConfigured } from '../lib/supabase/admin.ts';
import { isSupabaseConfigured } from '../lib/supabase/env.ts';
import { getUserRole, isUserBanned } from '../lib/supabase/roles.ts';
import { normalizeUserEmail } from '../lib/user-management-utils.ts';
import {
  findMemoryUserByEmail,
  resolveAuthenticatedActor,
  verifyMemoryUserPassword,
} from '../lib/users-data.ts';
import { performChangeOwnPassword } from '../lib/users-service.ts';

function clearAuthCookies(cookieStore: Awaited<ReturnType<typeof cookies>>): void {
  cookieStore.delete('frg_admin_session');
  cookieStore.delete('frg_auth_role');
  cookieStore.delete('frg_admin_role');
  cookieStore.delete('frg_admin_email');
  cookieStore.delete('frg_ui_role');
  cookieStore.delete('frg_recovery_flow');
}

/** Authenticates any active user (superadmin, admin, or customer) via email and password. */
export async function loginAction(formData: FormData): Promise<LoginActionResult> {
  const email = (formData.get('email') as string)?.trim() || '';
  const password = (formData.get('password') as string) || '';
  const rawNext = (formData.get('next') as string | null) ?? null;

  if (!email || !password) {
    return { success: false, error: 'Email and password are required.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('../lib/supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });

      if (error || !data.user) return { success: false, error: 'Invalid email or password.' };
      if (isUserBanned(data.user)) {
        await supabase.auth.signOut();
        return { success: false, error: 'This account has been deactivated. Contact a superadmin.' };
      }

      let role: UserRole = getUserRole(data.user) ?? 'customer';
      if (isSupabaseAdminConfigured()) {
        const { createAdminClient } = await import('../lib/supabase/admin.ts');
        const { data: profile } = await createAdminClient()
          .from('profiles')
          .select('role, is_active')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile && profile.is_active === false) {
          await supabase.auth.signOut();
          return { success: false, error: 'This account has been deactivated. Contact a superadmin.' };
        }
        if (profile && USER_ROLES.includes(profile.role as UserRole)) {
          role = profile.role as UserRole;
        }
      }
      return { success: true, redirectTo: resolvePostLoginRedirect(role, rawNext) };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Unable to reach authentication server.' };
    }
  }

  if (password.length < 8) return { success: false, error: 'Password must be at least 8 characters.' };

  const normalizedEmail = normalizeUserEmail(email);
  const matchedProfile = findMemoryUserByEmail(normalizedEmail);
  if (matchedProfile) {
    if (!matchedProfile.isActive) return { success: false, error: 'This account has been deactivated. Contact a superadmin.' };
    if (!verifyMemoryUserPassword(normalizedEmail, password)) return { success: false, error: 'Invalid email or password.' };
  }

  const offlineRole: UserRole = matchedProfile ? matchedProfile.role : 'superadmin';
  const baseOpts = { path: '/', sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' };
  const cookieStore = await cookies();
  cookieStore.set('frg_admin_session', 'authenticated', { ...baseOpts, httpOnly: true });
  cookieStore.set('frg_auth_role', offlineRole, { ...baseOpts, httpOnly: true });
  cookieStore.set('frg_admin_role', offlineRole, { ...baseOpts, httpOnly: true });
  cookieStore.set('frg_admin_email', normalizedEmail, { ...baseOpts, httpOnly: true });
  cookieStore.set('frg_ui_role', offlineRole, { ...baseOpts, httpOnly: false });

  return { success: true, redirectTo: resolvePostLoginRedirect(offlineRole, rawNext) };
}

/** Signs out cleanly, clears auth and UI role cookies, and redirects by origin. */
export async function logoutAction(source: 'admin' | 'account' = 'admin'): Promise<void> {
  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('../lib/supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore signOut errors on redirect
    }
  }

  clearAuthCookies(await cookies());
  redirect(source === 'account' ? '/' : '/login');
}

/** Allows any authenticated active user to rotate their own password. */
export async function changeOwnPasswordAction(input: ChangePasswordInput): Promise<ChangePasswordResult> {
  const actor = await resolveAuthenticatedActor();
  const res = await performChangeOwnPassword(actor, input);
  if (res.success) {
    revalidatePath('/account');
    revalidatePath('/admin');
    revalidatePath('/admin/users');
  }
  return res;
}

/** Sends a password recovery link without leaking account existence. */
export async function requestPasswordResetAction(formData: FormData): Promise<PasswordResetRequestResult> {
  const email = (formData.get('email') as string)?.trim() || '';
  const hdrs = await headers();
  const origin = resolveSiteOrigin({
    envSiteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    forwardedHost: hdrs.get('x-forwarded-host'),
    host: hdrs.get('host'),
    forwardedProto: hdrs.get('x-forwarded-proto'),
  });
  return performRequestPasswordReset(email, origin);
}

/** Completes email recovery reset, revokes temporary session cookies, and returns email for /login pre-fill. */
export async function completePasswordResetAction(
  input: CompletePasswordResetInput
): Promise<CompletePasswordResetResult> {
  const cookieStore = await cookies();
  const hasRecoveryCookie = cookieStore.get('frg_recovery_flow')?.value === '1';
  const actor = await resolveAuthenticatedActor();

  if (isSupabaseConfigured() && (!hasRecoveryCookie || !actor)) {
    return { success: false, error: 'Recovery session expired or invalid.' };
  }
  if (!isSupabaseConfigured() && !input.offlineToken && (!hasRecoveryCookie || !actor)) {
    return { success: false, error: 'Recovery session expired or invalid.' };
  }

  const res = await performCompletePasswordReset(actor, input);
  if (!res.success) return res;

  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('../lib/supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Global session sign-out already ran in service layer
    }
  }

  clearAuthCookies(cookieStore);
  revalidatePath('/admin/users');
  revalidatePath('/account');
  revalidatePath('/admin');
  return res;
}
