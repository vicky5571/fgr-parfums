'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { parseRoleFromCookieString } from '../../lib/auth-state.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { isSupabaseConfigured } from '../../lib/supabase/env.ts';
import { isAdminAuthUser, isBackofficeRole } from '../../lib/supabase/roles.ts';

export interface AdminNavButtonProps {
  isMobileDrawer?: boolean;
  onNavigate?: () => void;
}

export function AdminNavButton({
  isMobileDrawer = false,
  onNavigate,
}: AdminNavButtonProps) {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    let isMounted = true;
    let unsubAuth: (() => void) | undefined;

    async function checkAuth() {
      if (isSupabaseConfigured()) {
        try {
          const { createClient } = await import('../../lib/supabase/client.ts');
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (isMounted) {
            setIsAdmin(isAdminAuthUser(session?.user));
          }

          if (!unsubAuth) {
            const {
              data: { subscription },
            } = supabase.auth.onAuthStateChange((_event, nextSession) => {
              if (isMounted) {
                setIsAdmin(isAdminAuthUser(nextSession?.user));
              }
            });
            unsubAuth = () => subscription.unsubscribe();
          }
        } catch {
          if (isMounted) setIsAdmin(false);
        }
      } else if (isMounted) {
        setIsAdmin(isBackofficeRole(parseRoleFromCookieString(document.cookie)));
      }
    }

    checkAuth();
    const onAuthChanged = () => {
      checkAuth();
    };
    window.addEventListener('fgr-auth-changed', onAuthChanged);

    return () => {
      isMounted = false;
      window.removeEventListener('fgr-auth-changed', onAuthChanged);
      unsubAuth?.();
    };
  }, [pathname]);

  if (!isAdmin) {
    return null;
  }

  if (isMobileDrawer) {
    return (
      <Link
        href="/admin"
        onClick={onNavigate}
        className="font-mono text-xs uppercase tracking-wider py-2 flex items-center justify-between text-amber-500 hover:text-amber-400 border-t border-[var(--line)] pt-3 transition-colors"
      >
        <span>{t.common.adminBackoffice}</span>
        <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-400">
          {t.common.adminBadge} &#8599;
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/admin"
      className="relative hidden md:inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-400 transition-all hover:border-amber-400 hover:bg-amber-500/20 active:scale-95"
      title={t.common.adminAccessTitle}
    >
      <span>{t.common.adminBadge}</span>
      <span aria-hidden="true">&#8599;</span>
    </Link>
  );
}
