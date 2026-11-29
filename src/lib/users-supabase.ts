import type { UserProfile, UserRole } from '../types/index.ts';
import { createAdminClient } from './supabase/admin.ts';
import { createPublicSupabaseClient } from './supabase/public.ts';
import { mapSupabaseProfileRow } from './users-data.ts';

const PROFILE_COLUMNS =
  'id, email, full_name, role, is_active, must_change_password, created_at, updated_at';

export async function insertSupabaseManagedUser(params: {
  email: string;
  password: string;
  role: UserRole;
  fullName: string | null;
  mustChangePassword: boolean;
}): Promise<{ data?: UserProfile; error?: string }> {
  const supabaseAdmin = createAdminClient();
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: params.email,
    password: params.password,
    email_confirm: true,
    app_metadata: { role: params.role },
    user_metadata: { full_name: params.fullName },
  });

  if (error || !data.user) {
    return { error: error?.message || 'Failed to create user.' };
  }

  const { data: synced, error: syncErr } = await supabaseAdmin
    .from('profiles')
    .upsert(
      {
        id: data.user.id,
        email: params.email,
        full_name: params.fullName,
        role: params.role,
        is_active: true,
        must_change_password: params.mustChangePassword,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
    .select(PROFILE_COLUMNS)
    .single();

  if (syncErr || !synced) {
    return { error: syncErr?.message || 'Failed to sync user profile.' };
  }

  return { data: mapSupabaseProfileRow(synced as Record<string, unknown>) };
}

export async function patchSupabaseManagedUser(params: {
  userId: string;
  fullName: string | null;
  role: UserRole;
  isActive: boolean;
  revokeSessions: boolean;
}): Promise<{ data?: UserProfile; error?: string }> {
  const supabaseAdmin = createAdminClient();
  const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(params.userId, {
    app_metadata: { role: params.role },
    user_metadata: { full_name: params.fullName },
    ban_duration: params.isActive ? 'none' : '876000h',
  });

  if (authErr) {
    return { error: authErr.message };
  }

  const { data: updatedRow, error: dbErr } = await supabaseAdmin
    .from('profiles')
    .update({
      full_name: params.fullName,
      role: params.role,
      is_active: params.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq('id', params.userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (dbErr || !updatedRow) {
    return { error: dbErr?.message || 'Failed to update user profile.' };
  }

  if (params.revokeSessions) {
    await supabaseAdmin.auth.admin.signOut(params.userId, 'global').catch(() => {});
  }

  return { data: mapSupabaseProfileRow(updatedRow as Record<string, unknown>) };
}

export async function updateSupabaseUserPassword(params: {
  userId: string;
  newPassword: string;
  revokeSessions: boolean;
}): Promise<{ data?: UserProfile; error?: string }> {
  const supabaseAdmin = createAdminClient();
  const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(params.userId, {
    password: params.newPassword,
  });

  if (authErr) {
    return { error: authErr.message };
  }

  const { data: updatedRow, error: dbErr } = await supabaseAdmin
    .from('profiles')
    .update({
      must_change_password: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', params.userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (dbErr || !updatedRow) {
    return { error: dbErr?.message || 'Failed to update password reset flag.' };
  }

  if (params.revokeSessions) {
    await supabaseAdmin.auth.admin.signOut(params.userId, 'global').catch(() => {});
  }

  return { data: mapSupabaseProfileRow(updatedRow as Record<string, unknown>) };
}

export async function removeSupabaseUser(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  const supabaseAdmin = createAdminClient();
  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (error) {
    return { success: false, error: error.message };
  }
  return { success: true };
}

async function applySupabasePasswordUpdate(params: {
  userId: string;
  newPassword: string;
  revokeGlobalSessions: boolean;
}): Promise<{ success: boolean; error?: string }> {
  const supabaseAdmin = createAdminClient();
  const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(params.userId, {
    password: params.newPassword,
  });
  if (authErr) {
    return { success: false, error: authErr.message };
  }

  const { error: dbErr } = await supabaseAdmin
    .from('profiles')
    .update({
      must_change_password: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', params.userId);
  if (dbErr) {
    return { success: false, error: dbErr.message };
  }

  if (params.revokeGlobalSessions) {
    await supabaseAdmin.auth.admin.signOut(params.userId, 'global').catch(() => {});
  }
  return { success: true };
}

/** Verify current password via stateless client, rotate Auth password, and clear must_change_password. */
export async function rotateOwnSupabasePassword(params: {
  userId: string;
  email: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ success: boolean; error?: string }> {
  const publicClient = createPublicSupabaseClient();
  const { error: verifyErr } = await publicClient.auth.signInWithPassword({
    email: params.email,
    password: params.currentPassword,
  });

  if (verifyErr) {
    return { success: false, error: 'Current password is incorrect.' };
  }

  return applySupabasePasswordUpdate({
    userId: params.userId,
    newPassword: params.newPassword,
    revokeGlobalSessions: false,
  });
}

/** Complete email recovery reset: set new password, clear must_change_password, and revoke global sessions. */
export async function completeSupabasePasswordRecovery(params: {
  userId: string;
  newPassword: string;
}): Promise<{ success: boolean; error?: string }> {
  return applySupabasePasswordUpdate({
    userId: params.userId,
    newPassword: params.newPassword,
    revokeGlobalSessions: true,
  });
}
