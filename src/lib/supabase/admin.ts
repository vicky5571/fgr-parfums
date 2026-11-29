import { createClient } from '@supabase/supabase-js';
import { getSupabaseUrl } from './env.ts';

export function getSupabaseSecretKey(): string {
  return (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ''
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseSecretKey());
}

/**
 * Supabase Admin Client using SUPABASE_SECRET_KEY or legacy SUPABASE_SERVICE_ROLE_KEY.
 * Strictly Server-Side Only — Bypasses Row Level Security (RLS).
 */
export function createAdminClient() {
  const supabaseUrl = getSupabaseUrl();
  const secretKey = getSupabaseSecretKey();

  if (!supabaseUrl || !secretKey) {
    throw new Error('Missing SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) or NEXT_PUBLIC_SUPABASE_URL in server environment');
  }

  return createClient(supabaseUrl, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
