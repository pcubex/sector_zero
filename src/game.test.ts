import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPAIGN_KEY,
  CELL_OBSTACLE,
  CELL_TOWER,
  CELL_WALL,
  COLS,
  EXIT,
  LEGACY_CAMPAIGN_KEY,
  LEGACY_MISSION_SAVE_KEY,
  MISSION_SAVE_KEY,
  ROWS,
  SPAWN,
  type SavedMission,
  type Tower,
} from './game/types.ts';
import {
  loadCampaignData,
  loadSavedMission,
  resetAllProgress,
  saveCampaignStar,
  saveEndlessBest,
  writeSavedMission,
  type StorageLike,
} from './game/storage.ts';
import {
  applyFusion,
  buildWaveQueue,
  calculateStars,
  canTargetEnemy,
  getAdjacencyBuffs,
  getAvailableFusions,
  getPowerNodes,
  getTowerSellValue,
  getWaveMutator,
  isPowerNode,
  nextTargetPriority,
  ELITE_SCHEDULE,
  getHpScale,
  isAirWave,
} from './game/config.ts';
import { createGridForSector, getSectorConfig } from './game/levels.ts';
import { getLang, sectorName, setLang, t, tn, towerName, translateReason } from './game/i18n.ts';
import { TOWER_DEFS } from './game/config.ts';
import {
  checkPlacement,
  computeDistanceField,
  getEnemyExitDistance,
  reconstructPath,
} from './game/pathfinding.ts';

test('All 10 Campaign Sectors and Endless mode initialize with valid BFS paths around obstacles', () => {
  for (const id of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const grid = createGridForSector(id);
    const dist = computeDistanceField(grid);
    assert.ok(Number.isFinite(dist[SPAWN.r][SPAWN.c]), `Sector ${id} must have finite path`);
    const pathPts = reconstructPath(dist, SPAWN.c, SPAWN.r);
    assert.ok(pathPts && pathPts.length >= 15, `Sector ${id} path should reconstruct cleanly`);
    assert.equal(pathPts[0].c, SPAWN.c);
    assert.equal(pathPts[0].r, SPAWN.r);
    assert.equal(pathPts[pathPts.length - 1].c, EXIT.c);
    assert.equal(pathPts[pathPts.length - 1].r, EXIT.r);
  }
});

test('Anti-blocking rejects natural obstacles and choke-point sealoffs in Sector 5', () => {
  const grid = createGridForSector(5); // Hive Core leaves (4,7) and (5,7) open

  // Cannot place on pre-placed obstacle (0,7)
  const onObs = checkPlacement(grid, 0, 7, []);
  assert.equal(onObs.valid, false);
  assert.match(onObs.reason, /obstacle/i);

  // Placing on (4,7) leaves (5,7) open -> valid
  assert.equal(checkPlacement(grid, 4, 7, []).valid, true);
  grid[7][4] = CELL_WALL;

  // Now placing on (5,7) would completely seal row 7 -> must be rejected
  const sealed = checkPlacement(grid, 5, 7, []);
  assert.equal(sealed.valid, false);
  assert.match(sealed.reason, /Blocks route/i);
});

test('Anti-blocking rejects trapping active Xenos', () => {
  const grid = createGridForSector(1);
  grid[3][1] = CELL_WALL;
  grid[3][3] = CELL_WALL;
  grid[2][2] = CELL_WALL;

  const xenos = [{ x: 2.5, y: 3.5, dead: false }];
  const res = checkPlacement(grid, 2, 4, xenos);
  assert.equal(res.valid, false);
  assert.match(res.reason, /trap/i);
});

