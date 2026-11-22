'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export interface AdminNavButtonProps {
  isHeroActive?: boolean;
  isMobileDrawer?: boolean;
}

export function AdminNavButton({
  isHeroActive = false,
  isMobileDrawer = false,
}: AdminNavButtonProps) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function checkAuth() {
      const isSupabaseConfigured = Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      );

      if (isSupabaseConfigured) {
        try {
          const { createClient } = await import('../../lib/supabase/client.ts');
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (isMounted) {
            setIsAdmin(Boolean(session?.user));
          }

          const {
            data: { subscription },
          } = supabase.auth.onAuthStateChange((_event, session) => {
            if (isMounted) {
              setIsAdmin(Boolean(session?.user));
            }
          });

          return () => subscription.unsubscribe();
        } catch {
          if (isMounted) setIsAdmin(false);
        }
      } else {
        const hasDevCookie = document.cookie.includes('frg_admin_session=authenticated');
        if (isMounted) setIsAdmin(hasDevCookie);
      }
    }

    const unsubPromise = checkAuth();

    return () => {
      isMounted = false;
      unsubPromise.then((unsub) => {
        if (typeof unsub === 'function') unsub();
      });
    };
  }, []);

  if (!isAdmin) {
    return null;
  }

  if (isMobileDrawer) {
    return (
      <Link
        href="/admin"
        className="font-mono text-xs uppercase tracking-wider py-2 flex items-center justify-between text-amber-500 hover:text-amber-400 border-t border-[var(--line)] pt-3 transition-colors"
      >
        <span>FRG Backoffice</span>
        <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-400">
          Admin ↗
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/admin"
      className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-all active:scale-95 ${
        isHeroActive
          ? 'border border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20'
          : 'border border-amber-500/30 bg-amber-500/10 text-amber-400 hover:border-amber-400 hover:bg-amber-500/20'
      }`}
      title="Akses FRG Backoffice"
    >
      <span>Admin</span>
      <span aria-hidden="true">↗</span>
    </Link>
  );
}
