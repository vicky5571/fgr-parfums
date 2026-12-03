import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getAllUsersDirectoryAction } from '../../../actions/users.ts';
import { AdminHeaderTabs } from '../../../components/admin/AdminHeaderTabs.tsx';
import { AdminPageHeader } from '../../../components/admin/AdminPageHeader.tsx';
import { UserManagementClient } from '../../../components/admin/users/UserManagementClient.tsx';
import { AdminTableSkeleton } from '../../../components/skeletons/AdminSkeletons.tsx';

export const metadata: Metadata = {
  title: 'Users & Access Roles — FGR Backoffice',
  description: 'Manage multi-role customer and administrator accounts, access status, and password resets.',
};

async function UsersDirectorySection() {
  const res = await getAllUsersDirectoryAction();
  return (
    <UserManagementClient
      initialUsers={res.data ?? []}
      actor={res.actor ?? null}
      initialError={res.success ? null : (res.error ?? 'Failed to load user directory.')}
    />
  );
}

export default function AdminUsersPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeaderTabs />
      <AdminPageHeader section="users" />
      <Suspense fallback={<AdminTableSkeleton />}>
        <UsersDirectorySection />
      </Suspense>
    </div>
  );
}
