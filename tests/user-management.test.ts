import test from 'node:test';
import assert from 'node:assert/strict';
import type { UserProfile } from '../src/types/index.ts';
import {
  canChangeUserRole,
  canDeleteTargetUser,
  canEditTargetProfile,
  canManageTargetUser,
  canResetTargetPassword,
  generateSecureTemporaryPassword,
  isLastActiveSuperAdmin,
  normalizeUserEmail,
  validateCreateUserInput,
} from '../src/lib/user-management-utils.ts';
import { resetMemoryUsers, type BackofficeActor } from '../src/lib/users-data.ts';
import {
  performCreateManagedUser,
  performDeleteManagedUser,
  performListUsersDirectory,
  performResetUserPassword,
  performUpdateManagedUser,
} from '../src/lib/users-service.ts';

async function withOfflineEnv(fn: () => Promise<void>): Promise<void> {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  resetMemoryUsers();
  try {
    await fn();
  } finally {
    resetMemoryUsers();
    if (prevUrl !== undefined) {
      process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    }
  }
}

const SAMPLE_PROFILES: UserProfile[] = [
  {
    id: 'sa-1',
    email: 'owner@frgparfume.com',
    fullName: 'Founder',
    role: 'superadmin',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-11-29T00:00:00Z',
    updatedAt: '2026-11-29T00:00:00Z',
  },
  {
    id: 'adm-1',
    email: 'staff1@frgparfume.com',
    fullName: 'Staff One',
    role: 'admin',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-11-29T00:00:00Z',
    updatedAt: '2026-11-29T00:00:00Z',
  },
  {
    id: 'adm-2',
    email: 'staff2@frgparfume.com',
    fullName: 'Staff Two',
    role: 'admin',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-11-29T00:00:00Z',
    updatedAt: '2026-11-29T00:00:00Z',
  },
  {
    id: 'cus-1',
    email: 'buyer@example.com',
    fullName: 'Collector',
    role: 'customer',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-11-29T00:00:00Z',
    updatedAt: '2026-11-29T00:00:00Z',
  },
];

test('RBAC hierarchy enforces strict lower-tier + self permissions', () => {
  // Superadmin manages all tiers cleanly
  assert.equal(canManageTargetUser('superadmin', 'sa-1', 'admin', 'adm-1'), true);
  assert.equal(canManageTargetUser('superadmin', 'sa-1', 'customer', 'cus-1'), true);
  assert.equal(canChangeUserRole('superadmin'), true);
  assert.equal(canDeleteTargetUser('superadmin', 'sa-1', 'adm-1'), true);
  assert.equal(canDeleteTargetUser('superadmin', 'sa-1', 'sa-1'), false);

  // Admin manages customers and edits/resets self only; blocked on peer admins and superadmins
  assert.equal(canManageTargetUser('admin', 'adm-1', 'customer', 'cus-1'), true);
  assert.equal(canManageTargetUser('admin', 'adm-1', 'admin', 'adm-2'), false);
  assert.equal(canManageTargetUser('admin', 'adm-1', 'superadmin', 'sa-1'), false);
  assert.equal(canEditTargetProfile('admin', 'adm-1', 'admin', 'adm-1'), true);
  assert.equal(canEditTargetProfile('admin', 'adm-1', 'admin', 'adm-2'), false);
  assert.equal(canResetTargetPassword('admin', 'adm-1', 'customer', 'cus-1'), true);
  assert.equal(canResetTargetPassword('admin', 'adm-1', 'admin', 'adm-1'), true);
  assert.equal(canResetTargetPassword('admin', 'adm-1', 'admin', 'adm-2'), false);
  assert.equal(canResetTargetPassword('admin', 'adm-1', 'superadmin', 'sa-1'), false);
  assert.equal(canChangeUserRole('admin'), false);
  assert.equal(canDeleteTargetUser('admin', 'adm-1', 'cus-1'), false);

  // Customer cannot perform backoffice actions
  assert.equal(canManageTargetUser('customer', 'cus-1', 'customer', 'cus-1'), false);
  assert.equal(canResetTargetPassword('customer', 'cus-1', 'customer', 'cus-1'), false);
});

test('isLastActiveSuperAdmin prevents lockout across active/inactive superadmin states', () => {
  assert.equal(isLastActiveSuperAdmin(SAMPLE_PROFILES, 'sa-1'), true);
  assert.equal(isLastActiveSuperAdmin(SAMPLE_PROFILES, 'adm-1'), false);

  const withSecondSuperadmin: UserProfile[] = [
    ...SAMPLE_PROFILES,
    {
      ...SAMPLE_PROFILES[0],
      id: 'sa-2',
      email: 'co-owner@frgparfume.com',
      isActive: true,
    },
  ];
  assert.equal(isLastActiveSuperAdmin(withSecondSuperadmin, 'sa-1'), false);

  const withInactiveSecond: UserProfile[] = [
    ...SAMPLE_PROFILES,
    {
      ...SAMPLE_PROFILES[0],
      id: 'sa-2',
      email: 'inactive@frgparfume.com',
      isActive: false,
    },
  ];
  assert.equal(isLastActiveSuperAdmin(withInactiveSecond, 'sa-1'), true);
});

