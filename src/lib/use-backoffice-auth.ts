'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { parseRoleFromCookieString } from './auth-state.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { isAdminAuthUser, isBackofficeRole } from './supabase/roles.ts';

/** Client-only backoffice session detector keeping public storefront routes statically prerenderable. */
export function useIsBackofficeUser(): boolean {
  const pathname = usePathname();
  const [isBackoffice, setIsBackoffice] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let unsubAuth: (() => void) | undefined;

    async function checkAuth() {
      if (isSupabaseConfigured()) {
        try {
          const { createClient } = await import('./supabase/client.ts');
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (isMounted) {
            setIsBackoffice(isAdminAuthUser(session?.user));
          }

          if (!unsubAuth) {
            const {
              data: { subscription },
            } = supabase.auth.onAuthStateChange((_event, nextSession) => {
              if (isMounted) {
                setIsBackoffice(isAdminAuthUser(nextSession?.user));
              }
            });
            unsubAuth = () => subscription.unsubscribe();
          }
        } catch {
          if (isMounted) setIsBackoffice(false);
        }
      } else if (isMounted) {
        setIsBackoffice(isBackofficeRole(parseRoleFromCookieString(document.cookie)));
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

  return isBackoffice;
}
