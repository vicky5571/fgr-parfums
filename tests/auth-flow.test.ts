import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { AuthenticatedActor } from '../src/types/index.ts';
import {
  parseRoleFromCookieString,
  resolveAuthCallbackRouting,
  resolvePostLoginRedirect,
  resolveRootRecoveryRedirectPath,
  resolveSiteOrigin,
  sanitizeRedirectPath,
  validateChangePasswordInput,
  validateResetPasswordInput,
} from '../src/lib/auth-state.ts';
import {
  consumeMemoryRecoveryToken,
  DEFAULT_OFFLINE_PASSWORD,
  findMemoryUserByEmail,
  issueMemoryRecoveryToken,
  memoryUsersStore,
  peekMemoryRecoveryTokenEmail,
  resetMemoryUsers,
  verifyMemoryUserPassword,
  type BackofficeActor,
} from '../src/lib/users-data.ts';
import {
  performRequestPasswordReset,
  performCompletePasswordReset,
} from '../src/lib/auth-recovery-service.ts';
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

test('parseRoleFromCookieString: extracts exact fgr_ui_role value safely', () => {
  assert.equal(parseRoleFromCookieString('fgr_lang=en; fgr_ui_role=customer; fgr_theme=dark'), 'customer');
  assert.equal(parseRoleFromCookieString('fgr_ui_role=superadmin'), 'superadmin');
  assert.equal(parseRoleFromCookieString('fgr_ui_role=admin'), 'admin');
  assert.equal(parseRoleFromCookieString('x_fgr_ui_role=admin'), null);
  assert.equal(parseRoleFromCookieString('fgr_ui_role=unknown'), null);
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
      email: 'admin@fgrparfums.com',
      role: 'admin',
    };

    const created = await performCreateManagedUser(adminActor, {
      email: 'collector@fgrparfums.com',
      fullName: 'Collector Test',
      role: 'customer',
      autoGeneratePassword: true,
    });
    assert.equal(created.success, true);
    assert.equal(created.data?.mustChangePassword, true);
    const tempPassword = created.generatedPassword!;
    assert.equal(verifyMemoryUserPassword('collector@fgrparfums.com', tempPassword), true);
    assert.equal(verifyMemoryUserPassword('collector@fgrparfums.com', 'password123'), false);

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
    assert.equal(verifyMemoryUserPassword('collector@fgrparfums.com', tempPassword), true);

    const rotated = await performChangeOwnPassword(collectorActor, {
      currentPassword: tempPassword,
      newPassword: 'CollectorNewPass1!',
      confirmPassword: 'CollectorNewPass1!',
    });
    assert.equal(rotated.success, true);
    assert.equal(findMemoryUserByEmail('collector@fgrparfums.com')?.mustChangePassword, false);
    assert.equal(verifyMemoryUserPassword('collector@fgrparfums.com', tempPassword), false);
    assert.equal(verifyMemoryUserPassword('collector@fgrparfums.com', 'CollectorNewPass1!'), true);

    const afterReset = await performResetUserPassword(adminActor, created.data!.id);
    assert.equal(afterReset.success, true);
    assert.equal(afterReset.data?.mustChangePassword, true);
    assert.equal(verifyMemoryUserPassword('collector@fgrparfums.com', afterReset.generatedPassword!), true);
    assert.equal(verifyMemoryUserPassword('collector@fgrparfums.com', 'CollectorNewPass1!'), false);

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
      email: 'admin@fgrparfums.com',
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
    assert.equal(verifyMemoryUserPassword('admin@fgrparfums.com', 'AdminRotatedPass1!'), true);

    const staffSuper: AuthenticatedActor = {
      id: '00000000-0000-4000-8000-000000000001',
      email: 'superadmin@fgrparfums.com',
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
    assert.equal(verifyMemoryUserPassword('superadmin@fgrparfums.com', 'SuperRotatedPass1!'), true);
  });
});

test('validateResetPasswordInput & resolveSiteOrigin: validate recovery inputs and canonical origin safely', () => {
  assert.equal(validateResetPasswordInput({ newPassword: 'short', confirmPassword: 'short' }).valid, false);
  assert.equal(validateResetPasswordInput({ newPassword: 'ValidPassword1', confirmPassword: 'DifferentPassword1' }).valid, false);
  assert.equal(validateResetPasswordInput({ newPassword: 'ValidPassword1', confirmPassword: 'ValidPassword1' }).valid, true);

  assert.equal(
    resolveSiteOrigin({ envSiteUrl: 'https://fgrparfums.com/subpath', host: 'localhost:3000' }),
    'https://fgrparfums.com'
  );
  assert.equal(
    resolveSiteOrigin({ envSiteUrl: 'not-a-url', forwardedHost: 'fgr.vercel.app', forwardedProto: 'https' }),
    'https://fgr.vercel.app'
  );
  assert.equal(
    resolveSiteOrigin({ host: 'localhost:3000' }),
    'http://localhost:3000'
  );
  assert.equal(resolveSiteOrigin({ host: 'bad host\r\n' }), 'http://localhost:3000');
});