test('generateSecureTemporaryPassword produces high-entropy multi-class passwords without ambiguous glyphs', () => {
  assert.throws(() => generateSecureTemporaryPassword(8));

  const pw1 = generateSecureTemporaryPassword(16);
  const pw2 = generateSecureTemporaryPassword(16);
  assert.equal(pw1.length, 16);
  assert.notEqual(pw1, pw2);
  assert.match(pw1, /[A-Z]/);
  assert.match(pw1, /[a-z]/);
  assert.match(pw1, /[0-9]/);
  assert.match(pw1, /[!@#$%&*?+\-=]/);
  assert.equal(/[IOlo01]/.test(pw1), false);
});

test('normalizeUserEmail & validateCreateUserInput validate formats and manual password bounds', () => {
  assert.equal(normalizeUserEmail('  Owner@FRGParfume.COM '), 'owner@frgparfume.com');

  assert.equal(
    validateCreateUserInput({
      email: 'bad-email',
      role: 'customer',
      autoGeneratePassword: true,
    }).valid,
    false
  );

  assert.equal(
    validateCreateUserInput({
      email: 'buyer@frgparfume.com',
      role: 'customer',
      autoGeneratePassword: false,
      manualPassword: 'short',
    }).valid,
    false
  );

  assert.equal(
    validateCreateUserInput({
      email: 'buyer@frgparfume.com',
      role: 'customer',
      autoGeneratePassword: true,
    }).valid,
    true
  );
});

const SUPERADMIN_ACTOR: BackofficeActor = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'superadmin@frgparfume.com',
  role: 'superadmin',
};

const ADMIN_ACTOR: BackofficeActor = {
  id: '00000000-0000-4000-8000-000000000002',
  email: 'admin@frgparfume.com',
  role: 'admin',
};

test('performListUsersDirectory & RBAC service fail closed for null actor and enforce admin vs superadmin bounds', async () => {
  await withOfflineEnv(async () => {
    const unauth = await performListUsersDirectory(null);
    assert.equal(unauth.success, false);

    // Admin cannot create admin/superadmin, edit superadmin, or reset superadmin
    const adminCreateAdmin = await performCreateManagedUser(ADMIN_ACTOR, {
      email: 'peer-admin@frgparfume.com',
      role: 'admin',
      autoGeneratePassword: true,
    });
    assert.equal(adminCreateAdmin.success, false);

    const adminEditSuper = await performUpdateManagedUser(ADMIN_ACTOR, {
      userId: SUPERADMIN_ACTOR.id,
      fullName: 'Tampered',
    });
    assert.equal(adminEditSuper.success, false);

    const adminResetSuper = await performResetUserPassword(ADMIN_ACTOR, SUPERADMIN_ACTOR.id);
    assert.equal(adminResetSuper.success, false);

    // Admin CAN create customer with auto-generated CSPRNG password and reset self password
    const adminCreateCust = await performCreateManagedUser(ADMIN_ACTOR, {
      email: 'NewBuyer@Example.com',
      fullName: 'New Buyer',
      role: 'customer',
      autoGeneratePassword: true,
    });
    assert.equal(adminCreateCust.success, true);
    assert.equal(adminCreateCust.data?.email, 'newbuyer@example.com');
    assert.equal(adminCreateCust.data?.mustChangePassword, true);
    assert.ok((adminCreateCust.generatedPassword?.length ?? 0) === 16);

    const selfReset = await performResetUserPassword(ADMIN_ACTOR, ADMIN_ACTOR.id);
    assert.equal(selfReset.success, true);
    assert.ok((selfReset.generatedPassword?.length ?? 0) === 16);

    // Admin cannot delete customer (superadmin-only)
    const adminDelete = await performDeleteManagedUser(ADMIN_ACTOR, adminCreateCust.data!.id);
    assert.equal(adminDelete.success, false);
  });
});

test('superadmin service guards block self-deletion, self-deactivation, and last active superadmin removal', async () => {
  await withOfflineEnv(async () => {
    const lastDemote = await performUpdateManagedUser(SUPERADMIN_ACTOR, {
      userId: SUPERADMIN_ACTOR.id,
      role: 'admin',
    });
    assert.equal(lastDemote.success, false);

    const selfDeactivate = await performUpdateManagedUser(SUPERADMIN_ACTOR, {
      userId: SUPERADMIN_ACTOR.id,
      isActive: false,
    });
    assert.equal(selfDeactivate.success, false);

    const selfDelete = await performDeleteManagedUser(SUPERADMIN_ACTOR, SUPERADMIN_ACTOR.id);
    assert.equal(selfDelete.success, false);

    // Superadmin creates a second superadmin, demotes them to admin, and deletes them cleanly
    const secondSuper = await performCreateManagedUser(SUPERADMIN_ACTOR, {
      email: 'partner@frgparfume.com',
      role: 'superadmin',
      autoGeneratePassword: false,
      manualPassword: 'StrongManualPassword1!',
    });
    assert.equal(secondSuper.success, true);
    assert.equal(secondSuper.generatedPassword, undefined);

    const demoted = await performUpdateManagedUser(SUPERADMIN_ACTOR, {
      userId: secondSuper.data!.id,
      role: 'admin',
    });
    assert.equal(demoted.success, true);
    assert.equal(demoted.data?.role, 'admin');

    const deleted = await performDeleteManagedUser(SUPERADMIN_ACTOR, secondSuper.data!.id);
    assert.equal(deleted.success, true);
  });
});