test('Tech Fusion transforms Tier 1 host into Tier 2 turret and partner into Barricade', () => {
  const grid = createGridForSector(1);
  grid[4][4] = CELL_TOWER;
  grid[6][6] = CELL_TOWER;

  const towers: Tower[] = [
    { c: 4, r: 4, type: 'plasma', level: 1, isTemp: false, cooldown: 0 },
    { c: 6, r: 6, type: 'cryo', level: 2, isTemp: false, cooldown: 0 },
    { c: 2, r: 2, type: 'gatling', level: 1, isTemp: true, cooldown: 0 },
  ];

  // Acid Mist = plasma + cryo
  const avail = getAvailableFusions(towers, '6,6');
  assert.equal(avail.length, 1);
  assert.equal(avail[0].id, 'acid_mist');

  const res = applyFusion(grid, towers, 'acid_mist', '6,6');
  assert.ok(res);
  assert.equal(res.host.c, 6);
  assert.equal(res.host.r, 6);
  assert.equal(res.host.type, 'acid_mist');
  assert.equal(res.refundGold, 25);
  assert.equal(grid[4][4], CELL_WALL);
  assert.equal(grid[6][6], CELL_TOWER);
});

test('Campaign wave structure and star calculations match specification', () => {
  // Sector lengths: 10 / 15 / 17 / 18 / 20 waves, boss only on the final one
  const lengths: Record<number, number> = { 1: 10, 2: 15, 3: 17, 4: 18, 5: 20, 6: 15, 7: 16, 8: 17, 9: 18, 10: 22 };
  for (const [id, total] of Object.entries(lengths)) {
    const sid = Number(id);
    assert.equal(getSectorConfig(sid).totalWaves, total);
    assert.equal(buildWaveQueue(total - 1, sid).some((e) => e.kind === 'boss'), false);
    assert.equal(
      buildWaveQueue(total, sid).filter((e) => e.kind === 'boss').length,
      sid === 5 || sid === 10 ? 2 : 1
    );
  }

  // Star rating thresholds
  assert.equal(calculateStars(20, 20), 3);
  assert.equal(calculateStars(19, 20), 2);
  assert.equal(calculateStars(10, 20), 2);
  assert.equal(calculateStars(9, 20), 1);
  assert.equal(calculateStars(0, 20), 0);
});

test('Elite enemies debut on their unlock wave and carry their abilities', () => {
  for (const elite of ELITE_SCHEDULE) {
    const before = buildWaveQueue(elite.unlockWave - 1, 10).some((e) => e.kind === elite.kind);
    const debut = buildWaveQueue(elite.unlockWave, 10).filter((e) => e.kind === elite.kind);
    assert.equal(before, false, `${elite.kind} must not appear before wave ${elite.unlockWave}`);
    assert.ok(debut.length >= 3, `${elite.kind} must be featured on its debut wave`);
  }
  const armored = buildWaveQueue(5, 5).find((e) => e.kind === 'armored')!;
  assert.ok((armored.armor ?? 0) > 0);
  const burrower = buildWaveQueue(8, 5).find((e) => e.kind === 'burrower')!;
  assert.ok((burrower.armor ?? 0) > 0);
  const splitter = buildWaveQueue(9, 5).find((e) => e.kind === 'splitter')!;
  assert.equal(splitter.splits, 3);
  assert.ok((splitter.splitHp ?? 0) > 0);
  assert.ok((buildWaveQueue(11, 5).find((e) => e.kind === 'medic')!.heal ?? 0) > 0);
  assert.ok((buildWaveQueue(7, 5).find((e) => e.kind === 'regen')!.regen ?? 0) > 0);
});

test('Long campaigns use a gentler HP curve and every wave is spawnable', () => {
  // Last wave of the longest sector should stay in the same ballpark as before (~11-14x base).
  const finalScale = getHpScale(20, 5);
  assert.ok(finalScale > 9 && finalScale < 16, `final scale ${finalScale}`);
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    const total = getSectorConfig(id).totalWaves;
    let prev = 0;
    for (let w = 1; w <= total; w++) {
      const q = buildWaveQueue(w, id);
      assert.ok(q.length >= 8, `sector ${id} wave ${w} has enemies`);
      assert.ok(q.every((e) => e.hp > 0 && e.speed > 0 && e.interval >= 0));
      const s = getHpScale(w, id);
      assert.ok(s > prev);
      prev = s;
    }
  }
});