test('memory recovery tokens & auth-recovery-service: enforce anti-enumeration, single-use tokens, and active-user guard', async () => {
  await withOfflineEnv(async () => {
    // Unknown or inactive email never leaks existence
    assert.equal(issueMemoryRecoveryToken('nobody@fgrparfums.com'), null);
    const badReq = await performRequestPasswordReset('not-an-email', 'https://fgr.vercel.app');
    assert.equal(badReq.success, false);
    const ghostReq = await performRequestPasswordReset('nobody@fgrparfums.com', 'https://fgr.vercel.app');
    assert.equal(ghostReq.success, true);

    // Deactivate customer and ensure recovery token is not issued
    const custIdx = memoryUsersStore.findIndex((u) => u.email === 'customer@fgrparfums.com');
    memoryUsersStore[custIdx] = { ...memoryUsersStore[custIdx], isActive: false };
    assert.equal(issueMemoryRecoveryToken('customer@fgrparfums.com'), null);
    const inactiveReq = await performRequestPasswordReset('customer@fgrparfums.com', 'https://fgr.vercel.app');
    assert.equal(inactiveReq.success, true);

    // Reactivate customer with mustChangePassword = true and complete full recovery cycle
    memoryUsersStore[custIdx] = { ...memoryUsersStore[custIdx], isActive: true, mustChangePassword: true };
    const activeReq = await performRequestPasswordReset('customer@fgrparfums.com', 'https://fgr.vercel.app');
    assert.equal(activeReq.success, true);

    const token = issueMemoryRecoveryToken('customer@fgrparfums.com');
    assert.ok(token && token.length >= 16);
    assert.equal(peekMemoryRecoveryTokenEmail(token!), 'customer@fgrparfums.com');

    const badReset = await performCompletePasswordReset(null, {
      newPassword: 'RecoveredPass1!',
      confirmPassword: 'RecoveredPass1!',
      offlineToken: 'invalid-token',
    });
    assert.equal(badReset.success, false);

    const okReset = await performCompletePasswordReset(null, {
      newPassword: 'RecoveredPass1!',
      confirmPassword: 'RecoveredPass1!',
      offlineToken: token!,
    });
    assert.equal(okReset.success, true);
    assert.equal(okReset.email, 'customer@fgrparfums.com');
    assert.equal(findMemoryUserByEmail('customer@fgrparfums.com')?.mustChangePassword, false);
    assert.equal(verifyMemoryUserPassword('customer@fgrparfums.com', 'RecoveredPass1!'), true);
    assert.equal(verifyMemoryUserPassword('customer@fgrparfums.com', DEFAULT_OFFLINE_PASSWORD), false);
    assert.equal(consumeMemoryRecoveryToken(token!), null);
  });
});

test('resolveRootRecoveryRedirectPath: forwards root Supabase recovery fallback queries to /auth/callback or /login', () => {
  assert.equal(resolveRootRecoveryRedirectPath('/', new URLSearchParams('')), null);
  assert.equal(resolveRootRecoveryRedirectPath('/catalog', new URLSearchParams('code=abc')), null);
  assert.equal(
    resolveRootRecoveryRedirectPath('/', new URLSearchParams('code=pkce-123')),
    '/auth/callback?code=pkce-123'
  );
  assert.equal(
    resolveRootRecoveryRedirectPath('/', new URLSearchParams('token_hash=th-1&type=recovery')),
    '/auth/callback?token_hash=th-1&type=recovery'
  );
  assert.equal(
    resolveRootRecoveryRedirectPath('/', new URLSearchParams('error=access_denied&error_code=otp_expired')),
    '/login?reset=error'
  );
  assert.equal(
    resolveRootRecoveryRedirectPath('/', new URLSearchParams('token_hash=th-2&type=signup')),
    '/auth/callback?token_hash=th-2&type=signup'
  );
});

