'use client';

import { useSyncExternalStore } from 'react';
import { parseRoleFromCookieString } from './auth-state.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { isAdminAuthUser, isBackofficeRole } from './supabase/roles.ts';

let memoryIsBackoffice = false;
let listeners: Array<() => void> = [];
let initialized = false;
let supabaseSubscribed = false;

function notify() {
  listeners.forEach((listener) => listener());
}

function setBackofficeState(next: boolean) {
  if (memoryIsBackoffice === next) return;
  memoryIsBackoffice = next;
  notify();
}

function checkAuthState() {
  if (typeof window === 'undefined') return;

  if (isSupabaseConfigured()) {
    import('./supabase/client.ts')
      .then(async ({ createClient }) => {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        setBackofficeState(isAdminAuthUser(session?.user));

        if (!supabaseSubscribed) {
          supabaseSubscribed = true;
          supabase.auth.onAuthStateChange((_event, nextSession) => {
            setBackofficeState(isAdminAuthUser(nextSession?.user));
          });
        }
      })
      .catch(() => setBackofficeState(false));
    return;
  }

  setBackofficeState(isBackofficeRole(parseRoleFromCookieString(document.cookie)));
}

function ensureInitialized() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  window.addEventListener('fgr-auth-changed', checkAuthState);
  checkAuthState();
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  ensureInitialized();
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function getSnapshot(): boolean {
  return memoryIsBackoffice;
}

function getServerSnapshot(): boolean {
  return false;
}

/** Client-only shared backoffice session detector keeping public storefront routes statically prerenderable. */
export function useIsBackofficeUser(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
