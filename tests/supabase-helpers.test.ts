import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSupabasePublishableKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from '../src/lib/supabase/env.ts';
import {
  getSupabaseSecretKey,
  isSupabaseAdminConfigured,
} from '../src/lib/supabase/admin.ts';
import { isValidUuid, resolveDatabaseUuid } from '../src/lib/supabase/ids.ts';
import {
  getUserRole,
  isAdminAuthUser,
  isBackofficeRole,
  isSuperAdminUser,
} from '../src/lib/supabase/roles.ts';

function withTempEnv(
  vars: Record<string, string | undefined>,
  fn: () => void
): void {
  const keys = Object.keys(vars);
  const previous = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
  try {
    for (const key of keys) {
      const value = vars[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    fn();
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
}

test('supabase env helpers support modern publishable/secret keys and legacy aliases', () => {
  withTempEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_123',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'legacy_anon',
      SUPABASE_SECRET_KEY: 'sb_secret_456',
      SUPABASE_SERVICE_ROLE_KEY: 'legacy_service',
    },
    () => {
      assert.equal(getSupabaseUrl(), 'https://demo.supabase.co');
      assert.equal(getSupabasePublishableKey(), 'sb_publishable_123');
      assert.equal(getSupabaseSecretKey(), 'sb_secret_456');
      assert.equal(isSupabaseConfigured(), true);
      assert.equal(isSupabaseAdminConfigured(), true);
    }
  );

  withTempEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: 'https://demo.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: undefined,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'legacy_anon',
      SUPABASE_SECRET_KEY: undefined,
      SUPABASE_SERVICE_ROLE_KEY: 'legacy_service',
    },
    () => {
      assert.equal(getSupabasePublishableKey(), 'legacy_anon');
      assert.equal(getSupabaseSecretKey(), 'legacy_service');
      assert.equal(isSupabaseConfigured(), true);
      assert.equal(isSupabaseAdminConfigured(), true);
    }
  );

  withTempEnv(
    {
      NEXT_PUBLIC_SUPABASE_URL: undefined,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_123',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
      SUPABASE_SECRET_KEY: undefined,
      SUPABASE_SERVICE_ROLE_KEY: undefined,
    },
    () => {
      assert.equal(isSupabaseConfigured(), false);
      assert.equal(isSupabaseAdminConfigured(), false);
    }
  );
});

test('isValidUuid & resolveDatabaseUuid guarantee Postgres UUID compliance in live mode', () => {
  const validId = '11111111-2222-4333-8444-555555555555';
  assert.equal(isValidUuid(validId), true);
  assert.equal(isValidUuid('prod-sello-cendana-123'), false);
  assert.equal(isValidUuid('var-1-0'), false);
  assert.equal(isValidUuid('art-test-1'), false);
  assert.equal(isValidUuid(''), false);

  assert.equal(
    resolveDatabaseUuid('prod-test-oud-sahara', false, 'fallback-id'),
    'prod-test-oud-sahara'
  );
  assert.equal(
    resolveDatabaseUuid(undefined, false, 'prod-new-1'),
    'prod-new-1'
  );
  assert.equal(resolveDatabaseUuid(validId, true, 'ignored'), validId);

  const generated = resolveDatabaseUuid('prod-non-uuid', true, 'ignored');
  assert.notEqual(generated, 'prod-non-uuid');
  assert.equal(isValidUuid(generated), true);
});

test('role claims validate superadmin, admin, customer, and active ban state cleanly', () => {
  const futureBan = new Date(Date.now() + 3_600_000).toISOString();
  const expiredBan = new Date(Date.now() - 3_600_000).toISOString();

  assert.equal(getUserRole({ app_metadata: { role: 'superadmin' } }), 'superadmin');
  assert.equal(getUserRole({ app_metadata: { role: 'admin' } }), 'admin');
  assert.equal(getUserRole({ app_metadata: { role: 'customer' } }), 'customer');
  assert.equal(getUserRole({ app_metadata: { role: 'unknown' } }), null);

  assert.equal(isBackofficeRole('superadmin'), true);
  assert.equal(isBackofficeRole('admin'), true);
  assert.equal(isBackofficeRole('customer'), false);

  assert.equal(isAdminAuthUser({ app_metadata: { role: 'admin' } }), true);
  assert.equal(isAdminAuthUser({ app_metadata: { role: 'superadmin' } }), true);
  assert.equal(isAdminAuthUser({ app_metadata: { role: 'customer' } }), false);
  assert.equal(isAdminAuthUser({ app_metadata: { role: 'admin' }, banned_until: futureBan }), false);
  assert.equal(isAdminAuthUser({ app_metadata: { role: 'admin' }, banned_until: expiredBan }), true);
  assert.equal(isAdminAuthUser({ app_metadata: {} }), false);
  assert.equal(isAdminAuthUser(null), false);

  assert.equal(isSuperAdminUser({ app_metadata: { role: 'superadmin' } }), true);
  assert.equal(isSuperAdminUser({ app_metadata: { role: 'superadmin' }, banned_until: futureBan }), false);
  assert.equal(isSuperAdminUser({ app_metadata: { role: 'admin' } }), false);
});