test('Ukrainian localisation covers towers, sectors, placeholders and plurals', () => {
  setLang('uk');
  assert.equal(getLang(), 'uk');
  for (const id of Object.keys(TOWER_DEFS)) {
    assert.notEqual(towerName(id), `tower.${id}.name`, `tower ${id} has a UK name`);
  }
  for (const id of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    assert.ok(!sectorName(id).startsWith('sec.'), `sector ${id} has a UK name`);
  }
  // Ukrainian plural categories: 1 / 2-4 / 5-20 / 21 / 22
  const w = (n: number): string => tn('sector.waves', n);
  assert.equal(w(1), '1 хвиля');
  assert.equal(w(2), '2 хвилі');
  assert.equal(w(5), '5 хвиль');
  assert.equal(w(11), '11 хвиль');
  assert.equal(w(21), '21 хвиля');
  assert.equal(w(22), '22 хвилі');
  assert.equal(t('cta.send', { n: 7 }), 'ЗАПУСТИТИ ХВИЛЮ 7');
  assert.equal(t('btn.salvage', { n: 3 }), 'Розібрати 3кр');
  assert.equal(t('btn.sell', { n: 15 }), 'Продати +15кр');
  assert.equal(t('unit.rng'), 'ДАЛЬН');
  assert.equal(t('unit.spd'), 'ШВ');
  assert.equal(t('unit.sec'), 'с');
  assert.equal(translateReason('Would trap active Xenos'), 'Це замурує ксеносів на полі');

  setLang('en');
  assert.equal(tn('sector.waves', 1), '1 Wave');
  assert.equal(tn('sector.waves', 9), '9 Waves');
  assert.equal(t('btn.salvage', { n: 3 }), 'Salvage 3g');
  assert.equal(t('btn.sell', { n: 15 }), 'Sell +15g');
  assert.equal(t('unit.rng'), 'RNG');
  assert.equal(t('unit.spd'), 'SPD');
  assert.equal(t('unit.sec'), 's');
  assert.equal(translateReason('Would trap active Xenos'), 'Would trap active Xenos');
});

test('Target modes, air waves, and expanded 16-tower arsenal are consistent', () => {
  assert.equal(Object.keys(TOWER_DEFS).length, 16);
  assert.equal(canTargetEnemy('ground', false), true);
  assert.equal(canTargetEnemy('ground', true), false);
  assert.equal(canTargetEnemy('air', true), true);
  assert.equal(canTargetEnemy('air', false), false);
  assert.equal(canTargetEnemy('both', true), true);
  assert.equal(canTargetEnemy('both', false), true);

  assert.equal(TOWER_DEFS.mortar.targets, 'ground');
  assert.equal(TOWER_DEFS.orbital_strike.targets, 'ground');
  assert.equal(TOWER_DEFS.sam.targets, 'air');
  assert.equal(TOWER_DEFS.flak_storm.targets, 'air');
  assert.equal(TOWER_DEFS.sky_shield.targets, 'air');
  assert.equal(TOWER_DEFS.laser.targets, 'both');
  assert.equal(TOWER_DEFS.ion_beam.targets, 'both');
  assert.equal(TOWER_DEFS.frost_shard.targets, 'both');

  assert.equal(isAirWave(5, 1), false);
  assert.equal(isAirWave(6, 1), true);
  assert.ok(buildWaveQueue(6, 1).some((e) => e.flying && e.kind === 'wasp'));
  assert.ok(buildWaveQueue(14, 10).some((e) => e.flying && e.kind === 'drake'));
});

