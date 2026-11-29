import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabasePublishableKey, getSupabaseUrl } from './env.ts';

/**
 * Supabase client for Server Components, Server Actions, and Route Handlers.
 * Automatically handles cookie reading and setting for Supabase Auth SSR sessions.
 */
export { unstable_rethrow as rethrowNextError } from 'next/navigation';

export async function createServerSupabaseClient() {
  // Advance past ShellRuntime before Supabase reads/checks session timestamps (partialPrefetching)
  const { connection } = await import('next/server');
  await connection();
  const cookieStore = await cookies();

  return createServerClient(getSupabaseUrl(), getSupabasePublishableKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing user sessions.
        }
      },
    },
  });
}
