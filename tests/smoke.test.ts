import test from 'node:test';
import assert from 'node:assert/strict';
import { AVAILABILITY_STATUSES, GENDERS, GENDER_CATEGORIES } from '../src/types/index.ts';

test('Smoke Test: Core Domain SSOT constants', () => {
  assert.equal(AVAILABILITY_STATUSES.length, 3);
  assert.ok(AVAILABILITY_STATUSES.includes('IN_STOCK'));
  assert.ok(AVAILABILITY_STATUSES.includes('OUT_OF_STOCK'));
  assert.ok(AVAILABILITY_STATUSES.includes('PRE_ORDER'));

  assert.equal(GENDERS.length, 3);
  assert.ok(GENDERS.includes('UNISEX'));
  assert.ok(GENDERS.includes('MEN'));
  assert.ok(GENDERS.includes('WOMEN'));

  assert.equal(GENDER_CATEGORIES.length, 3);
  assert.ok(GENDER_CATEGORIES.includes('UNISEX'));
  assert.ok(GENDER_CATEGORIES.includes('MEN'));
  assert.ok(GENDER_CATEGORIES.includes('WOMEN'));
});