test('Tower sell refund returns half of base cost plus upgrades', () => {
  const mkTower = (type: Tower['type'], level: number): Tower => ({
    c: 0,
    r: 0,
    type,
    level,
    isTemp: false,
    cooldown: 0,
    angle: 0,
    recoil: 0,
  });

  // Tier 1: base 30, upgrades [25, 45]
  assert.equal(getTowerSellValue(mkTower('plasma', 1)), 15);
  assert.equal(getTowerSellValue(mkTower('plasma', 2)), 27);
  assert.equal(getTowerSellValue(mkTower('plasma', 3)), 50);

  // Tier 2: base 60, upgrades [45, 75]
  assert.equal(getTowerSellValue(mkTower('railgun', 1)), 30);
  assert.equal(getTowerSellValue(mkTower('railgun', 2)), 52);
  assert.equal(getTowerSellValue(mkTower('railgun', 3)), 90);
});

test('Target priority cycling and adjacency buffs work as expected', () => {
  assert.equal(nextTargetPriority(undefined), 'strong');
  assert.equal(nextTargetPriority('strong'), 'close');
  assert.equal(nextTargetPriority('close'), 'last');
  assert.equal(nextTargetPriority('last'), 'first');

  const center: Tower = { c: 3, r: 3, type: 'gatling', level: 1, isTemp: false, cooldown: 0 };
  const cryoAdj: Tower = { c: 3, r: 4, type: 'cryo', level: 1, isTemp: false, cooldown: 0 };
  const plasmaAdj: Tower = { c: 4, r: 3, type: 'plasma', level: 1, isTemp: false, cooldown: 0 };
  const far: Tower = { c: 6, r: 6, type: 'cryo', level: 1, isTemp: false, cooldown: 0 };
  const buffs = getAdjacencyBuffs(center, [center, cryoAdj, plasmaAdj, far]);
  assert.equal(buffs.cryoNeighbors, 1);
  assert.equal(buffs.hasteNeighbors, 1);
  assert.ok(Math.abs(buffs.dmgMul - 1.12) < 1e-6);
  assert.ok(Math.abs(buffs.rateMul - 1.1) < 1e-6);
});

test('Wave mutators cycle deterministically on every 3rd wave', () => {
  assert.equal(getWaveMutator(1).id, 'none');
  assert.equal(getWaveMutator(2).id, 'none');
  assert.equal(getWaveMutator(3).id, 'armored_convoy');
  assert.equal(getWaveMutator(6).id, 'ion_storm');
  assert.equal(getWaveMutator(9).id, 'overclock_rush');
  assert.equal(getWaveMutator(12).id, 'armored_convoy');
});

test('Power nodes exist on all sectors 0-10 without colliding with obstacles, spawn, or exit', () => {
  for (let s = 0; s <= 10; s++) {
    const grid = createGridForSector(s);
    const nodes = getPowerNodes(s);
    assert.ok(nodes.length >= 2, `Sector ${s} should have at least 2 power nodes`);
    for (const n of nodes) {
      assert.ok(n.c >= 0 && n.c < COLS && n.r >= 0 && n.r < ROWS, `Node (${n.c},${n.r}) in bounds for sector ${s}`);
      assert.equal(isPowerNode(s, n.c, n.r), true);
      assert.ok(!(n.c === SPAWN.c && n.r === SPAWN.r), `Node (${n.c},${n.r}) must not be on SPAWN in sector ${s}`);
      assert.ok(!(n.c === EXIT.c && n.r === EXIT.r), `Node (${n.c},${n.r}) must not be on EXIT in sector ${s}`);
      assert.notEqual(
        grid[n.r][n.c],
        CELL_OBSTACLE,
        `Node (${n.c},${n.r}) must not collide with obstacle in sector ${s}`
      );
    }
    assert.equal(isPowerNode(s, 0, 0), false);
  }
});

