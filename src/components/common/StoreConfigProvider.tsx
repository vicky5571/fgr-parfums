'use client';

import React, { createContext, useContext } from 'react';
import type { StoreCheckoutSettings } from '../../types/index.ts';
import { DEFAULT_STORE_CONFIG } from '../../lib/mock-data.ts';

const StoreConfigContext = createContext<StoreCheckoutSettings>(DEFAULT_STORE_CONFIG);

export function StoreConfigProvider({
  initialConfig,
  children,
}: {
  initialConfig: StoreCheckoutSettings;
  children: React.ReactNode;
}) {
  return (
    <StoreConfigContext.Provider value={initialConfig}>
      {children}
    </StoreConfigContext.Provider>
  );
}

export function useStoreConfig(): StoreCheckoutSettings {
  return useContext(StoreConfigContext);
}
