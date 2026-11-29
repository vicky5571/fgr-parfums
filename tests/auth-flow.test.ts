import test from 'node:test';
import assert from 'node:assert/strict';
import type { AuthenticatedActor } from '../src/types/index.ts';
import {
  parseRoleFromCookieString,
  resolvePostLoginRedirect,
  sanitizeRedirectPath,
  validateChangePasswordInput,
} from '../src/lib/auth-state.ts';
import {
  DEFAULT_OFFLINE_PASSWORD,
  findMemoryUserByEmail,
  resetMemoryUsers,
  verifyMemoryUserPassword,
  type BackofficeActor,
} from '../src/lib/users-data.ts';
import {
  performChangeOwnPassword,
  performCreateManagedUser,
  performResetUserPassword,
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

test('sanitizeRedirectPath: permits safe relative paths and rejects open-redirect vectors', () => {
  assert.equal(sanitizeRedirectPath('/admin'), '/admin');
  assert.equal(sanitizeRedirectPath('/admin/users'), '/admin/users');
  assert.equal(sanitizeRedirectPath('/account'), '/account');
  assert.equal(sanitizeRedirectPath('/catalog?gender=MEN'), '/catalog?gender=MEN');

  assert.equal(sanitizeRedirectPath(undefined), null);
  assert.equal(sanitizeRedirectPath(null), null);
  assert.equal(sanitizeRedirectPath(''), null);
  assert.equal(sanitizeRedirectPath('   '), null);
  assert.equal(sanitizeRedirectPath('https://evil.com'), null);
  assert.equal(sanitizeRedirectPath('http://evil.com/admin'), null);
  assert.equal(sanitizeRedirectPath('//evil.com'), null);
  assert.equal(sanitizeRedirectPath('/\\evil.com'), null);
  assert.equal(sanitizeRedirectPath('javascript:alert(1)'), null);
  assert.equal(sanitizeRedirectPath('/admin\nSet-Cookie:a=b'), null);
});

test('resolvePostLoginRedirect: routes staff to admin/next and blocks customer from /admin paths', () => {
  assert.equal(resolvePostLoginRedirect('superadmin', null), '/admin');
  assert.equal(resolvePostLoginRedirect('admin', '/admin/products'), '/admin/products');
  assert.equal(resolvePostLoginRedirect('admin', '//evil.com'), '/admin');

  assert.equal(resolvePostLoginRedirect('customer', null), '/account');
  assert.equal(resolvePostLoginRedirect('customer', '/admin'), '/account');
  assert.equal(resolvePostLoginRedirect('customer', '/admin/users'), '/account');
  assert.equal(resolvePostLoginRedirect('customer', '/cart'), '/cart');
  assert.equal(resolvePostLoginRedirect('customer', '/bespoke?step=2'), '/bespoke?step=2');
});

test('validateChangePasswordInput: enforces current password, length >= 8, confirmation, and rotation', () => {
  assert.equal(
    validateChangePasswordInput({
      currentPassword: '',
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }).valid,
    false
  );

  assert.equal(
    validateChangePasswordInput({
      currentPassword: 'password123',
      newPassword: 'short',
      confirmPassword: 'short',
    }).valid,
    false
  );

  assert.equal(
    validateChangePasswordInput({
      currentPassword: 'password123',
      newPassword: 'NewPassword123',
      confirmPassword: 'DifferentPassword123',
    }).valid,
    false
  );

  assert.equal(
    validateChangePasswordInput({
      currentPassword: 'password123',
      newPassword: 'password123',
      confirmPassword: 'password123',
    }).valid,
    false
  );

  assert.equal(
    validateChangePasswordInput({
      currentPassword: 'password123',
      newPassword: 'RotatedPassword123!',
      confirmPassword: 'RotatedPassword123!',
    }).valid,
    true
  );
});

test('parseRoleFromCookieString: extracts exact frg_ui_role value safely', () => {
  assert.equal(parseRoleFromCookieString('frg_lang=en; frg_ui_role=customer; frg_theme=dark'), 'customer');
  assert.equal(parseRoleFromCookieString('frg_ui_role=superadmin'), 'superadmin');
  assert.equal(parseRoleFromCookieString('frg_ui_role=admin'), 'admin');
  assert.equal(parseRoleFromCookieString('x_frg_ui_role=admin'), null);
  assert.equal(parseRoleFromCookieString('frg_ui_role=unknown'), null);
  assert.equal(parseRoleFromCookieString(''), null);
});

test('performChangeOwnPassword: enforces auth, verifies old password, syncs memoryPasswordStore, and clears mustChangePassword', async () => {
  await withOfflineEnv(async () => {
    const unauth = await performChangeOwnPassword(null, {
      currentPassword: 'password123',
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    });
    assert.equal(unauth.success, false);

    const adminActor: BackofficeActor = {
      id: '00000000-0000-4000-8000-000000000002',
      email: 'admin@frgparfume.com',
      role: 'admin',
    };

    const created = await performCreateManagedUser(adminActor, {
      email: 'collector@frgparfume.com',
      fullName: 'Collector Test',
      role: 'customer',
      autoGeneratePassword: true,
    });
    assert.equal(created.success, true);
    assert.equal(created.data?.mustChangePassword, true);
    const tempPassword = created.generatedPassword!;
    assert.equal(verifyMemoryUserPassword('collector@frgparfume.com', tempPassword), true);
    assert.equal(verifyMemoryUserPassword('collector@frgparfume.com', 'password123'), false);

    const collectorActor: AuthenticatedActor = {
      id: created.data!.id,
      email: created.data!.email,
      fullName: created.data!.fullName,
      role: 'customer',
      isActive: true,
      mustChangePassword: true,
    };

    const wrongOld = await performChangeOwnPassword(collectorActor, {
      currentPassword: 'wrong-password',
      newPassword: 'CollectorNewPass1!',
      confirmPassword: 'CollectorNewPass1!',
    });
    assert.equal(wrongOld.success, false);
    assert.equal(verifyMemoryUserPassword('collector@frgparfume.com', tempPassword), true);

    const rotated = await performChangeOwnPassword(collectorActor, {
      currentPassword: tempPassword,
      newPassword: 'CollectorNewPass1!',
      confirmPassword: 'CollectorNewPass1!',
    });
    assert.equal(rotated.success, true);
    assert.equal(findMemoryUserByEmail('collector@frgparfume.com')?.mustChangePassword, false);
    assert.equal(verifyMemoryUserPassword('collector@frgparfume.com', tempPassword), false);
    assert.equal(verifyMemoryUserPassword('collector@frgparfume.com', 'CollectorNewPass1!'), true);

    const afterReset = await performResetUserPassword(adminActor, created.data!.id);
    assert.equal(afterReset.success, true);
    assert.equal(afterReset.data?.mustChangePassword, true);
    assert.equal(verifyMemoryUserPassword('collector@frgparfume.com', afterReset.generatedPassword!), true);
    assert.equal(verifyMemoryUserPassword('collector@frgparfume.com', 'CollectorNewPass1!'), false);

    // Inactive user fails closed
    const inactiveActor: AuthenticatedActor = { ...collectorActor, isActive: false };
    const inactiveAttempt = await performChangeOwnPassword(inactiveActor, {
      currentPassword: afterReset.generatedPassword!,
      newPassword: 'InactiveAttempt1!',
      confirmPassword: 'InactiveAttempt1!',
    });
    assert.equal(inactiveAttempt.success, false);

    // Admin and superadmin self-service rotation from DEFAULT_OFFLINE_PASSWORD
    const staffAdmin: AuthenticatedActor = {
      id: '00000000-0000-4000-8000-000000000002',
      email: 'admin@frgparfume.com',
      fullName: 'Store Operations Admin',
      role: 'admin',
      isActive: true,
      mustChangePassword: false,
    };
    const adminRot = await performChangeOwnPassword(staffAdmin, {
      currentPassword: DEFAULT_OFFLINE_PASSWORD,
      newPassword: 'AdminRotatedPass1!',
      confirmPassword: 'AdminRotatedPass1!',
    });
    assert.equal(adminRot.success, true);
    assert.equal(verifyMemoryUserPassword('admin@frgparfume.com', 'AdminRotatedPass1!'), true);

    const staffSuper: AuthenticatedActor = {
      id: '00000000-0000-4000-8000-000000000001',
      email: 'superadmin@frgparfume.com',
      fullName: 'Founder & Chief Perfumer',
      role: 'superadmin',
      isActive: true,
      mustChangePassword: false,
    };
    const superRot = await performChangeOwnPassword(staffSuper, {
      currentPassword: DEFAULT_OFFLINE_PASSWORD,
      newPassword: 'SuperRotatedPass1!',
      confirmPassword: 'SuperRotatedPass1!',
    });
    assert.equal(superRot.success, true);
    assert.equal(verifyMemoryUserPassword('superadmin@frgparfume.com', 'SuperRotatedPass1!'), true);
  });
});
