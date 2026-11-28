import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BESPOKE_VESSELS,
  formatVesselDisplayName,
  getAllBespokeVessels,
  hasAvailableVessel,
  normalizeVesselInput,
  resetMemoryVessels,
  resolveInitialVessel,
  resolveInitialVesselSize,
  updateBespokeVesselInDatabase,
} from '../src/lib/bespoke-vessels.ts';
import { createInitialBespokeState } from '../src/lib/bespoke-reducer.ts';
import type { BespokeVesselConfig, BespokeVesselId } from '../src/types/index.ts';

test('getAllBespokeVessels: returns default slot 1 (30ml) and slot 2 (50ml) ready', async () => {
  resetMemoryVessels();
  const vessels = await getAllBespokeVessels();
  assert.equal(vessels.length, 2);
  assert.deepEqual(vessels[0], DEFAULT_BESPOKE_VESSELS[0]);
  assert.deepEqual(vessels[1], DEFAULT_BESPOKE_VESSELS[1]);
});

test('normalizeVesselInput: rejects invalid slot ids, size bounds, decimals, and negative prices', () => {
  const badSlot = normalizeVesselInput({
    id: 3 as unknown as BespokeVesselId,
    isAvailable: true,
    priceEdp: 200000,
    priceExtrait: 250000,
  });
  assert.equal(badSlot.valid, false);

  const tooSmall = normalizeVesselInput({
    id: 1,
    sizeMl: 4,
    isAvailable: true,
    priceEdp: 200000,
    priceExtrait: 250000,
  });
  assert.equal(tooSmall.valid, false);

  const tooLarge = normalizeVesselInput({
    id: 2,
    sizeMl: 501,
    isAvailable: true,
    priceEdp: 200000,
    priceExtrait: 250000,
  });
  assert.equal(tooLarge.valid, false);

  const decimalSize = normalizeVesselInput({
    id: 1,
    sizeMl: 35.5,
    isAvailable: true,
    priceEdp: 200000,
    priceExtrait: 250000,
  });
  assert.equal(decimalSize.valid, false);

  const negPrice = normalizeVesselInput({
    id: 1,
    isAvailable: true,
    priceEdp: -5000,
    priceExtrait: 250000,
  });
  assert.equal(negPrice.valid, false);

  const nanPrice = normalizeVesselInput({
    id: 2,
    isAvailable: false,
    priceEdp: Number.NaN,
    priceExtrait: 300000,
  });
  assert.equal(nanPrice.valid, false);

  const validDerived = normalizeVesselInput({
    id: 1,
    sizeMl: 35,
    isAvailable: true,
    priceEdp: 0,
    priceExtrait: 199500.4,
    subtitle: '  Pocket Edition ',
  });
  assert.equal(validDerived.valid, true);
  if (validDerived.valid) {
    assert.equal(validDerived.sizeMl, 35);
    assert.equal(validDerived.label, '35ml');
    assert.equal(validDerived.subtitle, 'Pocket Edition');
    assert.equal(validDerived.priceEdp, 0);
    assert.equal(validDerived.priceExtrait, 199500);
  }
});

test('resolveInitialVessel & hasAvailableVessel: handles all 4 readiness states with custom sizes', () => {
  const bothReady = DEFAULT_BESPOKE_VESSELS;
  assert.equal(resolveInitialVesselSize(bothReady), 50);
  assert.equal(resolveInitialVessel(bothReady).id, 2);
  assert.equal(hasAvailableVessel(bothReady), true);

  const onlySlot1Ready: BespokeVesselConfig[] = [
    { ...DEFAULT_BESPOKE_VESSELS[0], sizeMl: 35, label: '35ml', isAvailable: true },
    { ...DEFAULT_BESPOKE_VESSELS[1], isAvailable: false },
  ];
  assert.equal(resolveInitialVesselSize(onlySlot1Ready), 35);
  const state = createInitialBespokeState(onlySlot1Ready);
  assert.equal(state.formula.vesselId, 1);
  assert.equal(state.formula.vesselSize, 35);
  assert.equal(hasAvailableVessel(onlySlot1Ready), true);

  const onlySlot2Ready: BespokeVesselConfig[] = [
    { ...DEFAULT_BESPOKE_VESSELS[0], isAvailable: false },
    { ...DEFAULT_BESPOKE_VESSELS[1], sizeMl: 60, label: '60ml', isAvailable: true },
  ];
  assert.equal(resolveInitialVesselSize(onlySlot2Ready), 60);
  assert.equal(resolveInitialVessel(onlySlot2Ready).id, 2);
  assert.equal(hasAvailableVessel(onlySlot2Ready), true);

  const bothOut: BespokeVesselConfig[] = DEFAULT_BESPOKE_VESSELS.map((v) => ({
    ...v,
    isAvailable: false,
  }));
  assert.equal(resolveInitialVesselSize(bothOut), 50);
  assert.equal(hasAvailableVessel(bothOut), false);
});

test('updateBespokeVesselInDatabase: enforces duplicate sizeMl guard and preserves size/name on price edits', async () => {
  resetMemoryVessels();

  const duplicate = await updateBespokeVesselInDatabase({
    id: 1,
    sizeMl: 50,
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
    subtitle: 'Travel Flacon',
  });
  assert.equal(duplicate.success, false);
  assert.match(duplicate.error ?? '', /50ml sudah digunakan/);

  assert.equal(formatVesselDisplayName({ label: ' 35ml ', subtitle: ' Pocket Signature ' }), '35ml Pocket Signature');

  const resized = await updateBespokeVesselInDatabase({
    id: 1,
    sizeMl: 35,
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
    subtitle: '  Pocket Signature  ',
  });
  assert.equal(resized.success, true);
  assert.equal(resized.data?.id, 1);
  assert.equal(resized.data?.sizeMl, 35);
  assert.equal(resized.data?.label, '35ml');
  assert.equal(resized.data?.subtitle, 'Pocket Signature');

  const priced = await updateBespokeVesselInDatabase({
    id: 1,
    isAvailable: false,
    priceEdp: 229000,
    priceExtrait: 259000,
  });
  assert.equal(priced.success, true);
  assert.equal(priced.data?.sizeMl, 35);
  assert.equal(priced.data?.label, '35ml');
  assert.equal(priced.data?.subtitle, 'Pocket Signature');
  assert.equal(priced.data?.isAvailable, false);
  assert.equal(priced.data?.priceEdp, 229000);

  const after = await getAllBespokeVessels();
  assert.equal(after[0].sizeMl, 35);
  assert.equal(after[0].label, '35ml');

  resetMemoryVessels();
  const reset = await getAllBespokeVessels();
  assert.equal(reset[0].sizeMl, 30);
  assert.equal(reset[1].sizeMl, 50);
  assert.equal(reset[1].priceEdp, 319000);
});
