import type {
  AuthenticatedActor,
  CompletePasswordResetInput,
  CompletePasswordResetResult,
  PasswordResetRequestResult,
} from '../types/index.ts';
import { validateEmail, validateResetPasswordInput } from './auth-state.ts';
import { createAdminClient, isSupabaseAdminConfigured } from './supabase/admin.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { normalizeUserEmail } from './user-management-utils.ts';
import {
  consumeMemoryRecoveryToken,
  findMemoryUserByEmail,
  issueMemoryRecoveryToken,
  memoryUsersStore,
  setMemoryUserPassword,
} from './users-data.ts';
import { completeSupabasePasswordRecovery } from './users-supabase.ts';

/**
 * Trigger a password recovery email (or offline token) while preventing email enumeration.
 */
export async function performRequestPasswordReset(
  rawEmail: string,
  origin: string
): Promise<PasswordResetRequestResult> {
  if (!validateEmail(rawEmail)) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  const normalizedEmail = normalizeUserEmail(rawEmail);

  if (isSupabaseConfigured()) {
    try {
      if (isSupabaseAdminConfigured()) {
        const supabaseAdmin = createAdminClient();
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('id, is_active')
          .eq('email', normalizedEmail)
          .maybeSingle();

        if (!profile || profile.is_active === false) {
          return { success: true };
        }
      }

      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      await supabase.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${origin}/auth/callback?next=/reset-password`,
      });
    } catch {
      // Suppress transport/lookup details to prevent account enumeration
    }
    return { success: true };
  }

  issueMemoryRecoveryToken(normalizedEmail);
  return { success: true };
}

/**
 * Complete password reset for an active recovery session or single-use offline token.
 */
export async function performCompletePasswordReset(
  actor: AuthenticatedActor | null,
  input: CompletePasswordResetInput
): Promise<CompletePasswordResetResult> {
  const validation = validateResetPasswordInput(input);
  if (!validation.valid) {
    return { success: false, error: validation.error || 'Invalid password input.' };
  }

  if (isSupabaseConfigured()) {
    if (!actor || !actor.isActive) {
      return { success: false, error: 'Recovery session expired or unauthorized.' };
    }
    const res = await completeSupabasePasswordRecovery({
      userId: actor.id,
      newPassword: input.newPassword,
    });
    return res.success
      ? { success: true, email: actor.email }
      : { success: false, error: res.error || 'Failed to update password.' };
  }

  const tokenEmail = input.offlineToken ? consumeMemoryRecoveryToken(input.offlineToken) : null;
  const targetEmail = tokenEmail ?? (actor && actor.isActive ? normalizeUserEmail(actor.email) : null);
  if (!targetEmail) {
    return { success: false, error: 'Recovery session expired or invalid.' };
  }

  const profile = findMemoryUserByEmail(targetEmail);
  if (!profile || !profile.isActive) {
    return { success: false, error: 'Recovery session expired or invalid.' };
  }

  setMemoryUserPassword(profile.email, input.newPassword);
  const idx = memoryUsersStore.findIndex((u) => u.id === profile.id);
  if (idx !== -1) {
    memoryUsersStore[idx] = {
      ...memoryUsersStore[idx],
      mustChangePassword: false,
      updatedAt: new Date().toISOString(),
    };
  }
  return { success: true, email: profile.email };
}
