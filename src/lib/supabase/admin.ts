import { createClient } from '@supabase/supabase-js';

/**
 * Supabase Admin Client using SUPABASE_SERVICE_ROLE_KEY.
 * Strictly Server-Side Only — Bypasses Row Level Security (RLS).
 * Use only for administrative background operations and initial migrations.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_URL in server environment');
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
