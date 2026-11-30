import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { resolveRootRecoveryRedirectPath } from './lib/auth-state.ts';
import { getSupabasePublishableKey, getSupabaseUrl, isSupabaseConfigured } from './lib/supabase/env.ts';
import { getUserRole, isAdminAuthUser } from './lib/supabase/roles.ts';

function buildLoginRedirect(request: NextRequest): URL {
  const target = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('next', target);
  return loginUrl;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/') {
    const recoveryRedirect = resolveRootRecoveryRedirectPath(pathname, request.nextUrl.searchParams);
    return recoveryRedirect ? NextResponse.redirect(new URL(recoveryRedirect, request.url)) : NextResponse.next();
  }

  if (!pathname.startsWith('/admin') && !pathname.startsWith('/account')) {
    return NextResponse.next();
  }

  // Allow legacy /admin/login to reach page-level redirect -> /login
  if (pathname === '/admin/login') {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  if (isSupabaseConfigured()) {
    const supabase = createServerClient(getSupabaseUrl(), getSupabasePublishableKey(), {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.redirect(buildLoginRedirect(request));
    }

    if (pathname.startsWith('/admin') && !isAdminAuthUser(user)) {
      const dest = getUserRole(user) === 'customer' ? '/account' : '/login';
      return NextResponse.redirect(new URL(dest, request.url));
    }

    return response;
  }

  const devSession = request.cookies.get('frg_admin_session')?.value;
  if (devSession !== 'authenticated') {
    return NextResponse.redirect(buildLoginRedirect(request));
  }

  const roleCookie =
    request.cookies.get('frg_auth_role')?.value || request.cookies.get('frg_admin_role')?.value;
  if (pathname.startsWith('/admin') && roleCookie === 'customer') {
    return NextResponse.redirect(new URL('/account', request.url));
  }

  return response;
}

export const config = {
  matcher: ['/', '/admin/:path*', '/account/:path*'],
};
