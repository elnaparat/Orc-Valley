import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialMap,
  tillTile,
  waterTile,
  plantSeedOnTile,
  harvestTile,
  advanceMapDay,
  createOrcMob,
  formatGameClock,
  addOrIncrementHotbarItem,
  placeFenceOnTile,
  trampleCropOnTile,
  isTileWalkable,
  INITIAL_HOTBAR,
} from './rules';

test('tilling, watering, planting, growing, and harvesting a parsnip crop works end-to-end', () => {
  const map = createInitialMap();
  let tile = map[13][7];
  assert.equal(tile.type, 'dirt');
  assert.equal(tile.crop, undefined);

  // 1. Till soil
  const tillRes = tillTile(tile);
  assert.equal(tillRes.changed, true);
  tile = tillRes.updated;
  assert.equal(tile.type, 'tilled');

  // 2. Plant parsnip seed (needs 2 watered days)
  const plantRes = plantSeedOnTile(tile, 'parsnip');
  assert.equal(plantRes.planted, true);
  tile = plantRes.updated;
  assert.equal(tile.crop?.type, 'parsnip');
  assert.equal(tile.crop?.stage, 0);

  // 3. Water tile on Day 1
  const waterRes1 = waterTile(tile);
  assert.equal(waterRes1.changed, true);
  map[13][7] = waterRes1.updated;

  // 4. Advance to Day 2
  const day2Map = advanceMapDay(map);
  tile = day2Map[13][7];
  assert.equal(tile.crop?.daysGrown, 1);
  assert.equal(tile.crop?.stage, 1);
  assert.equal(tile.type, 'tilled');

  // 5. Water tile on Day 2 and advance to Day 3
  day2Map[13][7] = waterTile(tile).updated;
  const day3Map = advanceMapDay(day2Map);
  tile = day3Map[13][7];
  assert.equal(tile.crop?.daysGrown, 2);
  assert.equal(tile.crop?.stage, 3);

  // 6. Harvest mature parsnip
  const harv = harvestTile(tile);
  assert.equal(harv.harvested, 'parsnip');
  assert.equal(harv.updated.crop, undefined);
});

test('unwatered crops do not advance growth stage overnight', () => {
  const map = createInitialMap();
  let tile = tillTile(map[13][6]).updated;
  tile = plantSeedOnTile(tile, 'pumpkin').updated;
  map[13][6] = tile;

  const nextDayMap = advanceMapDay(map);
  assert.equal(nextDayMap[13][6].crop?.daysGrown, 0);
  assert.equal(nextDayMap[13][6].crop?.stage, 0);
});

test('Orc Scout, Orc Shaman, Orc Brute, and Warchief initialize with distinct stats', () => {
  const scout = createOrcMob('s1', 'scout', 20, 10);
  const shaman = createOrcMob('sh1', 'shaman', 22, 10);
  const brute = createOrcMob('b1', 'brute', 24, 10);
  const warchief = createOrcMob('w1', 'warchief', 28, 12);

  assert.ok(warchief.maxHp > brute.maxHp);
  assert.ok(brute.maxHp > scout.maxHp);
  assert.ok(scout.maxHp > shaman.maxHp);
  assert.ok(scout.speed > brute.speed);
});

test('wood fence placement blocks movement and night Orc crop trampling clears unfenced crops', () => {
  const map = createInitialMap();
  const dirtTile = map[13][14];
  const fenceRes = placeFenceOnTile(dirtTile);
  assert.equal(fenceRes.placed, true);
  assert.equal(fenceRes.updated.type, 'fence');
  assert.equal(isTileWalkable(fenceRes.updated), false);

  // Crop trampling test
  const plantedTile = plantSeedOnTile(tillTile(map[13][12]).updated, 'parsnip').updated;
  assert.ok(plantedTile.crop);
  const trampled = trampleCropOnTile(plantedTile);
  assert.equal(trampled.trampled, true);
  assert.equal(trampled.updated.crop, undefined);
});

test('formatGameClock identifies dusk and night orc raids properly', () => {
  const morning = formatGameClock(420); // 7:00 AM
  assert.equal(morning.timeString, '7:00 AM');
  assert.equal(morning.phaseLabel, 'DAWN');
  assert.equal(morning.isNightRaid, false);

  const evening = formatGameClock(1170); // 7:30 PM
  assert.equal(evening.timeString, '7:30 PM');
  assert.equal(evening.phaseLabel, 'DUSK');
  assert.equal(evening.isNightRaid, true);
});

test('hotbar item increment and consumption updates counts accurately', () => {
  const updated = addOrIncrementHotbarItem(INITIAL_HOTBAR, 'seed_parsnip', -1);
  const parsnipSlot = updated.find((s) => s.id === 'seed_parsnip');
  assert.equal(parsnipSlot?.count, 5);
});
