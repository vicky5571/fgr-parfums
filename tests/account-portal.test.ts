import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type {
  BespokeVesselConfig,
  FragranceNote,
  SavedBespokeFormulaRecord,
} from '../src/types/index.ts';
import {
  MAX_SAVED_BESPOKE_FORMULAS,
  normalizeSignUpInput,
  validateFormulaName,
  validateProfileUpdateInput,
  validateSaveBespokeFormulaInput,
} from '../src/lib/account-validation.ts';
import {
  buildBespokeDraftStateFromSaved,
  evaluateSavedFormulaHealth,
} from '../src/lib/account-formulas.ts';
import {
  buildProfileUpdatePayload,
  deleteCustomerFormulaInDb,
  fetchCustomerFormulas,
  renameCustomerFormulaInDb,
  resetMemoryCustomerFormulas,
  saveCustomerFormulaInDb,
  updateOwnProfileInDb,
} from '../src/lib/account-data.ts';
import {
  confirmOfflineCustomer,
  findMemoryUserByEmail,
  isOfflineUserConfirmed,
  registerOfflineCustomer,
  resetMemoryUsers,
  verifyMemoryUserPassword,
} from '../src/lib/users-data.ts';
import { mergeRecipientDefaults } from '../src/lib/recipient-store.ts';

const SAMPLE_NOTES: FragranceNote[] = [
  { id: 'n1', name: 'Bergamot', noteCategory: 'TOP', bespokeSurcharge: 0, isBespokeActive: true },
  { id: 'n2', name: 'Jasmine', noteCategory: 'HEART', bespokeSurcharge: 0, isBespokeActive: true },
  { id: 'n3', name: 'Oud Kalimantan', noteCategory: 'BASE', bespokeSurcharge: 50000, isBespokeActive: true },
  { id: 'n4', name: 'Retired Amber', noteCategory: 'BASE', bespokeSurcharge: 0, isBespokeActive: false },
];

const SAMPLE_VESSELS: BespokeVesselConfig[] = [
  { id: 1, sizeMl: 30, label: '30ml', subtitle: 'Travel Flacon', isAvailable: true, priceEdp: 219000, priceExtrait: 249000 },
  { id: 2, sizeMl: 50, label: '50ml', subtitle: 'Standard Atelier', isAvailable: true, priceEdp: 319000, priceExtrait: 369000 },
];

async function withOfflineMode(fn: () => Promise<void>): Promise<void> {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  resetMemoryUsers();
  resetMemoryCustomerFormulas();
  try {
    await fn();
  } finally {
    resetMemoryUsers();
    resetMemoryCustomerFormulas();
    if (prevUrl !== undefined) {
      process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    }
  }
}

test('validateProfileUpdateInput & validateFormulaName: enforce lengths, optional phone, and zero-emoji constraint', () => {
  assert.equal(validateProfileUpdateInput({ fullName: 'A' }).valid, false);
  assert.equal(validateProfileUpdateInput({ fullName: 'Alya ✨' }).valid, false);
  assert.equal(
    validateProfileUpdateInput({ fullName: 'Alya Putri', phone: 'abc-not-phone' }).valid,
    false
  );
  assert.equal(
    validateProfileUpdateInput({ fullName: 'Alya Putri', phone: '123' }).valid,
    false
  );
  assert.equal(
    validateProfileUpdateInput({ fullName: 'Alya Putri', shippingAddress: 'Short' }).valid,
    false
  );
  assert.equal(
    validateProfileUpdateInput({
      fullName: 'Alya Putri',
      phone: '',
      shippingAddress: '',
      shippingNotes: 'Titip satpam',
    }).valid,
    true
  );

  const validFull = validateProfileUpdateInput({
    fullName: '  Alya Putri  ',
    phone: ' +62 812-3456-7890 ',
    shippingAddress: 'Jl. Kemang Raya No. 14, Jakarta Selatan',
    shippingNotes: 'Bel rumah sisi kiri',
  });
  assert.equal(validFull.valid, true);
  if (validFull.valid) {
    assert.equal(validFull.data.fullName, 'Alya Putri');
    assert.equal(validFull.data.phone, '+62 812-3456-7890');
  }

  assert.equal(validateFormulaName('A').valid, false);
  assert.equal(validateFormulaName('Midnight 🌸').valid, false);
  assert.equal(validateFormulaName('  Midnight Sandalwood  ').valid, true);
});

