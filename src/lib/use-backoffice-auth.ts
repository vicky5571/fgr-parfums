'use client';

import { useSyncExternalStore } from 'react';
import type { UserRole } from '../types/index.ts';
import { parseRoleFromCookieString } from './auth-state.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { getUserRole, isBackofficeRole, isUserBanned, type SupabaseAuthUserLike } from './supabase/roles.ts';

export interface BrowserAuthSnapshot {
  role: UserRole | null;
  email: string | null;
  isBackoffice: boolean;
  isCustomer: boolean;
}

const SERVER_SNAPSHOT: BrowserAuthSnapshot = {
  role: null,
  email: null,
  isBackoffice: false,
  isCustomer: false,
};

let currentSnapshot: BrowserAuthSnapshot = SERVER_SNAPSHOT;
let listeners: Array<() => void> = [];
let initialized = false;
let supabaseSubscribed = false;

function notify() {
  listeners.forEach((listener) => listener());
}

function setAuthSnapshot(role: UserRole | null, email: string | null = null) {
  const isBackoffice = isBackofficeRole(role);
  const isCustomer = role === 'customer';
  if (
    currentSnapshot.role === role &&
    currentSnapshot.email === email &&
    currentSnapshot.isBackoffice === isBackoffice &&
    currentSnapshot.isCustomer === isCustomer
  ) {
    return;
  }
  currentSnapshot = role ? { role, email, isBackoffice, isCustomer } : SERVER_SNAPSHOT;
  notify();
}

function resolveSnapshotFromSupabaseUser(
  user?: (SupabaseAuthUserLike & { email?: string | null }) | null
): void {
  if (!user || isUserBanned(user)) {
    setAuthSnapshot(null, null);
    return;
  }
  setAuthSnapshot(getUserRole(user) ?? 'customer', user.email ?? null);
}

export function clearBrowserAuthState(): void {
  setAuthSnapshot(null, null);
}

export function refreshBrowserAuthState(): void {
  if (typeof window === 'undefined') return;

  if (isSupabaseConfigured()) {
    import('./supabase/client.ts')
      .then(async ({ createClient }) => {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        resolveSnapshotFromSupabaseUser(session?.user);

        if (!supabaseSubscribed) {
          supabaseSubscribed = true;
          supabase.auth.onAuthStateChange((_event, nextSession) => {
            resolveSnapshotFromSupabaseUser(nextSession?.user);
          });
        }
      })
      .catch(() => setAuthSnapshot(null, null));
    return;
  }

  setAuthSnapshot(parseRoleFromCookieString(document.cookie), null);
}

function ensureInitialized() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  window.addEventListener('fgr-auth-changed', refreshBrowserAuthState);
  refreshBrowserAuthState();
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  ensureInitialized();
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

const getSnapshot = (): BrowserAuthSnapshot => currentSnapshot;
const getServerSnapshot = (): BrowserAuthSnapshot => SERVER_SNAPSHOT;

/** Client-only shared browser session detector keeping storefront routes statically prerenderable. */
export function useBrowserAuthState(): BrowserAuthSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Client-only shared backoffice session detector keeping public storefront routes statically prerenderable. */
export function useIsBackofficeUser(): boolean {
  return useBrowserAuthState().isBackoffice;
}