test('resolveAuthCallbackRouting & offline/sign-out guards: separate recovery vs signup and keep offline fallback as customer', () => {
  assert.deepEqual(resolveAuthCallbackRouting({ type: 'recovery', safeNextParam: null }), {
    isRecovery: true,
    defaultTarget: '/reset-password',
    errorPath: '/login?reset=error',
  });
  assert.deepEqual(resolveAuthCallbackRouting({ type: null, safeNextParam: '/reset-password' }), {
    isRecovery: true,
    defaultTarget: '/reset-password',
    errorPath: '/login?reset=error',
  });
  assert.deepEqual(resolveAuthCallbackRouting({ type: 'signup', safeNextParam: '/bespoke' }), {
    isRecovery: false,
    defaultTarget: '/account',
    errorPath: '/login?verify=error',
  });
  assert.deepEqual(resolveAuthCallbackRouting({ type: 'email', safeNextParam: null }), {
    isRecovery: false,
    defaultTarget: '/account',
    errorPath: '/login?verify=error',
  });

  const authActionSrc = fs.readFileSync(path.join(process.cwd(), 'src/actions/auth.ts'), 'utf8');
  assert.match(authActionSrc, /const offlineRole:\s*UserRole\s*=\s*matchedProfile\s*\?\s*matchedProfile\.role\s*:\s*'customer'/);
  assert.doesNotMatch(authActionSrc, /matchedProfile\s*\?\s*matchedProfile\.role\s*:\s*'superadmin'/);

  const adminMenuSrc = fs.readFileSync(path.join(process.cwd(), 'src/components/admin/AdminAccountMenu.tsx'), 'utf8');
  assert.match(adminMenuSrc, /clearBrowserAuthState\(\)[\s\S]*logoutAction\('admin'\)/);
});

test('ADR-0061 auth form input hygiene: isolates tab email, removes fake placeholders, and wires username/hint accessibility', () => {
  const readAuthFile = (relPath: string) => fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');

  const authTypesSrc = readAuthFile('src/lib/i18n/auth-types.ts');
  const authI18nSrc = readAuthFile('src/lib/i18n/auth.ts');
  const authPortalSrc = readAuthFile('src/lib/i18n/auth-portal.ts');
  for (const src of [authTypesSrc, authI18nSrc, authPortalSrc]) {
    assert.doesNotMatch(src, /emailPlaceholder/);
  }
  assert.match(authPortalSrc, /passwordHint:\s*'Minimum 8 characters'/);
  assert.match(authPortalSrc, /passwordHint:\s*'Minimal 8 karakter'/);

  const passwordInputSrc = readAuthFile('src/components/auth/PasswordInput.tsx');
  assert.doesNotMatch(passwordInputSrc, /••••••••/);
  assert.match(passwordInputSrc, /placeholder\s*=\s*''/);
  assert.match(passwordInputSrc, /placeholder=\{placeholder \|\| undefined\}/);
  assert.match(passwordInputSrc, /aria-describedby=\{hintId\}/);
  assert.match(passwordInputSrc, /\{hint &&/);

  const loginSrc = readAuthFile('src/components/auth/LoginForm.tsx');
  const signUpSrc = readAuthFile('src/components/auth/SignUpFormPanel.tsx');
  const forgotSrc = readAuthFile('src/components/auth/ForgotPasswordPanel.tsx');
  const resetSrc = readAuthFile('src/components/auth/ResetPasswordForm.tsx');
  const changeSrc = readAuthFile('src/components/auth/ChangePasswordForm.tsx');

  for (const src of [loginSrc, signUpSrc, forgotSrc]) {
    assert.doesNotMatch(src, /emailPlaceholder/);
    assert.match(src, /autoComplete="username"/);
    assert.match(src, /spellCheck=\{false\}/);
    assert.match(src, /autoCorrect="off"/);
    assert.match(src, /autoCapitalize="none"/);
  }

  assert.match(loginSrc, /useState\(initialMode === 'signin' \? initialEmail : ''\)/);
  assert.match(loginSrc, /useState\(initialMode === 'signup' \? initialEmail : ''\)/);
  assert.match(loginSrc, /setSignUpSeedEmail\(''\)/);
  assert.match(loginSrc, /<SignUpFormPanel[\s\S]*initialEmail=\{signUpSeedEmail\}/);
  assert.match(loginSrc, /<ForgotPasswordPanel[\s\S]*email=\{signInEmail\}/);

  assert.match(signUpSrc, /id="signup-password"[\s\S]*hint=\{s\.passwordHint\}/);
  assert.match(resetSrc, /id="rp-new"[\s\S]*hint=\{s\.passwordHint\}/);
  assert.match(changeSrc, /id="cp-new"[\s\S]*hint=\{t\.auth\.signUp\.passwordHint\}/);

  // Login, current, and confirm password inputs must stay free of duplicate hints
  assert.doesNotMatch(loginSrc, /\bhint=/);
  assert.doesNotMatch(signUpSrc, /id="signup-confirm"[\s\S]*\bhint=/);
  assert.doesNotMatch(resetSrc, /id="rp-confirm"[\s\S]*\bhint=/);
  assert.doesNotMatch(changeSrc, /id="cp-current"[\s\S]*?\bhint=[\s\S]*?id="cp-new"/);
  assert.doesNotMatch(changeSrc, /id="cp-confirm"[\s\S]*\bhint=/);
});