test('normalizeSignUpInput: validates name, email, password confirmation, and safe nextPath', () => {
  assert.equal(
    normalizeSignUpInput({
      fullName: 'Nadia',
      email: 'bad-email',
      password: 'Password123!',
      confirmPassword: 'Password123!',
    }).valid,
    false
  );
  assert.equal(
    normalizeSignUpInput({
      fullName: 'Nadia',
      email: 'nadia@example.com',
      password: 'Password123!',
      confirmPassword: 'DifferentPassword1!',
    }).valid,
    false
  );

  const ok = normalizeSignUpInput({
    fullName: '  Nadia Kusuma  ',
    email: '  Nadia@Example.com ',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    nextPath: 'https://evil.com',
  });
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.data.fullName, 'Nadia Kusuma');
    assert.equal(ok.data.email, 'nadia@example.com');
    assert.equal(ok.data.nextPath, null);
  }
});

test('evaluateSavedFormulaHealth & buildBespokeDraftStateFromSaved: detect live price, vessel stock, and archived notes', () => {
  const baseRecord: SavedBespokeFormulaRecord = {
    id: 'f-1',
    userId: 'u-1',
    formulaName: 'Evening Oud',
    vesselId: 2,
    vesselSize: 50,
    concentration: 'EXTRAIT_DE_PARFUM',
    topNotes: ['Bergamot'],
    heartNotes: ['Jasmine'],
    baseNotes: ['Oud Kalimantan'],
    accordProfile: 'DEEP_RESINOUS',
    ratios: { top: 15, heart: 35, base: 50 },
    boxPackaging: 'WOODEN_BOX',
    createdAt: '2026-12-03T00:00:00.000Z',
    updatedAt: '2026-12-03T00:00:00.000Z',
  };

  const healthy = evaluateSavedFormulaHealth(baseRecord, SAMPLE_NOTES, SAMPLE_VESSELS);
  assert.equal(healthy.status, 'ready');
  // 319k + 50k extrait + 50k Oud Kalimantan + 0 wooden box = 419k
  assert.equal(healthy.currentTotal, 419000);
  assert.deepEqual(healthy.missingNotes, []);

  const archived = evaluateSavedFormulaHealth(
    { ...baseRecord, baseNotes: ['Retired Amber'] },
    SAMPLE_NOTES,
    SAMPLE_VESSELS
  );
  assert.equal(archived.status, 'notes_archived');
  assert.deepEqual(archived.missingNotes, ['Retired Amber']);

  const outVessels: BespokeVesselConfig[] = [
    SAMPLE_VESSELS[0],
    { ...SAMPLE_VESSELS[1], isAvailable: false },
  ];
  const noVessel = evaluateSavedFormulaHealth(baseRecord, SAMPLE_NOTES, outVessels);
  assert.equal(noVessel.status, 'vessel_unavailable');

  const repairedDraft = buildBespokeDraftStateFromSaved(
    { ...baseRecord, baseNotes: ['Retired Amber', 'Oud Kalimantan'] },
    SAMPLE_NOTES,
    outVessels
  );
  assert.ok(repairedDraft);
  assert.equal(repairedDraft.formula.vesselId, 1);
  assert.deepEqual(repairedDraft.formula.baseNotes, ['Oud Kalimantan']);
  assert.equal(repairedDraft.step, 4);
});

test('account-data: column whitelist, 20-formula cap, rename/delete CRUD, and offline customer signup', async () => {
  await withOfflineMode(async () => {
    const payload = buildProfileUpdatePayload({
      fullName: 'Atelier Collector',
      phone: '+628123456789',
      shippingAddress: 'Jl. Dharmawangsa VIII No. 12, Jakarta',
      shippingNotes: 'Gate B',
    });
    assert.deepEqual(
      Object.keys(payload).sort(),
      ['default_shipping_address', 'default_shipping_notes', 'full_name', 'phone', 'updated_at']
    );

    const customer = findMemoryUserByEmail('customer@fgrparfums.com')!;
    const profRes = await updateOwnProfileInDb(customer.id, {
      fullName: 'Updated Collector',
      phone: '081234567890',
      shippingAddress: 'Jl. Senopati No. 88, Jakarta Selatan',
      shippingNotes: 'Resepsionis lobi',
    });
    assert.equal(profRes.success, true);
    const updatedCustomer = findMemoryUserByEmail('customer@fgrparfums.com')!;
    assert.equal(updatedCustomer.role, 'customer');
    assert.equal(updatedCustomer.fullName, 'Updated Collector');
    assert.equal(updatedCustomer.phone, '081234567890');

    const sampleFormula = {
      vesselId: 2 as const,
      vesselSize: 50,
      concentration: 'EAU_DE_PARFUM' as const,
      topNotes: ['Bergamot'],
      heartNotes: ['Jasmine'],
      baseNotes: ['Oud Kalimantan'],
      accordProfile: 'BALANCED_HARMONY' as const,
      ratios: { top: 25, heart: 45, base: 30 },
      boxPackaging: 'WOODEN_BOX' as const,
    };

    for (let i = 1; i <= MAX_SAVED_BESPOKE_FORMULAS; i += 1) {
      const saved = await saveCustomerFormulaInDb(customer.id, {
        formulaName: `Formula ${i}`,
        formula: sampleFormula,
      });
      assert.equal(saved.success, true);
    }

    const overflow = await saveCustomerFormulaInDb(customer.id, {
      formulaName: 'Formula 21',
      formula: sampleFormula,
    });
    assert.equal(overflow.success, false);

    const listed = await fetchCustomerFormulas(customer.id);
    assert.equal(listed.formulas.length, MAX_SAVED_BESPOKE_FORMULAS);

    const targetId = listed.formulas[0].id;
    const renamed = await renameCustomerFormulaInDb(customer.id, targetId, 'Renamed Nocturne');
    assert.equal(renamed.success, true);
    assert.equal(renamed.data?.formulaName, 'Renamed Nocturne');

    const deleted = await deleteCustomerFormulaInDb(customer.id, targetId);
    assert.equal(deleted.success, true);
    assert.equal((await fetchCustomerFormulas(customer.id)).formulas.length, MAX_SAVED_BESPOKE_FORMULAS - 1);

    // Offline self-service signup creates unconfirmed customer account cleanly
    const reg = registerOfflineCustomer('newbuyer@example.com', 'New Buyer', 'SecurePass1!');
    assert.equal(reg.role, 'customer');
    assert.equal(isOfflineUserConfirmed('newbuyer@example.com'), false);
    assert.equal(verifyMemoryUserPassword('newbuyer@example.com', 'SecurePass1!'), true);

    const confirmedEmail = confirmOfflineCustomer(reg.confirmToken);
    assert.equal(confirmedEmail, 'newbuyer@example.com');
    assert.equal(isOfflineUserConfirmed('newbuyer@example.com'), true);
  });
});

