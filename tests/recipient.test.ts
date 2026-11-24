import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeRecipientInput,
  validateRecipientDetails,
} from '../src/lib/recipient-store.ts';

test('sanitizeRecipientInput: truncates text at maxLength while keeping multiline addresses', () => {
  const multilineAddress = 'Jl. Senopati No. 12\nKebayoran Baru, Jakarta Selatan';
  assert.equal(sanitizeRecipientInput(multilineAddress, 300), multilineAddress);
  assert.equal(sanitizeRecipientInput('Aditya Pratama Putra', 14), 'Aditya Pratama');
});

test('validateRecipientDetails: rejects empty or too-short customerName and shippingAddress', () => {
  const emptyResult = validateRecipientDetails({
    customerName: '',
    shippingAddress: '',
    notes: '',
  });
  assert.equal(emptyResult.valid, false);
  assert.equal(
    emptyResult.errors.customerName,
    'Nama pemesan wajib diisi (minimal 2 karakter).'
  );
  assert.equal(
    emptyResult.errors.shippingAddress,
    'Alamat pengiriman lengkap wajib diisi (minimal Kota, Kecamatan & Jalan).'
  );

  const paddedShortResult = validateRecipientDetails({
    customerName: '  A ',
    shippingAddress: '  Jl. Aja  ',
    notes: '   ',
  });
  assert.equal(paddedShortResult.valid, false);
  assert.ok(paddedShortResult.errors.customerName);
  assert.ok(paddedShortResult.errors.shippingAddress);
});

test('validateRecipientDetails: accepts valid trimmed fields and optional notes', () => {
  const minValid = validateRecipientDetails({
    customerName: 'Bo',
    shippingAddress: 'Jl. Dago 1',
  });
  assert.equal(minValid.valid, true);
  assert.deepEqual(minValid.errors, {});

  const fullValid = validateRecipientDetails({
    customerName: '  Aditya Pratama  ',
    shippingAddress: 'Jl. Senopati No. 12\nJakarta Selatan',
    notes: 'Titip satpam lobi',
  });
  assert.equal(fullValid.valid, true);
  assert.deepEqual(fullValid.errors, {});
});
