import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDefaultStoreCheckoutSettings } from '../src/lib/store-settings-defaults.ts';
import {
  STORE_SETTINGS_LIMITS,
  containsEmoji,
  isValidNormalizedWhatsAppPhone,
  mapDbRowToStoreCheckoutSettings,
  normalizeStoreCheckoutSettingsInput,
  normalizeWhatsAppPhone,
} from '../src/lib/store-settings-validation.ts';

test('normalizeWhatsAppPhone & isValidNormalizedWhatsAppPhone: normalizes Indonesian 08 prefixes and strips symbols', () => {
  assert.equal(normalizeWhatsAppPhone('+62 831-4499-5745'), '6283144995745');
  assert.equal(normalizeWhatsAppPhone('0831-4499-5745'), '6283144995745');
  assert.equal(normalizeWhatsAppPhone('081234567890'), '6281234567890');
  assert.equal(isValidNormalizedWhatsAppPhone('6283144995745'), true);
  assert.equal(isValidNormalizedWhatsAppPhone('62812'), false);
  assert.equal(isValidNormalizedWhatsAppPhone('081234567890'), false);
});

test('containsEmoji & normalizeStoreCheckoutSettingsInput: enforces length caps, phone validity, and zero emojis', () => {
  const base = buildDefaultStoreCheckoutSettings();

  const valid08 = normalizeStoreCheckoutSettingsInput({
    ...base,
    phoneNumber: '0812 3456 7890',
    preOrderLeadTime: '5-7 Hari',
  });
  assert.equal(valid08.valid, true);
  if (valid08.valid) {
    assert.equal(valid08.data.phoneNumber, '6281234567890');
    assert.equal(valid08.data.preOrderLeadTime, '5-7 Hari');
  }

  assert.equal(normalizeStoreCheckoutSettingsInput({ ...base, phoneNumber: '12345' }).valid, false);
  assert.equal(normalizeStoreCheckoutSettingsInput({ ...base, phoneNumber: '001234567890' }).valid, false);

  assert.equal(containsEmoji('Hello ✨'), true);
  assert.equal(normalizeStoreCheckoutSettingsInput({ ...base, storeName: 'FGR ✨' }).valid, false);
  assert.equal(normalizeStoreCheckoutSettingsInput({ ...base, retailOrderClosing: 'Thanks 🙏' }).valid, false);
  assert.equal(
    normalizeStoreCheckoutSettingsInput({ ...base, storeName: 'S'.repeat(STORE_SETTINGS_LIMITS.storeNameMax + 1) }).valid,
    false
  );
  assert.equal(normalizeStoreCheckoutSettingsInput({ ...base, preOrderLeadTime: 'X' }).valid, false);
});

test('mapDbRowToStoreCheckoutSettings: sanitizes malformed or partial rows back to safe defaults', () => {
  const mapped = mapDbRowToStoreCheckoutSettings({
    whatsapp_phone: '0812-8888-9999',
    store_name: '  FGR Atelier  ',
    pre_order_lead_time: '',
  });
  assert.equal(mapped.phoneNumber, '6281288889999');
  assert.equal(mapped.storeName, 'FGR Atelier');
  assert.equal(mapped.preOrderLeadTime, '3-7 Hari');

  const invalidPhone = mapDbRowToStoreCheckoutSettings({ whatsapp_phone: 'bad' });
  assert.equal(invalidPhone.phoneNumber, '6282313307542');
});

import fs from 'node:fs';
import path from 'node:path';
import {
  isMissingStoreSettingsTableError,
  loadStoreCheckoutSettingsWithMeta,
  resetMemoryStoreCheckoutSettings,
  saveStoreCheckoutSettingsInDatabase,
} from '../src/lib/store-settings-data.ts';

test('store-settings-data & layout/checkout wiring: fallback detection, memory save, and ZERO hardcoded defaults in UI', async () => {
  assert.equal(isMissingStoreSettingsTableError({ code: 'PGRST205', message: '' }), true);
  assert.equal(isMissingStoreSettingsTableError({ code: '42P01', message: '' }), true);

  resetMemoryStoreCheckoutSettings();
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  try {
    const initial = await loadStoreCheckoutSettingsWithMeta();
    assert.equal(initial.fromFallback, true);
    assert.equal(initial.config.phoneNumber, '6282313307542');

    const base = buildDefaultStoreCheckoutSettings();
    const saved = await saveStoreCheckoutSettingsInDatabase({
      ...base,
      phoneNumber: '0812-3456-7890',
      storeName: 'FGR Privé Boutique',
    });
    assert.equal(saved.success, true);

    const reloaded = await loadStoreCheckoutSettingsWithMeta();
    assert.equal(reloaded.fromFallback, false);
    assert.equal(reloaded.config.phoneNumber, '6281234567890');
    assert.equal(reloaded.config.storeName, 'FGR Privé Boutique');
  } finally {
    resetMemoryStoreCheckoutSettings();
    if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevAnon !== undefined) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevAnon;
  }

  for (const rel of [
    'src/components/product/WhatsAppOrderButton.tsx',
    'src/components/cart/CartSummaryCard.tsx',
    'src/components/bespoke/BespokeCoordinator.tsx',
  ]) {
    const src = fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
    assert.doesNotMatch(src, /DEFAULT_STORE_CONFIG/);
    assert.match(src, /useStoreConfig\(\)/);
  }

  const layoutSrc = fs.readFileSync(path.join(process.cwd(), 'src/app/(storefront)/layout.tsx'), 'utf8');
  assert.match(layoutSrc, /getCachedStoreCheckoutSettings/);
  assert.match(layoutSrc, /<StoreConfigProvider/);
});