test('getEnemyExitDistance returns finite Euclidean distance for flyers and BFS distance for ground units', () => {
  const grid = createGridForSector(3); // Cryo Trench has ice obstacles at (3,5..9) and (6,5..9)
  grid[5][2] = CELL_WALL;
  const dist = computeDistanceField(grid);

  const flyerOverObstacle = getEnemyExitDistance({ x: 3.5, y: 6.5, flying: true }, dist);
  assert.ok(Number.isFinite(flyerOverObstacle));
  assert.ok(Math.abs(flyerOverObstacle - Math.hypot(EXIT.c + 0.5 - 3.5, EXIT.r + 0.5 - 6.5)) < 1e-6);

  const groundOpen = getEnemyExitDistance({ x: SPAWN.c + 0.5, y: SPAWN.r + 0.5, flying: false }, dist);
  assert.equal(groundOpen, dist[SPAWN.r][SPAWN.c]);

  const groundFallback = getEnemyExitDistance({ x: 3.5, y: 6.5, flying: false }, dist);
  assert.ok(Number.isFinite(groundFallback));
  assert.ok(groundFallback > COLS * ROWS);
});

test('storage module handles campaign stars, endless best, mission priority, legacy migration, and reset', () => {
  const createMemStorage = (): StorageLike & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => {
        data.set(k, v);
      },
      removeItem: (k) => {
        data.delete(k);
      },
    };
  };

  const mem = createMemStorage();
  assert.deepEqual(loadCampaignData(mem), { stars: {}, endlessBest: 1 });

  // Campaign stars keep maximum and ignore sector 0
  saveCampaignStar(0, 3, mem);
  saveCampaignStar(2, 2, mem);
  saveCampaignStar(2, 1, mem);
  saveCampaignStar(2, 3, mem);
  assert.deepEqual(loadCampaignData(mem).stars, { 2: 3 });

  saveEndlessBest(4, mem);
  saveEndlessBest(2, mem);
  saveEndlessBest(9, mem);
  assert.equal(loadCampaignData(mem).endlessBest, 9);

  // Mission save/load preserves tower priority and rejects dead saves
  const sampleMission: SavedMission = {
    sectorId: 3,
    phase: 'BUILD_READY',
    wave: 5,
    lives: 18,
    gold: 75,
    kills: 40,
    speed: 2,
    grid: createGridForSector(3),
    towers: [{ c: 2, r: 4, type: 'laser', level: 2, isTemp: false, priority: 'strong' }],
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftIndex: 5,
  };
  writeSavedMission(sampleMission, mem);
  const loaded = loadSavedMission(mem);
  assert.ok(loaded);
  assert.equal(loaded.towers[0].priority, 'strong');

  writeSavedMission({ ...sampleMission, lives: 0 }, mem);
  assert.equal(loadSavedMission(mem), null);

  // Legacy key migration
  const legacyMem = createMemStorage();
  legacyMem.setItem(LEGACY_CAMPAIGN_KEY, JSON.stringify({ stars: { 1: 3 }, endlessBest: 12 }));
  legacyMem.setItem(LEGACY_MISSION_SAVE_KEY, JSON.stringify(sampleMission));
  const migratedCampaign = loadCampaignData(legacyMem);
  assert.deepEqual(migratedCampaign, { stars: { 1: 3 }, endlessBest: 12 });
  assert.equal(legacyMem.getItem(LEGACY_CAMPAIGN_KEY), null);
  assert.ok(legacyMem.getItem(CAMPAIGN_KEY));

  const migratedMission = loadSavedMission(legacyMem);
  assert.ok(migratedMission);
  assert.equal(migratedMission.sectorId, 3);
  assert.equal(legacyMem.getItem(LEGACY_MISSION_SAVE_KEY), null);
  assert.ok(legacyMem.getItem(MISSION_SAVE_KEY));

  resetAllProgress(legacyMem);
  assert.equal(legacyMem.getItem(CAMPAIGN_KEY), null);
  assert.equal(legacyMem.getItem(MISSION_SAVE_KEY), null);
});
