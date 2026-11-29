import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';
import { sanitizeRedirectPath } from '../../../lib/auth-state.ts';
import { createAdminClient, isSupabaseAdminConfigured } from '../../../lib/supabase/admin.ts';
import { getSupabasePublishableKey, getSupabaseUrl, isSupabaseConfigured } from '../../../lib/supabase/env.ts';
import { isUserBanned } from '../../../lib/supabase/roles.ts';
import { peekMemoryRecoveryTokenEmail } from '../../../lib/users-data.ts';

const RECOVERY_COOKIE_OPTS: CookieOptions = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 900,
};

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const safeNext = sanitizeRedirectPath(searchParams.get('next')) ?? '/reset-password';

  if (!isSupabaseConfigured()) {
    const offlineToken = searchParams.get('token');
    if (!peekMemoryRecoveryTokenEmail(offlineToken)) {
      const errRes = NextResponse.redirect(new URL('/login?reset=error', request.url));
      errRes.cookies.delete('frg_recovery_flow');
      return errRes;
    }
    const targetUrl = new URL('/reset-password', request.url);
    targetUrl.searchParams.set('token', offlineToken!);
    const okRes = NextResponse.redirect(targetUrl);
    okRes.cookies.set('frg_recovery_flow', '1', RECOVERY_COOKIE_OPTS);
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
    if (recoveryActive) res.cookies.set('frg_recovery_flow', '1', RECOVERY_COOKIE_OPTS);
    else res.cookies.delete('frg_recovery_flow');
    return res;
  };

  let verifiedUser = null;
  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) verifiedUser = data.user;
  } else if (tokenHash && type === 'recovery') {
    const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error && data.user) verifiedUser = data.user;
  }

  if (!verifiedUser || isUserBanned(verifiedUser)) {
    await supabase.auth.signOut().catch(() => {});
    return buildRedirect('/login?reset=error', false);
  }

  if (isSupabaseAdminConfigured()) {
    const { data: profile } = await createAdminClient()
      .from('profiles')
      .select('is_active')
      .eq('id', verifiedUser.id)
      .maybeSingle();

    if (profile && profile.is_active === false) {
      await supabase.auth.signOut().catch(() => {});
      return buildRedirect('/login?reset=error', false);
    }
  }

  return buildRedirect(safeNext, true);
}
