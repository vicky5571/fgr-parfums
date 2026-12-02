import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';
import { USER_ROLES, type UserRole } from '../../../types/index.ts';
import {
  resolveAuthCallbackRouting,
  resolvePostLoginRedirect,
  sanitizeRedirectPath,
} from '../../../lib/auth-state.ts';
import { createAdminClient, isSupabaseAdminConfigured } from '../../../lib/supabase/admin.ts';
import { getSupabasePublishableKey, getSupabaseUrl, isSupabaseConfigured } from '../../../lib/supabase/env.ts';
import { getUserRole, isUserBanned } from '../../../lib/supabase/roles.ts';
import { confirmOfflineCustomer, peekMemoryRecoveryTokenEmail } from '../../../lib/users-data.ts';

const RECOVERY_COOKIE_OPTS: CookieOptions = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 900,
};

const SUPPORTED_OTP_TYPES = new Set<string>(['recovery', 'signup', 'email', 'magiclink']);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const safeNextParam = sanitizeRedirectPath(searchParams.get('next'));
  const { isRecovery, defaultTarget, errorPath } = resolveAuthCallbackRouting({
    type,
    safeNextParam,
  });

  if (!isSupabaseConfigured()) {
    const offlineConfirm = searchParams.get('offline_confirm');
    if (offlineConfirm) {
      const confirmedEmail = confirmOfflineCustomer(offlineConfirm);
      if (!confirmedEmail) {
        const errRes = NextResponse.redirect(new URL('/login?verify=error', request.url));
        errRes.cookies.delete('fgr_recovery_flow');
        return errRes;
      }
      const target = resolvePostLoginRedirect('customer', safeNextParam);
      const okRes = NextResponse.redirect(new URL(target, request.url));
      const baseOpts: CookieOptions = { path: '/', sameSite: 'lax', secure: process.env.NODE_ENV === 'production' };
      okRes.cookies.set('fgr_admin_session', 'authenticated', { ...baseOpts, httpOnly: true });
      okRes.cookies.set('fgr_auth_role', 'customer', { ...baseOpts, httpOnly: true });
      okRes.cookies.set('fgr_admin_role', 'customer', { ...baseOpts, httpOnly: true });
      okRes.cookies.set('fgr_admin_email', confirmedEmail, { ...baseOpts, httpOnly: true });
      okRes.cookies.set('fgr_ui_role', 'customer', { ...baseOpts, httpOnly: false });
      okRes.cookies.delete('fgr_recovery_flow');
      return okRes;
    }

    const offlineToken = searchParams.get('token');
    if (!peekMemoryRecoveryTokenEmail(offlineToken)) {
      const errRes = NextResponse.redirect(new URL('/login?reset=error', request.url));
      errRes.cookies.delete('fgr_recovery_flow');
      return errRes;
    }
    const targetUrl = new URL('/reset-password', request.url);
    targetUrl.searchParams.set('token', offlineToken!);
    const okRes = NextResponse.redirect(targetUrl);
    okRes.cookies.set('fgr_recovery_flow', '1', RECOVERY_COOKIE_OPTS);
    return okRes;
  }

  const pendingCookies: Array<{ name: string; value: string; options: CookieOptions }> = [];
  const supabase = createServerClient(getSupabaseUrl(), getSupabasePublishableKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach((c) => pendingCookies.push(c));
      },
    },
  });

  const buildRedirect = (url: string, recoveryActive: boolean) => {
    const res = NextResponse.redirect(new URL(url, request.url));
    pendingCookies.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
    if (recoveryActive) res.cookies.set('fgr_recovery_flow', '1', RECOVERY_COOKIE_OPTS);
    else res.cookies.delete('fgr_recovery_flow');
    return res;
  };

  let verifiedUser = null;
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) verifiedUser = data.user;
  } else if (tokenHash && type && SUPPORTED_OTP_TYPES.has(type)) {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error && data.user) verifiedUser = data.user;
  }

  if (!verifiedUser || isUserBanned(verifiedUser)) {
    await supabase.auth.signOut().catch(() => {});
    return buildRedirect(errorPath, false);
  }

  let resolvedRole: UserRole = getUserRole(verifiedUser) ?? 'customer';
  if (isSupabaseAdminConfigured()) {
    const admin = createAdminClient();
    const { data: profile } = await admin
      .from('profiles')
      .select('role, is_active')
      .eq('id', verifiedUser.id)
      .maybeSingle();

    if (profile && profile.is_active === false) {
      await supabase.auth.signOut().catch(() => {});
      return buildRedirect(errorPath, false);
    }
    if (profile && USER_ROLES.includes(profile.role as UserRole)) {
      resolvedRole = profile.role as UserRole;
    } else if (!profile) {
      const metaFullName =
        typeof verifiedUser.user_metadata?.full_name === 'string'
          ? verifiedUser.user_metadata.full_name.trim() || null
          : null;
      try {
        await admin
          .from('profiles')
          .upsert(
            {
              id: verifiedUser.id,
              email: verifiedUser.email || '',
              full_name: metaFullName,
              role: resolvedRole,
              is_active: true,
            },
            { onConflict: 'id', ignoreDuplicates: true }
          );
      } catch {
        // Ignore non-fatal sync fallback errors cleanly
      }
    }
  }

  if (isRecovery) {
    return buildRedirect(safeNextParam ?? defaultTarget, true);
  }

  return buildRedirect(resolvePostLoginRedirect(resolvedRole, safeNextParam), false);
}
