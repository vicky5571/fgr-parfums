import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublishableKey, getSupabaseUrl } from './env.ts';

/**
 * Cookie-less anonymous Supabase client for public catalog/journal/note/vessel reads.
 * Safe inside Next.js 16 Cache Components and generateStaticParams().
 */
export function createPublicSupabaseClient(): SupabaseClient {
  return createClient(getSupabaseUrl(), getSupabasePublishableKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
