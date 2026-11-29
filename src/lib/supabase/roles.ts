export interface SupabaseAuthUserLike {
  app_metadata?: Record<string, unknown> | null;
}

/**
 * Checks whether an authenticated Supabase user carries the immutable admin role claim.
 */
export function isAdminAuthUser(user?: SupabaseAuthUserLike | null): boolean {
  return user?.app_metadata?.role === 'admin';
}
