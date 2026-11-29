'use server';

import { revalidatePath } from 'next/cache';
import type {
  CreateUserInput,
  UpdateUserInput,
  UserMutationResult,
  UserProfile,
} from '../types/index.ts';
import { resolveBackofficeActor, type BackofficeActor } from '../lib/users-data.ts';
import {
  performCreateManagedUser,
  performDeleteManagedUser,
  performListUsersDirectory,
  performResetUserPassword,
  performUpdateManagedUser,
} from '../lib/users-service.ts';

export async function getAllUsersDirectoryAction(): Promise<{
  success: boolean;
  data?: UserProfile[];
  actor?: BackofficeActor;
  error?: string;
}> {
  const actor = await resolveBackofficeActor();
  return performListUsersDirectory(actor);
}

export async function createManagedUserAction(
  input: CreateUserInput
): Promise<UserMutationResult> {
  const actor = await resolveBackofficeActor();
  const res = await performCreateManagedUser(actor, input);
  if (res.success) {
    revalidatePath('/admin/users');
  }
  return res;
}

export async function updateManagedUserAction(
  input: UpdateUserInput
): Promise<UserMutationResult> {
  const actor = await resolveBackofficeActor();
  const res = await performUpdateManagedUser(actor, input);
  if (res.success) {
    revalidatePath('/admin/users');
  }
  return res;
}

export async function resetUserPasswordAction(
  userId: string
): Promise<UserMutationResult> {
  const actor = await resolveBackofficeActor();
  const res = await performResetUserPassword(actor, userId);
  if (res.success) {
    revalidatePath('/admin/users');
  }
  return res;
}

export async function deleteManagedUserAction(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  const actor = await resolveBackofficeActor();
  const res = await performDeleteManagedUser(actor, userId);
  if (res.success) {
    revalidatePath('/admin/users');
  }
  return res;
}
