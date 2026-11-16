import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEmail,
  validatePassword,
  isDevSetupDone,
  setDevSetupDone,
} from '../src/lib/auth-state.ts';

test('validateEmail: rejects empty and malformed emails', () => {
  assert.equal(validateEmail(''), false);
  assert.equal(validateEmail('admin'), false);
  assert.equal(validateEmail('admin@'), false);
  assert.equal(validateEmail('admin@domain'), false);
  assert.equal(validateEmail('admin@frgparfume.com'), true);
  assert.equal(validateEmail('  owner@fragrance.co.id  '), true);
});

test('validatePassword: enforces minimum 8 characters constraint', () => {
  const emptyRes = validatePassword('');
  assert.equal(emptyRes.valid, false);

  const shortRes = validatePassword('1234567');
  assert.equal(shortRes.valid, false);
  assert.ok(shortRes.error?.includes('8 karakter'));

  const validRes = validatePassword('secretPass123');
  assert.equal(validRes.valid, true);
});

test('auth-state: correctly tracks dev setup completion status', () => {
  setDevSetupDone(false);
  assert.equal(isDevSetupDone(), false);

  setDevSetupDone(true);
  assert.equal(isDevSetupDone(), true);

  // Reset for other tests
  setDevSetupDone(false);
});
