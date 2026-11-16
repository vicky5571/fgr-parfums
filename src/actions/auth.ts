'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  validateEmail,
  validatePassword,
  isDevSetupDone,
  setDevSetupDone,
} from '../lib/auth-state.ts';

export interface SetupAdminInput {
  email: string;
  password: string;
  storeName?: string;
  whatsappPhone?: string;
}

/**
 * Memeriksa apakah sistem sudah memiliki setidaknya 1 admin terdaftar.
 */
export async function checkAdminSetupStatus(): Promise<{ isSetupComplete: boolean }> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createAdminClient } = await import('../lib/supabase/admin.ts');
      const supabaseAdmin = createAdminClient();
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 1,
      });

      if (!error && data && data.users && data.users.length > 0) {
        return { isSetupComplete: true };
      }
    } catch {
      // In case of connection failure, fall back to memory check
    }
  }

  return { isSetupComplete: isDevSetupDone() };
}

/**
 * Pendaftaran admin perdana (hanya diizinkan jika belum ada akun admin terdaftar).
 */
export async function setupFirstAdminAction(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const email = (formData.get('email') as string)?.trim() || '';
  const password = (formData.get('password') as string) || '';

  if (!validateEmail(email)) {
    return { success: false, error: 'Format email tidak valid.' };
  }

  const passwordValidation = validatePassword(password);
  if (!passwordValidation.valid) {
    return { success: false, error: passwordValidation.error };
  }

  const { isSetupComplete } = await checkAdminSetupStatus();
  if (isSetupComplete) {
    return {
      success: false,
      error: 'Setup admin perdana sudah pernah dilakukan. Pendaftaran terkunci.',
    };
  }

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createAdminClient } = await import('../lib/supabase/admin.ts');
      const supabaseAdmin = createAdminClient();
      const { error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

      if (error) {
        return { success: false, error: error.message };
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat admin di Supabase.';
      return { success: false, error: msg };
    }
  }

  // Tandai setup selesai di memori/cookie fallback
  setDevSetupDone(true);
  const cookieStore = await cookies();
  cookieStore.set('frg_admin_session', 'authenticated', {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  return { success: true };
}

/**
 * Autentikasi login admin via email & password.
 */
export async function loginAdminAction(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const email = (formData.get('email') as string)?.trim() || '';
  const password = (formData.get('password') as string) || '';

  if (!email || !password) {
    return { success: false, error: 'Email dan password wajib diisi.' };
  }

  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('../lib/supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { success: false, error: 'Email atau password salah.' };
      }

      return { success: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi server autentikasi.';
      return { success: false, error: msg };
    }
  }

  // Fallback dev login
  if (password.length >= 8) {
    const cookieStore = await cookies();
    cookieStore.set('frg_admin_session', 'authenticated', {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    return { success: true };
  }

  return { success: false, error: 'Password minimal 8 karakter.' };
}

/**
 * Sign out dan membersihkan session cookie admin.
 */
export async function logoutAdminAction(): Promise<void> {
  const isSupabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (isSupabaseConfigured) {
    try {
      const { createServerSupabaseClient } = await import('../lib/supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore signOut errors on redirect
    }
  }

  const cookieStore = await cookies();
  cookieStore.delete('frg_admin_session');

  redirect('/admin/login');
}
