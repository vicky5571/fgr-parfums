import React from 'react';
import { AccountPortalSkeleton } from '../../../components/skeletons/AccountPortalSkeleton.tsx';

export default function AccountLoading() {
  return (
    <main className="page-container flex-1 py-10 sm:py-14">
      <AccountPortalSkeleton />
    </main>
  );
}
