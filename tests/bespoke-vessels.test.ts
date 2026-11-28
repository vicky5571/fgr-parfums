import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BESPOKE_VESSELS,
  formatVesselDisplayName,
  getAllBespokeVessels,
  hasAvailableVessel,
  normalizeVesselInput,
  resetMemoryVessels,
  resolveInitialVesselSize,
  updateBespokeVesselInDatabase,
} from '../src/lib/bespoke-vessels.ts';
import { createInitialBespokeState } from '../src/lib/bespoke-reducer.ts';
import type { BespokeVesselConfig } from '../src/types/index.ts';

test('getAllBespokeVessels: returns default 30ml and 50ml vessels ready', async () => {
  resetMemoryVessels();
  const vessels = await getAllBespokeVessels();
  assert.equal(vessels.length, 2);
  assert.deepEqual(vessels[0], DEFAULT_BESPOKE_VESSELS[0]);
  assert.deepEqual(vessels[1], DEFAULT_BESPOKE_VESSELS[1]);
});

test('normalizeVesselInput: rejects invalid sizes and negative or non-finite prices', () => {
  const badSize = normalizeVesselInput({
    sizeMl: 100 as unknown as 30 | 50,
    isAvailable: true,
    priceEdp: 200000,
    priceExtrait: 250000,
  });
  assert.equal(badSize.valid, false);

  const negPrice = normalizeVesselInput({
    sizeMl: 30,
    isAvailable: true,
    priceEdp: -5000,
    priceExtrait: 250000,
  });
  assert.equal(negPrice.valid, false);

  const nanPrice = normalizeVesselInput({
    sizeMl: 50,
    isAvailable: false,
    priceEdp: Number.NaN,
    priceExtrait: 300000,
  });
  assert.equal(nanPrice.valid, false);

  const validZero = normalizeVesselInput({
    sizeMl: 30,
    isAvailable: true,
    priceEdp: 0,
    priceExtrait: 199500.4,
  });
  assert.equal(validZero.valid, true);
  if (validZero.valid) {
    assert.equal(validZero.priceEdp, 0);
    assert.equal(validZero.priceExtrait, 199500);
  }
});

test('resolveInitialVesselSize & hasAvailableVessel: handles all 4 readiness states', () => {
  const bothReady = DEFAULT_BESPOKE_VESSELS;
  assert.equal(resolveInitialVesselSize(bothReady), 50);
  assert.equal(hasAvailableVessel(bothReady), true);

  const only30Ready: BespokeVesselConfig[] = [
    { ...DEFAULT_BESPOKE_VESSELS[0], isAvailable: true },
    { ...DEFAULT_BESPOKE_VESSELS[1], isAvailable: false },
  ];
  assert.equal(resolveInitialVesselSize(only30Ready), 30);
  assert.equal(createInitialBespokeState(only30Ready).formula.vesselSize, 30);
  assert.equal(hasAvailableVessel(only30Ready), true);

  const only50Ready: BespokeVesselConfig[] = [
    { ...DEFAULT_BESPOKE_VESSELS[0], isAvailable: false },
    { ...DEFAULT_BESPOKE_VESSELS[1], isAvailable: true },
  ];
  assert.equal(resolveInitialVesselSize(only50Ready), 50);
  assert.equal(hasAvailableVessel(only50Ready), true);

  const bothOut: BespokeVesselConfig[] = DEFAULT_BESPOKE_VESSELS.map((v) => ({
    ...v,
    isAvailable: false,
  }));
  assert.equal(resolveInitialVesselSize(bothOut), 50);
  assert.equal(hasAvailableVessel(bothOut), false);
});

test('updateBespokeVesselInDatabase: updates offline memory store and resets cleanly', async () => {
  resetMemoryVessels();
  const res = await updateBespokeVesselInDatabase({
    sizeMl: 50,
    isAvailable: false,
    priceEdp: 350000,
    priceExtrait: 420000,
  });
  assert.equal(res.success, true);
  assert.equal(res.data?.isAvailable, false);
  assert.equal(res.data?.priceEdp, 350000);
  assert.equal(res.data?.priceExtrait, 420000);

  const after = await getAllBespokeVessels();
  assert.equal(after[1].isAvailable, false);
  assert.equal(after[1].priceExtrait, 420000);

  resetMemoryVessels();
  const reset = await getAllBespokeVessels();
  assert.equal(reset[1].isAvailable, true);
  assert.equal(reset[1].priceEdp, 319000);
});

test('normalizeVesselInput & updateBespokeVesselInDatabase: validates and persists label and subtitle', async () => {
  assert.equal(formatVesselDisplayName({ label: ' 30ml ', subtitle: ' Travel Pocket ' }), '30ml Travel Pocket');

  const emptyLabel = normalizeVesselInput({
    sizeMl: 30,
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
    label: '   ',
    subtitle: 'Pocket Flacon',
  });
  assert.equal(emptyLabel.valid, false);

  const emptySub = normalizeVesselInput({
    sizeMl: 30,
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
    label: '30ml',
    subtitle: '   ',
  });
  assert.equal(emptySub.valid, false);

  const longLabel = normalizeVesselInput({
    sizeMl: 30,
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
    label: 'x'.repeat(31),
    subtitle: 'Valid',
  });
  assert.equal(longLabel.valid, false);

  resetMemoryVessels();
  const renamed = await updateBespokeVesselInDatabase({
    sizeMl: 30,
    isAvailable: true,
    priceEdp: 219000,
    priceExtrait: 249000,
    label: '  30 ml  ',
    subtitle: '  Pocket Signature  ',
  });
  assert.equal(renamed.success, true);
  assert.equal(renamed.data?.label, '30 ml');
  assert.equal(renamed.data?.subtitle, 'Pocket Signature');

  // Subsequent price-only update preserves renamed label & subtitle cleanly
  const priced = await updateBespokeVesselInDatabase({
    sizeMl: 30,
    isAvailable: false,
    priceEdp: 229000,
    priceExtrait: 259000,
  });
  assert.equal(priced.data?.label, '30 ml');
  assert.equal(priced.data?.subtitle, 'Pocket Signature');

  resetMemoryVessels();
});
