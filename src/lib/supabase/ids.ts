const POSTGRES_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Validates standard PostgreSQL UUID syntax (8-4-4-4-12 hex format).
 */
export function isValidUuid(value?: string | null): value is string {
  return Boolean(value && POSTGRES_UUID_REGEX.test(value.trim()));
}

/**
 * Resolves an entity ID for Postgres UUID columns when Supabase is active,
 * while preserving deterministic offline fixture IDs in memory-only mode.
 */
export function resolveDatabaseUuid(
  existingId: string | undefined,
  useDatabaseUuid: boolean,
  offlineFallbackId: string
): string {
  if (!useDatabaseUuid) {
    return existingId || offlineFallbackId;
  }
  return isValidUuid(existingId) ? existingId.trim() : crypto.randomUUID();
}
