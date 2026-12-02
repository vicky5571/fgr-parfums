import React from 'react';
import { getCachedStoreCheckoutSettings } from '../../lib/storefront-cache.ts';
import { Header } from '../../components/common/Header.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { StoreConfigProvider } from '../../components/common/StoreConfigProvider.tsx';
import { StorefrontSurface } from '../../components/common/StorefrontSurface.tsx';

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { config } = await getCachedStoreCheckoutSettings();

  return (
    <StoreConfigProvider initialConfig={config}>
      <StorefrontSurface>
        <Header />
        <div className="flex-1 flex flex-col">{children}</div>
        <SiteFooter />
      </StorefrontSurface>
    </StoreConfigProvider>
  );
}
