'use client';

import { useEffect } from 'react';
import type { CustomerShippingDefaults } from '../../types/index.ts';
import { getSignedInRecipientDefaultsAction } from '../../actions/account.ts';
import { hydrateEmptyRecipientFields } from '../../lib/recipient-store.ts';
import { useBrowserAuthState } from '../../lib/use-backoffice-auth.ts';

let cachedDefaults: CustomerShippingDefaults | null = null;
let cachedFetched = false;
let inflightFetch: Promise<CustomerShippingDefaults | null> | null = null;
let listenersBound = false;

function resetPrefillCache() {
  cachedDefaults = null;
  cachedFetched = false;
  inflightFetch = null;
}

function bindGlobalEventsOnce() {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;
  window.addEventListener('fgr-auth-changed', resetPrefillCache);
  window.addEventListener('fgr-profile-updated', (e: Event) => {
    const detail = (e as CustomEvent<CustomerShippingDefaults | undefined>).detail;
    if (detail) {
      cachedDefaults = detail;
      cachedFetched = true;
      hydrateEmptyRecipientFields(detail);
    } else {
      resetPrefillCache();
    }
  });
}

async function fetchDefaultsOnce(): Promise<CustomerShippingDefaults | null> {
  if (cachedFetched) return cachedDefaults;
  if (!inflightFetch) {
    inflightFetch = getSignedInRecipientDefaultsAction()
      .then((res) => {
        cachedDefaults = res;
        cachedFetched = true;
        return res;
      })
      .catch(() => null)
      .finally(() => {
        inflightFetch = null;
      });
  }
  return inflightFetch;
}

/**
 * Client-only hook that prefills blank recipient shipping fields for signed-in users
 * while executing zero requests for anonymous guests (preserving static storefront caching).
 */
export function useAccountRecipientPrefill(): void {
  const { role } = useBrowserAuthState();

  useEffect(() => {
    bindGlobalEventsOnce();
    if (!role) return;

    let cancelled = false;
    fetchDefaultsOnce().then((defaults) => {
      if (!cancelled && defaults) {
        hydrateEmptyRecipientFields(defaults);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [role]);
}