test('mergeRecipientDefaults: populates only blank fields without overwriting user edits', () => {
  const mergedEmpty = mergeRecipientDefaults(
    { customerName: '', shippingAddress: '', notes: '' },
    {
      fullName: 'Alya Putri',
      phone: '+6281234',
      shippingAddress: 'Jl. Kemang No. 10, Jakarta Selatan',
      shippingNotes: 'Titip security',
    }
  );
  assert.deepEqual(mergedEmpty, {
    customerName: 'Alya Putri',
    shippingAddress: 'Jl. Kemang No. 10, Jakarta Selatan',
    notes: 'Titip security',
  });

  const mergedPartial = mergeRecipientDefaults(
    { customerName: 'Budi Manual', shippingAddress: '', notes: 'Kado ulang tahun' },
    {
      fullName: 'Alya Putri',
      phone: '',
      shippingAddress: 'Jl. Kemang No. 10, Jakarta Selatan',
      shippingNotes: 'Titip security',
    }
  );
  assert.deepEqual(mergedPartial, {
    customerName: 'Budi Manual',
    shippingAddress: 'Jl. Kemang No. 10, Jakarta Selatan',
    notes: 'Kado ulang tahun',
  });
});

test('validateSaveBespokeFormulaInput: accepts WOODEN_BOX and rejects legacy packaging values', () => {
  const baseInput = {
    formulaName: 'Nocturne Blend',
    formula: {
      vesselId: 2 as const,
      vesselSize: 50,
      concentration: 'EXTRAIT_DE_PARFUM' as const,
      topNotes: ['Bergamot'],
      heartNotes: ['Jasmine'],
      baseNotes: ['Oud Kalimantan'],
      accordProfile: 'BALANCED_HARMONY' as const,
      ratios: { top: 25, heart: 45, base: 30 },
      boxPackaging: 'WOODEN_BOX' as const,
    },
  };
  assert.equal(validateSaveBespokeFormulaInput(baseInput).valid, true);

  const rejected = validateSaveBespokeFormulaInput({
    ...baseInput,
    formula: {
      ...baseInput.formula,
      boxPackaging: 'LEGACY_TIER' as unknown as 'WOODEN_BOX',
    },
  });
  assert.deepEqual(rejected, { valid: false, error: 'Invalid box packaging selection.' });
});

test('static storefront pages stay cookie-less while client prefill & admin Option A header stay modular', () => {
  const root = process.cwd();
  for (const rel of [
    'src/app/(storefront)/page.tsx',
    'src/app/(storefront)/catalog/page.tsx',
    'src/app/(storefront)/bespoke/page.tsx',
    'src/app/(storefront)/cart/page.tsx',
  ]) {
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(src, /resolveAuthenticatedActor|next\/headers|cookies\(/, `${rel} must remain cookie-less`);
  }

  const adminLayout = fs.readFileSync(path.join(root, 'src/app/admin/layout.tsx'), 'utf8');
  assert.doesNotMatch(adminLayout, /flex-wrap/);
  const headerControls = fs.readFileSync(path.join(root, 'src/components/admin/AdminHeaderControls.tsx'), 'utf8');
  assert.match(headerControls, /<AdminAccountMenu/);
});
