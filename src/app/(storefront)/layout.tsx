import React from 'react';
import { Header } from '../../components/common/Header.tsx';
import { SiteFooter } from '../../components/common/SiteFooter.tsx';
import { StorefrontSurface } from '../../components/common/StorefrontSurface.tsx';

export default function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <StorefrontSurface>
      <Header />
      <div className="flex-1 flex flex-col">{children}</div>
      <SiteFooter />
    </StorefrontSurface>
  );
}
