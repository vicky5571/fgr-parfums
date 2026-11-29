import React from 'react';
import { resolveAuthenticatedActor } from '../../lib/users-data.ts';
import { MustChangePasswordNotice } from '../auth/MustChangePasswordNotice.tsx';

export async function AdminMustChangePasswordBanner() {
  const actor = await resolveAuthenticatedActor();
  if (!actor || !actor.mustChangePassword) {
    return null;
  }
  return <MustChangePasswordNotice showModalTrigger />;
}
