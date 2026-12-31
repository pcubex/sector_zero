import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ABILITY_LOADOUT_KEY,
  AUTO_WAVE_BOSS_DELAY_SEC,
  AUTO_WAVE_DELAY_SEC,
  AUTO_WAVE_KEY,
  BASE_ELEMENTS,
  CAMPAIGN_KEY,
  CELL_EMPTY,
  CELL_OBSTACLE,
  CELL_TEMP,
  CELL_TOWER,
  CELL_WALL,
  CLASSIC_SECTOR_COUNT,
  COLS,
  DAILY_SECTOR_ID,
  DIFFICULTY_KEY,
  EXIT,
  LEGACY_CAMPAIGN_KEY,
  LEGACY_MISSION_SAVE_KEY,
  MISSION_SAVE_KEY,
  PREFERRED_MODE_KEY,
  ROWS,
  SEEN_THREATS_KEY,
  SPAWN,
  TUTORIAL_DONE_KEY,
  type CampaignData,
  type ContractId,
  type Enemy,
  type FusionId,
  type GridPoint,
  type SavedMission,
  type ThreatKind,
  type Tower,
  type TowerId,
} from './game/types.ts';
import {
  CLASSIC_BUILD_ORDER,
  MAZE_DRAFT_ELEMENTS,
  type BarricadeTier,
  type ClassicBarricade,
  type LabAllocations,
} from './game/types.ts';
import {
  BARRICADE_DEFS,
  BARRICADE_MAX_EARLY,
  BARRICADE_MAX_LATE,
  BARRICADE_PLACE_COOLDOWN_SEC,
  BARRICADE_TIERS,
  ENEMY_BARRICADE_DPS,
  canEnemyBypassBarricade,
  findBlockingBarricadeForEnemy,
  getBarricadeAt,
  getBarricadeMaxHp,
  getBarricadePlaceCooldown,
  getBarricadeRepairCost,
  getBarricadeSalvageValue,
  getEnemyBarricadeDps,
  getMaxBarricadesForClassicMap,
  isClassicRoadTile,
  placeBarricade,
  removeBarricade,
  repairBarricade,
  stepBarricadeCombat,
  upgradeBarricade,
} from './game/barricades.ts';
import {
  CLASSIC_HIGH_GROUND_SPLASH_MUL,
  CLASSIC_LOW_GROUND_RANGE_MUL,
  CLASSIC_LOW_GROUND_SPLASH_MUL,
  HIGH_GROUND_RANGE_TOWERS,
  LOW_GROUND_RANGE_PENALTY_TOWERS,
  TERRAIN_SPLASH_TOWERS,
  getClassicTerrainTowerMods,
} from './game/classic.ts';
import {
  CLASSIC_TOWER_COSTS,
  SEISMIC_BURROWER_ARMOR_IGNORE_PCT,
  SEISMIC_BURROWER_DAMAGE_MUL,
  getSeismicHitMods,
  getTowerStats,
} from './game/config.ts';
import {
  getBarricadeIconUrl,
  getBarricadeSpriteFilename,
  getTowerIconUrl,
} from './game/sprites.ts';
import { renderBarricadeIconHtml, renderTowerIconHtml } from './game/ui.ts';
import {
  createAnalyticsService,
  normalizeAdPlacement,
  type AnalyticsDocumentLike,
  type AnalyticsScriptElementLike,
  type AnalyticsWindowLike,
} from './game/analytics.ts';
import {
  CODEX_TABS,
  buildCodexAbilityEntries,
  buildCodexBossEntries,
  buildCodexDirectiveEntries,
  buildCodexEnemyEntries,
  buildCodexSynergyEntries,
  buildCodexTowerEntries,
  getCodexBossResist,
  getCodexDirectiveSchedule,
  getCodexMechanicsData,
  isCodexTab,
} from './game/codex.ts';
import {
  ACID_STATUS_DURATION,
  GRAVITY_STATUS_DURATION,
  OVERHEAT_MAX_BURN_TIMER,
  SYNERGY_DEFS,
  SYNERGY_LIST,
  applyOverheatBurnExtension,
  evaluateTowerSynergy,
  resolveConductiveChainLimit,
  type SynergyTargetSnapshot,
} from './game/synergies.ts';
import {
  ALL_ENEMY_VARIANT_KEYS,
  ENEMY_SPRITE_FRAMES,
  TOWER_SPRITE_FRAMES,
  getEnemySpriteFilename,
  getTowerSpriteFilename,
} from './game/sprites.ts';
import {
  AEGIS_WALKER_DIRECT_DAMAGE_MUL,
  ARMORED_HUSK_ARMOR_PCT,
  ARMORED_HUSK_FLAT_BLOCK,
  ARMORED_HUSK_SHELL_RATIO,
  ARMORED_HUSK_STRIPPED_SPEED_MUL,
  BANDED_ELITE_SCHEDULE,
  BILE_SPORE_DURATION_SEC,
  BILE_SPORE_RADIUS,
  BILE_SPORE_SLOW_PCT,
  BOSS_DEFS,
  BOSS_KINDS,
  CHRONO_ALLY_HASTE_MUL,
  CHRONO_ALLY_HASTE_SEC,
  CHRONO_ALLY_RADIUS,
  CHRONO_HEAL_RATIO,
  CHRONO_REWIND_TILES,
  DREAD_BURROWER_BURROW_HP_RATIO,
  DREAD_BURROWER_EXIT_SURFACE_DIST,
  DREAD_BURROWER_SURFACE_HP_RATIO,
  DROP_CARRIER_MAX_TROOPS,
  DROP_CARRIER_MIN_TROOPS,
  DUAL_BOSS_SPAWN_INTERVAL_SEC,
  INSANE_DUAL_BOSS_HP_MUL,
  MINI_BOSS_KINDS,
  PHASE_STALKER_CYCLE_SEC,
  PHASE_STALKER_DURATION_SEC,
  PHASE_STALKER_ENERGY_DAMAGE_MUL,
  SHIELD_REGEN_DELAY_SEC,
  SHIELD_REGEN_RATE,
  SHIELD_WEAVER_SHIELD_RATIO,
  SPLITTER_CHILD_COUNT,
  THREAT_KINDS,
  applyChronoAllyHaste,
  applyShieldedDamage,
  canTowerTargetOrDamageBurrowed,
  checkDreadBurrowerExitSurface,
  evaluateBileCarrierSporeCloud,
  evaluateBossPhaseTransition,
  getAegisWalkerDamageMod,
  getMiniBossGoldReward,
  getBossEnrageSpeedMul,
  getBossKindForLevel,
  getBossWaveKinds,
  getEnemyChronoHasteMul,
  getMiniBossKindForWave,
  getPhaseStalkerDamageMod,
  getProgressionBand,
  getTowerSporeSlowMul,
  isBossKind,
  isEnemyBurrowed,
  isMiniBossKind,
  pickFirstUnseenThreat,
  rewindChronoWeaver,
  stepBossPeriodicAbility,
  stepEnemyShield,
  stepPhaseStalker,
} from './game/enemies.ts';
import {
  CLASSIC_HIGH_GROUND_RANGE_MUL,
  CLASSIC_MAPS,
  CLASSIC_OVERCHARGE_RATE_MUL,
  clearClassicDebris,
  createClassicSplitChildParams,
  createGridForClassicMap,
  findNearestClassicPathWaypoint,
  getClassicEnemyExitDistance,
  getClassicMapByParam,
  getClassicMapConfig,
  getClassicMapOrderIndex,
  getClassicPadBaseType,
  getClassicPadBonuses,
  getClassicPadClearCost,
  getClassicPadEffectiveType,
  getClassicWaveActivePathIndices,
  getNextClassicMap,
  getPrevClassicMap,
  getUniqueClassicPortals,
  hasHighAndLowGroundTowers,
  isClassicDebrisBlocked,
  spawnClassicEnemyInit,
  stepClassicEnemyMovement,
  validateClassicMap,
} from './game/classic.ts';
import {
  CLASSIC_STAR_UNLOCK_THRESHOLDS,
  DIFFICULTY_UNLOCK_STARS,
  getClassicMapLockStatus,
  getDifficultyLockStatus,
  getMazeSectorLockStatus,
  isUnlockAllEnabled,
  resolveUnlockedDifficulty,
} from './game/progression.ts';
import {
  FALLBACK_BGM_URL,
  MUSIC_BASE_VOLUME,
  MUSIC_PAUSE_DUCK_MUL,
  SFX_COOLDOWNS_MS,
  computeTargetMusicVolume,
  createAudioController,
  getMusicTrackUrl,
  resolveMusicTrackUrl,
} from './game/audio.ts';
import {
  MIDGAME_AD_COOLDOWN_MS,
  REVIVE_LIVES_RESTORED,
  canDoubleVictoryReward,
  canRerollDirectives,
  canShowMidgameAd,
  canUseRevive,
  computeReviveLives,
  createAdsController,
  detectAdPlatform,
  filterEnemiesAfterRevive,
  isCrazyGamesSdkActive,
  isDebugAdsAllowed,
  rerollDirectiveChoices,
  type AdsWindowLike,
} from './game/ads.ts';
import {
  ABILITY_DEFS,
  ABILITY_IDS,
  AEGIS_DURATION_SEC,
  AEGIS_SHIELD_CHARGES,
  DEFAULT_ABILITY_LOADOUT,
  OVERCLOCK_DURATION_SEC,
  absorbLifeLossWithAegis,
  canActivateAbility,
  getAbilityCooldown,
  getOverclockRateMul,
  getSupplyDropGold,
  sanitizeAbilityLoadout,
  selectAbilityInLoadout,
} from './game/abilities.ts';
import {
  CLOUD_VALUE_LIMIT,
  createCrazyGamesCloudStorage,
  createProgressStore,
  deserializeMissionEnvelope,
  getCompletedBattlesCount,
  incrementCompletedBattlesCount,
  loadAbilityLoadout,
  loadAutoWavePref,
  loadCampaignData,
  loadDifficultyPref,
  loadPreferredMode,
  loadSavedMission,
  loadSeenThreats,
  loadTutorialDone,
  markThreatSeen,
  mergeCampaignData,
  reconcileSavedMission,
  resetAllProgress,
  resolveCloudStorage,
  saveAbilityLoadout,
  saveAutoWavePref,
  saveCampaignStar,
  saveDifficultyPref,
  saveEndlessBest,
  savePreferredMode,
  saveTutorialDone,
  serializeMissionForCloud,
  writeSavedMission,
  type StorageLike,
} from './game/storage.ts';
import {
  WEEKLY_REWARD_STARS,
  WEEKLY_SECTOR_ID,
  WEEKLY_SPLASH_BASE_TOWERS,
  WEEKLY_STAGE_COUNT,
  applyWeeklyStageClear,
  getUtcIsoWeekKey,
  getWeeklyBarricadeModifiers,
  getWeeklyOdysseySpec,
  isTowerAllowedInWeekly,
  isValidIsoWeekKey,
} from './game/weekly.ts';
import {
  SHARE_CARD_FILENAME,
  buildShareCardModel,
  shareOrDownloadResultCard,
} from './game/shareCard.ts';
import { getBarricadeBuildCost } from './game/barricades.ts';
import {
  buildShareUrl,
  buildTelegramShareLink,
  computeTelegramInsets,
  formatShareResultText,
  getLaunchMode,
  isCloudStorageSupported,
  type CloudStorageLike,
  type TelegramWebApp,
} from './game/telegram.ts';
import {
  DAILY_BOSS_POOL,
  DAILY_MODIFIERS,
  DAILY_TOTAL_WAVES,
  generateDailySector,
  getDailyClassicSpec,
  getDailyDirectiveRng,
  rollDailyDraftLevels,
  rollDailyDraftQueue,
} from './game/daily.ts';
import {
  CONTRACT_CATEGORIES,
  CONTRACT_DEFS,
  CONTRACT_IDS,
  evaluateContracts,
  mergeContracts,
} from './game/contracts.ts';
import {
  ALL_ENEMY_KINDS,
  BOSS_PHASE2_HP_RATIO,
  BOSS_PHASE2_STUN_COUNT,
  BOSS_PHASE2_STUN_SEC,
  BOSS_PHASE2_SURGE_SEC,
  BOSS_PHASE2_ESCORT_COUNT,
  CLASSIC_EVOLUTION_BASE_COST,
  CLASSIC_T2_SELL_BASE,
  EMP_BASE_DMG,
  EMP_FREEZE_SEC,
  EMP_WAVE_DMG_STEP,
  ENEMY_BASE_STATS,
  FUSION_RECIPES,
  applyFreezeToEnemy,
  applyFusion,
  applySlowToEnemy,
  buildWaveQueue,
  buyClassicTower,
  calculateStars,
  canAutoStartWave,
  canCallWaveEarly,
  canTargetEnemy,
  computeDirectDamage,
  computeEarlyWaveBonus,
  computeWaveClearGold,
  evolveClassicTower,
  getAdjacencyBuffs,
  getAvailableFusions,
  getClassicEvolutionCost,
  getClassicEvolutions,
  getClassicTowerCost,
  getClassicWavePortalPreviews,
  getDifficultyConfig,
  getEffectiveTotalWaves,
  getEffectiveWavesBeforeBoss,
  getFeaturedElite,
  getInterWaveDelaySec,
  getMvpTower,
  getNextUnclearedLevel,
  getNextWaveComposition,
  getNextWavePreview,
  getPowerNodes,
  getSectorSpeedScale,
  getStartingMaxLives,
  getTowerSellValue,
  getWaveMutator,
  isMixedAirWave,
  isPowerNode,
  isPreFirstWave,
  nextGameSpeed,
  nextTargetPriority,
  recordTowerDamage,
  triggerBossPhase2IfReady,
  undoLastDraftPod,
  ELITE_SCHEDULE,
  getHpScale,
  isAirWave,
} from './game/config.ts';
import {
  CAMPAIGN_DIRECTIVE_WAVES,
  DAILY_DIRECTIVE_WAVES,
  DIRECTIVE_IDS,
  ENDLESS_DIRECTIVE_INTERVAL,
  FIELD_REPAIR_IMMEDIATE_LIVES,
  computeDirectiveModifiers,
  getEffectiveTowerRange,
  getFortifiedWallDamageMul,
  rollDirectiveChoices,
  shouldOfferDirective,
} from './game/directives.ts';
import {
  DIFFICULTY_LAB_MULTIPLIERS,
  LAB_BRANCHES,
  LAB_BRANCH_IDS,
  LAB_LEVEL_COSTS,
  LAB_MAX_LEVEL,
  LAB_PERKS,
  LAB_PERK_IDS,
  computeKillBountyGold,
  computeLabBonuses,
  getAvailableStars,
  getBossDamageMultiplier,
  getDifficultyLabMultiplier,
  getLabBranchLevels,
  getLabPointsFromDifficultyStars,
  getMapStars,
  getModeStarsTotalForDifficulty,
  getContractBonusStars,
  MAX_CONTRACT_BONUS_STARS,
  getEarnedStarsTotal,
  getEffectiveEarlyWaveBonus,
  getEffectiveEmpCooldown,
  getEffectivePowerNodeRateMul,
  getEffectiveWallRemoveCost,
  getPerkNextCost,
  getPerkSpentStars,
  getSpentStars,
  getTotalLabStarBudget,
  respecLab,
  sanitizeLabAllocations,
  upgradeLabPerk,
} from './game/meta.ts';
import { SECTORS, createGridForSector, getSectorConfig } from './game/levels.ts';
import {
  LANGS,
  getLang,
  getRawTranslation,
  getTranslationKeys,
  matchLocale,
  sectorName,
  setLang,
  t,
  tn,
  towerName,
  translateReason,
} from './game/i18n.ts';
import { TOWER_DEFS } from './game/config.ts';
import { canShowPwaInstallPrompt, detectPwaPlatform } from './pwa.ts';
import {
  checkPlacement,
  computeDistanceField,
  findNearestWalkableMazeCell,
  getEnemyExitDistance,
  reconstructPath,
} from './game/pathfinding.ts';

test('All 15 Campaign Sectors and Endless mode initialize with valid BFS paths around obstacles', () => {
  for (const id of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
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
    { c: 4, r: 4, type: 'plasma', level: 1, isTemp: false, cooldown: 0, totalDamage: 120, kills: 3 },
    { c: 6, r: 6, type: 'cryo', level: 2, isTemp: false, cooldown: 0, totalDamage: 80, kills: 2 },
    { c: 2, r: 2, type: 'gatling', level: 1, isTemp: true, cooldown: 0, totalDamage: 0, kills: 0 },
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
  assert.equal(res.host.totalDamage, 200);
  assert.equal(res.host.kills, 5);
  assert.equal(res.refundGold, 25);
  assert.equal(grid[4][4], CELL_WALL);
  assert.equal(grid[6][6], CELL_TOWER);
});

test('Campaign wave structure and star calculations match specification', () => {
  // Sector lengths: 10 / 15 / 17 / 18 / 20 waves, boss only on the final one
  const lengths: Record<number, number> = {
    1: 10, 2: 15, 3: 17, 4: 18, 5: 20,
    6: 15, 7: 16, 8: 17, 9: 18, 10: 22,
    11: 14, 12: 15, 13: 16, 14: 17, 15: 18,
  };
  for (const [id, total] of Object.entries(lengths)) {
    const sid = Number(id);
    assert.equal(getSectorConfig(sid).totalWaves, total);
    assert.equal(buildWaveQueue(total - 1, sid).some((e) => isBossKind(e.kind)), false);
    assert.equal(
      buildWaveQueue(total, sid).filter((e) => isBossKind(e.kind)).length,
      sid === 5 || sid === 10 || sid === 14 || sid === 15 ? 2 : 1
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
  assert.equal(
    new Set(BANDED_ELITE_SCHEDULE.map((e) => e.unlockWave)).size,
    BANDED_ELITE_SCHEDULE.length,
    'Every elite must have a unique unlockWave'
  );
  // Verify each elite in a sector where it is unlocked and its unlockWave is a ground wave.
  for (const elite of BANDED_ELITE_SCHEDULE) {
    const testSector = elite.kind === 'armored' || elite.kind === 'regen' ? 10 : 13;
    const before = buildWaveQueue(elite.unlockWave - 1, testSector).some((e) => e.kind === elite.kind);
    const debut = buildWaveQueue(elite.unlockWave, testSector).filter((e) => e.kind === elite.kind);
    assert.equal(before, false, `${elite.kind} must not appear before wave ${elite.unlockWave}`);
    assert.ok(debut.length >= 2, `${elite.kind} must be featured on its debut wave`);
  }
  const armored = buildWaveQueue(4, 10).find((e) => e.kind === 'armored')!;
  assert.equal(armored.armorPct, ARMORED_HUSK_ARMOR_PCT);
  assert.equal(armored.armor, ARMORED_HUSK_FLAT_BLOCK);
  assert.ok((armored.armorHp ?? 0) > 0);
  const carrier = buildWaveQueue(5, 13).find((e) => e.kind === 'drop_carrier')!;
  assert.equal(carrier.flying, true);
  assert.ok((carrier.dropCount ?? 0) >= DROP_CARRIER_MIN_TROOPS && (carrier.dropCount ?? 0) <= DROP_CARRIER_MAX_TROOPS);
  const splitter = buildWaveQueue(6, 13).find((e) => e.kind === 'splitter')!;
  assert.equal(splitter.splits, SPLITTER_CHILD_COUNT);
  assert.ok((splitter.splitHp ?? 0) > 0);
  const weaver = buildWaveQueue(7, 13).find((e) => e.kind === 'shield_weaver')!;
  assert.ok((weaver.shield ?? 0) > 0);
  assert.equal(weaver.shieldRegenDelay, SHIELD_REGEN_DELAY_SEC);
  assert.ok((buildWaveQueue(8, 10).find((e) => e.kind === 'regen')!.regen ?? 0) > 0);
  assert.ok((buildWaveQueue(9, 13).find((e) => e.kind === 'burrower')!.armor ?? 0) > 0);
  assert.ok((buildWaveQueue(11, 13).find((e) => e.kind === 'medic')!.heal ?? 0) > 0);
  const juggernaut = buildWaveQueue(13, 13).find((e) => e.kind === 'juggernaut')!;
  assert.equal(juggernaut.armorPct, 0.35);
});

test('Rebalanced campaign HP curve scales late sectors strongly and every wave is spawnable', () => {
  // With HP_GROWTH_CAMPAIGN = 1.16 and S5 hpMult = 1.45, wave 20 is ~24.4x base.
  const finalScale = getHpScale(20, 5);
  assert.ok(finalScale > 20 && finalScale < 30, `final scale ${finalScale}`);
  // Sector 10 final wave dual Matriarch bosses should total ~70k-95k HP on Normal.
  const s10TotalWaves = getSectorConfig(10).totalWaves;
  const s10Bosses = buildWaveQueue(s10TotalWaves, 10, 'normal').filter((e) => isBossKind(e.kind));
  assert.equal(s10Bosses.length, 2);
  const totalBossHp = s10Bosses.reduce((sum, b) => sum + b.hp, 0);
  assert.ok(totalBossHp >= 70000 && totalBossHp <= 95000, `S10 dual boss HP ${totalBossHp}`);
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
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
  for (const id of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) {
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

test('Target modes, air waves, and expanded 18-tower arsenal are consistent', () => {
  assert.equal(Object.keys(TOWER_DEFS).length, 18);
  assert.equal(canTargetEnemy('ground', false), true);
  assert.equal(canTargetEnemy('ground', true), false);
  assert.equal(canTargetEnemy('air', true), true);
  assert.equal(canTargetEnemy('air', false), false);
  assert.equal(canTargetEnemy('both', true), true);
  assert.equal(canTargetEnemy('both', false), true);

  assert.equal(TOWER_DEFS.mortar.targets, 'ground');
  assert.equal(TOWER_DEFS.orbital_strike.targets, 'ground');
  assert.equal(TOWER_DEFS.seismic_thumper.targets, 'ground');
  assert.equal(TOWER_DEFS.thermite_mortar.targets, 'ground');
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
    totalDamage: 0,
    kills: 0,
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

  const center: Tower = { c: 3, r: 3, type: 'gatling', level: 1, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 };
  const cryoAdj: Tower = { c: 3, r: 4, type: 'cryo', level: 1, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 };
  const plasmaAdj: Tower = { c: 4, r: 3, type: 'plasma', level: 1, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 };
  const far: Tower = { c: 6, r: 6, type: 'cryo', level: 1, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 };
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

test('Power nodes exist on all sectors 0-15 without colliding with obstacles, spawn, or exit', () => {
  for (let s = 0; s <= 15; s++) {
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
  assert.deepEqual(migratedCampaign, {
    stars: { 1: 3 },
    starsByDifficulty: { normal: { 1: 3 } },
    endlessBest: 12,
  });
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

function createMemStorage(): StorageLike & { data: Map<string, string> } {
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
}

function createMockCloud(initial: Record<string, string> = {}): CloudStorageLike & {
  data: Map<string, string>;
  failReads: boolean;
  failWrites: boolean;
  writeCount: number;
} {
  const data = new Map<string, string>(Object.entries(initial));
  const cloud = {
    data,
    failReads: false,
    failWrites: false,
    writeCount: 0,
    async getItems(keys: string[]): Promise<Record<string, string>> {
      if (cloud.failReads) throw new Error('cloud read offline');
      const out: Record<string, string> = {};
      for (const k of keys) out[k] = data.get(k) ?? '';
      return out;
    },
    async setItem(key: string, value: string): Promise<boolean> {
      if (cloud.failWrites) throw new Error('cloud write offline');
      cloud.writeCount += 1;
      data.set(key, value);
      return true;
    },
    async removeItems(keys: string[]): Promise<boolean> {
      if (cloud.failWrites) throw new Error('cloud remove offline');
      for (const k of keys) data.delete(k);
      return true;
    },
  };
  return cloud;
}

test('isCloudStorageSupported gates plain browser, old Telegram versions, and valid 6.9+ WebApp', () => {
  const baseCs = {
    setItem: () => {},
    getItem: () => {},
    getItems: () => {},
    removeItem: () => {},
  };
  const plainBrowser: TelegramWebApp = {
    initData: '',
    platform: 'unknown',
    ready: () => {},
    expand: () => {},
    CloudStorage: baseCs,
  };
  assert.equal(isCloudStorageSupported(null), false);
  assert.equal(isCloudStorageSupported(plainBrowser), false);

  const oldTelegram: TelegramWebApp = {
    initData: 'user=123',
    platform: 'ios',
    isVersionAtLeast: () => false,
    ready: () => {},
    expand: () => {},
    CloudStorage: baseCs,
  };
  assert.equal(isCloudStorageSupported(oldTelegram), false);

  const validTelegram: TelegramWebApp = {
    initData: 'user=123',
    platform: 'android',
    isVersionAtLeast: (v) => v === '6.9',
    ready: () => {},
    expand: () => {},
    CloudStorage: baseCs,
  };
  assert.equal(isCloudStorageSupported(validTelegram), true);
});

test('compact v2 mission codec round-trips, supports v1 and tombstones, and fits 80 towers in 4096 chars', () => {
  const grid = createGridForSector(4);
  grid[5][2] = CELL_TOWER;
  grid[6][2] = CELL_WALL;
  const mission: SavedMission = {
    sectorId: 4,
    phase: 'BUILD_READY',
    wave: 7,
    lives: 19,
    gold: 210,
    kills: 55,
    speed: 2,
    grid,
    towers: [
      { c: 2, r: 5, type: 'ion_beam', level: 3, isTemp: false, priority: 'strong' },
      { c: 3, r: 5, type: 'frost_shard', level: 2, isTemp: true, priority: 'close' },
    ],
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftIndex: 5,
    updatedAt: 1700000005000,
  };

  const encoded = serializeMissionForCloud(mission);
  assert.ok(encoded.length < 400, `Expected compact mission < 400 chars, got ${encoded.length}`);
  const decoded = deserializeMissionEnvelope(encoded);
  assert.equal(decoded.clearedAt, 0);
  assert.deepEqual(decoded.mission, mission);

  // Tombstone
  const tomb = deserializeMissionEnvelope(JSON.stringify({ clearedAt: 1700000010000 }));
  assert.equal(tomb.mission, null);
  assert.equal(tomb.clearedAt, 1700000010000);

  // Legacy v1 fallback
  const v1 = deserializeMissionEnvelope(JSON.stringify(mission));
  assert.equal(v1.clearedAt, 0);
  assert.deepEqual(v1.mission, mission);

  // Invalid / empty string
  assert.deepEqual(deserializeMissionEnvelope(''), { mission: null, clearedAt: 0 });
  assert.deepEqual(deserializeMissionEnvelope('{bad'), { mission: null, clearedAt: 0 });

  // 80-tower worst-case stress test with longest tower ID & priority
  const heavyTowers = Array.from({ length: 80 }, (_, i) => ({
    c: i % COLS,
    r: Math.floor(i / COLS),
    type: 'orbital_strike' as const,
    level: 5,
    isTemp: false,
    priority: 'strong' as const,
  }));
  const heavyEncoded = serializeMissionForCloud({ ...mission, towers: heavyTowers });
  assert.ok(
    heavyEncoded.length <= CLOUD_VALUE_LIMIT,
    `80-tower mission exceeded ${CLOUD_VALUE_LIMIT} chars: ${heavyEncoded.length}`
  );
});

test('mergeCampaignData handles migration, union-max, and cloud/local resetAt tombstones', () => {
  // Empty cloud pushes existing local progress
  const m1 = mergeCampaignData({ stars: { 1: 2 }, endlessBest: 5, updatedAt: 100 }, null);
  assert.equal(m1.pushToCloud, true);
  assert.equal(m1.writeToLocal, false);

  // Empty local adopts cloud progress
  const m2 = mergeCampaignData(
    { stars: {}, endlessBest: 1 },
    { stars: { 1: 3, 2: 2 }, endlessBest: 8, updatedAt: 200 }
  );
  assert.equal(m2.writeToLocal, true);
  assert.equal(m2.pushToCloud, false);
  assert.deepEqual(m2.merged.stars, { 1: 3, 2: 2 });
  assert.equal(m2.merged.endlessBest, 8);

  // Union-max across two devices
  const m3 = mergeCampaignData(
    { stars: { 1: 3, 2: 1 }, endlessBest: 6, updatedAt: 300 },
    { stars: { 1: 2, 3: 3 }, endlessBest: 9, updatedAt: 250 }
  );
  assert.equal(m3.writeToLocal, true);
  assert.equal(m3.pushToCloud, true);
  assert.deepEqual(m3.merged.stars, { 1: 3, 2: 1, 3: 3 });
  assert.equal(m3.merged.endlessBest, 9);

  // Cloud resetAt newer than local updates clears stale local progress
  const m4 = mergeCampaignData(
    { stars: { 1: 3 }, endlessBest: 10, updatedAt: 500 },
    { stars: {}, endlessBest: 1, resetAt: 600, updatedAt: 600 }
  );
  assert.equal(m4.writeToLocal, true);
  assert.equal(m4.pushToCloud, false);
  assert.deepEqual(m4.merged.stars, {});
  assert.equal(m4.merged.endlessBest, 1);
  assert.equal(m4.merged.resetAt, 600);

  // Local resetAt newer than cloud updates clears stale cloud progress
  const m5 = mergeCampaignData(
    { stars: {}, endlessBest: 1 },
    { stars: { 1: 3, 2: 3 }, endlessBest: 12, updatedAt: 500 },
    700
  );
  assert.equal(m5.writeToLocal, false);
  assert.equal(m5.pushToCloud, true);
  assert.deepEqual(m5.merged.stars, {});
  assert.equal(m5.merged.endlessBest, 1);
  assert.equal(m5.merged.resetAt, 700);

  // Equal resetAt on local meta and cloud still clears stale pre-reset local stars
  const m6 = mergeCampaignData(
    { stars: { 1: 3 }, endlessBest: 99, updatedAt: 650 },
    { stars: {}, endlessBest: 1, resetAt: 700, updatedAt: 700 },
    700
  );
  assert.equal(m6.writeToLocal, true);
  assert.equal(m6.pushToCloud, false);
  assert.deepEqual(m6.merged.stars, {});
  assert.equal(m6.merged.endlessBest, 1);
  assert.equal(m6.merged.resetAt, 700);
});

test('reconcileSavedMission handles timestamps, tiebreaks, and cloud/local tombstones', () => {
  const mk = (wave: number, kills: number, updatedAt: number): SavedMission => ({
    sectorId: 2,
    phase: 'BUILD_READY',
    wave,
    lives: 18,
    gold: 90,
    kills,
    speed: 1,
    grid: createGridForSector(2),
    towers: [],
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftIndex: 5,
    updatedAt,
  });

  // Newer cloud wins
  const r1 = reconcileSavedMission(mk(2, 10, 100), 0, mk(3, 20, 200), 0);
  assert.equal(r1.writeToLocal, true);
  assert.equal(r1.winner?.wave, 3);

  // Equal timestamp breaks ties by wave then kills
  const r2 = reconcileSavedMission(mk(4, 30, 200), 0, mk(4, 15, 200), 0);
  assert.equal(r2.pushToCloud, true);
  assert.equal(r2.winner?.kills, 30);

  // Newer cloud tombstone clears stale local mission
  const r3 = reconcileSavedMission(mk(5, 40, 300), 0, null, 400);
  assert.equal(r3.clearLocal, true);
  assert.equal(r3.winner, null);

  // Newer local tombstone clears stale cloud mission
  const r4 = reconcileSavedMission(null, 500, mk(5, 40, 300), 0);
  assert.equal(r4.clearCloud, true);
  assert.equal(r4.winner, null);
});

test('createProgressStore syncs, guards mid-sync mutations, cancels debounced pushes on clear, resets, and falls back offline', async () => {
  let clock = 1000;
  const mem = createMemStorage();
  const cloudMission: SavedMission = {
    sectorId: 2,
    phase: 'BUILD_READY',
    wave: 4,
    lives: 17,
    gold: 110,
    kills: 28,
    speed: 1,
    grid: createGridForSector(2),
    towers: [{ c: 3, r: 4, type: 'laser', level: 2, isTemp: false, priority: 'strong' }],
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftIndex: 5,
    updatedAt: 900,
  };
  const cloud = createMockCloud({
    [CAMPAIGN_KEY]: JSON.stringify({ stars: { 1: 3, 2: 2 }, endlessBest: 11, updatedAt: 900 }),
    [MISSION_SAVE_KEY]: serializeMissionForCloud(cloudMission),
  });
  const statuses: string[] = [];
  const store = createProgressStore({
    storage: mem,
    cloud,
    debounceMs: 25,
    now: () => ++clock,
    onStatusChange: (s) => statuses.push(s),
  });

  // Boot sync pulls cloud campaign + mission into empty local storage
  const sync1 = await store.syncFromCloud();
  assert.deepEqual(sync1, { campaignChanged: true, missionChanged: true });
  assert.equal(store.status, 'synced');
  assert.deepEqual(store.loadCampaign().stars, { 1: 3, 2: 2 });
  assert.equal(store.loadCampaign().endlessBest, 11);
  assert.equal(store.loadMission()?.wave, 4);
  assert.equal(store.loadMission()?.towers[0].priority, 'strong');

  // Debounced saveMission is cancelled when clearMission runs before debounce fires
  const writesBefore = cloud.writeCount;
  store.saveMission({ ...cloudMission, wave: 5 });
  store.clearMission();
  await new Promise((r) => setTimeout(r, 40));
  await store.flushPending();
  assert.equal(store.loadMission(), null);
  assert.equal(cloud.writeCount, writesBefore + 1);
  assert.equal(deserializeMissionEnvelope(cloud.data.get(MISSION_SAVE_KEY)).mission, null);
  assert.ok(deserializeMissionEnvelope(cloud.data.get(MISSION_SAVE_KEY)).clearedAt > 0);

  // Mid-sync local mutation epoch guard prevents stale cloud mission from overwriting new local mission
  let releaseRead!: (v: Record<string, string>) => void;
  const delayedCloud: CloudStorageLike = {
    getItems: () =>
      new Promise<Record<string, string>>((resolve) => {
        releaseRead = resolve;
      }),
    setItem: (k, v) => cloud.setItem(k, v),
    removeItems: (ks) => cloud.removeItems(ks),
  };
  const guardedStore = createProgressStore({
    storage: createMemStorage(),
    cloud: delayedCloud,
    debounceMs: 10,
    now: () => ++clock,
  });
  const pendingSync = guardedStore.syncFromCloud();
  guardedStore.saveMission({ ...cloudMission, sectorId: 6, wave: 2 });
  releaseRead({
    [CAMPAIGN_KEY]: '',
    [MISSION_SAVE_KEY]: serializeMissionForCloud(cloudMission),
  });
  const sync2 = await pendingSync;
  assert.equal(sync2.missionChanged, false);
  assert.equal(guardedStore.loadMission()?.sectorId, 6);
  await guardedStore.flushPending();

  // resetAll tombstones both campaign and mission in cloud
  store.resetAll();
  await store.flushPending();
  assert.deepEqual(store.loadCampaign().stars, {});
  assert.equal(store.loadCampaign().endlessBest, 1);
  const cloudReset = JSON.parse(cloud.data.get(CAMPAIGN_KEY) ?? '{}');
  assert.ok(cloudReset.resetAt > 0);
  assert.equal(deserializeMissionEnvelope(cloud.data.get(MISSION_SAVE_KEY)).mission, null);

  // Offline error switches status gracefully without throwing
  cloud.failReads = true;
  const offlineRes = await store.syncFromCloud();
  assert.deepEqual(offlineRes, { campaignChanged: false, missionChanged: false });
  assert.equal(store.status, 'offline');
  assert.ok(statuses.includes('synced'));
});

test('computeTelegramInsets handles plain browser, sheet, fullscreen iOS, and fallback clients', () => {
  const zero = {
    safeTop: 0,
    contentTop: 0,
    safeBottom: 0,
    contentBottom: 0,
    safeLeft: 0,
    safeRight: 0,
  };

  assert.deepEqual(computeTelegramInsets(null), zero);
  assert.deepEqual(
    computeTelegramInsets({
      initData: '',
      platform: 'unknown',
      isFullscreen: true,
      safeAreaInset: { top: 59, bottom: 34, left: 0, right: 0 },
      ready: () => {},
      expand: () => {},
    }),
    zero
  );
  assert.deepEqual(
    computeTelegramInsets({
      initData: 'user=1',
      platform: 'ios',
      isFullscreen: false,
      safeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 },
      contentSafeAreaInset: { top: 0, bottom: 0, left: 0, right: 0 },
      ready: () => {},
      expand: () => {},
    }),
    zero
  );
  assert.deepEqual(
    computeTelegramInsets({
      initData: 'user=1',
      platform: 'ios',
      isFullscreen: true,
      safeAreaInset: { top: 59, bottom: 34, left: 0, right: 0 },
      contentSafeAreaInset: { top: 46, bottom: 0, left: 0, right: 0 },
      ready: () => {},
      expand: () => {},
    }),
    {
      safeTop: 59,
      contentTop: 46,
      safeBottom: 34,
      contentBottom: 0,
      safeLeft: 0,
      safeRight: 0,
    }
  );
  // Fallback when fullscreen is true before contentSafeAreaInset is reported
  assert.deepEqual(
    computeTelegramInsets({
      initData: 'user=1',
      platform: 'ios',
      isFullscreen: true,
      safeAreaInset: { top: 47, bottom: 34, left: 0, right: 0 },
      ready: () => {},
      expand: () => {},
    }),
    {
      safeTop: 47,
      contentTop: 46,
      safeBottom: 34,
      contentBottom: 0,
      safeLeft: 0,
      safeRight: 0,
    }
  );
});

test('undoLastDraftPod restores cells in LIFO order and reverts BFS path length', () => {
  const grid = createGridForSector(1);
  const baseDist = computeDistanceField(grid);
  const basePath = reconstructPath(baseDist, SPAWN.c, SPAWN.r)!;
  const baseLen = basePath.length - 1;

  const towers: Tower[] = [];
  const draftStack: GridPoint[] = [];

  // Place two temp pods directly across the central path to force a detour
  const pod1: GridPoint = { c: 5, r: 5 };
  const pod2: GridPoint = { c: 4, r: 5 };
  grid[pod1.r][pod1.c] = CELL_TEMP;
  towers.push({ c: pod1.c, r: pod1.r, type: 'plasma', level: 1, isTemp: true, cooldown: 0, totalDamage: 0, kills: 0 });
  draftStack.push(pod1);

  const after1Len = reconstructPath(computeDistanceField(grid), SPAWN.c, SPAWN.r)!.length - 1;
  assert.ok(after1Len >= baseLen, 'First detour pod should not shorten the path');

  grid[pod2.r][pod2.c] = CELL_TEMP;
  towers.push({ c: pod2.c, r: pod2.r, type: 'cryo', level: 1, isTemp: true, cooldown: 0, totalDamage: 0, kills: 0 });
  draftStack.push(pod2);

  const after2Len = reconstructPath(computeDistanceField(grid), SPAWN.c, SPAWN.r)!.length - 1;
  assert.ok(after2Len > baseLen, `Expected detour longer than ${baseLen}, got ${after2Len}`);

  // Undo pod2 first (LIFO)
  const undone2 = undoLastDraftPod(grid, towers, draftStack);
  assert.deepEqual(undone2, pod2);
  assert.equal(grid[pod2.r][pod2.c], CELL_EMPTY);
  assert.equal(towers.length, 1);
  assert.equal(reconstructPath(computeDistanceField(grid), SPAWN.c, SPAWN.r)!.length - 1, after1Len);

  // Undo pod1 next
  const undone1 = undoLastDraftPod(grid, towers, draftStack);
  assert.deepEqual(undone1, pod1);
  assert.equal(grid[pod1.r][pod1.c], CELL_EMPTY);
  assert.equal(towers.length, 0);
  assert.equal(reconstructPath(computeDistanceField(grid), SPAWN.c, SPAWN.r)!.length - 1, baseLen);

  // Empty stack undo returns null
  assert.equal(undoLastDraftPod(grid, towers, draftStack), null);
});

test('speed cycles 1x -> 2x -> 3x -> 1x and Auto-Wave preference/gating work correctly', () => {
  assert.equal(nextGameSpeed(1), 2);
  assert.equal(nextGameSpeed(2), 3);
  assert.equal(nextGameSpeed(3), 1);

  const mem = createMemStorage();
  assert.equal(loadAutoWavePref(mem), false);
  saveAutoWavePref(true, mem);
  assert.equal(mem.getItem(AUTO_WAVE_KEY), '1');
  assert.equal(loadAutoWavePref(mem), true);
  saveAutoWavePref(false, mem);
  assert.equal(loadAutoWavePref(mem), false);

  const base = {
    autoWave: true,
    screen: 'playing' as const,
    phase: 'BUILD_READY' as const,
    drawerOpen: false,
    modalOpen: false,
    autoWaveCancelled: false,
  };
  assert.equal(canAutoStartWave(base), true);
  assert.equal(canAutoStartWave({ ...base, autoWave: false }), false);
  assert.equal(canAutoStartWave({ ...base, screen: 'paused' }), false);
  assert.equal(canAutoStartWave({ ...base, phase: 'BUILD_DRAFT' }), false);
  assert.equal(canAutoStartWave({ ...base, phase: 'WAVE_COMBAT' }), false);
  assert.equal(canAutoStartWave({ ...base, drawerOpen: true }), false);
  assert.equal(canAutoStartWave({ ...base, modalOpen: true }), false);
  assert.equal(canAutoStartWave({ ...base, autoWaveCancelled: true }), false);

  assert.equal(AUTO_WAVE_DELAY_SEC, 25);
  assert.equal(Math.ceil(AUTO_WAVE_DELAY_SEC), 25);
  assert.equal(Math.ceil(AUTO_WAVE_DELAY_SEC - 0.1), 25);
  assert.equal(Math.ceil(AUTO_WAVE_DELAY_SEC - 1.0), 24);
  assert.equal(Math.ceil(0.05), 1);
  // Instant early call remains available whenever a wave is in combat with surviving enemies
  assert.equal(
    canCallWaveEarly({
      phase: 'WAVE_COMBAT',
      spawnQueueLength: 0,
      aliveEnemies: 2,
      wave: 2,
      sectorId: 1,
      totalWaves: 10,
      pendingDirectivesCount: 0,
    }),
    true
  );
  // Early wave bonus does not scale with AUTO_WAVE_DELAY_SEC
  assert.equal(computeEarlyWaveBonus(2), 8);
});

test('tower telemetry accumulates, transfers on fusion, selects MVP, and serializes in compact v2', () => {
  const host: Tower = { c: 2, r: 2, type: 'plasma', level: 2, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 };
  const partner: Tower = { c: 3, r: 2, type: 'cryo', level: 1, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 };
  const temp: Tower = { c: 4, r: 2, type: 'laser', level: 1, isTemp: true, cooldown: 0, totalDamage: 9999, kills: 99 };

  recordTowerDamage(host, 150, true);
  recordTowerDamage(host, 95, false);
  recordTowerDamage(partner, 80, true);
  assert.equal(host.totalDamage, 245);
  assert.equal(host.kills, 1);
  assert.equal(partner.totalDamage, 80);
  assert.equal(partner.kills, 1);

  assert.equal(getMvpTower([temp]), null);
  assert.equal(getMvpTower([host, partner, temp]), host);

  const grid = createGridForSector(1);
  grid[host.r][host.c] = CELL_TOWER;
  grid[partner.r][partner.c] = CELL_TOWER;
  const towers = [host, partner, temp];
  const fused = applyFusion(grid, towers, 'acid_mist', `${host.c},${host.r}`);
  assert.ok(fused);
  assert.equal(fused.host.totalDamage, 325);
  assert.equal(fused.host.kills, 2);

  // Serialization preserves speed: 3, per-tower telemetry, and run summary fields
  const mission: SavedMission = {
    sectorId: 2,
    phase: 'BUILD_READY',
    wave: 8,
    lives: 16,
    gold: 140,
    kills: 70,
    speed: 3,
    grid,
    towers: [
      { c: 2, r: 2, type: 'acid_mist', level: 2, isTemp: false, priority: 'strong', totalDamage: 12500, kills: 42 },
      { c: 3, r: 4, type: 'sam', level: 1, isTemp: false, priority: 'first' },
    ],
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftIndex: 5,
    updatedAt: 1700000099000,
    fusionsCount: 3,
    totalDamageDealt: 18400,
    draftStartPathLen: 26,
  };
  const encoded = serializeMissionForCloud(mission);
  assert.ok(encoded.length <= CLOUD_VALUE_LIMIT);
  const decoded = deserializeMissionEnvelope(encoded);
  assert.equal(decoded.mission?.speed, 3);
  assert.equal(decoded.mission?.fusionsCount, 3);
  assert.equal(decoded.mission?.totalDamageDealt, 18400);
  assert.equal(decoded.mission?.draftStartPathLen, 26);
  assert.equal(decoded.mission?.towers[0].totalDamage, 12500);
  assert.equal(decoded.mission?.towers[0].kills, 42);
  assert.equal(decoded.mission?.towers[1].totalDamage, undefined);

  // 80-tower stress test WITH realistic damage & kills must still fit within Telegram CloudStorage limit
  const heavyStatsTowers = Array.from({ length: 80 }, (_, i) => ({
    c: i % COLS,
    r: Math.floor(i / COLS),
    type: 'orbital_strike' as const,
    level: 3,
    isTemp: false,
    priority: 'strong' as const,
    totalDamage: 12500,
    kills: 42,
  }));
  const heavyStatsEncoded = serializeMissionForCloud({ ...mission, towers: heavyStatsTowers });
  assert.ok(
    heavyStatsEncoded.length <= CLOUD_VALUE_LIMIT,
    `80-tower mission with stats exceeded ${CLOUD_VALUE_LIMIT}: ${heavyStatsEncoded.length}`
  );
});

test('all 6 i18n locales have identical key sets, non-empty strings, and matching placeholders', () => {
  assert.deepEqual([...LANGS], ['en', 'uk', 'de', 'fr', 'es', 'pt-br']);
  const enKeys = new Set(getTranslationKeys('en'));
  const extractPlaceholders = (s: string): string[] =>
    [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

  for (const lang of LANGS) {
    const langKeys = new Set(getTranslationKeys(lang));
    const missing = [...enKeys].filter((k) => !langKeys.has(k));
    const extra = [...langKeys].filter((k) => !enKeys.has(k));
    assert.deepEqual(missing, [], `Keys missing in ${lang}: ${missing.join(', ')}`);
    assert.deepEqual(extra, [], `Extra keys in ${lang}: ${extra.join(', ')}`);

    for (const key of enKeys) {
      const enVal = getRawTranslation('en', key);
      const val = getRawTranslation(lang, key);
      assert.ok(enVal && enVal.trim().length > 0, `Empty EN string for ${key}`);
      assert.ok(val && val.trim().length > 0, `Empty ${lang} string for ${key}`);
      assert.deepEqual(
        extractPlaceholders(val),
        extractPlaceholders(enVal),
        `Placeholder mismatch for key "${key}" in ${lang}: en="${enVal}", ${lang}="${val}"`
      );
    }
  }
});

test('matchLocale maps BCP-47 codes to supported locales and returns null for unknown tags', () => {
  assert.equal(matchLocale('en'), 'en');
  assert.equal(matchLocale('en-US'), 'en');
  assert.equal(matchLocale('uk'), 'uk');
  assert.equal(matchLocale('uk-UA'), 'uk');
  assert.equal(matchLocale('de'), 'de');
  assert.equal(matchLocale('de-AT'), 'de');
  assert.equal(matchLocale('fr'), 'fr');
  assert.equal(matchLocale('fr-CA'), 'fr');
  assert.equal(matchLocale('es'), 'es');
  assert.equal(matchLocale('es-MX'), 'es');
  assert.equal(matchLocale('pt-BR'), 'pt-br');
  assert.equal(matchLocale('pt_BR'), 'pt-br');
  assert.equal(matchLocale('pt'), 'pt-br');
  assert.equal(matchLocale('ja'), null);
  assert.equal(matchLocale('zh-CN'), null);
  assert.equal(matchLocale(''), null);
  assert.equal(matchLocale(undefined), null);
});

test('Command Lab tracks star budget, upgrades/respecs perks, computes bonuses, and merges cloud labUpdatedAt safely', async () => {
  const base: CampaignData = {
    stars: { 1: 3, 2: 3, 3: 1 },
    endlessBest: 4,
  };
  assert.equal(getEarnedStarsTotal(base.stars), 7);
  assert.equal(getSpentStars(base.lab), 0);
  assert.equal(getAvailableStars(base), 7);

  // Upgrade starting_gold 0 -> 1 (1★) -> 2 (2★) -> 3 (4★) = 7★ spent
  const lv1 = upgradeLabPerk(base, 'starting_gold', 100);
  assert.ok(lv1);
  assert.equal(getAvailableStars(lv1), 6);
  assert.equal(lv1.labUpdatedAt, 100);

  const lv2 = upgradeLabPerk(lv1, 'starting_gold', 200);
  assert.ok(lv2);
  assert.equal(getAvailableStars(lv2), 4);

  const lv3 = upgradeLabPerk(lv2, 'starting_gold', 300);
  assert.ok(lv3);
  assert.equal(getAvailableStars(lv3), 0);
  assert.equal(getSpentStars(lv3.lab), 7);

  // Insufficient stars rejected for next tier (7★) or new perk (1★)
  assert.equal(upgradeLabPerk(lv3, 'starting_gold', 400), null);
  assert.equal(upgradeLabPerk(lv3, 'outpost_armor', 400), null);

  // Bonuses check (Lv.3 preserves original values)
  const maxBonuses = computeLabBonuses({
    starting_gold: 3,
    pod_veteran: 3,
    emp_overclock: 3,
    salvage_ops: 3,
    outpost_armor: 3,
    fusion_yield: 3,
  });
  assert.equal(maxBonuses.startingGoldBonus, 35);
  assert.equal(maxBonuses.podVeteranChance, 0.3);
  assert.equal(maxBonuses.empCooldownReduction, 0.35);
  assert.equal(getEffectiveEmpCooldown(maxBonuses), 23);
  assert.equal(getEffectiveWallRemoveCost(maxBonuses), 0);
  assert.equal(maxBonuses.sellRefundBonus, 0.15);
  assert.equal(maxBonuses.maxLivesBonus, 6);
  assert.equal(maxBonuses.fusionGoldBonus, 20);

  const tw: Tower = {
    c: 1,
    r: 1,
    type: 'plasma',
    level: 1,
    isTemp: false,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
  };
  assert.equal(getTowerSellValue(tw, 0), 15);
  assert.equal(getTowerSellValue(tw, maxBonuses.sellRefundBonus), 19);

  // Respec returns all stars and bumps labUpdatedAt
  const reset = respecLab(lv3, 500);
  assert.deepEqual(reset.lab, {});
  assert.equal(getAvailableStars(reset), 7);
  assert.equal(reset.labUpdatedAt, 500);

  // Overspend trim sanitizer
  const trimmed = sanitizeLabAllocations({ starting_gold: 3, fusion_yield: 3 }, 7);
  assert.ok(getSpentStars(trimmed) <= 7);

  // mergeCampaignData keeps newer labUpdatedAt and trims overspent levels against merged stars
  const mergedNewerCloud = mergeCampaignData(
    { stars: { 1: 3 }, endlessBest: 2, lab: { starting_gold: 1 }, labUpdatedAt: 100, updatedAt: 100 },
    { stars: { 1: 3, 2: 3 }, endlessBest: 5, lab: { starting_gold: 2, outpost_armor: 1 }, labUpdatedAt: 200, updatedAt: 200 }
  );
  assert.equal(mergedNewerCloud.merged.labUpdatedAt, 200);
  assert.deepEqual(mergedNewerCloud.merged.lab, { starting_gold: 2, outpost_armor: 1 });
  assert.equal(mergedNewerCloud.writeToLocal, true);

  // Conflict trim when cloud lab claims more stars than merged star budget
  const mergedTrimmed = mergeCampaignData(
    { stars: { 1: 2 }, endlessBest: 1, lab: {}, labUpdatedAt: 50, updatedAt: 50 },
    { stars: { 1: 2 }, endlessBest: 1, lab: { starting_gold: 3, fusion_yield: 3 }, labUpdatedAt: 300, updatedAt: 300 }
  );
  assert.ok(getSpentStars(mergedTrimmed.merged.lab) <= 2);

  // resetAt clears lab allocations too
  const mergedReset = mergeCampaignData(
    { stars: { 1: 3 }, endlessBest: 1, lab: { starting_gold: 2 }, labUpdatedAt: 100, updatedAt: 100 },
    { stars: {}, endlessBest: 1, resetAt: 500, updatedAt: 500 }
  );
  assert.deepEqual(mergedReset.merged.stars, {});
  assert.equal(getSpentStars(mergedReset.merged.lab), 0);

  // ProgressStore upgradeLabPerk + respecLab persist to local + cloud
  let clock = 1000;
  const mem = createMemStorage();
  const cloud = createMockCloud({
    [CAMPAIGN_KEY]: JSON.stringify({ stars: { 1: 3, 2: 3 }, endlessBest: 1, updatedAt: 900 }),
  });
  const store = createProgressStore({
    storage: mem,
    cloud,
    debounceMs: 10,
    now: () => ++clock,
  });
  await store.syncFromCloud();
  const bought = store.upgradeLabPerk('salvage_ops');
  assert.ok(bought);
  assert.equal(bought.lab?.salvage_ops, 1);
  await store.flushPending();
  const cloudSaved = JSON.parse(cloud.data.get(CAMPAIGN_KEY) ?? '{}');
  assert.equal(cloudSaved.lab?.salvage_ops, 1);
  assert.ok(cloudSaved.labUpdatedAt > 0);

  const afterRespec = store.respecLab();
  assert.deepEqual(afterRespec.lab, {});
  await store.flushPending();
  const cloudRespec = JSON.parse(cloud.data.get(CAMPAIGN_KEY) ?? '{}');
  assert.deepEqual(cloudRespec.lab, {});
});

test('Roguelite directives roll 3 unique cards, apply modifiers cleanly, and round-trip in compact v2 cloud save', () => {
  // Wave gating: campaign max 4 (waves 4, 9, 14, 19), Daily waves 4 & 8, Endless every 4 waves
  assert.equal(shouldOfferDirective(3, 1, 10, []), false);
  assert.equal(shouldOfferDirective(4, 1, 10, []), true);
  assert.equal(shouldOfferDirective(5, 1, 10, []), true, 'Early-called wave 4 still offers directive after wave 5');
  assert.equal(shouldOfferDirective(5, 1, 10, ['cryo_shatter']), false);
  assert.equal(shouldOfferDirective(9, 1, 10, ['cryo_shatter']), true);
  assert.equal(shouldOfferDirective(10, 1, 10, ['cryo_shatter']), false);
  assert.equal(shouldOfferDirective(14, 5, 20, ['cryo_shatter', 'sky_watch']), true);
  assert.equal(shouldOfferDirective(19, 5, 20, ['cryo_shatter', 'sky_watch', 'range_optics']), true);
  assert.equal(
    shouldOfferDirective(21, 10, 22, ['cryo_shatter', 'sky_watch', 'range_optics', 'emp_surge']),
    false,
    'Campaign caps directives at 4 per mission'
  );
  assert.equal(shouldOfferDirective(4, DAILY_SECTOR_ID, DAILY_TOTAL_WAVES, []), true);
  assert.equal(shouldOfferDirective(8, DAILY_SECTOR_ID, DAILY_TOTAL_WAVES, ['cryo_shatter']), true);
  assert.equal(shouldOfferDirective(10, DAILY_SECTOR_ID, DAILY_TOTAL_WAVES, ['cryo_shatter', 'sky_watch']), false);
  assert.equal(shouldOfferDirective(16, 0, 999, ['cryo_shatter', 'sky_watch', 'range_optics']), true);

  // 3 unique cards excluding already-taken
  const taken = ['cryo_shatter', 'fortified_fire', 'kinetic_overdrive'] as const;
  const choices = rollDirectiveChoices(taken, 3, () => 0.37);
  assert.equal(choices.length, 3);
  assert.equal(new Set(choices).size, 3);
  for (const c of choices) {
    assert.ok(!taken.includes(c as (typeof taken)[number]));
  }

  // All 10 directives compute expected modifiers
  const allMods = computeDirectiveModifiers(DIRECTIVE_IDS);
  assert.equal(allMods.cryoShatterMul, 1.2);
  assert.equal(allMods.fortifiedWallDmgPerWall, 0.06);
  assert.equal(allMods.fortifiedWallMaxBonus, 0.24);
  assert.equal(allMods.fireRateMul, 1.15);
  assert.equal(allMods.airRangeMul, 1.2);
  assert.equal(allMods.airDamageMul, 1.15);
  assert.equal(allMods.fusionBonusGold, 15);
  assert.equal(allMods.bountyKillInterval, 3);
  assert.equal(allMods.bountyKillGold, 1);
  assert.equal(allMods.burnDurMul, 1.5);
  assert.equal(allMods.burnDpsMul, 1.25);
  assert.equal(allMods.empFreezeBonusSec, 0.8);
  assert.equal(allMods.bossHealLives, 1);
  assert.equal(allMods.rangeMul, 1.12);

  // Fortified fire adjacent barricade cap (+6% per wall up to +24%)
  const grid = createGridForSector(1);
  grid[3][3] = CELL_WALL;
  grid[3][5] = CELL_WALL;
  grid[2][4] = CELL_WALL;
  grid[4][4] = CELL_WALL;
  assert.ok(Math.abs(getFortifiedWallDamageMul(grid, 4, 3, allMods) - 1.24) < 1e-9);
  const twoWallsGrid = createGridForSector(1);
  twoWallsGrid[3][3] = CELL_WALL;
  twoWallsGrid[3][5] = CELL_WALL;
  assert.ok(Math.abs(getFortifiedWallDamageMul(twoWallsGrid, 4, 3, allMods) - 1.12) < 1e-9);

  // Range optics + sky watch
  assert.ok(Math.abs(getEffectiveTowerRange(3, 'ground', allMods, false) - 3 * 1.12) < 1e-9);
  assert.ok(Math.abs(getEffectiveTowerRange(3, 'air', allMods, true) - 3 * 1.12 * 1.2) < 1e-9);

  // Compact v2 serialization round-trips maxLives, directives, pendingDirectives, earlyCalls, draftLevels
  const mission: SavedMission = {
    sectorId: 4,
    phase: 'BUILD_DRAFT',
    wave: 7,
    lives: 22,
    maxLives: 26,
    gold: 180,
    kills: 55,
    speed: 3,
    grid,
    towers: Array.from({ length: 80 }, (_, i) => ({
      c: i % COLS,
      r: Math.floor(i / COLS),
      type: 'orbital_strike' as const,
      level: 3,
      isTemp: false,
      priority: 'strong' as const,
      totalDamage: 12500,
      kills: 42,
    })),
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftLevels: [2, 1, 2, 1, 1],
    draftIndex: 1,
    directives: ['cryo_shatter', 'fortified_fire'],
    pendingDirectives: ['sky_watch', 'range_optics', 'emp_surge'],
    earlyCalls: 3,
    fusionsCount: 4,
    totalDamageDealt: 25000,
    draftStartPathLen: 28,
    updatedAt: 1700000199000,
  };
  const encoded = serializeMissionForCloud(mission);
  assert.ok(
    encoded.length <= CLOUD_VALUE_LIMIT,
    `Sprint 2 80-tower mission exceeded ${CLOUD_VALUE_LIMIT}: ${encoded.length}`
  );
  const decoded = deserializeMissionEnvelope(encoded);
  assert.equal(decoded.mission?.maxLives, 26);
  assert.deepEqual(decoded.mission?.directives, ['cryo_shatter', 'fortified_fire']);
  assert.deepEqual(decoded.mission?.pendingDirectives, ['sky_watch', 'range_optics', 'emp_surge']);
  assert.equal(decoded.mission?.earlyCalls, 3);
  assert.deepEqual(decoded.mission?.draftLevels, [2, 1, 2, 1, 1]);
});

test('Early Wave Call bonus clamps deterministically and availability gates correctly', () => {
  assert.equal(computeEarlyWaveBonus(0), 6);
  assert.equal(computeEarlyWaveBonus(1), 6);
  assert.equal(computeEarlyWaveBonus(4), 12);
  assert.equal(computeEarlyWaveBonus(10), 24);
  assert.equal(computeEarlyWaveBonus(50), 24);

  const base = {
    phase: 'WAVE_COMBAT' as const,
    spawnQueueLength: 0,
    aliveEnemies: 3,
    wave: 2,
    sectorId: 1,
    totalWaves: 10,
    pendingDirectivesCount: 0,
  };
  assert.equal(canCallWaveEarly(base), true);
  assert.equal(canCallWaveEarly({ ...base, phase: 'BUILD_READY' }), false);
  assert.equal(canCallWaveEarly({ ...base, spawnQueueLength: 1 }), false);
  assert.equal(canCallWaveEarly({ ...base, aliveEnemies: 0 }), false);
  assert.equal(canCallWaveEarly({ ...base, wave: 10 }), false);
  assert.equal(canCallWaveEarly({ ...base, sectorId: 0, wave: 25 }), true);
  assert.equal(canCallWaveEarly({ ...base, pendingDirectivesCount: 3 }), false);

  // Directive-wave guard: campaign waves 4, 9, 14, 19; Daily 4 & 8; Endless every 4 waves
  assert.equal(canCallWaveEarly({ ...base, wave: 3, takenDirectives: [] }), true);
  assert.equal(canCallWaveEarly({ ...base, wave: 4, takenDirectives: [] }), false);
  assert.equal(canCallWaveEarly({ ...base, wave: 9, takenDirectives: ['cryo_shatter'] }), false);
  assert.equal(
    canCallWaveEarly({ ...base, sectorId: 5, totalWaves: 20, wave: 14, takenDirectives: ['cryo_shatter', 'sky_watch'] }),
    false
  );
  assert.equal(
    canCallWaveEarly({ ...base, sectorId: 5, totalWaves: 20, wave: 19, takenDirectives: ['cryo_shatter', 'sky_watch', 'range_optics'] }),
    false
  );
  assert.equal(canCallWaveEarly({ ...base, wave: 4, takenDirectives: ['cryo_shatter'] }), true);
  assert.equal(
    canCallWaveEarly({ ...base, sectorId: DAILY_SECTOR_ID, totalWaves: DAILY_TOTAL_WAVES, wave: 4, takenDirectives: [] }),
    false
  );
  assert.equal(
    canCallWaveEarly({ ...base, sectorId: DAILY_SECTOR_ID, totalWaves: DAILY_TOTAL_WAVES, wave: 8, takenDirectives: ['cryo_shatter'] }),
    false
  );
  assert.equal(
    canCallWaveEarly({ ...base, sectorId: DAILY_SECTOR_ID, totalWaves: DAILY_TOTAL_WAVES, wave: 5, takenDirectives: ['cryo_shatter'] }),
    true
  );
  assert.equal(
    canCallWaveEarly({ ...base, sectorId: DAILY_SECTOR_ID, totalWaves: DAILY_TOTAL_WAVES, wave: 12, takenDirectives: ['cryo_shatter', 'sky_watch'] }),
    false
  );
  assert.equal(
    canCallWaveEarly({ ...base, sectorId: 0, totalWaves: Infinity, wave: 16, takenDirectives: ['cryo_shatter', 'sky_watch', 'range_optics'] }),
    false
  );
  assert.equal(
    canCallWaveEarly({
      ...base,
      sectorId: 0,
      totalWaves: Infinity,
      wave: 16,
      takenDirectives: ['cryo_shatter', 'sky_watch', 'range_optics', 'emp_surge'],
    }),
    true
  );
});

test('Daily Sector generates deterministic valid maps across 30 dates and merges dailyBest safely', async () => {
  const d1 = generateDailySector('2026-12-23');
  const d1Repeat = generateDailySector('2026-12-23');
  assert.equal(d1.seed, d1Repeat.seed);
  assert.equal(d1.biomeKey, d1Repeat.biomeKey);
  assert.deepEqual(d1.config.obstacles, d1Repeat.config.obstacles);
  assert.deepEqual(d1.powerNodes, d1Repeat.powerNodes);
  assert.equal(d1.config.id, DAILY_SECTOR_ID);
  assert.equal(d1.config.totalWaves, DAILY_TOTAL_WAVES);

  // Deterministic draft queue, draft levels, and directive RNG
  assert.deepEqual(rollDailyDraftQueue('2026-12-23', 1), rollDailyDraftQueue('2026-12-23', 1));
  assert.deepEqual(rollDailyDraftLevels('2026-12-23', 2, 0.3), rollDailyDraftLevels('2026-12-23', 2, 0.3));
  const rngA = getDailyDirectiveRng('2026-12-23', 3);
  const rngB = getDailyDirectiveRng('2026-12-23', 3);
  assert.deepEqual([rngA(), rngA(), rngA()], [rngB(), rngB(), rngB()]);

  // 30 distinct UTC dates invariant check
  const biomesSeen = new Set<string>();
  for (let day = 1; day <= 30; day++) {
    const dateStr = `2026-12-${String(day).padStart(2, '0')}`;
    const spec = generateDailySector(dateStr);
    biomesSeen.add(spec.biomeKey);
    const obsCount = spec.config.obstacles.length;
    assert.ok(obsCount >= 10 && obsCount <= 14, `${dateStr} obstacles=${obsCount} out of 10..14`);
    assert.ok(
      spec.powerNodes.length >= 2 && spec.powerNodes.length <= 3,
      `${dateStr} powerNodes=${spec.powerNodes.length} out of 2..3`
    );

    const obsSet = new Set(spec.config.obstacles.map((p) => `${p.c},${p.r}`));
    for (const node of spec.powerNodes) {
      assert.ok(node.c >= 0 && node.c < COLS && node.r >= 0 && node.r < ROWS);
      assert.ok(!(node.c === SPAWN.c && node.r === SPAWN.r), `${dateStr} node collided with SPAWN`);
      assert.ok(!(node.c === EXIT.c && node.r === EXIT.r), `${dateStr} node collided with EXIT`);
      assert.ok(!obsSet.has(`${node.c},${node.r}`), `${dateStr} node collided with obstacle`);
    }

    const grid = createGridForSector(DAILY_SECTOR_ID, dateStr);
    const dist = computeDistanceField(grid);
    assert.ok(Number.isFinite(dist[SPAWN.r][SPAWN.c]), `${dateStr} BFS unreachable`);
    const path = reconstructPath(dist, SPAWN.c, SPAWN.r);
    assert.ok(path && path.length - 1 >= 16, `${dateStr} pathLen=${path ? path.length - 1 : -1} < 16`);
  }
  assert.ok(biomesSeen.size >= 3, 'Expected diverse biomes across 30 dates');

  // mergeCampaignData dailyBest: newer date wins; equal date compares stars -> wave -> pathLen
  const newerDate = mergeCampaignData(
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-22', wave: 12, stars: 3, pathLen: 60 }, updatedAt: 10 },
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-23', wave: 4, stars: 0, pathLen: 22 }, updatedAt: 20 }
  );
  assert.deepEqual(newerDate.merged.dailyBest, { date: '2026-12-23', wave: 4, stars: 0, pathLen: 22 });

  const sameDateBetterStars = mergeCampaignData(
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-23', wave: 12, stars: 2, pathLen: 70 }, updatedAt: 10 },
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-23', wave: 12, stars: 3, pathLen: 40 }, updatedAt: 20 }
  );
  assert.equal(sameDateBetterStars.merged.dailyBest?.stars, 3);

  const sameDateBetterWave = mergeCampaignData(
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-23', wave: 7, stars: 0, pathLen: 50 }, updatedAt: 10 },
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-23', wave: 9, stars: 0, pathLen: 30 }, updatedAt: 20 }
  );
  assert.equal(sameDateBetterWave.merged.dailyBest?.wave, 9);

  const sameDateBetterPath = mergeCampaignData(
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-23', wave: 12, stars: 3, pathLen: 44 }, updatedAt: 10 },
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-23', wave: 12, stars: 3, pathLen: 55 }, updatedAt: 20 }
  );
  assert.equal(sameDateBetterPath.merged.dailyBest?.pathLen, 55);

  const resetClearsDaily = mergeCampaignData(
    { stars: {}, endlessBest: 1, dailyBest: { date: '2026-12-23', wave: 12, stars: 3, pathLen: 50 }, updatedAt: 100 },
    { stars: {}, endlessBest: 1, resetAt: 500, updatedAt: 500 }
  );
  assert.equal(resetClearsDaily.merged.dailyBest, undefined);

  // ProgressStore persists dailyBest locally and to cloud
  let clock = 2000;
  const mem = createMemStorage();
  const cloud = createMockCloud();
  const store = createProgressStore({ storage: mem, cloud, debounceMs: 10, now: () => ++clock });
  store.saveDailyBest({ date: '2026-12-23', wave: 12, stars: 3, pathLen: 52 });
  await store.flushPending();
  const cloudSaved = JSON.parse(cloud.data.get(CAMPAIGN_KEY) ?? '{}');
  assert.deepEqual(cloudSaved.dailyBest, { date: '2026-12-23', wave: 12, stars: 3, pathLen: 52 });
});

test('Combat contracts unlock accurately across all 32 conditions and union-merge in cloud', async () => {
  assert.equal(CONTRACT_IDS.length, 32);

  // Single campaign victory with 3 stars, no sell, long maze, 4 fusions, 3 early calls
  const allStars: Record<number, number> = {};
  for (let s = 1; s <= 15; s++) allStars[s] = 2;

  const unlockedCampaign = evaluateContracts({
    event: 'victory',
    sectorId: 1,
    wave: 10,
    starsEarned: 3,
    pathLen: 52,
    fusionsCount: 4,
    soldTowersCount: 0,
    earlyCalls: 3,
    campaign: { stars: allStars, endlessBest: 20 },
  });
  for (const id of [
    'first_clear',
    'perfect_defense',
    'maze_architect',
    'fusion_master',
    'no_sell_clear',
    'early_bird',
    'endless_survivor',
    'star_collector',
    'campaign_veteran',
  ] as ContractId[]) {
    assert.ok(unlockedCampaign.includes(id), `Expected contract ${id} to unlock`);
  }
  assert.ok(!unlockedCampaign.includes('daily_commander'));

  // Selling a tower blocks no_sell_clear; Daily victory unlocks daily_commander
  const dailyUnlocked = evaluateContracts({
    event: 'victory',
    sectorId: DAILY_SECTOR_ID,
    wave: DAILY_TOTAL_WAVES,
    starsEarned: 2,
    pathLen: 30,
    fusionsCount: 1,
    soldTowersCount: 2,
    earlyCalls: 0,
    campaign: { stars: {}, endlessBest: 1, contracts: ['first_clear'] },
  });
  assert.deepEqual(dailyUnlocked, ['daily_commander']);

  // Already unlocked contracts are never duplicated
  const repeat = evaluateContracts({
    event: 'victory',
    sectorId: 2,
    wave: 10,
    starsEarned: 3,
    pathLen: 55,
    fusionsCount: 5,
    soldTowersCount: 0,
    earlyCalls: 4,
    campaign: { stars: allStars, endlessBest: 25, contracts: CONTRACT_IDS.slice() },
  });
  assert.deepEqual(repeat, []);

  // mergeContracts union-merge
  const mergedSet = mergeContracts(['first_clear', 'early_bird'], ['daily_commander', 'first_clear']);
  assert.deepEqual(mergedSet, ['first_clear', 'early_bird', 'daily_commander']);

  // mergeCampaignData union-merges contracts and clears on resetAt
  const mergedCloud = mergeCampaignData(
    { stars: {}, endlessBest: 1, contracts: ['first_clear', 'maze_architect'], updatedAt: 100 },
    { stars: {}, endlessBest: 1, contracts: ['daily_commander', 'first_clear'], updatedAt: 50 }
  );
  assert.deepEqual(mergedCloud.merged.contracts, ['first_clear', 'maze_architect', 'daily_commander']);
  assert.equal(mergedCloud.writeToLocal, true);
  assert.equal(mergedCloud.pushToCloud, true);

  const resetCloud = mergeCampaignData(
    { stars: {}, endlessBest: 1, contracts: ['first_clear'], updatedAt: 100 },
    { stars: {}, endlessBest: 1, resetAt: 500, updatedAt: 500 }
  );
  assert.equal(resetCloud.merged.contracts, undefined);

  // ProgressStore unlockContracts persists locally + cloud
  let clock = 3000;
  const mem = createMemStorage();
  const cloud = createMockCloud();
  const store = createProgressStore({ storage: mem, cloud, debounceMs: 10, now: () => ++clock });
  const added = store.unlockContracts(['maze_architect', 'early_bird']);
  assert.deepEqual(added, ['maze_architect', 'early_bird']);
  assert.deepEqual(store.unlockContracts(['early_bird']), []);
  await store.flushPending();
  const cloudSaved = JSON.parse(cloud.data.get(CAMPAIGN_KEY) ?? '{}');
  assert.deepEqual(cloudSaved.contracts, ['maze_architect', 'early_bird']);
});

test('Share result formatting, share URLs, and launch mode work for Campaign, Endless, and Daily in EN/UK', () => {
  const prevLang = getLang();
  try {
    setLang('en');
    const dailyEn = formatShareResultText({
      sectorId: DAILY_SECTOR_ID,
      dailyDate: '2026-12-23',
      victory: true,
      stars: 3,
      wave: 12,
      totalWaves: 12,
      pathLen: 52,
      mvpType: 'railgun',
    });
    assert.ok(dailyEn.includes('2026-12-23'));
    assert.ok(dailyEn.includes('★★★'));
    assert.ok(dailyEn.includes('12/12'));
    assert.ok(dailyEn.includes('52'));

    const endlessEn = formatShareResultText({
      sectorId: 0,
      victory: false,
      stars: 0,
      wave: 17,
      totalWaves: Infinity,
      pathLen: 41,
      mvpType: 'plasma',
    });
    assert.ok(endlessEn.includes('17'));
    assert.ok(endlessEn.includes('41'));

    setLang('uk');
    const campaignUk = formatShareResultText({
      sectorId: 1,
      victory: true,
      stars: 2,
      wave: 10,
      totalWaves: 10,
      pathLen: 38,
      mvpType: 'orbital_strike',
    });
    assert.ok(campaignUk.includes('★★☆'));
    assert.ok(campaignUk.includes('10/10'));
    assert.ok(campaignUk.includes('38'));
  } finally {
    setLang(prevLang);
  }

  assert.equal(buildShareUrl('https://example.com/sector_zero/?foo=1#bar', 'daily'), 'https://example.com/sector_zero/?mode=daily');
  assert.equal(buildShareUrl('https://example.com/sector_zero/?mode=daily', 'campaign'), 'https://example.com/sector_zero/');
  const tgLink = buildTelegramShareLink('https://example.com/sector_zero/?mode=daily', 'Hello Sector!');
  assert.ok(tgLink.startsWith('https://t.me/share/url?url='));
  assert.ok(tgLink.includes(encodeURIComponent('Hello Sector!')));

  assert.equal(getLaunchMode('?mode=daily', null), 'daily');
  assert.equal(getLaunchMode('?tgWebAppStartParam=daily', null), 'daily');
  assert.equal(getLaunchMode('', { initDataUnsafe: { start_param: 'daily' } } as TelegramWebApp), 'daily');
  assert.equal(getLaunchMode('?mode=other', null), null);
});

test('Tutorial flag persists and resets cleanly; compact v2 codec preserves Daily Sector dd and sc within 4096 bytes', () => {
  const mem = createMemStorage();
  assert.equal(loadTutorialDone(mem), false);
  saveTutorialDone(true, mem);
  assert.equal(mem.getItem(TUTORIAL_DONE_KEY), '1');
  assert.equal(loadTutorialDone(mem), true);
  resetAllProgress(mem);
  assert.equal(loadTutorialDone(mem), false);
  assert.equal(mem.getItem(TUTORIAL_DONE_KEY), null);

  const grid = createGridForSector(DAILY_SECTOR_ID, '2026-12-23');
  const mission: SavedMission = {
    sectorId: DAILY_SECTOR_ID,
    dailyDate: '2026-12-23',
    phase: 'BUILD_READY',
    wave: 6,
    lives: 18,
    maxLives: 22,
    gold: 130,
    kills: 44,
    speed: 2,
    grid,
    towers: Array.from({ length: 80 }, (_, i) => ({
      c: i % COLS,
      r: Math.floor(i / COLS),
      type: 'orbital_strike' as const,
      level: 3,
      isTemp: false,
      priority: 'strong' as const,
      totalDamage: 12500,
      kills: 42,
    })),
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftLevels: [2, 1, 2, 1, 1],
    draftIndex: 5,
    directives: ['cryo_shatter'],
    soldTowersCount: 2,
    earlyCalls: 1,
    fusionsCount: 3,
    totalDamageDealt: 19000,
    draftStartPathLen: 26,
    updatedAt: 1700000299000,
  };
  const encoded = serializeMissionForCloud(mission);
  assert.ok(
    encoded.length <= CLOUD_VALUE_LIMIT,
    `Daily 80-tower mission exceeded ${CLOUD_VALUE_LIMIT}: ${encoded.length}`
  );
  const decoded = deserializeMissionEnvelope(encoded);
  assert.equal(decoded.mission?.sectorId, DAILY_SECTOR_ID);
  assert.equal(decoded.mission?.dailyDate, '2026-12-23');
  assert.equal(decoded.mission?.soldTowersCount, 2);
});

test('Difficulty modes scale HP/speed/gold/lives, union-max difficultyClears, and round-trip df/ab/ac in v2 codec', () => {
  assert.equal(getDifficultyConfig('normal').hpMul, 1.0);
  assert.equal(getDifficultyConfig('hard').hpMul, 1.32);
  assert.equal(getDifficultyConfig('hard').speedMul, 1.1);
  assert.equal(getDifficultyConfig('hard').clearGoldMul, 0.92);
  assert.equal(getDifficultyConfig('insane').hpMul, 1.72);
  assert.equal(getDifficultyConfig('insane').speedMul, 1.16);
  assert.equal(getDifficultyConfig('insane').clearGoldMul, 0.85);

  // Sector speed scaling starts at S4 (+3% per sector up to +21% at S10) × difficulty speedMul
  assert.equal(getSectorSpeedScale(1, 'normal'), 1);
  assert.equal(getSectorSpeedScale(3, 'normal'), 1);
  assert.equal(getSectorSpeedScale(4, 'normal'), 1.03);
  assert.equal(getSectorSpeedScale(10, 'normal'), 1.21);
  assert.ok(Math.abs(getSectorSpeedScale(10, 'insane') - 1.21 * 1.16) < 1e-3);

  // Starting maxLives on Insane is 12, capped at 14 with outpost_armor
  assert.equal(getStartingMaxLives('normal', 6), 26);
  assert.equal(getStartingMaxLives('hard', 4), 24);
  assert.equal(getStartingMaxLives('insane', 0), 12);
  assert.equal(getStartingMaxLives('insane', 2), 14);
  assert.equal(getStartingMaxLives('insane', 6), 14);

  // Wave clear gold scales by difficulty
  assert.equal(computeWaveClearGold(1, 'normal'), 18);
  assert.equal(computeWaveClearGold(1, 'hard'), Math.round(18 * 0.92));
  assert.equal(computeWaveClearGold(1, 'insane'), Math.round(18 * 0.85));

  // difficultyClears union-max (insane > hard) and resetAt clearing
  const local: CampaignData = {
    stars: { 1: 3, 2: 3 },
    endlessBest: 0,
    difficultyClears: { 1: 'hard', 2: 'insane' },
    updatedAt: 100,
  };
  const cloud: CampaignData = {
    stars: { 1: 3, 3: 3 },
    endlessBest: 0,
    difficultyClears: { 1: 'insane', 3: 'hard' },
    updatedAt: 120,
  };
  const merged = mergeCampaignData(local, cloud);
  assert.deepEqual(merged.merged.difficultyClears, { 1: 'insane', 2: 'insane', 3: 'hard' });

  const afterReset = mergeCampaignData(local, {
    stars: {},
    endlessBest: 0,
    resetAt: 500,
    updatedAt: 500,
  });
  assert.equal(afterReset.merged.difficultyClears, undefined);

  // upgradeLabPerk and respecLab preserve difficultyClears
  const upgraded = upgradeLabPerk(merged.merged, 'starting_gold', 200)!;
  assert.deepEqual(upgraded.difficultyClears, { 1: 'insane', 2: 'insane', 3: 'hard' });
  const respec = respecLab(upgraded, 250);
  assert.deepEqual(respec.difficultyClears, { 1: 'insane', 2: 'insane', 3: 'hard' });

  // Compact v2 codec round-trips df/ab/ac within 4096 bytes and omits defaults
  const grid = createGridForSector(10);
  const towers = Array.from({ length: 80 }, (_, i) => ({
    c: i % COLS,
    r: Math.floor(i / COLS),
    type: 'orbital_strike' as const,
    level: 3,
    isTemp: false,
    priority: 'strong' as const,
    totalDamage: 12500,
    kills: 42,
  }));
  const fullMission: SavedMission = {
    sectorId: 10,
    difficulty: 'insane',
    abilities: ['supply_drop', 'aegis_pulse'],
    abilityCooldowns: { emp: 0, overclock: 0, supply_drop: 18, aegis_pulse: 42 },
    phase: 'BUILD_READY',
    wave: 15,
    lives: 10,
    maxLives: 12,
    gold: 210,
    kills: 140,
    speed: 3,
    grid,
    towers,
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftLevels: [2, 1, 2, 1, 1],
    draftIndex: 5,
    directives: ['cryo_shatter', 'fortified_fire', 'range_optics'],
    earlyCalls: 2,
    soldTowersCount: 1,
    fusionsCount: 5,
    totalDamageDealt: 95000,
    draftStartPathLen: 34,
    updatedAt: 1700000399000,
  };
  const encoded = serializeMissionForCloud(fullMission);
  assert.ok(
    encoded.length <= CLOUD_VALUE_LIMIT,
    `Sprint 4A 80-tower mission exceeded ${CLOUD_VALUE_LIMIT}: ${encoded.length}`
  );
  const decoded = deserializeMissionEnvelope(encoded);
  assert.equal(decoded.mission?.difficulty, 'insane');
  assert.deepEqual(decoded.mission?.abilities, ['supply_drop', 'aegis_pulse']);
  assert.equal(decoded.mission?.abilityCooldowns?.supply_drop, 18);
  assert.equal(decoded.mission?.abilityCooldowns?.aegis_pulse, 42);

  // Defaults are omitted in compact payload
  const defaultEncoded = serializeMissionForCloud({
    ...fullMission,
    difficulty: 'normal',
    abilities: ['emp', 'overclock'],
    abilityCooldowns: { emp: 0, overclock: 0, supply_drop: 0, aegis_pulse: 0 },
  });
  assert.ok(!defaultEncoded.includes('"df"'));
  assert.ok(!defaultEncoded.includes('"ab"'));
  assert.ok(!defaultEncoded.includes('"ac"'));
});

test('Percentage armor reduces direct damage and bosses resist slow and convert freeze', () => {
  assert.equal(computeDirectDamage(100, 0, 0.25), 75);
  assert.equal(computeDirectDamage(100, 0, 0.35), 65);
  assert.equal(computeDirectDamage(100, 10, 0.25), 65);
  assert.equal(computeDirectDamage(2, 10, 0.35), 1);

  const normalEnemy = { kind: 'normal' as const, slowFactor: 0, slowTimer: 0, freezeTimer: 0 };
  applySlowToEnemy(normalEnemy, 0.4, 2.0);
  assert.equal(normalEnemy.slowFactor, 0.4);
  assert.equal(normalEnemy.slowTimer, 2.0);
  assert.equal(applyFreezeToEnemy(normalEnemy, 1.2), true);
  assert.equal(normalEnemy.freezeTimer, 1.2);

  const bossEnemy = { kind: 'boss_titan' as const, slowFactor: 0, slowTimer: 0, freezeTimer: 0 };
  applySlowToEnemy(bossEnemy, 0.4, 2.0);
  assert.ok(Math.abs(bossEnemy.slowFactor - 0.2) < 1e-9, 'Boss resists 50% of slow');
  assert.equal(bossEnemy.slowTimer, 2.0);
  assert.equal(applyFreezeToEnemy(bossEnemy, 2.0), false);
  assert.equal(bossEnemy.freezeTimer, 0);
  assert.ok(Math.abs(bossEnemy.slowFactor - 0.35) < 1e-9, 'Freeze converts to 35% slow on boss');
  assert.ok(Math.abs(bossEnemy.slowTimer - 2.0) < 1e-9, 'Slow timer keeps max duration');

  const freshBoss = { kind: 'boss_emp' as const, slowFactor: 0, slowTimer: 0, freezeTimer: 0 };
  assert.equal(applyFreezeToEnemy(freshBoss, 2.0), false);
  assert.equal(freshBoss.slowTimer, 1.0, 'Converted freeze uses half duration');
});

test('Boss Phase 2 triggers once at <= 50% HP and stuns only the 2 nearest permanent towers', () => {
  const mkTower = (c: number, r: number, isTemp = false): Tower => ({
    c,
    r,
    type: 'plasma',
    level: 1,
    isTemp,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
  });
  const boss: Enemy = {
    id: 1,
    kind: 'boss_titan',
    x: 4.5,
    y: 4.5,
    heading: Math.PI / 2,
    hp: 600,
    maxHp: 1000,
    speed: 0.9,
    reward: 50,
    lifeCost: 5,
    radius: 0.4,
    flying: false,
    slowTimer: 0,
    slowFactor: 0,
    freezeTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    hitFlash: 0,
    dead: false,
    armor: 0,
    armorPct: 0,
    armorHp: 0,
    maxArmorHp: 0,
    shield: 0,
    maxShield: 0,
    shieldDelayTimer: 0,
    shieldRegenDelay: 0,
    shieldRegenRate: 0,
    dropCount: 0,
    dropHp: 0,
    regen: 0,
    heal: 0,
    splits: 0,
    splitHp: 0,
  };
  const tempNear = mkTower(4, 4, true);
  const permNear1 = mkTower(4, 5, false);
  const permNear2 = mkTower(5, 4, false);
  const permFar = mkTower(9, 12, false);
  const towers = [tempNear, permNear1, permNear2, permFar];

  assert.equal(triggerBossPhase2IfReady(boss, towers), null);
  assert.equal(boss.phase2Triggered, undefined);

  const normal: Enemy = { ...boss, kind: 'normal', hp: 100 };
  assert.equal(triggerBossPhase2IfReady(normal, towers), null);

  boss.hp = 500;
  const stunned = triggerBossPhase2IfReady(boss, towers)!;
  assert.ok(stunned);
  assert.equal(stunned.length, 2);
  assert.equal(boss.phase2Triggered, true);
  assert.equal(boss.enrageTimer, BOSS_PHASE2_SURGE_SEC);
  assert.equal(tempNear.stunTimer, undefined, 'Temp pods are ignored');
  assert.equal(permNear1.stunTimer, BOSS_PHASE2_STUN_SEC);
  assert.equal(permNear2.stunTimer, BOSS_PHASE2_STUN_SEC);
  assert.equal(permFar.stunTimer, undefined);

  // Repeat call must not trigger twice
  assert.equal(triggerBossPhase2IfReady(boss, towers), null);
});

test('Orbital modules (abilities.ts) and loadout/difficulty preferences work accurately', () => {
  assert.deepEqual(sanitizeAbilityLoadout(['invalid', 'emp', 'emp']), ['emp', 'overclock']);
  assert.deepEqual(sanitizeAbilityLoadout(['aegis_pulse', 'supply_drop']), ['aegis_pulse', 'supply_drop']);
  assert.deepEqual(selectAbilityInLoadout(['emp', 'overclock'], 'emp'), ['overclock', 'emp']);
  assert.deepEqual(selectAbilityInLoadout(['emp', 'overclock'], 'supply_drop'), ['overclock', 'supply_drop']);

  const maxLab = computeLabBonuses({ emp_overclock: 3 });
  assert.ok(getAbilityCooldown('emp', maxLab) < getAbilityCooldown('emp'));
  assert.equal(getAbilityCooldown('overclock', maxLab), getAbilityCooldown('overclock'));

  assert.equal(
    canActivateAbility({ id: 'supply_drop', phase: 'BUILD_DRAFT', cooldown: 0, aliveEnemies: 0 }),
    true
  );
  assert.equal(
    canActivateAbility({ id: 'supply_drop', phase: 'WAVE_COMBAT', cooldown: 0, aliveEnemies: 0 }),
    true
  );
  assert.equal(
    canActivateAbility({ id: 'overclock', phase: 'BUILD_READY', cooldown: 0, aliveEnemies: 0 }),
    false
  );
  assert.equal(
    canActivateAbility({ id: 'overclock', phase: 'WAVE_COMBAT', cooldown: 0, aliveEnemies: 0 }),
    true
  );
  assert.equal(
    canActivateAbility({ id: 'emp', phase: 'WAVE_COMBAT', cooldown: 0, aliveEnemies: 0 }),
    false
  );
  assert.equal(
    canActivateAbility({ id: 'emp', phase: 'WAVE_COMBAT', cooldown: 0, aliveEnemies: 2 }),
    true
  );
  assert.equal(
    canActivateAbility({ id: 'aegis_pulse', phase: 'WAVE_COMBAT', cooldown: 5, aliveEnemies: 2 }),
    false
  );

  assert.equal(getSupplyDropGold('BUILD_DRAFT'), 25);
  assert.equal(getSupplyDropGold('WAVE_COMBAT'), 20);
  assert.equal(getOverclockRateMul(OVERCLOCK_DURATION_SEC), 1.5);
  assert.equal(getOverclockRateMul(0), 1);

  assert.deepEqual(absorbLifeLossWithAegis(2, AEGIS_SHIELD_CHARGES, AEGIS_DURATION_SEC), {
    absorbed: 2,
    remainingLifeLoss: 0,
    nextShieldCharges: 1,
  });
  assert.deepEqual(absorbLifeLossWithAegis(5, 3, 4), {
    absorbed: 3,
    remainingLifeLoss: 2,
    nextShieldCharges: 0,
  });
  assert.deepEqual(absorbLifeLossWithAegis(2, 3, 0), {
    absorbed: 0,
    remainingLifeLoss: 2,
    nextShieldCharges: 3,
  });

  // Preference storage round-trips
  const mem = createMemStorage();
  assert.equal(loadDifficultyPref(mem), 'normal');
  saveDifficultyPref('insane', mem);
  assert.equal(mem.getItem(DIFFICULTY_KEY), 'insane');
  assert.equal(loadDifficultyPref(mem), 'insane');

  assert.deepEqual(loadAbilityLoadout(mem), DEFAULT_ABILITY_LOADOUT);
  saveAbilityLoadout(['supply_drop', 'aegis_pulse'], mem);
  assert.ok(mem.getItem(ABILITY_LOADOUT_KEY));
  assert.deepEqual(loadAbilityLoadout(mem), ['supply_drop', 'aegis_pulse']);
});

test('Mixed ground-air waves and boss air escorts spawn in S4+ and Daily while S1 boss stays ground-focused', () => {
  assert.equal(isMixedAirWave(9, 1), false);
  assert.equal(isMixedAirWave(9, 4), true);
  assert.equal(isMixedAirWave(9, DAILY_SECTOR_ID), true);
  assert.equal(isMixedAirWave(10, 4), false); // pure air wave

  const s4Mixed = buildWaveQueue(9, 4, 'normal');
  assert.ok(s4Mixed.some((e) => e.flying), 'S4 wave 9 includes flying units');
  assert.ok(s4Mixed.some((e) => !e.flying), 'S4 wave 9 includes ground units');

  const s4BossWave = buildWaveQueue(getSectorConfig(4).totalWaves, 4, 'normal');
  assert.ok(s4BossWave.some((e) => isBossKind(e.kind)));
  assert.ok(s4BossWave.some((e) => e.flying), 'S4 boss wave includes air escort');

  const dailyBossWave = buildWaveQueue(DAILY_TOTAL_WAVES, DAILY_SECTOR_ID, 'normal');
  assert.ok(dailyBossWave.some((e) => isBossKind(e.kind)));
  assert.ok(dailyBossWave.some((e) => e.flying), 'Daily boss wave includes air escort');

  const s1BossWave = buildWaveQueue(getSectorConfig(1).totalWaves, 1, 'normal');
  assert.ok(s1BossWave.some((e) => isBossKind(e.kind)));
  assert.equal(s1BossWave.some((e) => e.flying), false, 'S1 boss wave stays ground-focused');
});

test('Sectors 11-15 trigger earlier air/elite/drake waves and progressive speed scaling', () => {
  assert.equal(isAirWave(4, 11), true);
  assert.equal(isAirWave(8, 11), true);
  assert.equal(isAirWave(4, 10), false);

  assert.equal(isMixedAirWave(6, 11), true);
  assert.equal(isMixedAirWave(6, 10), false);

  // Band 4 (S11) debuts drop_carrier on wave 5, while Band 1 (S1) has no elites.
  assert.equal(getFeaturedElite(5, 11)?.kind, 'drop_carrier');
  assert.equal(getFeaturedElite(5, 1), null);

  assert.ok(buildWaveQueue(8, 11, 'normal').some((e) => e.flying && e.kind === 'drake'));

  assert.equal(getSectorSpeedScale(10, 'normal'), 1.21);
  assert.equal(getSectorSpeedScale(11, 'normal'), 1.23);
  assert.equal(getSectorSpeedScale(12, 'normal'), 1.25);
  assert.equal(getSectorSpeedScale(13, 'normal'), 1.27);
  assert.equal(getSectorSpeedScale(14, 'normal'), 1.29);
  assert.equal(getSectorSpeedScale(15, 'normal'), 1.31);
});

test('getNextWavePreview accurately reports air, elite, boss, doubleBoss, and mutators across phases', () => {
  const s1w1 = getNextWavePreview({ wave: 1, sectorId: 1, phase: 'BUILD_READY' })!;
  assert.equal(s1w1.wave, 1);
  assert.equal(s1w1.isBoss, false);
  assert.equal(s1w1.hasAir, false);
  assert.equal(s1w1.hasElite, false);
  assert.equal(s1w1.mutator, 'none');

  // Combat phase previews wave + 1
  const s1w5Combat = getNextWavePreview({ wave: 5, sectorId: 1, phase: 'WAVE_COMBAT' })!;
  assert.equal(s1w5Combat.wave, 6);
  assert.equal(s1w5Combat.isPureAir, true);
  assert.equal(s1w5Combat.hasAir, true);
  assert.equal(s1w5Combat.hasElite, false);
  assert.equal(s1w5Combat.mutator, 'ion_storm');

  // Final campaign wave in combat returns null
  assert.equal(getNextWavePreview({ wave: 10, sectorId: 1, phase: 'WAVE_COMBAT' }), null);

  // Sector 15 final wave is dual boss with air escort and mutator
  const s15Boss = getNextWavePreview({ wave: 18, sectorId: 15, phase: 'BUILD_READY' })!;
  assert.equal(s15Boss.isBoss, true);
  assert.equal(s15Boss.doubleBoss, true);
  assert.equal(s15Boss.hasAir, true);
  assert.equal(s15Boss.mutator, 'overclock_rush');

  // Endless wave 5 is single boss
  const endlessBoss = getNextWavePreview({ wave: 4, sectorId: 0, phase: 'WAVE_COMBAT' })!;
  assert.equal(endlessBoss.wave, 5);
  assert.equal(endlessBoss.isBoss, true);
  assert.equal(endlessBoss.doubleBoss, false);
  assert.equal(endlessBoss.hasElite, true);
  assert.equal(endlessBoss.eliteKind, 'armored');
});

test('CloudStorage budget holds full 15-sector campaign and S15 80-tower mission with reviveUsed (rv)', () => {
  const fullStars: Record<number, number> = {};
  const fullDiffClears: Record<number, 'hard' | 'insane'> = {};
  for (let s = 1; s <= 15; s++) {
    fullStars[s] = 3;
    fullDiffClears[s] = s % 2 === 0 ? 'insane' : 'hard';
  }
  assert.equal(getEarnedStarsTotal(fullStars), 45);

  const fullCampaign: CampaignData = {
    stars: fullStars,
    endlessBest: 42,
    lab: {
      starting_gold: 3,
      pod_veteran: 3,
      emp_overclock: 3,
      salvage_ops: 3,
      outpost_armor: 3,
      fusion_yield: 3,
    },
    labUpdatedAt: 1700000500000,
    dailyBest: { date: '2026-12-24', wave: 12, stars: 3, pathLen: 58 },
    contracts: [...CONTRACT_IDS],
    difficultyClears: fullDiffClears,
    updatedAt: 1700000500000,
  };
  const campaignJson = JSON.stringify(fullCampaign);
  assert.ok(
    campaignJson.length <= CLOUD_VALUE_LIMIT,
    `15-sector campaign JSON exceeded ${CLOUD_VALUE_LIMIT}: ${campaignJson.length}`
  );
  const merged = mergeCampaignData(fullCampaign, {
    stars: { 15: 2 },
    endlessBest: 10,
    difficultyClears: { 15: 'insane' },
    updatedAt: 1700000600000,
  });
  assert.equal(merged.merged.difficultyClears?.[15], 'insane');
  assert.equal(merged.merged.difficultyClears?.[1], 'hard');
  assert.equal(merged.merged.stars[15], 3);

  const grid = createGridForSector(15);
  const mission: SavedMission = {
    sectorId: 15,
    difficulty: 'insane',
    abilities: ['supply_drop', 'aegis_pulse'],
    abilityCooldowns: { emp: 0, overclock: 0, supply_drop: 22, aegis_pulse: 35 },
    reviveUsed: true,
    phase: 'BUILD_READY',
    wave: 16,
    lives: REVIVE_LIVES_RESTORED,
    maxLives: 12,
    gold: 260,
    kills: 190,
    speed: 3,
    grid,
    towers: Array.from({ length: 80 }, (_, i) => ({
      c: i % COLS,
      r: Math.floor(i / COLS),
      type: 'orbital_strike' as const,
      level: 3,
      isTemp: false,
      priority: 'strong' as const,
      totalDamage: 18500,
      kills: 51,
    })),
    draftQueue: ['plasma', 'cryo', 'mortar', 'gatling', 'laser'],
    draftLevels: [2, 2, 1, 1, 2],
    draftIndex: 5,
    directives: ['cryo_shatter', 'fortified_fire', 'range_optics', 'sky_watch'],
    earlyCalls: 3,
    soldTowersCount: 2,
    fusionsCount: 6,
    totalDamageDealt: 145000,
    draftStartPathLen: 36,
    updatedAt: 1700000599000,
  };
  const encoded = serializeMissionForCloud(mission);
  assert.ok(
    encoded.length <= CLOUD_VALUE_LIMIT,
    `S15 80-tower mission exceeded ${CLOUD_VALUE_LIMIT}: ${encoded.length}`
  );
  const decoded = deserializeMissionEnvelope(encoded);
  assert.equal(decoded.mission?.sectorId, 15);
  assert.equal(decoded.mission?.reviveUsed, true);

  const encodedNoRevive = serializeMissionForCloud({ ...mission, reviveUsed: false });
  assert.ok(!encodedNoRevive.includes('"rv"'));
});

test('ads.ts detects platforms, gates debugAds, manages pause/mute lifecycle, revive, and directive reroll', async () => {
  assert.equal(isDebugAdsAllowed('localhost', false), true);
  assert.equal(isDebugAdsAllowed('127.0.0.1', false), true);
  assert.equal(isDebugAdsAllowed('pcubex.github.io', false), false);
  assert.equal(isDebugAdsAllowed('pcubex.github.io', true), true);

  // Debug gated off on prod non-dev hostname
  assert.equal(
    detectAdPlatform({
      windowObj: { location: { search: '?debugAds=1', hostname: 'pcubex.github.io' } },
      isDev: false,
    }),
    'none'
  );
  assert.equal(
    detectAdPlatform({
      windowObj: { location: { search: '?debugAds=1', hostname: '127.0.0.1' } },
      isDev: false,
    }),
    'debug'
  );

  // CrazyGames SDK v3 lifecycle + rewarded ad callbacks
  const events: string[] = [];
  const cgWindow: AdsWindowLike = {
    location: { search: '', hostname: 'games.crazygames.com' },
    CrazyGames: {
      SDK: {
        init: () => {
          events.push('init');
        },
        ad: {
          requestAd: (type, cb) => {
            events.push(`request:${type}`);
            cb?.adStarted?.();
            cb?.adFinished?.();
          },
        },
        game: {
          gameplayStart: () => events.push('start'),
          gameplayStop: () => events.push('stop'),
          happytime: () => events.push('happy'),
        },
      },
    },
  };
  assert.equal(detectAdPlatform({ windowObj: cgWindow }), 'crazygames');
  const cgAds = createAdsController({
    windowObj: cgWindow,
    onAdStart: (p) => events.push(`mute:${p}`),
    onAdEnd: (p) => events.push(`unmute:${p}`),
  });
  assert.equal(cgAds.isRewardedAvailable(), true);
  cgAds.notifyGameplayStart();
  cgAds.notifyGameplayStart(); // deduplicated
  const cgRes = await cgAds.showRewardedAd('revive');
  assert.equal(cgRes.rewarded, true);
  assert.equal(cgRes.platform, 'crazygames');
  cgAds.notifyHappyTime();
  cgAds.notifyGameplayStop();
  cgAds.notifyGameplayStop(); // deduplicated
  assert.deepEqual(events, [
    'init',
    'start',
    'stop',
    'mute:revive',
    'request:rewarded',
    'unmute:revive',
    'start',
    'happy',
    'stop',
  ]);

  // AdsGram requires Telegram + Adsgram + blockId
  const agWindow: AdsWindowLike = {
    location: { search: '', hostname: 't.me' },
    Telegram: { WebApp: {} },
    Adsgram: {
      init: ({ blockId }) => ({
        show: async () => ({ done: blockId === 'blk-1' }),
      }),
    },
  };
  assert.equal(detectAdPlatform({ windowObj: agWindow, adsgramBlockId: '' }), 'none');
  assert.equal(detectAdPlatform({ windowObj: agWindow, adsgramBlockId: 'blk-1' }), 'adsgram');
  const agAds = createAdsController({ windowObj: agWindow, adsgramBlockId: 'blk-1' });
  assert.equal((await agAds.showRewardedAd('directive_reroll')).rewarded, true);

  // Revive and Directive Reroll rules
  assert.equal(canUseRevive(false, false), false);
  assert.equal(canUseRevive(false, true), true);
  assert.equal(canUseRevive(true, true), false);

  const taken = ['cryo_shatter'] as const;
  const prev = ['fortified_fire', 'kinetic_overdrive', 'sky_watch'] as const;
  assert.equal(canRerollDirectives(false, true, taken, prev), true);
  assert.equal(canRerollDirectives(true, true, taken, prev), false);
  assert.equal(canRerollDirectives(false, false, taken, prev), false);
  // Cannot reroll when no alternative non-taken cards remain
  assert.equal(canRerollDirectives(false, true, DIRECTIVE_IDS.slice(0, 7), DIRECTIVE_IDS.slice(7)), false);

  const rerolled = rerollDirectiveChoices(taken, prev, 3, () => 0.42);
  assert.equal(rerolled.length, 3);
  assert.equal(new Set(rerolled).size, 3);
  for (const id of rerolled) {
    assert.ok(!taken.includes(id as (typeof taken)[number]), `Reroll must exclude taken ${id}`);
    assert.ok(!prev.includes(id as (typeof prev)[number]), `Reroll should avoid previous ${id}`);
  }
});

test('All 20 Classic TD maps validate orthogonally with zero overlap and expected portal counts', () => {
  assert.equal(CLASSIC_MAPS.length, CLASSIC_SECTOR_COUNT);
  assert.equal(CLASSIC_MAPS.length, 20);
  const expectedPortals = [1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 2, 2, 2, 3, 3];
  const seenIds = new Set<number>();
  for (let i = 0; i < CLASSIC_MAPS.length; i++) {
    const map = CLASSIC_MAPS[i];
    assert.equal(map.code, `C${i + 1}`);
    assert.ok(!seenIds.has(map.id), `Duplicate Classic map id ${map.id}`);
    seenIds.add(map.id);
    const errors = validateClassicMap(map);
    assert.deepEqual(errors, [], `Classic map ${map.code} validation errors: ${errors.join('; ')}`);
    assert.equal(
      getUniqueClassicPortals(map).length,
      expectedPortals[i],
      `Classic map ${map.code} portal count`
    );
    assert.ok(map.startGold >= 95 && map.startGold <= 230, `Map ${map.code} startGold=${map.startGold}`);
    assert.ok(map.buildPads.length >= 19, `Map ${map.code} pads=${map.buildPads.length}`);
    assert.ok(
      map.buildPads.some((p) => getClassicPadBaseType(p) === 'overcharge'),
      `Map ${map.code} should include at least one overcharge pad`
    );
    if (i > 0) {
      const prev = CLASSIC_MAPS[i - 1];
      assert.ok(map.totalWaves >= prev.totalWaves, `${map.code} waves must be >= ${prev.code}`);
      assert.ok(map.hpMult > prev.hpMult, `${map.code} hpMult must be > ${prev.code}`);
      if (i < 15 || i > 15) {
        assert.ok(
          getUniqueClassicPortals(map).length >= getUniqueClassicPortals(prev).length,
          `${map.code} portals must be >= ${prev.code}`
        );
      }
    }
  }
  assert.deepEqual(
    [...seenIds].sort((a, b) => a - b),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
  );
  assert.ok(
    CLASSIC_MAPS[0].buildPads.length >= 18 && CLASSIC_MAPS[0].buildPads.length <= 24,
    'Map C1 should have expanded tactical build pads (18..24)'
  );
  assert.equal(getClassicMapConfig(5).code, 'C11');
  assert.equal(getClassicMapConfig(5).doubleBoss, true, 'C11 Omega Trident must have doubleBoss=true');
  assert.equal(CLASSIC_MAPS[13].code, 'C14');
  assert.equal(CLASSIC_MAPS[13].doubleBoss, true, 'C14 Quad Citadel must have doubleBoss=true');
  assert.equal(CLASSIC_MAPS[14].code, 'C15');
  assert.equal(CLASSIC_MAPS[14].doubleBoss, true, 'C15 Citadel Zero must have doubleBoss=true');
  assert.equal(CLASSIC_MAPS[19].code, 'C20');
  assert.equal(CLASSIC_MAPS[19].doubleBoss, true, 'C20 Apex Protocol must have doubleBoss=true');
});

test('getClassicEvolutions covers all 10 FusionId recipes and Classic buy/evolve/sell prevents gold exploits', () => {
  const seen = new Set<FusionId>();
  for (const base of BASE_ELEMENTS) {
    const evos = getClassicEvolutions(base);
    assert.ok(evos.length >= 1, `${base} should evolve into at least one T2 tower`);
    for (const id of evos) seen.add(id);
  }
  assert.equal(seen.size, FUSION_RECIPES.length);
  for (const id of FUSION_RECIPES) {
    assert.ok(seen.has(id), `Missing Classic evolution for ${id}`);
  }

  // Buy -> Upgrade -> Evolve -> Sell lifecycle
  const map1 = getClassicMapConfig(1);
  const pad = map1.buildPads[0];
  const grid = createGridForClassicMap(1);
  const towers: Tower[] = [];

  const buyRes = buyClassicTower(grid, towers, pad.c, pad.r, 'gatling', 200);
  assert.ok(buyRes);
  assert.equal(grid[pad.r][pad.c], CELL_TOWER);
  assert.equal(buyRes.cost, getClassicTowerCost('gatling'));
  assert.equal(buyRes.nextGold, 200 - buyRes.cost);

  // Cannot buy twice on occupied pad
  assert.equal(buyClassicTower(grid, towers, pad.c, pad.r, 'cryo', 200), null);

  // Simulate combat stats + level 2 upgrade
  const tw = buyRes.tower;
  tw.totalDamage = 420;
  tw.kills = 7;
  tw.level = 2;
  const upgradeCost = TOWER_DEFS.gatling.upgradeCosts[0];

  const allowedEvos = getClassicEvolutions('gatling');
  const targetEvo = allowedEvos[0];
  const evoRes = evolveClassicTower(tw, targetEvo, buyRes.nextGold, 15, 20);
  assert.ok(evoRes);
  assert.equal(tw.type, targetEvo);
  assert.equal(tw.level, 1);
  assert.equal(tw.totalDamage, 420, 'Evolution preserves totalDamage');
  assert.equal(tw.kills, 7, 'Evolution preserves kills');
  assert.equal(evoRes.cost, getClassicEvolutionCost(15));
  assert.equal(evoRes.upgradeRefund, upgradeCost);
  assert.equal(evoRes.labBonus, 20);
  assert.equal(evoRes.nextGold, buyRes.nextGold - evoRes.cost + upgradeCost + 20);

  // Invalid evolution target (T2 already) returns null
  assert.equal(evolveClassicTower(tw, allowedEvos[1], 500, 0, 0), null);

  // Exploit check: cheapest T1 + cheapest T2 evolution - max Lab fusion bonus must exceed max Lv1 T2 sell value
  const minT1Cost = Math.min(...BASE_ELEMENTS.map((el) => getClassicTowerCost(el)));
  const minEvoCost = getClassicEvolutionCost(15); // fusion_rebate = 15
  const maxLabBonus = computeLabBonuses({ fusion_yield: 3 }).fusionGoldBonus; // 20
  const maxSellBonus = computeLabBonuses({ salvage_ops: 3 }).sellRefundBonus; // 0.15
  const minNetSpend = minT1Cost + minEvoCost - maxLabBonus;
  const maxT2Sell = getTowerSellValue(tw, maxSellBonus, 'classic');
  assert.equal(maxT2Sell, Math.floor(CLASSIC_T2_SELL_BASE * (0.5 + maxSellBonus)));
  assert.ok(
    maxT2Sell < minNetSpend,
    `Infinite gold exploit detected: maxT2Sell=${maxT2Sell} >= minNetSpend=${minNetSpend}`
  );
  assert.equal(CLASSIC_EVOLUTION_BASE_COST, 65);
});

test('Classic fixed-route ground, air, targeting distance, and splitter child inheritance work across portals', () => {
  const map5 = getClassicMapConfig(5);
  assert.equal(map5.paths.length, 3);

  // Round-robin assignment across all 3 portals
  const s0 = spawnClassicEnemyInit(map5, 0, false);
  const s1 = spawnClassicEnemyInit(map5, 1, false);
  const s2 = spawnClassicEnemyInit(map5, 2, false);
  const s3 = spawnClassicEnemyInit(map5, 3, false);
  assert.deepEqual([s0.pathIndex, s1.pathIndex, s2.pathIndex, s3.pathIndex], [0, 1, 2, 0]);
  assert.equal(s1.x, map5.paths[1][0].c + 0.5);
  assert.equal(s1.y, map5.paths[1][0].r + 0.5);

  const mkEnemy = (overrides: Partial<Enemy>): Enemy => ({
    id: 1,
    kind: 'normal',
    x: s1.x,
    y: s1.y,
    heading: s1.heading,
    pathIndex: s1.pathIndex,
    waypointIndex: s1.waypointIndex,
    hp: 100,
    maxHp: 100,
    speed: 2,
    reward: 3,
    lifeCost: 1,
    radius: 0.27,
    flying: false,
    slowTimer: 0,
    slowFactor: 0,
    freezeTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    hitFlash: 0,
    dead: false,
    armor: 0,
    armorPct: 0,
    armorHp: 0,
    maxArmorHp: 0,
    shield: 0,
    maxShield: 0,
    shieldDelayTimer: 0,
    shieldRegenDelay: 0,
    shieldRegenRate: 0,
    dropCount: 0,
    dropHp: 0,
    regen: 0,
    heal: 0,
    splits: 0,
    splitHp: 0,
    ...overrides,
  });

  // Ground enemy steps cleanly through multiple waypoints along portal 1 path
  const ground = mkEnemy({});
  const d0 = getClassicEnemyExitDistance(ground, map5);
  const step1 = stepClassicEnemyMovement(ground, map5, 3.5, 1.0);
  assert.equal(step1.reachedExit, false);
  assert.ok((ground.waypointIndex ?? 0) >= 3);
  assert.ok(getClassicEnemyExitDistance(ground, map5) < d0);

  // Splitter children inherit parent's exact pathIndex and waypointIndex
  const child = createClassicSplitChildParams(ground, 1, 3);
  assert.equal(child.pathIndex, ground.pathIndex);
  assert.equal(child.waypointIndex, ground.waypointIndex);

  // Air enemy flies straight from portal 2 to exit
  const airInit = spawnClassicEnemyInit(map5, 2, true);
  const air = mkEnemy({
    kind: 'wasp',
    flying: true,
    x: airInit.x,
    y: airInit.y,
    heading: airInit.heading,
    pathIndex: airInit.pathIndex,
    waypointIndex: airInit.waypointIndex,
  });
  const airDone = stepClassicEnemyMovement(air, map5, 100, 1.0);
  assert.equal(airDone.reachedExit, true);
});

test('Classic stars join 60★ Command Lab budget, merge in CloudStorage <= 4096, and Classic SavedMission round-trips', () => {
  const mazeStars: Record<number, number> = {};
  const diffClears: Record<number, 'hard' | 'insane'> = {};
  for (let i = 1; i <= 15; i++) {
    mazeStars[i] = 3;
    diffClears[i] = 'insane';
  }
  const classicStars: Record<number, number> = {};
  const classicHardClears: Record<number, 'hard' | 'insane'> = {};
  for (let i = 1; i <= CLASSIC_SECTOR_COUNT; i++) {
    classicStars[i] = 3;
    classicHardClears[i] = 'insane';
  }

  const fullCampaign: CampaignData = {
    stars: mazeStars,
    classicStars,
    difficultyClears: diffClears,
    classicHardClears,
    endlessBest: 42,
    lab: {
      starting_gold: 3,
      pod_veteran: 3,
      emp_overclock: 3,
      salvage_ops: 3,
      outpost_armor: 3,
      fusion_yield: 3,
    },
    labUpdatedAt: 1700000500000,
    dailyBest: { date: '2026-12-24', wave: 12, stars: 3, pathLen: 58 },
    contracts: CONTRACT_IDS.slice(),
    updatedAt: 1700000500000,
  };
  const campaignJson = JSON.stringify(fullCampaign);
  assert.ok(
    campaignJson.length <= CLOUD_VALUE_LIMIT,
    `Full 15 Maze + 10 Classic campaign exceeded ${CLOUD_VALUE_LIMIT}: ${campaignJson.length}`
  );
  assert.equal(getEarnedStarsTotal(mazeStars, classicStars), 105);
  assert.equal(getAvailableStars({ stars: {}, classicStars: { 1: 3, 2: 2 }, endlessBest: 1 }), 5);

  // upgradeLabPerk and respecLab preserve classicStars and classicHardClears
  const withClassicBudget: CampaignData = {
    stars: {},
    classicStars: { 1: 3 },
    classicHardClears: { 1: 'hard' },
    endlessBest: 1,
  };
  const up = upgradeLabPerk(withClassicBudget, 'starting_gold', 500);
  assert.ok(up);
  assert.deepEqual(up.classicStars, { 1: 3 });
  assert.deepEqual(up.classicHardClears, { 1: 'hard' });
  const rp = respecLab(up, 600);
  assert.deepEqual(rp.classicStars, { 1: 3 });
  assert.deepEqual(rp.classicHardClears, { 1: 'hard' });

  // mergeCampaignData unions classicStars (max) and classicHardClears (insane > hard)
  const merged = mergeCampaignData(
    {
      stars: { 1: 2 },
      classicStars: { 1: 2, 2: 3 },
      classicHardClears: { 1: 'hard', 2: 'insane' },
      endlessBest: 5,
      updatedAt: 100,
    },
    {
      stars: { 1: 3 },
      classicStars: { 1: 3, 3: 1 },
      classicHardClears: { 1: 'insane', 3: 'hard' },
      endlessBest: 6,
      updatedAt: 120,
    }
  );
  assert.deepEqual(merged.merged.classicStars, { 1: 3, 2: 3, 3: 1 });
  assert.deepEqual(merged.merged.classicHardClears, { 1: 'insane', 2: 'insane', 3: 'hard' });

  // Classic SavedMission round-trips via compact v2 codec with m: 1
  const classicMission: SavedMission = {
    mode: 'classic',
    sectorId: 5,
    classicSectorId: 5,
    phase: 'BUILD_READY',
    wave: 4,
    lives: 18,
    maxLives: 20,
    gold: 110,
    kills: 28,
    speed: 2,
    grid: createGridForClassicMap(5),
    towers: [
      {
        c: 4,
        r: 7,
        type: 'ion_beam',
        level: 2,
        isTemp: false,
        priority: 'strong',
        totalDamage: 1200,
        kills: 9,
      },
    ],
    draftQueue: [],
    draftIndex: 0,
    updatedAt: 1700000600000,
  };
  const enc = serializeMissionForCloud(classicMission);
  assert.ok(enc.length <= CLOUD_VALUE_LIMIT);
  assert.ok(enc.includes('"m":1'));
  const dec = deserializeMissionEnvelope(enc);
  assert.equal(dec.mission?.mode, 'classic');
  assert.equal(dec.mission?.classicSectorId, 5);
  assert.equal(dec.mission?.sectorId, 5);
  assert.equal(dec.mission?.towers[0].type, 'ion_beam');
  assert.equal(dec.mission?.towers[0].totalDamage, 1200);

  // Classic contracts: star_collector counts Classic stars; maze_architect skipped in Classic
  const classicContracts = evaluateContracts({
    event: 'victory',
    mode: 'classic',
    sectorId: 1,
    wave: 12,
    starsEarned: 3,
    pathLen: 99,
    fusionsCount: 1,
    soldTowersCount: 0,
    earlyCalls: 0,
    campaign: { stars: { 1: 3, 2: 3, 3: 3 }, classicStars: { 1: 3, 2: 3 }, endlessBest: 1 },
  });
  assert.ok(classicContracts.includes('first_clear'));
  assert.ok(classicContracts.includes('no_sell_clear'));
  assert.ok(classicContracts.includes('star_collector'));
  assert.ok(!classicContracts.includes('maze_architect'));

  // Classic share text omits Path:
  const prevLang = getLang();
  try {
    setLang('en');
    const shareText = formatShareResultText({
      mode: 'classic',
      sectorId: 1,
      victory: true,
      stars: 3,
      wave: 12,
      totalWaves: 12,
      pathLen: 0,
      mvpType: 'gatling',
    });
    assert.ok(shareText.includes('Classic C1'));
    assert.ok(shareText.includes('★★★'));
    assert.ok(!shareText.includes('Path:'));
  } finally {
    setLang(prevLang);
  }
});

test('Adaptive audio helpers resolve tracks, fall back safely, and duck volume on pause', () => {
  assert.equal(getMusicTrackUrl('menu'), './assets/audio/bgm_menu.mp3');
  assert.equal(getMusicTrackUrl('combat', 0), './assets/audio/bgm_combat_1.mp3');
  assert.equal(getMusicTrackUrl('combat', 1), './assets/audio/bgm_combat_2.mp3');
  assert.equal(getMusicTrackUrl('boss'), './assets/audio/bgm_boss.mp3');

  // Missing track falls back cleanly to sector_bgm.mp3
  assert.equal(resolveMusicTrackUrl('boss', 0, ['sector_bgm.mp3']), FALLBACK_BGM_URL);
  assert.equal(
    resolveMusicTrackUrl('combat', 1, ['sector_bgm.mp3', 'bgm_combat_2.mp3']),
    './assets/audio/bgm_combat_2.mp3'
  );
  // Failed URL forces fallback even if listed in manifest
  assert.equal(
    resolveMusicTrackUrl('boss', 0, ['sector_bgm.mp3', 'bgm_boss.mp3'], new Set(['./assets/audio/bgm_boss.mp3'])),
    FALLBACK_BGM_URL
  );

  assert.equal(computeTargetMusicVolume(false), MUSIC_BASE_VOLUME);
  assert.equal(
    computeTargetMusicVolume(true),
    +(MUSIC_BASE_VOLUME * MUSIC_PAUSE_DUCK_MUL).toFixed(4)
  );
});

test('Sprint 6: 32 contracts categories, unlock rules, and Command Lab contract bonus stars', () => {
  assert.equal(CONTRACT_IDS.length, 32);
  const counts: Record<string, number> = { campaign: 0, classic: 0, tactics: 0, challenge: 0 };
  for (const id of CONTRACT_IDS) {
    const def = CONTRACT_DEFS[id];
    assert.ok(CONTRACT_CATEGORIES.includes(def.category), `Invalid category for ${id}`);
    counts[def.category] += 1;
  }
  assert.deepEqual(counts, { campaign: 5, classic: 6, tactics: 8, challenge: 13 });

  const allClassicStars: Record<number, number> = {};
  for (let i = 1; i <= CLASSIC_SECTOR_COUNT; i++) {
    allClassicStars[i] = 3;
  }
  const classicUnlocked = evaluateContracts({
    event: 'victory',
    mode: 'classic',
    sectorId: 5,
    wave: 18,
    starsEarned: 3,
    pathLen: 0,
    fusionsCount: 3,
    soldTowersCount: 0,
    earlyCalls: 0,
    difficulty: 'hard',
    abilitiesUsed: 4,
    directivesCount: 3,
    classicEvolutionsCount: 3,
    campaign: {
      stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 2 },
      classicStars: allClassicStars,
      endlessBest: 35,
    },
  });
  for (const id of [
    'classic_first',
    'classic_veteran',
    'classic_evolver',
    'hard_victory',
    'flawless_hard',
    'orbital_commander',
    'directive_strategist',
    'star_hoarder',
    'endless_legend',
  ] as ContractId[]) {
    assert.ok(classicUnlocked.includes(id), `Expected ${id} to unlock`);
  }
  assert.ok(!classicUnlocked.includes('insane_victory'));

  const insaneUnlocked = evaluateContracts({
    event: 'victory',
    mode: 'maze',
    sectorId: 1,
    wave: 10,
    starsEarned: 3,
    pathLen: 25,
    fusionsCount: 0,
    soldTowersCount: 1,
    earlyCalls: 0,
    difficulty: 'insane',
    abilitiesUsed: 0,
    directivesCount: 2,
    classicEvolutionsCount: 0,
    campaign: { stars: {}, endlessBest: 1 },
  });
  assert.ok(insaneUnlocked.includes('insane_victory'));
  assert.ok(insaneUnlocked.includes('flawless_hard'));
  assert.ok(!insaneUnlocked.includes('directive_strategist'));
  assert.ok(!insaneUnlocked.includes('classic_evolver'));

  // Command Lab bonus stars: +1 per 4 contracts, max +8 (32 contracts)
  assert.equal(MAX_CONTRACT_BONUS_STARS, 8);
  assert.equal(getContractBonusStars([]), 0);
  assert.equal(getContractBonusStars(CONTRACT_IDS.slice(0, 3)), 0);
  assert.equal(getContractBonusStars(CONTRACT_IDS.slice(0, 4)), 1);
  assert.equal(getContractBonusStars(CONTRACT_IDS.slice(0, 8)), 2);
  assert.equal(getContractBonusStars(CONTRACT_IDS.slice(0, 20)), 5);
  assert.equal(getContractBonusStars(CONTRACT_IDS.slice(0, 32)), 8);

  const bonusOnly: CampaignData = {
    stars: {},
    classicStars: {},
    contracts: CONTRACT_IDS.slice(0, 4),
    endlessBest: 1,
  };
  assert.equal(getTotalLabStarBudget(bonusOnly), 1);
  assert.equal(getAvailableStars(bonusOnly), 1);
  const boughtWithBonus = upgradeLabPerk(bonusOnly, 'starting_gold', 100);
  assert.ok(boughtWithBonus);
  assert.equal(boughtWithBonus.lab?.starting_gold, 1);
  assert.equal(getAvailableStars(boughtWithBonus), 0);

  // Preserved across loadCampaignData (sanitizeCampaignObject) and all mergeCampaignData branches
  const mem = createMemStorage();
  mem.setItem(CAMPAIGN_KEY, JSON.stringify(boughtWithBonus));
  const reloaded = loadCampaignData(mem);
  assert.equal(reloaded.lab?.starting_gold, 1);
  assert.deepEqual(reloaded.contracts, CONTRACT_IDS.slice(0, 4));

  const mergedNewerLocal = mergeCampaignData(
    { ...boughtWithBonus, updatedAt: 500, labUpdatedAt: 500 },
    { stars: {}, endlessBest: 1, resetAt: 100, updatedAt: 100 }
  );
  assert.equal(mergedNewerLocal.merged.lab?.starting_gold, 1);

  const mergedNewerCloud = mergeCampaignData(
    { stars: {}, endlessBest: 1, resetAt: 100, updatedAt: 100 },
    { ...boughtWithBonus, updatedAt: 500, labUpdatedAt: 500 }
  );
  assert.equal(mergedNewerCloud.merged.lab?.starting_gold, 1);

  const mergedCase4 = mergeCampaignData(
    { ...boughtWithBonus, updatedAt: 200, labUpdatedAt: 200 },
    { stars: {}, endlessBest: 1, updatedAt: 150 }
  );
  assert.equal(mergedCase4.merged.lab?.starting_gold, 1);
});

test('Sprint 6: CloudStorage limits, au/ce mission codec, preferred mode, and getNextUnclearedLevel', () => {
  const mazeStars: Record<number, number> = {};
  const diffClears: Record<number, 'hard' | 'insane'> = {};
  for (let i = 1; i <= 15; i++) {
    mazeStars[i] = 3;
    diffClears[i] = 'insane';
  }
  const classicStars: Record<number, number> = {};
  const classicHardClears: Record<number, 'hard' | 'insane'> = {};
  for (let i = 1; i <= CLASSIC_SECTOR_COUNT; i++) {
    classicStars[i] = 3;
    classicHardClears[i] = 'insane';
  }
  const maxedCampaign: CampaignData = {
    stars: mazeStars,
    classicStars,
    difficultyClears: diffClears,
    classicHardClears,
    endlessBest: 50,
    lab: {
      starting_gold: 3,
      pod_veteran: 3,
      emp_overclock: 3,
      salvage_ops: 3,
      outpost_armor: 3,
      fusion_yield: 3,
    },
    labUpdatedAt: 1700000900000,
    dailyBest: { date: '2026-12-24', wave: 12, stars: 3, pathLen: 60 },
    contracts: CONTRACT_IDS.slice(),
    updatedAt: 1700000900000,
  };
  const encodedCampaign = JSON.stringify(maxedCampaign);
  assert.ok(
    encodedCampaign.length <= CLOUD_VALUE_LIMIT,
    `Maxed 20-contract campaign exceeded ${CLOUD_VALUE_LIMIT}: ${encodedCampaign.length}`
  );

  // au/ce round-trip in compact v2 mission codec
  const mission: SavedMission = {
    mode: 'classic',
    sectorId: 2,
    classicSectorId: 2,
    phase: 'BUILD_READY',
    wave: 6,
    lives: 19,
    maxLives: 20,
    gold: 130,
    kills: 40,
    speed: 2,
    grid: createGridForClassicMap(2),
    towers: [],
    draftQueue: [],
    draftIndex: 0,
    abilitiesUsed: 5,
    classicEvolutionsCount: 3,
    updatedAt: 1700000950000,
  };
  const encMission = serializeMissionForCloud(mission);
  assert.ok(encMission.length <= CLOUD_VALUE_LIMIT);
  assert.ok(encMission.includes('"au":5'));
  assert.ok(encMission.includes('"ce":3'));
  const decMission = deserializeMissionEnvelope(encMission);
  assert.equal(decMission.mission?.abilitiesUsed, 5);
  assert.equal(decMission.mission?.classicEvolutionsCount, 3);

  // loadPreferredMode defaults to classic for fresh players, respects explicit pref, savedMission, and legacy maze profile
  const mem = createMemStorage();
  assert.equal(loadPreferredMode({ stars: {}, endlessBest: 1 }, null, mem), 'classic');
  assert.equal(
    loadPreferredMode({ stars: { 1: 2 }, endlessBest: 1 }, null, mem),
    'maze'
  );
  assert.equal(
    loadPreferredMode({ stars: { 1: 2 }, classicStars: { 1: 1 }, endlessBest: 1 }, null, mem),
    'classic'
  );
  assert.equal(
    loadPreferredMode(
      { stars: {}, endlessBest: 1 },
      { ...mission, mode: 'maze', classicSectorId: undefined },
      mem
    ),
    'maze'
  );
  savePreferredMode('maze', mem);
  assert.equal(mem.getItem(PREFERRED_MODE_KEY), 'maze');
  assert.equal(loadPreferredMode({ stars: {}, classicStars: { 1: 3 }, endlessBest: 1 }, null, mem), 'maze');
  resetAllProgress(mem);
  assert.equal(mem.getItem(PREFERRED_MODE_KEY), null);
  assert.equal(loadPreferredMode({ stars: {}, endlessBest: 1 }, null, mem), 'classic');

  // getNextUnclearedLevel
  assert.deepEqual(getNextUnclearedLevel('classic', { stars: {}, endlessBest: 1 }), {
    id: 1,
    code: 'C1',
  });
  assert.deepEqual(
    getNextUnclearedLevel('classic', { stars: {}, classicStars: { 1: 3, 6: 2 }, endlessBest: 1 }),
    { id: 2, code: 'C3' }
  );
  assert.deepEqual(
    getNextUnclearedLevel('classic', { stars: {}, classicStars: classicStars, endlessBest: 1 }),
    { id: 20, code: 'C20' }
  );
  assert.deepEqual(getNextUnclearedLevel('maze', { stars: {}, endlessBest: 1 }), {
    id: 1,
    code: '01',
  });
  assert.deepEqual(
    getNextUnclearedLevel('maze', { stars: { 1: 3, 2: 1, 3: 2 }, endlessBest: 1 }),
    { id: 4, code: '04' }
  );
  assert.deepEqual(
    getNextUnclearedLevel('maze', { stars: mazeStars, endlessBest: 1 }),
    { id: 15, code: '15' }
  );
});

test('Sprint 7: Classic C1–C20 helpers, active portal previews, progression locks, ?unlockAll=1, and 105-star CloudStorage', () => {
  // Navigation & param parsing
  assert.equal(getClassicMapOrderIndex(1), 0);
  assert.equal(getClassicMapOrderIndex(6), 1);
  assert.equal(getClassicMapOrderIndex(2), 2);
  assert.equal(getClassicMapOrderIndex(5), 10);
  assert.equal(getClassicMapOrderIndex(10), 13);
  assert.equal(getClassicMapOrderIndex(15), 14);
  assert.equal(getNextClassicMap(1)?.code, 'C2');
  assert.equal(getNextClassicMap(1)?.id, 6);
  assert.equal(getNextClassicMap(15)?.code, 'C16');
  assert.equal(getNextClassicMap(20), null);
  assert.equal(getPrevClassicMap(1), null);
  assert.equal(getPrevClassicMap(6)?.code, 'C1');
  assert.equal(getClassicMapByParam('C14')?.id, 10);
  assert.equal(getClassicMapByParam('c11')?.id, 5);
  assert.equal(getClassicMapByParam('15')?.code, 'C15');
  assert.equal(getClassicMapByParam('99'), null);

  // Active portal rotation & preview consistency on C14 (id 10, 4 portals)
  const c10 = getClassicMapConfig(10);
  assert.equal(getUniqueClassicPortals(c10).length, 4);
  const w1Active = getClassicWaveActivePathIndices(c10, 1);
  const w2Active = getClassicWaveActivePathIndices(c10, 2);
  assert.deepEqual(w1Active, [0, 1]);
  assert.deepEqual(w2Active, [2, 3]);
  const w1Previews = getClassicWavePortalPreviews(c10, 1, 'normal');
  assert.equal(w1Previews.length, 4);
  assert.equal(w1Previews.filter((p) => p.active).length, 2);
  assert.equal(w1Previews.filter((p) => !p.active).length, 2);
  for (const spec of buildWaveQueue(1, c10.id, 'normal', 'classic')) {
    assert.ok(
      typeof spec.classicPathIndex === 'number' && w1Active.includes(spec.classicPathIndex),
      `Wave 1 enemy classicPathIndex=${spec.classicPathIndex} must belong to active portals`
    );
  }

  // Boss wave 20 activates all 4 portals and flags both BOSS and AIR
  const w20Active = getClassicWaveActivePathIndices(c10, 20);
  assert.deepEqual(w20Active, [0, 1, 2, 3]);
  const w20Previews = getClassicWavePortalPreviews(c10, 20, 'normal');
  assert.equal(w20Previews.filter((p) => p.active).length, 4);
  assert.ok(w20Previews.some((p) => p.hasBoss), 'Boss wave must mark portal with hasBoss');
  assert.ok(w20Previews.some((p) => p.hasAir), 'Boss wave must mark portal with hasAir');

  // Progression lock thresholds (difficulty tabs unlocked globally; gating is per-map in Sprint 12)
  assert.deepEqual(DIFFICULTY_UNLOCK_STARS, { normal: 0, hard: 0, insane: 0 });
  const emptyCamp: CampaignData = { stars: {}, classicStars: {}, endlessBest: 1 };
  assert.equal(getDifficultyLockStatus('normal', emptyCamp).unlocked, true);
  assert.equal(getDifficultyLockStatus('hard', emptyCamp).unlocked, true);
  assert.equal(getDifficultyLockStatus('insane', emptyCamp).unlocked, true);
  assert.equal(resolveUnlockedDifficulty('hard', emptyCamp, false), 'hard');
  assert.equal(resolveUnlockedDifficulty('insane', emptyCamp, false), 'insane');
  assert.equal(resolveUnlockedDifficulty('insane', emptyCamp, true), 'insane');

  // Classic & Maze sequential + star-bypass + legacy preservation locks
  assert.equal(getClassicMapLockStatus(1, emptyCamp).unlocked, true); // C1
  assert.equal(getClassicMapLockStatus(6, emptyCamp).unlocked, false); // C2
  assert.equal(getClassicMapLockStatus(6, emptyCamp).prevCode, 'C1');
  assert.equal(getClassicMapLockStatus(2, emptyCamp).requiredModeStars, 5); // C3 star bypass
  // Clearing C1 unlocks C2
  assert.equal(getClassicMapLockStatus(6, { stars: {}, classicStars: { 1: 1 }, endlessBest: 1 }).unlocked, true);
  // Legacy already-cleared Omega Trident (id 5 = C11) stays unlocked even with C10 uncleared
  assert.equal(getClassicMapLockStatus(5, { stars: {}, classicStars: { 5: 3 }, endlessBest: 1 }).unlocked, true);
  // Star bypass unlocks C3 when Classic stars >= 5 even if C2 skipped
  assert.equal(getClassicMapLockStatus(2, { stars: {}, classicStars: { 1: 3, 3: 2 }, endlessBest: 1 }).unlocked, true);

  assert.equal(getMazeSectorLockStatus(1, emptyCamp).unlocked, true);
  assert.equal(getMazeSectorLockStatus(2, emptyCamp).unlocked, false);
  assert.equal(getMazeSectorLockStatus(2, { stars: { 1: 1 }, endlessBest: 1 }).unlocked, true);
  assert.equal(getMazeSectorLockStatus(3, { stars: { 1: 3, 4: 2 }, endlessBest: 1 }).unlocked, true); // 5★ bypass
  assert.equal(getMazeSectorLockStatus(10, { stars: { 10: 2 }, endlessBest: 1 }).unlocked, true); // already cleared

  // ?unlockAll=1 parser & non-mutating behavior
  assert.equal(isUnlockAllEnabled('?unlockAll=1'), true);
  assert.equal(isUnlockAllEnabled('?mode=classic&unlockAll=true'), true);
  assert.equal(isUnlockAllEnabled('?unlockAll=0'), false);
  assert.equal(isUnlockAllEnabled(''), false);
  assert.equal(getClassicMapLockStatus(15, emptyCamp, true).unlocked, true);
  assert.equal(getMazeSectorLockStatus(15, emptyCamp, true).unlocked, true);
  assert.equal(getDifficultyLockStatus('insane', emptyCamp, true).unlocked, true);
  assert.deepEqual(emptyCamp.classicStars, {});

  // Full 105-star campaign (15 Maze + 20 Classic + all hard clears + contracts + Lab + Daily) fits CloudStorage
  const allMazeStars: Record<number, number> = {};
  const allMazeHard: Record<number, 'hard' | 'insane'> = {};
  for (let i = 1; i <= 15; i++) {
    allMazeStars[i] = 3;
    allMazeHard[i] = 'insane';
  }
  const allClassicStars: Record<number, number> = {};
  const allClassicHard: Record<number, 'hard' | 'insane'> = {};
  for (let i = 1; i <= CLASSIC_SECTOR_COUNT; i++) {
    allClassicStars[i] = 3;
    allClassicHard[i] = 'insane';
  }
  assert.equal(getEarnedStarsTotal(allMazeStars, allClassicStars), 105);
  const fullCamp: CampaignData = {
    stars: allMazeStars,
    classicStars: allClassicStars,
    difficultyClears: allMazeHard,
    classicHardClears: allClassicHard,
    endlessBest: 42,
    lab: {
      starting_gold: 3,
      pod_veteran: 3,
      emp_overclock: 3,
      salvage_ops: 3,
      outpost_armor: 3,
      fusion_yield: 3,
    },
    labUpdatedAt: 1700000900000,
    dailyBest: { date: '2026-12-25', wave: 12, stars: 3, pathLen: 60 },
    contracts: CONTRACT_IDS.slice(),
    updatedAt: 1700000900000,
  };
  assert.ok(
    JSON.stringify(fullCamp).length <= CLOUD_VALUE_LIMIT,
    `Full 75-star campaign exceeded ${CLOUD_VALUE_LIMIT}: ${JSON.stringify(fullCamp).length}`
  );
});

test('Sprint 7.5: Codex Single Source of Truth matches live configs and all WebP sprites exist', () => {
  assert.deepEqual(CODEX_TABS, ['towers', 'enemies', 'abilities', 'directives', 'mechanics']);
  assert.equal(isCodexTab('towers'), true);
  assert.equal(isCodexTab('fusions'), false);
  assert.equal(isCodexTab(null), false);

  const imgDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'images');

  const { base, fusions } = buildCodexTowerEntries();
  assert.equal(base.length, BASE_ELEMENTS.length);
  assert.equal(fusions.length, FUSION_RECIPES.length);

  for (const tw of base) {
    const def = TOWER_DEFS[tw.id];
    assert.equal(tw.damage, def.damage);
    assert.equal(tw.fireRate, def.fireRate);
    assert.equal(tw.range, def.range);
    assert.equal(tw.targets, def.targets);
    assert.equal(tw.classicCost, getClassicTowerCost(tw.id));
    assert.deepEqual(tw.upgradeCosts, def.upgradeCosts);
    assert.equal(tw.spriteFrames, TOWER_SPRITE_FRAMES);
    assert.ok(tw.damageTraits.length >= 1, `Base tower ${tw.id} should have damage traits`);
    assert.ok(tw.evolutions.length >= 1, `Base tower ${tw.id} should list T2 evolutions`);
    assert.ok(
      existsSync(join(imgDir, getTowerSpriteFilename(tw.id))),
      `Missing tower sprite for ${tw.id}`
    );
  }

  for (const f of fusions) {
    const def = TOWER_DEFS[f.id];
    assert.equal(f.damage, def.damage);
    assert.equal(f.fireRate, def.fireRate);
    assert.equal(f.range, def.range);
    assert.equal(f.classicEvolutionCost, CLASSIC_EVOLUTION_BASE_COST);
    assert.deepEqual(f.recipe, def.recipe);
    assert.equal(f.spriteFrames, TOWER_SPRITE_FRAMES);
    assert.ok(f.damageTraits.length >= 1, `Fusion ${f.id} should have damage traits`);
    assert.ok(
      existsSync(join(imgDir, getTowerSpriteFilename(f.id))),
      `Missing fusion sprite for ${f.id}`
    );
  }

  const enemies = buildCodexEnemyEntries();
  assert.equal(enemies.length, ALL_ENEMY_KINDS.length - BOSS_KINDS.length);
  for (const en of enemies) {
    const baseStats = ENEMY_BASE_STATS[en.kind];
    assert.equal(en.hp, baseStats.hp);
    assert.equal(en.speed, baseStats.speed);
    assert.equal(en.reward, baseStats.reward);
    assert.equal(en.lifeCost, baseStats.lifeCost);
    assert.equal(en.flying, Boolean(baseStats.flying));
    assert.equal(en.spriteFrames, ENEMY_SPRITE_FRAMES);
    assert.ok(
      existsSync(join(imgDir, getEnemySpriteFilename(en.kind))),
      `Missing enemy sprite for ${en.kind}`
    );
  }

  const resist = getCodexBossResist();
  assert.equal(resist.slowResistPct, 50);
  assert.equal(resist.freezeSlowPct, 35);
  assert.equal(resist.freezeDurPct, 50);

  const bosses = buildCodexBossEntries();
  assert.equal(bosses.length, BOSS_KINDS.length);
  for (const boss of bosses) {
    const baseStats = ENEMY_BASE_STATS[boss.kind];
    const def = BOSS_DEFS[boss.kind];
    assert.equal(boss.hp, baseStats.hp);
    assert.equal(boss.speed, baseStats.speed);
    assert.equal(boss.reward, baseStats.reward);
    assert.equal(boss.lifeCost, baseStats.lifeCost);
    assert.equal(boss.phase2HpPct, Math.round(def.phase2HpRatio * 100));
    assert.equal(
      boss.phase3HpPct,
      def.phase3HpRatio !== null ? Math.round(def.phase3HpRatio * 100) : null
    );
    assert.ok(
      existsSync(join(imgDir, getEnemySpriteFilename(boss.kind))),
      `Missing boss sprite for ${boss.kind}`
    );
  }

  for (const variant of ALL_ENEMY_VARIANT_KEYS) {
    assert.ok(
      existsSync(join(imgDir, getEnemySpriteFilename(variant))),
      `Missing variant sprite for ${variant}`
    );
  }

  const abilities = buildCodexAbilityEntries();
  assert.equal(abilities.length, ABILITY_IDS.length);
  for (const ab of abilities) {
    assert.equal(ab.cooldownSec, ABILITY_DEFS[ab.id].cooldownSec);
    assert.equal(ab.empBaseDmg, EMP_BASE_DMG);
    assert.equal(ab.empWaveDmgStep, EMP_WAVE_DMG_STEP);
    assert.equal(ab.empFreezeSec, EMP_FREEZE_SEC);
  }

  const schedule = getCodexDirectiveSchedule();
  assert.deepEqual(schedule.campaignWaves, CAMPAIGN_DIRECTIVE_WAVES);
  assert.deepEqual(schedule.dailyWaves, DAILY_DIRECTIVE_WAVES);
  assert.equal(schedule.endlessInterval, ENDLESS_DIRECTIVE_INTERVAL);

  const directives = buildCodexDirectiveEntries();
  assert.equal(directives.length, DIRECTIVE_IDS.length);
  const repair = directives.find((d) => d.id === 'field_repair');
  assert.ok(repair);
  assert.equal(repair.fieldRepairImmediateLives, FIELD_REPAIR_IMMEDIATE_LIVES);

  const mech = getCodexMechanicsData();
  assert.equal(mech.classicMapCount, CLASSIC_MAPS.length);
  assert.equal(mech.mazeSectorCount, SECTORS.length);
  assert.equal(mech.totalMaxStars, CLASSIC_MAPS.length * 3 + SECTORS.length * 3);
  assert.equal(mech.labPerkCount, LAB_PERK_IDS.length);
  assert.equal(mech.dailyTotalWaves, DAILY_TOTAL_WAVES);
  assert.equal(mech.hardUnlockStars, DIFFICULTY_UNLOCK_STARS.hard);
  assert.equal(mech.insaneUnlockStars, DIFFICULTY_UNLOCK_STARS.insane);
});

function makeSprint8Enemy(overrides: Partial<Enemy>): Enemy {
  return {
    id: 1,
    kind: 'normal',
    x: 4.5,
    y: 4.5,
    heading: Math.PI / 2,
    hp: 100,
    maxHp: 100,
    speed: 1.0,
    reward: 5,
    lifeCost: 1,
    radius: 0.3,
    flying: false,
    slowTimer: 0,
    slowFactor: 0,
    freezeTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    hitFlash: 0,
    dead: false,
    armor: 0,
    armorPct: 0,
    armorHp: 0,
    maxArmorHp: 0,
    shield: 0,
    maxShield: 0,
    shieldDelayTimer: 0,
    shieldRegenDelay: 0,
    shieldRegenRate: 0,
    dropCount: 0,
    dropHp: 0,
    regen: 0,
    heal: 0,
    splits: 0,
    splitHp: 0,
    ...overrides,
  };
}

test('Sprint 8: Armored Husk carapace mitigates small hits, burn bypasses shell, and shatter boosts speed', () => {
  const shell = Math.round(100 * ARMORED_HUSK_SHELL_RATIO);
  const husk = makeSprint8Enemy({
    kind: 'armored',
    hp: 100,
    maxHp: 100,
    speed: 1.0,
    armor: ARMORED_HUSK_FLAT_BLOCK,
    armorPct: ARMORED_HUSK_ARMOR_PCT,
    armorHp: shell,
    maxArmorHp: shell,
    strippedSpeedMul: ARMORED_HUSK_STRIPPED_SPEED_MUL,
  });

  // Small direct hit gets 25% + flat mitigation and only dents carapace.
  const smallHit = applyShieldedDamage(husk, 8, false);
  assert.equal(smallHit.armorDealt, Math.max(1, Math.round(8 * (1 - ARMORED_HUSK_ARMOR_PCT) - ARMORED_HUSK_FLAT_BLOCK)));
  assert.equal(smallHit.hpDealt, 0);
  assert.equal(smallHit.armorShattered, false);
  assert.equal(husk.hp, 100);

  // Burn bypasses intact carapace and hits HP directly without breaking shell.
  const burnHit = applyShieldedDamage(husk, 12, true);
  assert.equal(burnHit.armorDealt, 0);
  assert.equal(burnHit.hpDealt, 12);
  assert.equal(husk.hp, 88);
  assert.ok(husk.armorHp > 0);

  // Big direct hit shatters shell, strips armor, switches variant, and accelerates once.
  const bigHit = applyShieldedDamage(husk, 100, false);
  assert.equal(bigHit.armorShattered, true);
  assert.equal(husk.armorHp, 0);
  assert.equal(husk.armorBroken, true);
  assert.equal(husk.armor, 0);
  assert.equal(husk.armorPct, 0);
  assert.equal(husk.visualVariant, 'armored_stripped');
  assert.equal(husk.speed, ARMORED_HUSK_STRIPPED_SPEED_MUL);

  // Further hits never multiply speed a second time.
  applyShieldedDamage(husk, 10, false);
  assert.equal(husk.speed, ARMORED_HUSK_STRIPPED_SPEED_MUL);
});

test('Sprint 8: Drop Carrier snaps ground troopers safely in Classic and Maze Draft', () => {
  const carrier = buildWaveQueue(5, 13).find((e) => e.kind === 'drop_carrier')!;
  assert.equal(carrier.flying, true);
  assert.ok((carrier.dropCount ?? 0) >= DROP_CARRIER_MIN_TROOPS);
  assert.ok((carrier.dropCount ?? 0) <= DROP_CARRIER_MAX_TROOPS);

  // Classic: off-road position snaps to a valid waypoint on one of the map's paths.
  const map5 = getClassicMapConfig(5);
  const snapClassic = findNearestClassicPathWaypoint(4.7, 7.2, map5, 1);
  assert.ok(snapClassic.pathIndex >= 0 && snapClassic.pathIndex < map5.paths.length);
  assert.ok(
    snapClassic.waypointIndex >= 0 &&
      snapClassic.waypointIndex < map5.paths[snapClassic.pathIndex].length
  );

  // Maze: obstacle tile snaps to a finite BFS-walkable cell.
  const grid = createGridForSector(5);
  const dist = computeDistanceField(grid);
  const snapMaze = findNearestWalkableMazeCell(0.5, 7.5, dist);
  assert.ok(Number.isFinite(dist[snapMaze.r]?.[snapMaze.c]));
});

test('Sprint 8: Shield Weaver absorbs direct and burn damage and regens after blind-spot delay', () => {
  const maxShield = Math.round(100 * SHIELD_WEAVER_SHIELD_RATIO);
  const weaver = makeSprint8Enemy({
    kind: 'shield_weaver',
    hp: 100,
    maxHp: 100,
    shield: maxShield,
    maxShield,
    shieldDelayTimer: 0,
    shieldRegenDelay: SHIELD_REGEN_DELAY_SEC,
    shieldRegenRate: SHIELD_REGEN_RATE,
  });

  // Direct hit hits shield and arms delay timer.
  const hit1 = applyShieldedDamage(weaver, 20, false);
  assert.equal(hit1.shieldDealt, 20);
  assert.equal(hit1.hpDealt, 0);
  assert.equal(weaver.shieldDelayTimer, SHIELD_REGEN_DELAY_SEC);

  // Burn hit also hits shield and resets delay timer.
  stepEnemyShield(weaver, 1.5);
  assert.equal(weaver.shield, maxShield - 20, 'Shield must not regen during delay');
  const hit2 = applyShieldedDamage(weaver, maxShield, true);
  assert.equal(hit2.shieldBroken, true);
  assert.equal(weaver.shield, 0);
  assert.equal(weaver.shieldDelayTimer, SHIELD_REGEN_DELAY_SEC);

  // After delay expires, shield rapidly regenerates from zero.
  const stillWaiting = stepEnemyShield(weaver, SHIELD_REGEN_DELAY_SEC - 0.1);
  assert.equal(stillWaiting.rechargedFromZero, false);
  assert.equal(weaver.shield, 0);

  const delayFinished = stepEnemyShield(weaver, 0.2);
  assert.equal(delayFinished.rechargedFromZero, false);
  assert.equal(weaver.shieldDelayTimer, 0);
  assert.equal(weaver.shield, 0);

  const firstRecharge = stepEnemyShield(weaver, 0.5);
  assert.equal(firstRecharge.rechargedFromZero, true);
  assert.ok(weaver.shield > 0);
  const shieldAfterFirst = weaver.shield;

  const secondRecharge = stepEnemyShield(weaver, 0.5);
  assert.equal(secondRecharge.rechargedFromZero, false);
  assert.ok(weaver.shield > shieldAfterFirst);
});

test('Sprint 8: 4 unique bosses execute distinct phase transitions and periodic abilities', () => {
  const mkTower = (c: number, r: number, isTemp = false): Tower => ({
    c,
    r,
    type: 'gatling',
    level: 1,
    isTemp,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
  });

  // 1. Assault Titan: 50% HP sheds armor, grants temporary shield, permanently boosts speed
  const titan = makeSprint8Enemy({
    kind: 'boss_titan',
    hp: 500,
    maxHp: 1000,
    speed: 1.0,
    armorPct: BOSS_DEFS.boss_titan.armorPct,
    armorLayer: 1,
  });
  const titanAct = evaluateBossPhaseTransition(titan, [])!;
  assert.equal(titanAct.stage, 2);
  assert.equal(titanAct.armorShattered, true);
  assert.ok(titanAct.shieldGranted > 0);
  assert.equal(titan.visualVariant, 'boss_titan_stripped');
  assert.equal(titan.armorPct, 0);
  assert.equal(titan.speed, BOSS_DEFS.boss_titan.phase2SpeedPermMul);
  assert.ok((titan.shieldExpireTimer ?? 0) > 0);
  const exp = stepEnemyShield(titan, BOSS_DEFS.boss_titan.phase2ShieldDurSec + 0.1);
  assert.equal(exp.expired, true);
  assert.equal(titan.shield, 0);

  // 2. Brood Matriarch: periodic swarmlings + 50% HP air drones
  const matriarch = makeSprint8Enemy({
    kind: 'boss_matriarch',
    hp: 500,
    maxHp: 1000,
    bossAbilityTimer: 0.2,
  });
  const matPeriodic = stepBossPeriodicAbility(matriarch, 0.3, [])!;
  assert.equal(matPeriodic.spawnSwarmlings, 2);
  const matPhase = evaluateBossPhaseTransition(matriarch, [])!;
  assert.equal(matPhase.spawnAirDrones, 4);

  // 3. EMP Disruptor: periodic 2-tower stun (radius 2.8) + 50% HP expands to radius 4.2 / 3 towers / 5.5s
  const empTowers = [mkTower(4, 5), mkTower(5, 4), mkTower(7, 4), mkTower(4, 4, true)];
  const empBoss = makeSprint8Enemy({
    kind: 'boss_emp',
    x: 4.5,
    y: 4.5,
    hp: 800,
    maxHp: 1000,
    shield: 200,
    maxShield: 200,
    bossAbilityTimer: 0.1,
  });
  const empPeriodic = stepBossPeriodicAbility(empBoss, 0.2, empTowers)!;
  assert.equal(empPeriodic.empRadius, 2.8);
  assert.equal(empPeriodic.stunnedTowers.length, 2);
  assert.equal(empTowers[3].stunTimer, undefined, 'Temp tower ignored by EMP Disruptor');

  empBoss.hp = 500;
  const empPhase = evaluateBossPhaseTransition(empBoss, empTowers)!;
  assert.equal(empPhase.empRadius, 4.2);
  assert.equal(empPhase.stunnedTowers.length, 3);
  assert.equal(empBoss.empPulseRadius, 4.2);
  assert.equal(empBoss.empPulseCount, 3);
  assert.equal(empBoss.empPulseStunSec, 3.0);
  assert.equal(empBoss.empPulseInterval, 5.5);

  // 4. Leviathan: 66% Stage 2 & 33% Stage 3 armor sheds, droplings, and distinct surge multipliers
  const lev = makeSprint8Enemy({
    kind: 'boss_leviathan',
    hp: 660,
    maxHp: 1000,
    speed: 1.0,
    armorPct: BOSS_DEFS.boss_leviathan.armorPct,
    armorLayer: 2,
  });
  const lev2 = evaluateBossPhaseTransition(lev, [])!;
  assert.equal(lev2.stage, 2);
  assert.equal(lev2.dropTroopers, 3);
  assert.equal(lev.armorLayer, 1);
  assert.equal(lev.visualVariant, 'boss_leviathan_p2');
  assert.equal(getBossEnrageSpeedMul(lev), BOSS_DEFS.boss_leviathan.phase2SurgeMul);

  lev.hp = 330;
  const lev3 = evaluateBossPhaseTransition(lev, [])!;
  assert.equal(lev3.stage, 3);
  assert.equal(lev3.dropTroopers, 3);
  assert.equal(lev.armorLayer, 0);
  assert.equal(lev.armorPct, 0);
  assert.equal(lev.visualVariant, 'boss_leviathan_p3');
  assert.equal(lev.speed, BOSS_DEFS.boss_leviathan.phase3SpeedPermMul);
  assert.equal(getBossEnrageSpeedMul(lev), BOSS_DEFS.boss_leviathan.phase3SurgeMul);
});

test('Sprint 8: 5-band progression, unique boss mapping, Daily seed, and Endless rotation', () => {
  // Classic progression uses sorted map rank (C1..C10), not raw ID.
  assert.equal(getProgressionBand(CLASSIC_MAPS[0].id, 'classic'), 1);
  assert.equal(getProgressionBand(CLASSIC_MAPS[1].id, 'classic'), 1);
  assert.equal(getProgressionBand(CLASSIC_MAPS[2].id, 'classic'), 2);
  assert.equal(getProgressionBand(CLASSIC_MAPS[4].id, 'classic'), 3);
  assert.equal(getProgressionBand(CLASSIC_MAPS[6].id, 'classic'), 4);
  assert.equal(getProgressionBand(CLASSIC_MAPS[8].id, 'classic'), 5);

  // Maze bands
  assert.equal(getProgressionBand(1, 'maze'), 1);
  assert.equal(getProgressionBand(4, 'maze'), 2);
  assert.equal(getProgressionBand(7, 'maze'), 3);
  assert.equal(getProgressionBand(10, 'maze'), 4);
  assert.equal(getProgressionBand(13, 'maze'), 5);

  // Band 1 never spawns Sprint 8 elites.
  for (let w = 1; w <= 10; w++) {
    const q = buildWaveQueue(w, 1, 'normal', 'maze');
    assert.equal(
      q.some((e) => e.kind === 'armored' || e.kind === 'drop_carrier' || e.kind === 'shield_weaver' || e.kind === 'splitter'),
      false
    );
  }

  // Boss assignment by Classic rank & Maze sector
  assert.equal(getBossKindForLevel(CLASSIC_MAPS[0].id, 12, 'classic'), 'boss_titan');
  assert.equal(getBossKindForLevel(CLASSIC_MAPS[3].id, 14, 'classic'), 'boss_matriarch');
  assert.equal(getBossKindForLevel(CLASSIC_MAPS[6].id, 16, 'classic'), 'boss_emp');
  assert.equal(getBossKindForLevel(CLASSIC_MAPS[9].id, 20, 'classic'), 'boss_leviathan');

  assert.equal(getBossKindForLevel(1, 10, 'maze'), 'boss_titan');
  assert.equal(getBossKindForLevel(6, 15, 'maze'), 'boss_matriarch');
  assert.equal(getBossKindForLevel(11, 14, 'maze'), 'boss_emp');
  assert.equal(getBossKindForLevel(14, 17, 'maze'), 'boss_leviathan');

  // Daily deterministic boss
  const d1 = getBossKindForLevel(DAILY_SECTOR_ID, 12, 'maze', '2026-12-25');
  const d2 = getBossKindForLevel(DAILY_SECTOR_ID, 12, 'maze', '2026-12-25');
  assert.equal(d1, d2);
  assert.ok(BOSS_KINDS.includes(d1));

  // Endless rotates all 4 bosses every 5 waves
  assert.deepEqual(
    [5, 10, 15, 20].map((w) => getBossKindForLevel(0, w, 'maze')),
    ['boss_titan', 'boss_matriarch', 'boss_emp', 'boss_leviathan']
  );
});

test('Sprint 8: First-encounter threat banner selection and seenThreats persistence', () => {
  const mem = createMemStorage();
  assert.equal(loadSeenThreats(mem).size, 0);

  const mixedQueue = [
    { kind: 'armored' as const },
    { kind: 'boss_emp' as const },
  ];
  assert.equal(pickFirstUnseenThreat(mixedQueue, new Set()), 'boss_emp', 'Prefer unseen boss first');
  assert.equal(
    pickFirstUnseenThreat(mixedQueue, new Set<ThreatKind>(['boss_emp'])),
    'armored'
  );
  assert.equal(
    pickFirstUnseenThreat(mixedQueue, new Set<ThreatKind>(THREAT_KINDS)),
    null
  );

  const updated = markThreatSeen('boss_emp', mem);
  assert.equal(updated.has('boss_emp'), true);
  assert.equal(loadSeenThreats(mem).has('boss_emp'), true);
  assert.ok(mem.getItem(SEEN_THREATS_KEY));

  resetAllProgress(mem);
  assert.equal(mem.getItem(SEEN_THREATS_KEY), null);
  assert.equal(loadSeenThreats(mem).size, 0);
});

test('Sprint 9A: CrazyGames SDK v3 env gating, midgame 4-min cooldown, newcomer gate, and adError audio restore', async () => {
  // Disabled or local CrazyGames SDK environment falls back cleanly to no-op
  assert.equal(
    isCrazyGamesSdkActive({ CrazyGames: { SDK: { environment: 'disabled' } } }),
    false
  );
  assert.equal(
    isCrazyGamesSdkActive({ CrazyGames: { SDK: { environment: 'local' } } }),
    false
  );
  assert.equal(
    isCrazyGamesSdkActive({ CrazyGames: { SDK: { environment: 'crazygames' } } }),
    true
  );
  assert.equal(
    detectAdPlatform({
      windowObj: {
        location: { hostname: 'itch.io', search: '' },
        CrazyGames: { SDK: { environment: 'disabled', ad: { requestAd: () => {} } } },
      },
    }),
    'none'
  );

  // Failed SDK init degrades gracefully to unavailable
  const failingWin: AdsWindowLike = {
    CrazyGames: {
      SDK: {
        environment: 'crazygames',
        init: () => Promise.reject(new Error('offline')),
        ad: { requestAd: () => {} },
      },
    },
  };
  const failingAds = createAdsController({ windowObj: failingWin });
  const failRes = await failingAds.showRewardedAd('revive');
  assert.equal(failRes.rewarded, false);
  assert.equal(failingAds.isRewardedAvailable(), false);
  assert.equal(failingAds.isMidgameAvailable(), false);

  // Midgame ad: never after newcomer's 1st battle, enforced 4-minute hard cooldown
  let nowMs = 1_000_000;
  let shouldErrorNext = false;
  const log: string[] = [];
  const cgWin: AdsWindowLike = {
    CrazyGames: {
      SDK: {
        environment: 'crazygames',
        init: () => Promise.resolve(),
        ad: {
          requestAd: (type, cb) => {
            log.push(`req:${type}`);
            cb?.adStarted?.();
            if (shouldErrorNext) {
              cb?.adError?.('no_fill');
            } else {
              cb?.adFinished?.();
            }
          },
        },
        game: {
          gameplayStart: () => log.push('start'),
          gameplayStop: () => log.push('stop'),
          happytime: () => log.push('happy'),
        },
      },
    },
  };
  const ads = createAdsController({
    windowObj: cgWin,
    now: () => nowMs,
    onAdStart: (p) => log.push(`mute:${p}`),
    onAdEnd: (p, r) => log.push(`unmute:${p}:${r.rewarded}`),
  });

  assert.equal(
    canShowMidgameAd({ available: true, completedBattles: 1, nowMs, lastMidgameAtMs: null }),
    false
  );
  assert.equal(
    canShowMidgameAd({ available: true, completedBattles: 2, nowMs, lastMidgameAtMs: null }),
    true
  );

  // Battle #1: newcomer gate blocks midgame ad completely
  const r1 = await ads.showMidgameAd(1);
  assert.equal(r1.rewarded, false);
  assert.deepEqual(log, []);

  // Battle #2: midgame ad fires and records cooldown timestamp
  const r2 = await ads.showMidgameAd(2);
  assert.equal(r2.rewarded, true);
  assert.deepEqual(log, ['mute:midgame', 'req:midgame', 'unmute:midgame:true']);

  // 3 minutes later: still inside 4-minute hard cooldown
  nowMs += MIDGAME_AD_COOLDOWN_MS - 60_000;
  const r3 = await ads.showMidgameAd(3);
  assert.equal(r3.rewarded, false);

  // At 4 minutes: eligible again, and adError still restores audio via onAdEnd
  nowMs += 60_000;
  shouldErrorNext = true;
  log.length = 0;
  const r4 = await ads.showMidgameAd(4);
  assert.equal(r4.rewarded, false);
  assert.equal(r4.error, 'no_fill');
  assert.deepEqual(log, ['mute:midgame', 'req:midgame', 'unmute:midgame:false']);
});

test('Sprint 9A: Revive restores 50% base lives, clears enemies near exit, and x2 Lab reward persists & merges', () => {
  assert.equal(computeReviveLives(20), 10);
  assert.equal(computeReviveLives(15), 8);
  assert.equal(computeReviveLives(1), 1);

  const enemies = [
    { id: 'near', x: EXIT.c + 0.5 - 2, y: EXIT.r + 0.5 },
    { id: 'edge', x: EXIT.c + 0.5 - 5, y: EXIT.r + 0.5 },
    { id: 'far', x: 2.5, y: 2.5 },
  ];
  const { kept, cleared } = filterEnemiesAfterRevive(enemies, [EXIT], 5);
  assert.deepEqual(
    cleared.map((e) => e.id),
    ['near', 'edge']
  );
  assert.deepEqual(
    kept.map((e) => e.id),
    ['far']
  );

  assert.equal(canDoubleVictoryReward(false, true, 3), true);
  assert.equal(canDoubleVictoryReward(true, true, 3), false);
  assert.equal(canDoubleVictoryReward(false, false, 3), false);
  assert.equal(canDoubleVictoryReward(false, true, 0), false);

  // Completed battles counter persists in storage
  const mem = createMemStorage();
  assert.equal(getCompletedBattlesCount(mem), 0);
  assert.equal(incrementCompletedBattlesCount(mem), 1);
  assert.equal(incrementCompletedBattlesCount(mem), 2);
  assert.equal(getCompletedBattlesCount(mem), 2);

  // x2 Lab reward adds adBonusStars to Command Lab budget & union-merges in cloud
  const store = createProgressStore({ storage: mem, now: () => 5000 });
  store.saveStar(1, 2);
  const afterDouble = store.addAdBonusStars(2);
  assert.equal(afterDouble.adBonusStars, 2);
  assert.equal(getAvailableStars(afterDouble), 4);
  assert.equal(loadCampaignData(mem).adBonusStars, 2);

  const merged = mergeCampaignData(
    { stars: { 1: 2 }, endlessBest: 1, adBonusStars: 2, updatedAt: 5000 },
    { stars: { 1: 2 }, endlessBest: 1, adBonusStars: 5, updatedAt: 4000 }
  );
  assert.equal(merged.merged.adBonusStars, 5);
  assert.equal(merged.writeToLocal, true);
});

test('Sprint 9A: CrazyGames Data cloud storage takes priority over Telegram CloudStorage and localStorage fallback', async () => {
  const cgDataMap = new Map<string, string>();
  const cgWin: AdsWindowLike = {
    CrazyGames: {
      SDK: {
        environment: 'crazygames',
        init: () => Promise.resolve(),
        data: {
          getItem: (k) => cgDataMap.get(k) ?? null,
          setItem: (k, v) => {
            cgDataMap.set(k, v);
          },
          removeItem: (k) => {
            cgDataMap.delete(k);
          },
        },
      },
    },
  };
  const tgCloud: CloudStorageLike = {
    getItems: async () => ({}),
    setItem: async () => true,
    removeItems: async () => true,
  };

  // Priority: CrazyGames Data > Telegram CloudStorage > null (localStorage fallback)
  const resolvedCg = resolveCloudStorage({ windowObj: cgWin, telegramCloud: tgCloud });
  assert.ok(resolvedCg !== null && resolvedCg !== tgCloud);

  const disabledWin: AdsWindowLike = {
    CrazyGames: {
      SDK: {
        environment: 'disabled',
        data: { getItem: () => null, setItem: () => {} },
      },
    },
  };
  assert.equal(createCrazyGamesCloudStorage(disabledWin), null);
  assert.equal(resolveCloudStorage({ windowObj: disabledWin, telegramCloud: tgCloud }), tgCloud);
  assert.equal(resolveCloudStorage({ windowObj: disabledWin, telegramCloud: null }), null);

  // Full ProgressStore round-trip with CrazyGames Data module
  const localMem = createMemStorage();
  const storeA = createProgressStore({ storage: localMem, cloud: resolvedCg, now: () => 10_000 });
  storeA.saveStar(1, 3);
  storeA.addAdBonusStars(3);
  await storeA.flushPending();
  assert.ok(cgDataMap.has(CAMPAIGN_KEY));

  // Hydrate fresh device from CrazyGames Data cloud
  const freshMem = createMemStorage();
  const storeB = createProgressStore({ storage: freshMem, cloud: resolvedCg, now: () => 12_000 });
  const syncRes = await storeB.syncFromCloud();
  assert.equal(syncRes.campaignChanged, true);
  const loaded = storeB.loadCampaign();
  assert.equal(loaded.stars[1], 3);
  assert.equal(loaded.adBonusStars, 3);
});

// ------------------------------------------------------------------
// Sprint 9C: Lightweight analytics & standalone release checks
// ------------------------------------------------------------------
test('analytics service acts as silent no-op without env keys', () => {
  const appended: unknown[] = [];
  const win: AnalyticsWindowLike = {};
  const doc: AnalyticsDocumentLike = {
    head: { appendChild: (node) => appended.push(node) },
    createElement: () => ({ async: false, src: '', setAttribute() {} }),
    querySelector: () => null,
  };
  const service = createAnalyticsService({
    gaMeasurementId: '',
    plausibleDomain: '',
    windowObj: win,
    documentObj: doc,
  });

  assert.equal(service.provider, 'none');
  assert.equal(service.enabled, false);
  service.init();
  service.trackLevelStart({ mode: 'maze', mapId: 1, difficulty: 'normal' });
  service.trackLevelWin({ mode: 'maze', mapId: 1, difficulty: 'normal', stars: 3, wave: 12 });
  service.trackLevelLose({ mode: 'classic', mapId: 2, difficulty: 'hard', wave: 7 });
  service.trackAdOffered({ placement: 'revive' });
  service.trackAdWatched({ placement: 'x2_reward' });

  assert.equal(appended.length, 0);
  assert.equal(win.gtag, undefined);
  assert.equal(win.plausible, undefined);
  assert.equal(win.dataLayer, undefined);
});

test('analytics service dispatches GA4 and Plausible events and normalizes placements', () => {
  assert.equal(normalizeAdPlacement('revive'), 'revive');
  assert.equal(normalizeAdPlacement('double_reward'), 'x2_reward');
  assert.equal(normalizeAdPlacement('x2_reward'), 'x2_reward');
  assert.equal(normalizeAdPlacement('directive_reroll'), 'reroll_directive');
  assert.equal(normalizeAdPlacement('reroll_directive'), 'reroll_directive');
  assert.equal(normalizeAdPlacement('midgame'), 'midgame');

  const scripts: Array<{ src: string; attrs: Record<string, string>; async: boolean; defer?: boolean }> = [];
  const win: AnalyticsWindowLike = {};
  const doc: AnalyticsDocumentLike = {
    head: {
      appendChild: (node) => {
        scripts.push(node as (typeof scripts)[number]);
        return node;
      },
    },
    createElement: () => {
      const attrs: Record<string, string> = {};
      const el: AnalyticsScriptElementLike & { attrs: Record<string, string> } = {
        async: false,
        src: '',
        attrs,
        setAttribute(name: string, value: string) {
          attrs[name] = value;
        },
      };
      return el;
    },
    querySelector: (selector) => {
      const m = selector.match(/^script\[src="(.+)"\]$/);
      if (!m) return null;
      return scripts.find((s) => s.src === m[1]) ?? null;
    },
  };

  const gaEvents: unknown[][] = [];
  const plausibleEvents: Array<{ name: string; props?: Record<string, unknown> }> = [];
  const service = createAnalyticsService({
    gaMeasurementId: 'G-TEST1234',
    plausibleDomain: 'sector-zero.example',
    windowObj: win,
    documentObj: doc,
  });

  assert.equal(service.provider, 'both');
  assert.equal(service.enabled, true);
  service.init();
  // Second init must not duplicate script tags
  service.init();
  assert.equal(scripts.length, 2);
  assert.ok(scripts[0].src.includes('googletagmanager.com/gtag/js?id=G-TEST1234'));
  assert.equal(scripts[1].src, 'https://plausible.io/js/script.js');
  assert.equal(scripts[1].attrs['data-domain'], 'sector-zero.example');

  const origGtag = win.gtag!;
  win.gtag = (...args: unknown[]) => {
    gaEvents.push(args);
    origGtag(...args);
  };
  const origPlausible = win.plausible!;
  win.plausible = Object.assign(
    (name: string, options?: { props?: Record<string, unknown> }) => {
      plausibleEvents.push({ name, props: options?.props });
      origPlausible(name, options);
    },
    { q: origPlausible.q }
  );

  service.trackLevelStart({ mode: 'maze', mapId: 1, difficulty: 'normal' });
  service.trackLevelWin({ mode: 'maze', mapId: 1, difficulty: 'normal', stars: 3, wave: 15 });
  service.trackLevelLose({ mode: 'classic', mapId: 2, difficulty: 'hard', wave: 6 });
  service.trackAdOffered({ placement: 'reroll_directive' });
  service.trackAdWatched({ placement: 'midgame' });

  assert.equal(gaEvents.length, 5);
  assert.deepEqual(gaEvents[0], ['event', 'level_start', { mode: 'maze', mapId: 1, difficulty: 'normal' }]);
  assert.deepEqual(gaEvents[1], [
    'event',
    'level_win',
    { mode: 'maze', mapId: 1, difficulty: 'normal', stars: 3, wave: 15 },
  ]);
  assert.deepEqual(gaEvents[2], ['event', 'level_lose', { mode: 'classic', mapId: 2, difficulty: 'hard', wave: 6 }]);
  assert.deepEqual(gaEvents[3], ['event', 'ad_offered', { placement: 'reroll_directive' }]);
  assert.deepEqual(gaEvents[4], ['event', 'ad_watched', { placement: 'midgame' }]);

  assert.equal(plausibleEvents.length, 5);
  assert.deepEqual(plausibleEvents[0], {
    name: 'level_start',
    props: { mode: 'maze', mapId: 1, difficulty: 'normal' },
  });
  assert.deepEqual(plausibleEvents[4], {
    name: 'ad_watched',
    props: { placement: 'midgame' },
  });
});

test('standalone release without CrazyGames SDK or Telegram hides ads and uses localStorage', () => {
  const standaloneWin = { location: { hostname: 'html-classic.itch.zone', search: '' } };
  assert.equal(detectAdPlatform({ windowObj: standaloneWin, adsgramBlockId: '1234', isDev: false }), 'none');
  const ads = createAdsController({ windowObj: standaloneWin, adsgramBlockId: '1234', isDev: false });
  assert.equal(ads.platform, 'none');
  assert.equal(ads.isRewardedAvailable(), false);
  assert.equal(ads.isMidgameAvailable(), false);
  assert.equal(canUseRevive(false, ads.isRewardedAvailable()), false);
  assert.equal(canDoubleVictoryReward(false, ads.isRewardedAvailable(), 3), false);
  assert.equal(canRerollDirectives(false, ads.isRewardedAvailable(), [], ['cryo_shatter']), false);

  const cloud = resolveCloudStorage({ windowObj: standaloneWin, telegramCloud: null });
  assert.equal(cloud, null);
  const localMem = createMemStorage();
  const store = createProgressStore({ storage: localMem, cloud });
  assert.equal(store.hasCloud, false);
  store.saveStar(1, 2);
  store.saveClassicStar(1, 3);
  assert.equal(store.loadCampaign().stars[1], 2);
  assert.equal(store.loadCampaign().classicStars?.[1], 3);
});

test('Sprint 10A: Classic tactical pads (high_ground +20% range, overcharge +15% speed, debris clear) and 60/105 stars', () => {
  // 20 Classic maps -> 60 Classic stars, 105 total stars with Maze
  assert.equal(CLASSIC_MAPS.length, 20);
  assert.equal(CLASSIC_STAR_UNLOCK_THRESHOLDS.length, 20);
  const mech = getCodexMechanicsData();
  assert.equal(mech.classicMapCount, 20);
  assert.equal(mech.classicMaxStars, 60);
  assert.equal(mech.totalMaxStars, 105);
  assert.equal(mech.highGroundRangePct, 20);
  assert.equal(mech.overchargeRatePct, 15);

  // New maps C5 (id 11), C7 (id 12), C10 (id 13), C12 (id 14), C15 (id 15)
  const c5 = getClassicMapConfig(11);
  assert.equal(c5.code, 'C5');
  assert.ok(
    c5.buildPads.filter((p) => getClassicPadBaseType(p) === 'high_ground').length >= 4,
    'Sniper Canyon must emphasize high_ground pads'
  );
  const c7 = getClassicMapConfig(12);
  assert.equal(c7.code, 'C7');
  assert.ok(
    c7.buildPads.filter((p) => getClassicPadBaseType(p) === 'overcharge').length >= 4,
    'Reactor Ring must emphasize overcharge pads'
  );
  const c10Locks = getClassicMapConfig(13);
  assert.equal(c10Locks.code, 'C10');
  assert.ok(
    c10Locks.buildPads.filter((p) => getClassicPadBaseType(p) === 'debris').length >= 4,
    'Collapsed Locks must emphasize debris pads'
  );
  const c15 = getClassicMapConfig(15);
  assert.equal(c15.code, 'C15');
  assert.equal(getUniqueClassicPortals(c15).length, 4);
  assert.equal(getBossKindForLevel(15, c15.totalWaves, 'classic'), 'boss_leviathan');
  assert.ok(c15.buildPads.some((p) => getClassicPadBaseType(p) === 'high_ground'));
  assert.ok(c15.buildPads.some((p) => getClassicPadBaseType(p) === 'overcharge'));
  assert.ok(c15.buildPads.some((p) => getClassicPadBaseType(p) === 'debris'));

  // High ground (+20% range) & Overcharge (+15% fire rate) bonus calculations
  const grid15 = createGridForClassicMap(15);
  const hgPad = c15.buildPads.find((p) => getClassicPadBaseType(p) === 'high_ground')!;
  const ocPad = c15.buildPads.find((p) => getClassicPadBaseType(p) === 'overcharge')!;
  const normPad = c15.buildPads.find((p) => getClassicPadBaseType(p) === 'normal')!;
  const debrisPad = c15.buildPads.find(
    (p) => getClassicPadBaseType(p) === 'debris' && p.revealedType === 'high_ground'
  )!;

  const hgBonus = getClassicPadBonuses(c15, hgPad.c, hgPad.r, grid15);
  assert.equal(hgBonus.effectiveType, 'high_ground');
  assert.equal(hgBonus.rangeMul, CLASSIC_HIGH_GROUND_RANGE_MUL);
  assert.equal(hgBonus.fireRateMul, 1);

  const ocBonus = getClassicPadBonuses(c15, ocPad.c, ocPad.r, grid15);
  assert.equal(ocBonus.effectiveType, 'overcharge');
  assert.equal(ocBonus.rangeMul, 1);
  assert.equal(ocBonus.fireRateMul, CLASSIC_OVERCHARGE_RATE_MUL);

  const normBonus = getClassicPadBonuses(c15, normPad.c, normPad.r, grid15);
  assert.equal(normBonus.effectiveType, 'normal');
  assert.equal(normBonus.rangeMul, 1);
  assert.equal(normBonus.fireRateMul, 1);

  // Debris pad lifecycle: starts blocked as CELL_OBSTACLE, requires credits, reveals hidden bonus
  assert.equal(grid15[debrisPad.r][debrisPad.c], CELL_OBSTACLE);
  assert.equal(isClassicDebrisBlocked(grid15, debrisPad), true);
  assert.equal(getClassicPadEffectiveType(debrisPad, grid15), 'debris');
  const cost = getClassicPadClearCost(debrisPad);
  assert.ok(cost >= 40 && cost <= 70, `Debris clear cost ${cost} should be in 40..70`);

  // Insufficient gold cannot clear debris
  assert.equal(clearClassicDebris(grid15, debrisPad, cost - 1), null);
  assert.equal(isClassicDebrisBlocked(grid15, debrisPad), true);

  // Clearing debris deducts exact gold, sets CELL_EMPTY, and reveals hidden high_ground bonus
  const cleared = clearClassicDebris(grid15, debrisPad, 100);
  assert.ok(cleared);
  assert.equal(cleared.cost, cost);
  assert.equal(cleared.nextGold, 100 - cost);
  assert.equal(cleared.revealedType, 'high_ground');
  assert.equal(grid15[debrisPad.r][debrisPad.c], CELL_EMPTY);
  assert.equal(isClassicDebrisBlocked(grid15, debrisPad), false);
  const revealedBonus = getClassicPadBonuses(c15, debrisPad.c, debrisPad.r, grid15);
  assert.equal(revealedBonus.effectiveType, 'high_ground');
  assert.equal(revealedBonus.rangeMul, CLASSIC_HIGH_GROUND_RANGE_MUL);

  // Cannot clear the same debris pad twice
  assert.equal(clearClassicDebris(grid15, debrisPad, 500), null);

  // Cleared debris survives SavedMission compact v2 round-trip via grid
  const saved: SavedMission = {
    mode: 'classic',
    sectorId: 15,
    classicSectorId: 15,
    phase: 'BUILD_READY',
    wave: 2,
    lives: 20,
    gold: 120,
    kills: 5,
    speed: 1,
    grid: grid15,
    towers: [],
    draftQueue: [],
    draftIndex: 0,
  };
  const encoded = serializeMissionForCloud(saved);
  const decoded = deserializeMissionEnvelope(encoded);
  assert.ok(decoded.mission);
  assert.equal(isClassicDebrisBlocked(decoded.mission.grid, debrisPad), false);
  assert.equal(
    getClassicPadBonuses(c15, debrisPad.c, debrisPad.r, decoded.mission.grid).effectiveType,
    'high_ground'
  );
});

test('Sprint 11: Audio controller works headless without AudioContext, throttles rapid SFX, wires limiter bus, and preserves mute across adStarted/adFinished', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevPerf = globalThis.performance;

  const allTowerIds: TowerId[] = [
    'plasma',
    'cryo',
    'mortar',
    'gatling',
    'laser',
    'sam',
    'acid_mist',
    'napalm_siege',
    'tesla_coil',
    'railgun',
    'gravity_well',
    'flak_storm',
    'ion_beam',
    'frost_shard',
    'orbital_strike',
    'sky_shield',
  ];

  // 1. Headless mode without window / AudioContext
  try {
    delete (globalThis as { window?: unknown }).window;
    const headless = createAudioController();
    headless.unlock();
    for (const id of allTowerIds) headless.sfxShot(id);
    headless.sfxArmorBreak();
    headless.sfxShieldBreak();
    headless.sfxDropPod();
    headless.sfxDebrisClear();
    headless.sfxBossPhase2();
    headless.sfxEnemyDie(true);
    headless.setAdMuted(true);
    headless.setAdMuted(false);
    assert.equal(headless.muted, false);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }

  // 2. Mock AudioContext with limiter, throttling, and manual mute persistence
  let fakeNowMs = 1000;
  let oscCount = 0;
  let noiseCount = 0;
  let compressorCount = 0;
  let compressorConnectedToDest = false;
  let suspendCount = 0;
  let resumeCount = 0;

  const makeParam = () => ({
    value: 0,
    setValueAtTime(v: number) {
      this.value = v;
    },
    exponentialRampToValueAtTime(v: number) {
      this.value = v;
    },
  });

  const destNode = { id: 'destination' };

  class MockAudioContext {
    currentTime = 0;
    sampleRate = 44100;
    state: AudioContextState = 'running';
    destination = destNode;
    createGain() {
      return {
        gain: makeParam(),
        connect() {},
      };
    }
    createDynamicsCompressor() {
      compressorCount += 1;
      return {
        threshold: makeParam(),
        knee: makeParam(),
        ratio: makeParam(),
        attack: makeParam(),
        release: makeParam(),
        connect(target: unknown) {
          if (target === destNode) compressorConnectedToDest = true;
        },
      };
    }
    createOscillator() {
      oscCount += 1;
      return {
        type: 'sine',
        frequency: makeParam(),
        onended: null as (() => void) | null,
        connect() {},
        start() {},
        stop() {
          if (this.onended) this.onended();
        },
      };
    }
    createBuffer(_ch: number, len: number) {
      const data = new Float32Array(len);
      return {
        getChannelData() {
          return data;
        },
      };
    }
    createBufferSource() {
      noiseCount += 1;
      return {
        buffer: null,
        onended: null as (() => void) | null,
        connect() {},
        start() {},
        stop() {
          if (this.onended) this.onended();
        },
      };
    }
    createBiquadFilter() {
      return {
        type: 'lowpass',
        frequency: makeParam(),
        Q: makeParam(),
        connect() {},
      };
    }
    suspend() {
      suspendCount += 1;
      this.state = 'suspended';
      return Promise.resolve();
    }
    resume() {
      resumeCount += 1;
      this.state = 'running';
      return Promise.resolve();
    }
  }

  try {
    (globalThis as { window?: unknown }).window = { AudioContext: MockAudioContext };
    Object.defineProperty(globalThis, 'performance', {
      configurable: true,
      value: { now: () => fakeNowMs },
    });

    const audio = createAudioController();
    audio.unlock();

    // Verify all 16 tower/T2 profiles trigger audio and wire the limiter bus
    for (const id of allTowerIds) {
      audio.sfxShot(id);
    }
    assert.equal(compressorCount, 1);
    assert.equal(compressorConnectedToDest, true);
    assert.ok(oscCount >= 16);
    assert.ok(noiseCount >= 6);

    // Throttling: rapid gatling shots within cooldown only emit once
    fakeNowMs = 5000;
    const beforeOsc = oscCount;
    const beforeNoise = noiseCount;
    audio.sfxShot('gatling');
    const afterFirstOsc = oscCount;
    const afterFirstNoise = noiseCount;
    assert.equal(afterFirstOsc - beforeOsc, 1);
    assert.equal(afterFirstNoise - beforeNoise, 1);

    // Inside cooldown window (45ms for gatling)
    fakeNowMs += SFX_COOLDOWNS_MS['shot:gatling'] - 10;
    audio.sfxShot('gatling');
    assert.equal(oscCount, afterFirstOsc);
    assert.equal(noiseCount, afterFirstNoise);

    // After cooldown expires
    fakeNowMs += 20;
    audio.sfxShot('gatling');
    assert.equal(oscCount, afterFirstOsc + 1);
    assert.equal(noiseCount, afterFirstNoise + 1);

    // Combat SFX throttling (armorBreak)
    fakeNowMs = 6000;
    const armorBefore = oscCount;
    audio.sfxArmorBreak();
    const armorAfterFirst = oscCount;
    assert.ok(armorAfterFirst > armorBefore);
    fakeNowMs += SFX_COOLDOWNS_MS.armorBreak - 15;
    audio.sfxArmorBreak();
    assert.equal(oscCount, armorAfterFirst);
    fakeNowMs += 25;
    audio.sfxArmorBreak();
    assert.ok(oscCount > armorAfterFirst);

    // Manual mute state persists across adStarted (setAdMuted(true)) / adFinished (setAdMuted(false))
    audio.toggleMute();
    assert.equal(audio.muted, true);
    assert.equal(audio.bgmMuted, true);
    assert.equal(audio.sfxMuted, true);

    const mutedOscBefore = oscCount;
    audio.setAdMuted(true);
    assert.equal(audio.adMuted, true);
    assert.equal(suspendCount, 1);
    audio.sfxShieldBreak();
    audio.setAdMuted(false);
    assert.equal(audio.adMuted, false);
    assert.equal(audio.muted, true);
    assert.equal(audio.bgmMuted, true);
    assert.equal(audio.sfxMuted, true);
    // Should NOT resume context while user manually muted SFX
    assert.equal(resumeCount, 0);
    // Still silent after ad finishes
    fakeNowMs = 9000;
    audio.sfxDropPod();
    audio.sfxDebrisClear();
    assert.equal(oscCount, mutedOscBefore);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
    Object.defineProperty(globalThis, 'performance', {
      configurable: true,
      value: prevPerf,
    });
  }
});

test('Sprint 12: Legacy migration into normal, independent per-difficulty stars, CloudStorage merge & budget', () => {
  // 1. Automatic safe migration of legacy save into normal without losing progress
  const mem = createMemStorage();
  mem.setItem(
    CAMPAIGN_KEY,
    JSON.stringify({
      stars: { 1: 3, 2: 2, 5: 1 },
      classicStars: { 1: 3, 6: 2 },
      endlessBest: 15,
    })
  );
  const migrated = loadCampaignData(mem);
  assert.deepEqual(migrated.stars, { 1: 3, 2: 2, 5: 1 });
  assert.deepEqual(migrated.starsByDifficulty?.normal, { 1: 3, 2: 2, 5: 1 });
  assert.equal(migrated.starsByDifficulty?.hard, undefined);
  assert.equal(migrated.starsByDifficulty?.insane, undefined);
  assert.deepEqual(migrated.classicStars, { 1: 3, 6: 2 });
  assert.deepEqual(migrated.classicStarsByDifficulty?.normal, { 1: 3, 6: 2 });
  assert.equal(getMapStars(migrated, 'maze', 1, 'normal'), 3);
  assert.equal(getMapStars(migrated, 'maze', 1, 'hard'), 0);
  assert.equal(getModeStarsTotalForDifficulty(migrated, 'maze', 'normal'), 6);
  assert.equal(getModeStarsTotalForDifficulty(migrated, 'maze', 'hard'), 0);
  assert.equal(getModeStarsTotalForDifficulty(migrated, 'classic', 'normal'), 5);

  // 2. Independent recording of stars for normal / hard / insane in ProgressStore
  const store = createProgressStore({ storage: mem });
  store.saveStar(1, 2, 'hard');
  store.saveStar(1, 3, 'insane');
  store.saveStar(1, 1, 'hard'); // lower star must not overwrite higher star
  store.saveClassicStar(1, 1, 'hard');
  store.saveClassicStar(1, 3, 'insane');
  store.saveClassicStar(2, 2, 'normal');

  const updated = store.loadCampaign();
  assert.equal(getMapStars(updated, 'maze', 1, 'normal'), 3);
  assert.equal(getMapStars(updated, 'maze', 1, 'hard'), 2);
  assert.equal(getMapStars(updated, 'maze', 1, 'insane'), 3);
  assert.equal(getModeStarsTotalForDifficulty(updated, 'maze', 'normal'), 6);
  assert.equal(getModeStarsTotalForDifficulty(updated, 'maze', 'hard'), 2);
  assert.equal(getModeStarsTotalForDifficulty(updated, 'maze', 'insane'), 3);

  assert.equal(getMapStars(updated, 'classic', 1, 'normal'), 3);
  assert.equal(getMapStars(updated, 'classic', 1, 'hard'), 1);
  assert.equal(getMapStars(updated, 'classic', 1, 'insane'), 3);
  assert.equal(getModeStarsTotalForDifficulty(updated, 'classic', 'normal'), 7);
  assert.equal(getModeStarsTotalForDifficulty(updated, 'classic', 'hard'), 1);
  assert.equal(getModeStarsTotalForDifficulty(updated, 'classic', 'insane'), 3);

  // 3. Union-max merge across devices preserves per-difficulty stars independently
  const localCamp: CampaignData = {
    stars: { 1: 3 },
    starsByDifficulty: { normal: { 1: 3 }, hard: { 1: 2 } },
    classicStars: { 1: 2 },
    classicStarsByDifficulty: { normal: { 1: 2 }, hard: { 1: 3 } },
    endlessBest: 1,
    updatedAt: 1000,
  };
  const cloudCamp: CampaignData = {
    stars: { 1: 2, 2: 3 },
    starsByDifficulty: { normal: { 1: 2, 2: 3 }, hard: { 1: 3 }, insane: { 1: 1 } },
    classicStars: { 1: 3 },
    classicStarsByDifficulty: { normal: { 1: 3 }, insane: { 1: 2 } },
    endlessBest: 1,
    updatedAt: 2000,
  };
  const merged = mergeCampaignData(localCamp, cloudCamp);
  assert.deepEqual(merged.merged.starsByDifficulty, {
    normal: { 1: 3, 2: 3 },
    hard: { 1: 3 },
    insane: { 1: 1 },
  });
  assert.deepEqual(merged.merged.classicStarsByDifficulty, {
    normal: { 1: 3 },
    hard: { 1: 3 },
    insane: { 1: 2 },
  });
  assert.equal(merged.writeToLocal, true);
  assert.equal(merged.pushToCloud, true);

  // 4. Full 15x3 Maze + 15x3 Classic campaign still fits Telegram CloudStorage <= 4096 bytes
  const fullBucket: Record<number, number> = {};
  for (let i = 1; i <= 15; i++) fullBucket[i] = 3;
  const maxCampaign: CampaignData = {
    stars: { ...fullBucket },
    classicStars: { ...fullBucket },
    starsByDifficulty: {
      normal: { ...fullBucket },
      hard: { ...fullBucket },
      insane: { ...fullBucket },
    },
    classicStarsByDifficulty: {
      normal: { ...fullBucket },
      hard: { ...fullBucket },
      insane: { ...fullBucket },
    },
    endlessBest: 50,
    contracts: CONTRACT_IDS.slice(),
    lab: {
      starting_gold: 3,
      pod_veteran: 3,
      emp_overclock: 3,
      salvage_ops: 3,
      outpost_armor: 3,
      fusion_yield: 3,
    },
    dailyBest: { date: '2026-12-26', wave: 12, stars: 3, pathLen: 60 },
    updatedAt: 1700000999000,
  };
  const encoded = JSON.stringify(maxCampaign);
  assert.ok(
    encoded.length <= CLOUD_VALUE_LIMIT,
    `Full 3-difficulty campaign exceeded ${CLOUD_VALUE_LIMIT}: ${encoded.length}`
  );
  assert.equal(getModeStarsTotalForDifficulty(maxCampaign, 'maze', 'hard'), 45);
  assert.equal(getModeStarsTotalForDifficulty(maxCampaign, 'classic', 'insane'), 45);
});

test('Sprint 12: Step-by-step progression (normal -> hard -> insane) without global 21★ gate', () => {
  const empty: CampaignData = { stars: {}, classicStars: {}, endlessBest: 1 };

  // Global difficulty thresholds removed (all difficulty tabs accessible)
  assert.deepEqual(DIFFICULTY_UNLOCK_STARS, { normal: 0, hard: 0, insane: 0 });
  assert.equal(getDifficultyLockStatus('hard', empty).unlocked, true);
  assert.equal(getDifficultyLockStatus('insane', empty).unlocked, true);

  // Hard & Insane maps are locked until the SAME map is cleared on the previous difficulty
  const c1HardLocked = getClassicMapLockStatus(1, empty, false, 'hard');
  assert.equal(c1HardLocked.unlocked, false);
  assert.equal(c1HardLocked.requiredDifficulty, 'normal');
  assert.equal(c1HardLocked.mapCode, 'C1');

  const s1HardLocked = getMazeSectorLockStatus(1, empty, false, 'hard');
  assert.equal(s1HardLocked.unlocked, false);
  assert.equal(s1HardLocked.requiredDifficulty, 'normal');
  assert.equal(s1HardLocked.mapCode, 'S1');

  // Clearing C1 on normal (1★) unlocks C1 on hard, NOT C2 on hard, and NOT C1 on insane
  const afterC1Normal: CampaignData = {
    stars: {},
    classicStars: { 1: 1 },
    classicStarsByDifficulty: { normal: { 1: 1 } },
    endlessBest: 1,
  };
  assert.equal(getClassicMapLockStatus(1, afterC1Normal, false, 'hard').unlocked, true);
  assert.equal(getClassicMapLockStatus(6, afterC1Normal, false, 'hard').unlocked, false);
  const c1InsaneLocked = getClassicMapLockStatus(1, afterC1Normal, false, 'insane');
  assert.equal(c1InsaneLocked.unlocked, false);
  assert.equal(c1InsaneLocked.requiredDifficulty, 'hard');
  assert.equal(c1InsaneLocked.mapCode, 'C1');

  // Clearing C1 on hard (1★) immediately unlocks C1 on insane even with only 2 total stars (no 21★ gate!)
  const afterC1Hard: CampaignData = {
    stars: {},
    classicStars: { 1: 1 },
    classicStarsByDifficulty: { normal: { 1: 1 }, hard: { 1: 1 } },
    endlessBest: 1,
  };
  assert.equal(getClassicMapLockStatus(1, afterC1Hard, false, 'insane').unlocked, true);
  assert.equal(getClassicMapLockStatus(6, afterC1Hard, false, 'insane').unlocked, false);

  // Same step-by-step progression for Maze S1 -> S1 hard -> S1 insane
  const afterS1Normal: CampaignData = {
    stars: { 1: 1 },
    starsByDifficulty: { normal: { 1: 1 } },
    endlessBest: 1,
  };
  assert.equal(getMazeSectorLockStatus(1, afterS1Normal, false, 'hard').unlocked, true);
  assert.equal(getMazeSectorLockStatus(2, afterS1Normal, false, 'hard').unlocked, false);
  assert.equal(getMazeSectorLockStatus(1, afterS1Normal, false, 'insane').unlocked, false);

  const afterS1Hard: CampaignData = {
    stars: { 1: 1 },
    starsByDifficulty: { normal: { 1: 1 }, hard: { 1: 1 } },
    endlessBest: 1,
  };
  assert.equal(getMazeSectorLockStatus(1, afterS1Hard, false, 'insane').unlocked, true);

  // Normal unlock curve uses ONLY normal stars (hard/insane stars do not bypass normal map locks)
  const onlyHardStars: CampaignData = {
    stars: { 1: 2 },
    starsByDifficulty: { normal: { 1: 2 }, hard: { 1: 3, 2: 3 }, insane: { 1: 3 } },
    endlessBest: 1,
  };
  // S3 requires S2 cleared or 5 normal stars; player only has 2 normal stars -> locked on normal
  assert.equal(getMazeSectorLockStatus(3, onlyHardStars, false, 'normal').unlocked, false);
});

test('Sprint 12: Long waves (+5 hard / +10 insane) and Command Lab multipliers (1.0x / 1.5x / 2.2x)', () => {
  // 1. Extra waves config
  assert.equal(getDifficultyConfig('normal').extraWaves, 0);
  assert.equal(getDifficultyConfig('hard').extraWaves, 5);
  assert.equal(getDifficultyConfig('insane').extraWaves, 10);

  // Maze S1 (base 10 waves) -> 10 / 15 / 20
  const s1 = SECTORS[0];
  assert.equal(getEffectiveTotalWaves(s1, 'normal'), s1.totalWaves);
  assert.equal(getEffectiveTotalWaves(s1, 'hard'), s1.totalWaves + 5);
  assert.equal(getEffectiveTotalWaves(s1, 'insane'), s1.totalWaves + 10);
  assert.equal(getEffectiveWavesBeforeBoss(s1, 'hard'), s1.wavesBeforeBoss + 5);
  assert.equal(getEffectiveWavesBeforeBoss(s1, 'insane'), s1.wavesBeforeBoss + 10);

  // Classic C1 (base 12 waves) -> 12 / 17 / 22
  const c1 = CLASSIC_MAPS[0];
  assert.equal(getEffectiveTotalWaves(c1, 'normal'), c1.totalWaves);
  assert.equal(getEffectiveTotalWaves(c1, 'hard'), c1.totalWaves + 5);
  assert.equal(getEffectiveTotalWaves(c1, 'insane'), c1.totalWaves + 10);

  // Endless & Daily remain unaffected by extraWaves
  assert.equal(getEffectiveTotalWaves({ id: 0, totalWaves: Infinity }, 'insane'), Infinity);
  assert.equal(getEffectiveTotalWaves({ id: DAILY_SECTOR_ID, totalWaves: 12 }, 'insane'), 12);

  // 2. Wave generator scales all extra waves safely (non-empty, boss only on final wave, elites on extra waves)
  for (const diff of ['hard', 'insane'] as const) {
    const mazeTotal = getEffectiveTotalWaves(s1, diff);
    for (let w = 1; w <= mazeTotal; w++) {
      const q = buildWaveQueue(w, s1.id, diff, 'maze');
      assert.ok(q.length > 0, `Maze S1 ${diff} wave ${w} must be non-empty`);
      const hasBoss = q.some((e) => isBossKind(e.kind));
      assert.equal(hasBoss, w === mazeTotal, `Maze S1 ${diff} boss must spawn only on wave ${mazeTotal}`);
    }
    // Check an extra non-boss wave on S1 has elites even though S1 is Band 1
    const extraWave = s1.totalWaves + 1;
    const extraPreview = getNextWavePreview({
      wave: extraWave,
      sectorId: s1.id,
      phase: 'BUILD_READY',
      mode: 'maze',
      difficulty: diff,
    });
    assert.ok(extraPreview && !extraPreview.isBoss);
    if (!extraPreview.isPureAir) {
      assert.equal(extraPreview.hasElite, true, `Extra wave ${extraWave} on ${diff} must feature elites`);
    }

    const classicTotal = getEffectiveTotalWaves(c1, diff);
    for (let w = 1; w <= classicTotal; w++) {
      const q = buildWaveQueue(w, c1.id, diff, 'classic');
      assert.ok(q.length > 0, `Classic C1 ${diff} wave ${w} must be non-empty`);
      const hasBoss = q.some((e) => isBossKind(e.kind));
      assert.equal(hasBoss, w === classicTotal, `Classic C1 ${diff} boss must spawn only on wave ${classicTotal}`);
    }
  }

  // 3. Command Lab multipliers: 1.0x (normal), 1.5x (hard), 2.2x (insane)
  assert.deepEqual(DIFFICULTY_LAB_MULTIPLIERS, { normal: 1.0, hard: 1.5, insane: 2.2 });
  assert.equal(getDifficultyLabMultiplier('normal'), 1.0);
  assert.equal(getDifficultyLabMultiplier('hard'), 1.5);
  assert.equal(getDifficultyLabMultiplier('insane'), 2.2);

  const labCamp: CampaignData = {
    stars: { 1: 3 },
    starsByDifficulty: {
      normal: { 1: 3 }, // 3 * 1.0 = 3.0
      hard: { 1: 2 }, // 2 * 1.5 = 3.0
      insane: { 1: 3 }, // 3 * 2.2 = 6.6
    },
    classicStars: { 1: 2 },
    classicStarsByDifficulty: {
      normal: { 1: 2 }, // 2 * 1.0 = 2.0
      hard: { 1: 2 }, // 2 * 1.5 = 3.0
      insane: { 1: 2 }, // 2 * 2.2 = 4.4
    },
    endlessBest: 1,
  };
  // Total = 5*1.0 + 4*1.5 + 5*2.2 = 5 + 6 + 11 = 22
  assert.equal(getLabPointsFromDifficultyStars(labCamp), 22);
  assert.equal(getTotalLabStarBudget(labCamp), 22);
  assert.equal(getAvailableStars(labCamp), 22);

  // upgradeLabPerk & respecLab preserve starsByDifficulty & classicStarsByDifficulty
  const upgraded = upgradeLabPerk(labCamp, 'starting_gold', 5000);
  assert.ok(upgraded);
  assert.deepEqual(upgraded.starsByDifficulty, labCamp.starsByDifficulty);
  assert.deepEqual(upgraded.classicStarsByDifficulty, labCamp.classicStarsByDifficulty);
  assert.equal(getAvailableStars(upgraded), 21);

  const respecced = respecLab(upgraded, 6000);
  assert.deepEqual(respecced.starsByDifficulty, labCamp.starsByDifficulty);
  assert.deepEqual(respecced.classicStarsByDifficulty, labCamp.classicStarsByDifficulty);
  assert.equal(getAvailableStars(respecced), 22);
});

function makeSynergySnapshot(overrides: Partial<SynergyTargetSnapshot> = {}): SynergyTargetSnapshot {
  return {
    slowTimer: 0,
    freezeTimer: 0,
    burnTimer: 0,
    acidTimer: 0,
    gravityTimer: 0,
    armor: 0,
    armorPct: 0,
    armorHp: 0,
    ...overrides,
  };
}

function makeArmorTestEnemy(overrides: Partial<Enemy> = {}): Enemy {
  return {
    id: 1,
    kind: 'armored',
    x: 5,
    y: 5,
    heading: 0,
    hp: 500,
    maxHp: 500,
    speed: 1,
    reward: 10,
    lifeCost: 1,
    radius: 0.3,
    flying: false,
    slowTimer: 0,
    slowFactor: 0,
    freezeTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    acidTimer: 0,
    gravityTimer: 0,
    synergyFloatCd: 0,
    hitFlash: 0,
    dead: false,
    armor: 10,
    armorPct: 0.4,
    regen: 0,
    heal: 0,
    splits: 0,
    splitHp: 0,
    armorHp: 0,
    maxArmorHp: 0,
    shield: 0,
    maxShield: 0,
    shieldDelayTimer: 0,
    shieldRegenDelay: 0,
    shieldRegenRate: 0,
    dropCount: 0,
    dropHp: 0,
    ...overrides,
  };
}

test('synergies: evaluateTowerSynergy covers all 6 elemental combos and negative guards', () => {
  assert.equal(SYNERGY_LIST.length, 6);
  assert.equal(ACID_STATUS_DURATION, 4.0);
  assert.equal(GRAVITY_STATUS_DURATION, 3.0);

  // 1. Conductive (Frost + tesla_coil / ion_beam)
  const chilled = makeSynergySnapshot({ slowTimer: 1.2 });
  const frozen = makeSynergySnapshot({ freezeTimer: 0.6 });
  const condTesla = evaluateTowerSynergy('tesla_coil', chilled);
  assert.ok(condTesla);
  assert.equal(condTesla.id, 'conductive');
  assert.equal(condTesla.damageMul, 1.15);
  assert.equal(condTesla.extraChains, 1);

  const condIon = evaluateTowerSynergy('ion_beam', frozen);
  assert.ok(condIon);
  assert.equal(condIon.id, 'conductive');
  assert.equal(condIon.damageMul, 1.15);
  assert.equal(condIon.extraChains, 0);
  assert.equal(evaluateTowerSynergy('tesla_coil', makeSynergySnapshot()), null);

  // 2. Brittle (Frost + railgun / mortar on armored enemy)
  assert.equal(evaluateTowerSynergy('railgun', chilled), null, 'brittle requires armor');
  const brittleRail = evaluateTowerSynergy('railgun', makeSynergySnapshot({ slowTimer: 1, armor: 5 }));
  assert.ok(brittleRail);
  assert.equal(brittleRail.id, 'brittle');
  assert.equal(brittleRail.damageMul, 1.2);

  const brittleMortarPct = evaluateTowerSynergy(
    'mortar',
    makeSynergySnapshot({ freezeTimer: 0.5, armorPct: 0.25 }),
    true
  );
  assert.ok(brittleMortarPct);
  assert.equal(brittleMortarPct.id, 'brittle');

  const brittleShell = evaluateTowerSynergy('railgun', makeSynergySnapshot({ slowTimer: 0.5, armorHp: 40 }));
  assert.ok(brittleShell);
  assert.equal(brittleShell.id, 'brittle');

  // 3. Thermal Reaction (Burn + acid_mist)
  const burning = makeSynergySnapshot({ burnTimer: 2.5 });
  const thermal = evaluateTowerSynergy('acid_mist', burning, true);
  assert.ok(thermal);
  assert.equal(thermal.id, 'thermal_reaction');
  assert.equal(thermal.damageMul, 1);
  assert.equal(thermal.aoeRadius, 1.35);
  assert.equal(thermal.aoeDamageMul, 0.35);
  assert.equal(thermal.aoeColor, '#fb923c');
  assert.equal(evaluateTowerSynergy('acid_mist', makeSynergySnapshot(), true), null);

  // 4. Overheat (Burn + plasma / laser)
  for (const id of ['plasma', 'laser'] as const) {
    const ov = evaluateTowerSynergy(id, burning);
    assert.ok(ov);
    assert.equal(ov.id, 'overheat');
    assert.equal(ov.damageMul, 1.15);
    assert.equal(ov.burnExtendSec, 1.5);
    assert.equal(ov.maxBurnTimer, 6.0);
  }

  // 5. Corrosion (Acid + gatling / flak_storm / sam)
  const acidEnemy = makeSynergySnapshot({ acidTimer: 3.0 });
  for (const id of ['gatling', 'flak_storm', 'sam'] as const) {
    const corr = evaluateTowerSynergy(id, acidEnemy);
    assert.ok(corr);
    assert.equal(corr.id, 'corrosion');
    assert.equal(corr.armorIgnorePct, 0.5);
    assert.equal(corr.damageMul, 1.15);
  }
  assert.equal(evaluateTowerSynergy('gatling', makeSynergySnapshot()), null);

  // 6. Singularity (Gravity + mortar / orbital_strike / napalm_siege on splash only)
  const gravEnemy = makeSynergySnapshot({ gravityTimer: 2.0 });
  for (const id of ['mortar', 'orbital_strike', 'napalm_siege'] as const) {
    assert.equal(evaluateTowerSynergy(id, gravEnemy, false), null, `${id} singularity requires splash`);
    const sing = evaluateTowerSynergy(id, gravEnemy, true);
    assert.ok(sing);
    assert.equal(sing.id, 'singularity');
    assert.equal(sing.damageMul, 1.15);
  }
});

test('synergies: applyShieldedDamage ignores 50% armor when armorIgnorePct = 0.5 and preserves default behavior', () => {
  const eDefault = makeArmorTestEnemy();
  const eZero = makeArmorTestEnemy();
  const eIgnore = makeArmorTestEnemy();

  // Base hit: raw=100, armorPct=0.4, armor=10 => round(100 * 0.6 - 10) = 50
  const rDefault = applyShieldedDamage(eDefault, 100, false);
  const rZero = applyShieldedDamage(eZero, 100, false, 0);
  assert.equal(rDefault.hpDealt, 50);
  assert.equal(rZero.hpDealt, 50);

  // 50% armor ignore: effPct=0.2, effArmor=5 => round(100 * 0.8 - 5) = 75
  const rIgnore = applyShieldedDamage(eIgnore, 100, false, 0.5);
  assert.equal(rIgnore.hpDealt, 75);
  assert.equal(eIgnore.hp, 425);

  // Burn still bypasses armor regardless of armorIgnorePct
  const eBurn = makeArmorTestEnemy();
  const rBurn = applyShieldedDamage(eBurn, 30, true, 0.5);
  assert.equal(rBurn.hpDealt, 30);
});

test('synergies: overheat caps burnTimer at 6.0s and thermal_reaction skipSynergy prevents recursion', () => {
  assert.equal(OVERHEAT_MAX_BURN_TIMER, 6.0);
  let burn = 2.0;
  burn = applyOverheatBurnExtension(burn, 1.5, 6.0);
  assert.equal(burn, 3.5);
  burn = applyOverheatBurnExtension(burn, 1.5, 6.0);
  assert.equal(burn, 5.0);
  burn = applyOverheatBurnExtension(burn, 1.5, 6.0);
  assert.equal(burn, 6.0);
  burn = applyOverheatBurnExtension(burn, 1.5, 6.0);
  assert.equal(burn, 6.0, 'rapid laser hits must never exceed maxBurnTimer cap');
  assert.equal(applyOverheatBurnExtension(0, 1.5, 6.0), 0);

  // Simulate thermal_reaction blast dispatching to burning neighbors with skipSynergy=true
  const e1 = makeArmorTestEnemy({ id: 1, x: 5, y: 5, burnTimer: 3, armor: 0, armorPct: 0 });
  const e2 = makeArmorTestEnemy({ id: 2, x: 5.5, y: 5, burnTimer: 3, armor: 0, armorPct: 0 });
  const enemies = [e1, e2];
  let synergyCalls = 0;

  function simDamage(target: Enemy, dmg: number, skipSynergy = false): void {
    const syn = !skipSynergy ? evaluateTowerSynergy('acid_mist', target, true) : null;
    applyShieldedDamage(target, dmg, false);
    if (syn && syn.aoeRadius > 0 && syn.aoeDamageMul > 0) {
      synergyCalls += 1;
      const blastDmg = Math.max(1, Math.round(dmg * syn.aoeDamageMul));
      for (const other of enemies) {
        if (other === target || other.dead) continue;
        if (Math.hypot(other.x - target.x, other.y - target.y) <= syn.aoeRadius) {
          simDamage(other, blastDmg, true);
        }
      }
    }
  }

  simDamage(e1, 40, false);
  assert.equal(synergyCalls, 1, 'thermal_reaction must not recurse when splashing burning neighbors');
  assert.equal(e1.hp, 460);
  assert.equal(e2.hp, 486, 'neighbor takes 35% of 40 = 14 blast damage');
});

test('synergies: conductive grants +1 extra chain jump to tesla_coil once per shot', () => {
  const plain = makeSynergySnapshot();
  const chilled = makeSynergySnapshot({ slowTimer: 1.5 });
  const frozen = makeSynergySnapshot({ freezeTimer: 0.8 });

  assert.equal(resolveConductiveChainLimit(3, 'tesla_coil', [plain, plain, plain]), 3);
  assert.equal(resolveConductiveChainLimit(3, 'tesla_coil', [chilled, plain, plain]), 4);
  assert.equal(resolveConductiveChainLimit(3, 'tesla_coil', [plain, frozen, plain]), 4);
  assert.equal(
    resolveConductiveChainLimit(3, 'tesla_coil', [chilled, frozen, chilled]),
    4,
    'extra chain jump must apply at most once per shot'
  );
  assert.equal(resolveConductiveChainLimit(3, 'ion_beam', [chilled]), 3);
});

test('synergies: Codex synergy entries and 6-locale translation parity', () => {
  const entries = buildCodexSynergyEntries();
  assert.equal(entries.length, 6);
  assert.deepEqual(
    entries.map((e) => e.id),
    SYNERGY_LIST.map((s) => s.id)
  );
  assert.equal(entries.find((e) => e.id === 'conductive')?.extraChains, 1);
  assert.equal(entries.find((e) => e.id === 'brittle')?.damageBonusPct, 20);
  assert.equal(entries.find((e) => e.id === 'thermal_reaction')?.aoeDamagePct, 35);
  assert.equal(entries.find((e) => e.id === 'overheat')?.maxBurnTimer, 6.0);
  assert.equal(entries.find((e) => e.id === 'corrosion')?.armorIgnorePct, 50);
  assert.equal(entries.find((e) => e.id === 'singularity')?.requiresSplash, true);

  const synergyKeys = getTranslationKeys('en').filter(
    (k) => k.startsWith('synergy.') || k.startsWith('codex.synergies.')
  );
  assert.ok(synergyKeys.length >= 26, 'all Sprint 13 synergy keys must be registered in en.ts');
  for (const def of SYNERGY_LIST) {
    assert.ok(synergyKeys.includes(def.floatKey), `missing floatKey ${def.floatKey}`);
    assert.ok(synergyKeys.includes(`synergy.${def.id}.name`), `missing name key for ${def.id}`);
    assert.ok(synergyKeys.includes(`synergy.${def.id}.effect`), `missing effect key for ${def.id}`);
    assert.equal(SYNERGY_DEFS[def.id], def);
  }

  for (const lang of LANGS) {
    for (const key of synergyKeys) {
      const val = getRawTranslation(lang, key);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `${lang}:${key} must be non-empty`);
    }
  }
  // Verify UK translations are localized rather than left as English
  assert.notEqual(getRawTranslation('uk', 'codex.synergies.title'), getRawTranslation('en', 'codex.synergies.title'));
  assert.notEqual(getRawTranslation('uk', 'synergy.conductive.name'), getRawTranslation('en', 'synergy.conductive.name'));
});

test('Sprint 14 terrain: 15 Classic maps valid, low_ground distribution, rangeMul & splashMul modifiers', () => {
  assert.equal(CLASSIC_MAPS.length, CLASSIC_SECTOR_COUNT);
  let lowGroundMapCount = 0;

  for (let i = 0; i < CLASSIC_MAPS.length; i++) {
    const map = CLASSIC_MAPS[i];
    const errors = validateClassicMap(map);
    assert.deepEqual(errors, [], `Classic map ${map.code} validation errors: ${errors.join('; ')}`);
    const hasLow = map.buildPads.some((p) => getClassicPadBaseType(p) === 'low_ground');
    if (i >= 1 && hasLow) lowGroundMapCount += 1;
  }
  assert.ok(
    lowGroundMapCount >= 8,
    `Expected at least 8 Classic maps in C2–C15 to have low_ground, got ${lowGroundMapCount}`
  );

  // high_ground: +20% range for ballistic/beam/AA, -15% splash for splash/zone towers
  for (const id of HIGH_GROUND_RANGE_TOWERS) {
    const mods = getClassicTerrainTowerMods('high_ground', id);
    assert.equal(mods.rangeMul, CLASSIC_HIGH_GROUND_RANGE_MUL, `high_ground rangeMul for ${id}`);
  }
  for (const id of TERRAIN_SPLASH_TOWERS) {
    const mods = getClassicTerrainTowerMods('high_ground', id);
    assert.equal(mods.splashMul, CLASSIC_HIGH_GROUND_SPLASH_MUL, `high_ground splashMul for ${id}`);
  }

  // low_ground: +20% splash for splash/zone towers, -10% range for direct/ballistic towers
  for (const id of TERRAIN_SPLASH_TOWERS) {
    const mods = getClassicTerrainTowerMods('low_ground', id);
    assert.equal(mods.splashMul, CLASSIC_LOW_GROUND_SPLASH_MUL, `low_ground splashMul for ${id}`);
  }
  for (const id of LOW_GROUND_RANGE_PENALTY_TOWERS) {
    const mods = getClassicTerrainTowerMods('low_ground', id);
    assert.equal(mods.rangeMul, CLASSIC_LOW_GROUND_RANGE_MUL, `low_ground rangeMul for ${id}`);
  }

  // Backward-compatible 4-arg getClassicPadBonuses
  const c2 = CLASSIC_MAPS.find((m) => m.code === 'C2')!;
  const c2Grid = createGridForClassicMap(c2.id);
  const highPad = c2.buildPads.find((p) => getClassicPadBaseType(p) === 'high_ground')!;
  const lowPad = c2.buildPads.find((p) => getClassicPadBaseType(p) === 'low_ground')!;
  const legacyHigh = getClassicPadBonuses(c2, highPad.c, highPad.r, c2Grid);
  assert.equal(legacyHigh.rangeMul, CLASSIC_HIGH_GROUND_RANGE_MUL);
  assert.equal(legacyHigh.splashMul, CLASSIC_HIGH_GROUND_SPLASH_MUL);
  const legacyLow = getClassicPadBonuses(c2, lowPad.c, lowPad.r, c2Grid);
  assert.equal(legacyLow.rangeMul, CLASSIC_LOW_GROUND_RANGE_MUL);
  assert.equal(legacyLow.splashMul, CLASSIC_LOW_GROUND_SPLASH_MUL);

  // C10 debris clearing reveals low_ground
  const c10 = CLASSIC_MAPS.find((m) => m.code === 'C10')!;
  const c10Debris = c10.buildPads.find(
    (p) => getClassicPadBaseType(p) === 'debris' && p.revealedType === 'low_ground'
  );
  assert.ok(c10Debris, 'Expected C10 to include a debris pad revealing low_ground');
  const c10Grid = createGridForClassicMap(c10.id);
  const cleared = clearClassicDebris(c10Grid, c10Debris, 200);
  assert.ok(cleared, 'Expected debris clear to succeed');
  assert.equal(cleared.revealedType, 'low_ground');
  assert.equal(getClassicPadBonuses(c10, c10Debris.c, c10Debris.r, c10Grid, 'seismic_thumper').splashMul, 1.2);
});

test('Sprint 14 seismic & thermite: stats, anti-burrower, synergies, priority, sprites, and maze isolation', () => {
  // Arsenal, costs, Classic-only flags, and hotkeys
  assert.equal(CLASSIC_BUILD_ORDER.length, 7);
  assert.equal(CLASSIC_BUILD_ORDER[6], 'seismic_thumper');
  assert.equal(CLASSIC_TOWER_COSTS.seismic_thumper, 45);
  assert.equal(TOWER_DEFS.seismic_thumper.classicOnly, true);
  assert.equal(TOWER_DEFS.seismic_thumper.targets, 'ground');
  assert.equal(TOWER_DEFS.seismic_thumper.slow, 0);
  assert.equal(TOWER_DEFS.thermite_mortar.classicOnly, true);
  assert.equal(TOWER_DEFS.thermite_mortar.targets, 'ground');
  assert.ok(TOWER_DEFS.thermite_mortar.burn > 0);

  // seismic_thumper splash scales alongside range with level
  const s1 = getTowerStats('seismic_thumper', 1);
  const s2 = getTowerStats('seismic_thumper', 2);
  assert.equal(s2.range, +(s1.range + 0.2).toFixed(2));
  assert.equal(s2.splash, +(s1.splash + 0.2).toFixed(2));

  // Evolutions into thermite_mortar
  assert.ok(getClassicEvolutions('mortar').includes('thermite_mortar'));
  assert.ok(getClassicEvolutions('seismic_thumper').includes('thermite_mortar'));
  const tMortar: Tower = {
    c: 1,
    r: 1,
    type: 'mortar',
    level: 1,
    isTemp: false,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
    priority: 'strong',
  };
  const ev1 = evolveClassicTower(tMortar, 'thermite_mortar', 200);
  assert.ok(ev1 && tMortar.type === 'thermite_mortar');
  const tSeismic: Tower = {
    c: 2,
    r: 1,
    type: 'seismic_thumper',
    level: 1,
    isTemp: false,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
    priority: 'close',
  };
  const ev2 = evolveClassicTower(tSeismic, 'thermite_mortar', 200);
  assert.ok(ev2 && tSeismic.type === 'thermite_mortar');

  // Anti-burrower bonus and armor ignore
  const hitMods = getSeismicHitMods('seismic_thumper', 'burrower');
  assert.equal(hitMods.damageMul, SEISMIC_BURROWER_DAMAGE_MUL);
  assert.equal(hitMods.armorIgnorePct, SEISMIC_BURROWER_ARMOR_IGNORE_PCT);
  assert.deepEqual(getSeismicHitMods('mortar', 'burrower'), { damageMul: 1, armorIgnorePct: 0 });
  const makeBurrower = (): Enemy => ({
    id: 1,
    kind: 'burrower',
    x: 2.5,
    y: 2.5,
    heading: 0,
    hp: 200,
    maxHp: 200,
    speed: 1,
    reward: 5,
    lifeCost: 1,
    radius: 0.27,
    armor: 8,
    armorPct: 0,
    armorHp: 0,
    maxArmorHp: 0,
    strippedSpeedMul: 1,
    shield: 0,
    maxShield: 0,
    shieldRegenRate: 0,
    shieldRegenDelay: 0,
    shieldDelayTimer: 0,
    regen: 0,
    heal: 0,
    splits: 0,
    splitHp: 0,
    dropCount: 0,
    dropHp: 0,
    flying: false,
    slowFactor: 0,
    slowTimer: 0,
    freezeTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    acidTimer: 0,
    gravityTimer: 0,
    hitFlash: 0,
    dead: false,
    waypointIndex: 1,
  });
  const bNormal = makeBurrower();
  const bSeismic = makeBurrower();
  const normalRes = applyShieldedDamage(bNormal, 28, false, 0);
  const seismicRes = applyShieldedDamage(
    bSeismic,
    28 * hitMods.damageMul,
    false,
    hitMods.armorIgnorePct
  );
  assert.ok(seismicRes.hpDealt > normalRes.hpDealt * 1.5);
  assert.equal(seismicRes.hpDealt, Math.round(28 * SEISMIC_BURROWER_DAMAGE_MUL));

  // Synergy compatibility (brittle requires armor; thermite_mortar is a burn applier for thermal_reaction & overheat)
  const armoredChilled = makeSynergySnapshot({ slowTimer: 2, armor: 5 });
  const burning = makeSynergySnapshot({ burnTimer: 3 });
  const inGravity = makeSynergySnapshot({ gravityTimer: 2 });
  assert.equal(evaluateTowerSynergy('seismic_thumper', armoredChilled, true)?.id, 'brittle');
  assert.equal(evaluateTowerSynergy('seismic_thumper', inGravity, true)?.id, 'singularity');
  assert.equal(evaluateTowerSynergy('thermite_mortar', armoredChilled, true)?.id, 'brittle');
  assert.equal(evaluateTowerSynergy('thermite_mortar', inGravity, true)?.id, 'singularity');
  assert.ok(SYNERGY_DEFS.thermal_reaction.statusTowers.includes('thermite_mortar'));
  assert.ok(SYNERGY_DEFS.overheat.statusTowers.includes('thermite_mortar'));
  assert.equal(evaluateTowerSynergy('acid_mist', burning, true)?.id, 'thermal_reaction');
  assert.equal(evaluateTowerSynergy('laser', burning, false)?.id, 'overheat');

  // Targeting priority cycle & Codex entries
  assert.equal(nextTargetPriority('first'), 'strong');
  assert.equal(nextTargetPriority('strong'), 'close');
  assert.equal(nextTargetPriority('close'), 'last');
  assert.equal(nextTargetPriority('last'), 'first');
  const codexTowers = buildCodexTowerEntries();
  assert.ok(codexTowers.base.some((e) => e.id === 'seismic_thumper'));
  assert.ok(codexTowers.fusions.some((e) => e.id === 'thermite_mortar'));
  const mech = getCodexMechanicsData();
  assert.equal(mech.highGroundSplashPenaltyPct, 15);
  assert.equal(mech.lowGroundSplashPct, 20);
  assert.equal(mech.lowGroundRangePenaltyPct, 10);
  assert.equal(mech.barricadeTiers.length, 3);

  // Sprite files exist on disk
  const imgDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'images');
  for (const fname of [
    getTowerSpriteFilename('seismic_thumper'),
    getTowerSpriteFilename('thermite_mortar'),
    getBarricadeSpriteFilename('steel'),
    getBarricadeSpriteFilename('titanium'),
    getBarricadeSpriteFilename('energy'),
  ]) {
    assert.ok(existsSync(join(imgDir, fname)), `Missing sprite file: ${fname}`);
  }

  // Maze isolation
  assert.equal(MAZE_DRAFT_ELEMENTS.length, 6);
  assert.equal(MAZE_DRAFT_ELEMENTS.includes('seismic_thumper' as never), false);
  for (const date of ['2026-01-01', '2026-06-15', '2026-12-28']) {
    const queue = rollDailyDraftQueue(date, 24);
    assert.equal(queue.includes('seismic_thumper' as never), false);
  }
});

test('Sprint 14 barricades: 3 tiers, DPS, thorns, bypass, limits, cooldown, saves, and 6-locale parity', () => {
  assert.deepEqual(BARRICADE_TIERS, ['steel', 'titanium', 'energy']);
  assert.ok(BARRICADE_DEFS.steel.maxHp < BARRICADE_DEFS.titanium.maxHp);
  assert.ok(BARRICADE_DEFS.titanium.maxHp < BARRICADE_DEFS.energy.maxHp);
  assert.equal(BARRICADE_DEFS.energy.thornsPct, 0.35);

  // Enemy barricade DPS ordering & flyers = 0
  assert.ok(getEnemyBarricadeDps('swarm') < getEnemyBarricadeDps('normal'));
  assert.ok(getEnemyBarricadeDps('normal') < getEnemyBarricadeDps('tank'));
  assert.ok(getEnemyBarricadeDps('tank') < getEnemyBarricadeDps('juggernaut'));
  assert.ok(getEnemyBarricadeDps('juggernaut') < getEnemyBarricadeDps('boss_leviathan'));
  assert.equal(getEnemyBarricadeDps('wasp'), 0);
  assert.equal(getEnemyBarricadeDps('drake'), 0);
  assert.equal(getEnemyBarricadeDps('drop_carrier'), 0);

  // Active limits use 1-based Classic order (non-sequential IDs: C5 id=11 -> 2, C8 id=4 -> 3)
  const c1 = CLASSIC_MAPS.find((m) => m.code === 'C1')!;
  const c5 = CLASSIC_MAPS.find((m) => m.code === 'C5')!;
  const c8 = CLASSIC_MAPS.find((m) => m.code === 'C8')!;
  assert.equal(getMaxBarricadesForClassicMap(c1.id), BARRICADE_MAX_EARLY);
  assert.equal(getMaxBarricadesForClassicMap(c5.id), BARRICADE_MAX_EARLY);
  assert.equal(getMaxBarricadesForClassicMap(c8.id), BARRICADE_MAX_LATE);

  // Road tile validation excludes spawn & exit
  const p0 = c1.paths[0];
  assert.equal(isClassicRoadTile(c1, p0[0].c, p0[0].r), false);
  assert.equal(isClassicRoadTile(c1, p0[p0.length - 1].c, p0[p0.length - 1].r), false);
  assert.equal(isClassicRoadTile(c1, p0[2].c, p0[2].r), true);

  // Place, cooldown, limit, upgrade, repair, demolish
  const bars: ClassicBarricade[] = [];
  const pA = placeBarricade(c1, bars, p0[2].c, p0[2].r, 'steel', 500, 0);
  assert.ok(pA);
  assert.equal(pA.nextCooldown, BARRICADE_PLACE_COOLDOWN_SEC);
  assert.equal(getBarricadeAt(bars, p0[2].c, p0[2].r)?.tier, 'steel');
  assert.equal(placeBarricade(c1, bars, p0[3].c, p0[3].r, 'steel', 500, 5), null, 'cooldown blocks');

  const pB = placeBarricade(c1, bars, p0[4].c, p0[4].r, 'steel', pA.nextGold, 0);
  assert.ok(pB);
  assert.equal(placeBarricade(c1, bars, p0[6].c, p0[6].r, 'steel', pB.nextGold, 0), null, 'cap=2 on C1');

  // Upgrade steel -> titanium -> energy
  const bar = pA.barricade;
  const u1 = upgradeBarricade(bar, 500);
  assert.equal(u1?.nextTier, 'titanium');
  assert.equal(bar.maxHp, BARRICADE_DEFS.titanium.maxHp);
  const u2 = upgradeBarricade(bar, 500);
  assert.equal(u2?.nextTier, 'energy');
  assert.equal(bar.maxHp, BARRICADE_DEFS.energy.maxHp);
  assert.equal(upgradeBarricade(bar, 500), null);

  // Combat, energy thorns reflection, bypass, and destruction
  const groundPos = {
    kind: 'tank' as const,
    flying: false,
    x: bar.c + 0.5,
    y: bar.r + 0.5,
    pathIndex: 0,
    waypointIndex: 2,
  };
  assert.equal(findBlockingBarricadeForEnemy(groundPos, c1, bars), bar);
  for (const kind of ['wasp', 'drake', 'drop_carrier'] as const) {
    assert.equal(canEnemyBypassBarricade({ kind, flying: true }), true);
    assert.equal(
      findBlockingBarricadeForEnemy({ ...groundPos, kind, flying: true }, c1, bars),
      null
    );
  }
  assert.equal(canEnemyBypassBarricade({ kind: 'burrower', flying: false }), true);
  assert.equal(
    findBlockingBarricadeForEnemy({ ...groundPos, kind: 'burrower', flying: false }, c1, bars),
    null
  );

  const hit = stepBarricadeCombat({ kind: 'tank' }, bar, 2);
  assert.equal(hit.barricadeDmg, getEnemyBarricadeDps('tank') * 2);
  assert.equal(hit.thornsDmg, hit.barricadeDmg * BARRICADE_DEFS.energy.thornsPct);
  assert.equal(hit.destroyed, false);

  const repairCost = getBarricadeRepairCost(bar);
  assert.ok(repairCost > 0);
  const rep = repairBarricade(bar, 500);
  assert.ok(rep && bar.hp === bar.maxHp);

  const salvage = getBarricadeSalvageValue(bars[1]);
  const rem = removeBarricade(bars, bars[1].c, bars[1].r);
  assert.equal(rem?.refund, salvage);

  const killHit = stepBarricadeCombat({ kind: 'boss_leviathan' }, bar, 20);
  assert.equal(killHit.destroyed, true);
  assert.equal(bar.hp, 0);

  // Cloud save v2 round-trip with barricades & backward-compatible legacy save without br/bc
  const mission: SavedMission = {
    mode: 'classic',
    sectorId: c1.id,
    classicSectorId: c1.id,
    phase: 'BUILD_READY',
    wave: 3,
    lives: 18,
    maxLives: 20,
    gold: 140,
    kills: 0,
    speed: 1,
    grid: createGridForClassicMap(c1.id),
    towers: [
      {
        c: 3,
        r: 1,
        type: 'seismic_thumper',
        level: 1,
        isTemp: false,
        priority: 'strong',
      },
      {
        c: 5,
        r: 1,
        type: 'thermite_mortar',
        level: 2,
        isTemp: false,
        priority: 'last',
      },
    ],
    draftQueue: [],
    draftIndex: 0,
    barricades: [{ c: p0[2].c, r: p0[2].r, tier: 'energy' as BarricadeTier, hp: 742 }],
    barricadeCooldown: 6.4,
    updatedAt: 1700000020000,
  };
  const encoded = serializeMissionForCloud(mission);
  assert.ok(encoded.length < CLOUD_VALUE_LIMIT);
  const decoded = deserializeMissionEnvelope(encoded);
  assert.deepEqual(decoded.mission?.barricades, mission.barricades);
  assert.equal(decoded.mission?.barricadeCooldown, Math.ceil(mission.barricadeCooldown!));
  assert.equal(decoded.mission?.towers[0].priority, 'strong');
  assert.equal(decoded.mission?.towers[1].priority, 'last');

  const parsedRaw = JSON.parse(encoded) as Record<string, unknown>;
  delete parsedRaw.br;
  delete parsedRaw.bc;
  const legacyDecoded = deserializeMissionEnvelope(JSON.stringify(parsedRaw));
  assert.ok(legacyDecoded.mission);
  assert.equal(legacyDecoded.mission.barricades, undefined);
  assert.equal(legacyDecoded.mission.barricadeCooldown, undefined);

  // 6-locale parity for Sprint 14 keys
  const sprint14Keys = [
    'unit.aoe',
    'prio.omni360',
    'prio.omni360Hint',
    'tower.seismic_thumper.name',
    'tower.seismic_thumper.short',
    'tower.seismic_thumper.role',
    'tower.thermite_mortar.name',
    'tower.thermite_mortar.short',
    'tower.thermite_mortar.role',
    'classic.pad.lowGroundTitle',
    'classic.pad.debrisSubLowGround',
    'classic.pad.bonus.highGroundPenalty',
    'classic.pad.bonus.lowGroundSplash',
    'classic.pad.bonus.lowGroundPenalty',
    'barricade.steel.name',
    'barricade.steel.short',
    'barricade.titanium.name',
    'barricade.titanium.short',
    'barricade.energy.name',
    'barricade.energy.short',
    'barricade.road.title',
    'barricade.road.sub',
    'barricade.heading',
    'barricade.limit',
    'barricade.ready',
    'barricade.cooldown',
    'barricade.limitReached',
    'barricade.hp',
    'barricade.thorns',
    'barricade.bypassNote',
    'barricade.upgrade',
    'barricade.maxTier',
    'barricade.repair',
    'barricade.fullHp',
    'barricade.remove',
    'barricade.destroyed',
    'codex.mech.terrain2.body',
    'codex.mech.barricades.title',
    'codex.mech.barricades.body',
  ] as const;

  for (const lang of LANGS) {
    for (const key of sprint14Keys) {
      const val = getRawTranslation(lang, key);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `${lang}:${key} must be non-empty`);
    }
  }
  assert.notEqual(
    getRawTranslation('uk', 'tower.seismic_thumper.name'),
    getRawTranslation('en', 'tower.seismic_thumper.name')
  );
  assert.notEqual(
    getRawTranslation('uk', 'barricade.energy.name'),
    getRawTranslation('en', 'barricade.energy.name')
  );
  assert.notEqual(
    getRawTranslation('uk', 'classic.pad.lowGroundTitle'),
    getRawTranslation('en', 'classic.pad.lowGroundTitle')
  );
});

// ==================================================================
// Sprint 15 Tests: Mini-Bosses, 3 New Final Bosses, Dual-Boss Waves,
// Barricades, SFX, Codex, Sprites, and 6-Locale Parity
// ==================================================================
function makeS15Enemy(overrides: Partial<Enemy> = {}): Enemy {
  return {
    id: 1,
    kind: 'normal',
    x: 4.5,
    y: 6.5,
    heading: 0,
    hp: 1000,
    maxHp: 1000,
    speed: 1.0,
    reward: 20,
    lifeCost: 2,
    radius: 0.35,
    flying: false,
    slowTimer: 0,
    slowFactor: 0,
    freezeTimer: 0,
    burnTimer: 0,
    burnDps: 0,
    hitFlash: 0,
    dead: false,
    armor: 0,
    armorPct: 0,
    regen: 0,
    heal: 0,
    splits: 0,
    splitHp: 0,
    armorHp: 0,
    maxArmorHp: 0,
    shield: 0,
    maxShield: 0,
    shieldDelayTimer: 0,
    shieldRegenDelay: 0,
    shieldRegenRate: 0,
    dropCount: 0,
    dropHp: 0,
    ...overrides,
  };
}

function makeS15Tower(c: number, r: number, type: Tower['type'] = 'gatling', isTemp = false): Tower {
  return {
    c,
    r,
    type,
    level: 1,
    isTemp,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
  };
}

test('Sprint 15 phase_stalker: phase cycle (7s/2.5s), kinetic immunity, +50% energy damage, freeze interaction', () => {
  const stalker = makeS15Enemy({
    kind: 'phase_stalker',
    phaseActive: false,
    phaseTimer: PHASE_STALKER_CYCLE_SEC,
  });

  // Normal state: all weapons deal 1x damage
  assert.deepEqual(getPhaseStalkerDamageMod(stalker, 'gatling'), { immune: false, damageMul: 1 });
  assert.deepEqual(getPhaseStalkerDamageMod(stalker, 'tesla_coil'), { immune: false, damageMul: 1 });

  // Freeze prevents entering phase
  stalker.freezeTimer = 2.0;
  const frozenStep = stepPhaseStalker(stalker, PHASE_STALKER_CYCLE_SEC + 1);
  assert.equal(frozenStep.enteredPhase, false);
  assert.equal(stalker.phaseActive, false);

  // Thaw and enter phase after 7s
  stalker.freezeTimer = 0;
  const midStep = stepPhaseStalker(stalker, 6.5);
  assert.equal(midStep.enteredPhase, false);
  const enterStep = stepPhaseStalker(stalker, 0.6);
  assert.equal(enterStep.enteredPhase, true);
  assert.equal(stalker.phaseActive, true);
  assert.equal(stalker.phaseTimer, PHASE_STALKER_DURATION_SEC);

  // While phased: kinetics immune, energy +50%, others 1x
  for (const kin of ['gatling', 'railgun', 'flak_storm', 'mortar', 'seismic_thumper', 'sam'] as const) {
    assert.deepEqual(getPhaseStalkerDamageMod(stalker, kin), { immune: true, damageMul: 0 });
  }
  for (const en of ['tesla_coil', 'ion_beam', 'laser', 'plasma', 'orbital_strike'] as const) {
    assert.deepEqual(getPhaseStalkerDamageMod(stalker, en), {
      immune: false,
      damageMul: PHASE_STALKER_ENERGY_DAMAGE_MUL,
    });
  }
  assert.deepEqual(getPhaseStalkerDamageMod(stalker, 'cryo'), { immune: false, damageMul: 1 });

  // Even if frozen while phased, active phase timer still counts down and exits
  stalker.freezeTimer = 3.0;
  const exitStep = stepPhaseStalker(stalker, PHASE_STALKER_DURATION_SEC + 0.1);
  assert.equal(exitStep.exitedPhase, true);
  assert.equal(stalker.phaseActive, false);
  assert.equal(stalker.phaseTimer, PHASE_STALKER_CYCLE_SEC);
});

test('Sprint 15 bile_carrier: spore cloud at 75%/50%/25% HP without double trigger and -25% tower fire rate debuff', () => {
  const carrier = makeS15Enemy({
    kind: 'bile_carrier',
    x: 5.0,
    y: 5.0,
    hp: 1000,
    maxHp: 1000,
    sporeThresholdsTriggered: 0,
  });
  const nearTw = makeS15Tower(5, 4); // dist = 0.5 <= 2.4
  const edgeTw = makeS15Tower(7, 4); // center (7.5,4.5) dist ~ 2.55 > 2.4
  const tempTw = makeS15Tower(5, 5, 'gatling', true);
  const towers = [nearTw, edgeTw, tempTw];

  // Above 75% HP -> no trigger
  carrier.hp = 760;
  assert.equal(evaluateBileCarrierSporeCloud(carrier, towers), null);

  // At 75% HP -> triggers once
  carrier.hp = 750;
  const r1 = evaluateBileCarrierSporeCloud(carrier, towers)!;
  assert.equal(r1.triggeredCount, 1);
  assert.equal(r1.radius, BILE_SPORE_RADIUS);
  assert.equal(r1.affectedTowers.length, 1);
  assert.equal(nearTw.sporeSlowTimer, BILE_SPORE_DURATION_SEC);
  assert.equal(edgeTw.sporeSlowTimer, undefined);
  assert.equal(tempTw.sporeSlowTimer, undefined);
  assert.equal(getTowerSporeSlowMul(nearTw), 1 - BILE_SPORE_SLOW_PCT);
  assert.equal(getTowerSporeSlowMul(edgeTw), 1);

  // Same 75% band -> never double triggers
  carrier.hp = 700;
  assert.equal(evaluateBileCarrierSporeCloud(carrier, towers), null);

  // At 50% HP -> triggers second time
  carrier.hp = 500;
  nearTw.sporeSlowTimer = 0.5;
  const r2 = evaluateBileCarrierSporeCloud(carrier, towers)!;
  assert.equal(r2.triggeredCount, 1);
  assert.equal(nearTw.sporeSlowTimer, BILE_SPORE_DURATION_SEC);
  assert.equal(evaluateBileCarrierSporeCloud(carrier, towers), null);

  // At 25% HP -> triggers third time
  carrier.hp = 240;
  const r3 = evaluateBileCarrierSporeCloud(carrier, towers)!;
  assert.equal(r3.triggeredCount, 1);
  assert.equal(carrier.sporeThresholdsTriggered, 3);
  assert.equal(evaluateBileCarrierSporeCloud(carrier, towers), null);
});

test('Sprint 15 aegis_walker: -40% direct single-target hits vs 100% splash/acid/burn/chain bypass', () => {
  const walker = makeS15Enemy({ kind: 'aegis_walker' });

  for (const direct of ['gatling', 'railgun', 'plasma', 'laser', 'sam', 'cryo', 'frost_shard', 'ion_beam'] as const) {
    assert.deepEqual(getAegisWalkerDamageMod(walker, direct, false), {
      blocked: true,
      damageMul: AEGIS_WALKER_DIRECT_DAMAGE_MUL,
    });
  }
  for (const bypass of [
    'mortar',
    'thermite_mortar',
    'napalm_siege',
    'seismic_thumper',
    'acid_mist',
    'gravity_well',
    'orbital_strike',
    'tesla_coil',
  ] as const) {
    assert.deepEqual(getAegisWalkerDamageMod(walker, bypass, false), {
      blocked: false,
      damageMul: 1,
    });
  }
  // Splash flag bypasses even if towerType were direct
  assert.deepEqual(getAegisWalkerDamageMod(walker, 'sam', true), { blocked: false, damageMul: 1 });
  // Non-aegis enemies are unaffected
  assert.deepEqual(getAegisWalkerDamageMod(makeS15Enemy({ kind: 'normal' }), 'gatling', false), {
    blocked: false,
    damageMul: 1,
  });
});

test('Sprint 15 boss_dread_burrower: burrow at 70% HP, AoE-only targeting/damage, surface at 40% HP & near exit, barricade bypass while burrowed', () => {
  const boss = makeS15Enemy({
    kind: 'boss_dread_burrower',
    hp: 1000,
    maxHp: 1000,
    speed: 1.0,
    burrowed: false,
  });

  // Above 70% HP: surface, blocked by barricades
  boss.hp = Math.round(boss.maxHp * (DREAD_BURROWER_BURROW_HP_RATIO + 0.05));
  assert.equal(evaluateBossPhaseTransition(boss, []), null);
  assert.equal(isEnemyBurrowed(boss), false);
  assert.equal(canEnemyBypassBarricade(boss), false);

  // At 70% HP: burrows underground
  boss.hp = Math.round(boss.maxHp * DREAD_BURROWER_BURROW_HP_RATIO);
  const burrowAct = evaluateBossPhaseTransition(boss, [])!;
  assert.equal(burrowAct.burrowedChanged, 'burrow');
  assert.equal(isEnemyBurrowed(boss), true);
  assert.equal(canEnemyBypassBarricade(boss), true);

  // Barricade helper bypasses only while burrowed
  const c1 = getClassicMapConfig(1);
  const roadTile = c1.paths[0][3];
  const bar: ClassicBarricade = { c: roadTile.c, r: roadTile.r, tier: 'steel', hp: 200, maxHp: 200 };
  const pos = { x: roadTile.c + 0.5, y: roadTile.r + 0.5, pathIndex: 0, waypointIndex: 4 };
  assert.equal(findBlockingBarricadeForEnemy({ ...pos, kind: 'boss_dread_burrower', flying: false, burrowed: true }, c1, [bar]), null);
  assert.equal(findBlockingBarricadeForEnemy({ ...pos, kind: 'boss_dread_burrower', flying: false, burrowed: false }, c1, [bar]), bar);

  // Underground targeting/damage allow-list
  for (const aoe of ['mortar', 'thermite_mortar', 'napalm_siege', 'acid_mist', 'orbital_strike', 'seismic_thumper', 'gravity_well'] as const) {
    assert.equal(canTowerTargetOrDamageBurrowed(aoe), true, `${aoe} must hit burrowed boss`);
  }
  for (const single of ['gatling', 'railgun', 'plasma', 'laser', 'cryo', 'frost_shard', 'ion_beam', 'tesla_coil', 'sam'] as const) {
    assert.equal(canTowerTargetOrDamageBurrowed(single), false, `${single} must NOT hit burrowed boss`);
  }

  // At 40% HP: surfaces with speed boost
  boss.hp = Math.round(boss.maxHp * DREAD_BURROWER_SURFACE_HP_RATIO);
  const surfaceAct = evaluateBossPhaseTransition(boss, [])!;
  assert.equal(surfaceAct.burrowedChanged, 'surface');
  assert.equal(isEnemyBurrowed(boss), false);
  assert.equal(canEnemyBypassBarricade(boss), false);
  assert.ok(boss.speed > 1.0);

  // Exit proximity forced surface check
  const boss2 = makeS15Enemy({ kind: 'boss_dread_burrower', hp: 600, maxHp: 1000, speed: 1.0, burrowed: true });
  assert.equal(checkDreadBurrowerExitSurface(boss2, DREAD_BURROWER_EXIT_SURFACE_DIST + 0.5), false);
  assert.equal(isEnemyBurrowed(boss2), true);
  assert.equal(checkDreadBurrowerExitSurface(boss2, DREAD_BURROWER_EXIT_SURFACE_DIST), true);
  assert.equal(isEnemyBurrowed(boss2), false);
  assert.equal(boss2.burrowSurfaced, true);
});

test('Sprint 15 boss_sky_dreadnought: flying flag, periodic & phase 2 drops, barricade ignore', () => {
  assert.equal(ENEMY_BASE_STATS.boss_sky_dreadnought.flying, true);
  assert.equal(getEnemyBarricadeDps('boss_sky_dreadnought'), 0);
  assert.equal(canEnemyBypassBarricade({ kind: 'boss_sky_dreadnought', flying: true }), true);

  const sky = makeS15Enemy({
    kind: 'boss_sky_dreadnought',
    flying: true,
    hp: 1000,
    maxHp: 1000,
    bossAbilityTimer: 0.2,
  });

  // Periodic drop pod action
  const per = stepBossPeriodicAbility(sky, 0.3, [])!;
  assert.equal(per.dropTroopers, BOSS_DEFS.boss_sky_dreadnought.periodicSpawnCount);
  assert.equal(per.spawnSwarmlings, 0);

  // Phase 2 at 50% HP launches drones + drops troopers
  sky.hp = 500;
  const p2 = evaluateBossPhaseTransition(sky, [])!;
  assert.equal(p2.triggered, true);
  assert.equal(p2.stage, 2);
  assert.equal(p2.spawnAirDrones, BOSS_DEFS.boss_sky_dreadnought.phase2AirDrones);
  assert.equal(p2.dropTroopers, BOSS_DEFS.boss_sky_dreadnought.phase2DropTroopers);
});

test('Sprint 15 boss_chrono_weaver: rewind at 60%/30% HP, bounds safety, +10% heal, debuff cleanse, +30% ally haste', () => {
  const chrono = makeS15Enemy({
    kind: 'boss_chrono_weaver',
    hp: 1000,
    maxHp: 1000,
    slowTimer: 3,
    slowFactor: 0.4,
    freezeTimer: 1.5,
    burnTimer: 4,
    burnDps: 20,
    acidTimer: 3,
    gravityTimer: 2,
  });

  // Above 60% -> no rewind
  chrono.hp = 650;
  assert.equal(evaluateBossPhaseTransition(chrono, []), null);

  // 60% HP -> first rewind, +10% heal, full debuff cleanse
  chrono.hp = 600;
  const p2 = evaluateBossPhaseTransition(chrono, [])!;
  assert.equal(p2.chronoRewind, true);
  assert.equal(p2.stage, 2);
  assert.equal(p2.chronoHealed, Math.round(1000 * CHRONO_HEAL_RATIO));
  assert.equal(chrono.hp, 700);
  assert.equal(chrono.chronoRewindCount, 1);
  assert.equal(chrono.slowTimer, 0);
  assert.equal(chrono.slowFactor, 0);
  assert.equal(chrono.freezeTimer, 0);
  assert.equal(chrono.burnTimer, 0);
  assert.equal(chrono.burnDps, 0);
  assert.equal(chrono.acidTimer, 0);
  assert.equal(chrono.gravityTimer, 0);

  // Same band doesn't re-trigger
  assert.equal(evaluateBossPhaseTransition(chrono, []), null);

  // 30% HP -> second rewind
  chrono.hp = 300;
  chrono.burnTimer = 2;
  const p3 = evaluateBossPhaseTransition(chrono, [])!;
  assert.equal(p3.chronoRewind, true);
  assert.equal(p3.stage, 3);
  assert.equal(chrono.hp, 400);
  assert.equal(chrono.chronoRewindCount, 2);
  assert.equal(chrono.burnTimer, 0);
  assert.equal(getBossEnrageSpeedMul(chrono), BOSS_DEFS.boss_chrono_weaver.phase3SurgeMul);

  // Classic rewind moves safely backward and clamps at path[0]
  const c1 = getClassicMapConfig(1);
  const midWp = Math.min(c1.paths[0].length - 1, 8);
  chrono.pathIndex = 0;
  chrono.waypointIndex = midWp;
  chrono.x = c1.paths[0][midWp].c + 0.5;
  chrono.y = c1.paths[0][midWp].r + 0.5;
  const rwClassic = rewindChronoWeaver(chrono, { mode: 'classic', classicMap: c1 }, CHRONO_REWIND_TILES);
  assert.ok(rwClassic.movedDist >= 2.0 && rwClassic.movedDist <= CHRONO_REWIND_TILES + 0.2);
  assert.ok((chrono.waypointIndex ?? 0) >= 0 && (chrono.waypointIndex ?? 0) < c1.paths[0].length);

  // Classic near-spawn clamp never goes out of bounds
  chrono.waypointIndex = 1;
  chrono.x = c1.paths[0][0].c + 0.5;
  chrono.y = c1.paths[0][0].r + 0.5;
  rewindChronoWeaver(chrono, { mode: 'classic', classicMap: c1 }, 10);
  assert.equal(chrono.x, Math.max(0.5, Math.min(COLS - 0.5, c1.paths[0][0].c + 0.5)));
  assert.equal(chrono.y, Math.max(0.5, Math.min(ROWS - 0.5, c1.paths[0][0].r + 0.5)));

  // Maze rewind along explicit path and distField fallback stays in bounds
  const mazeGrid = createGridForSector(1);
  const df = computeDistanceField(mazeGrid);
  const mazePath = reconstructPath(df, SPAWN.c, SPAWN.r)!;
  chrono.x = mazePath[6].c + 0.5;
  chrono.y = mazePath[6].r + 0.5;
  const rwMaze = rewindChronoWeaver(chrono, { mode: 'maze', distField: df, currentPath: mazePath }, CHRONO_REWIND_TILES);
  assert.ok(rwMaze.movedDist >= 2.0);
  assert.ok(chrono.x >= 0.5 && chrono.x <= COLS - 0.5);
  assert.ok(chrono.y >= 0.5 && chrono.y <= ROWS - 0.5);

  // Maze near-spawn clamp + ally haste within 2.5 tiles
  chrono.x = 5.5;
  chrono.y = 5.5;
  const nearAlly = makeS15Enemy({ id: 2, kind: 'tank', x: 5.5 + 2.0, y: 5.5 });
  const farAlly = makeS15Enemy({ id: 3, kind: 'tank', x: 5.5 + CHRONO_ALLY_RADIUS + 1.0, y: 5.5 });
  const hastened = applyChronoAllyHaste(chrono, [chrono, nearAlly, farAlly]);
  assert.deepEqual(hastened, [nearAlly]);
  assert.equal(nearAlly.chronoHasteTimer, CHRONO_ALLY_HASTE_SEC);
  assert.equal(getEnemyChronoHasteMul(nearAlly), CHRONO_ALLY_HASTE_MUL);
  assert.equal(getEnemyChronoHasteMul(farAlly), 1);
});

test('Sprint 15 dual-boss insane waves, mini-boss scheduling, ENEMY_BARRICADE_DPS, SFX, Codex, sprites, and 6-locale parity', () => {
  // 1. Insane dual-boss distinct pairs with stagger interval in both Maze & Classic
  assert.deepEqual(
    getBossWaveKinds(1, 20, 'insane', 'maze', false),
    ['boss_titan', 'boss_emp']
  );
  assert.deepEqual(
    getBossWaveKinds(12, 25, 'insane', 'maze', false),
    ['boss_dread_burrower', 'boss_sky_dreadnought']
  );
  assert.deepEqual(
    getBossWaveKinds(15, 28, 'insane', 'maze', true),
    ['boss_chrono_weaver', 'boss_matriarch']
  );

  // Verify Classic C11/C12/C13 bosses and dual-boss queue stagger
  assert.equal(getBossKindForLevel(5, 28, 'classic'), 'boss_dread_burrower');
  assert.equal(getBossKindForLevel(14, 28, 'classic'), 'boss_sky_dreadnought');
  assert.equal(getBossKindForLevel(9, 29, 'classic'), 'boss_chrono_weaver');

  const insaneS12Final = getEffectiveTotalWaves(SECTORS[11], 'insane');
  const dualQueue = buildWaveQueue(insaneS12Final, 12, 'insane', 'maze');
  const bossesInQueue = dualQueue.filter((e) => isBossKind(e.kind));
  assert.equal(bossesInQueue.length, 2);
  assert.notEqual(bossesInQueue[0].kind, bossesInQueue[1].kind);
  assert.equal(bossesInQueue[0].interval, DUAL_BOSS_SPAWN_INTERVAL_SEC);

  // Classic C12 insane preview flags air & doubleBoss
  const c12 = getClassicMapConfig(14);
  const c12Preview = getNextWavePreview({
    wave: getEffectiveTotalWaves(c12, 'insane'),
    sectorId: 1,
    classicSectorId: 14,
    phase: 'BUILD_READY',
    mode: 'classic',
    difficulty: 'insane',
  })!;
  assert.equal(c12Preview.isBoss, true);
  assert.equal(c12Preview.doubleBoss, true);
  assert.equal(c12Preview.hasAir, true);
  assert.deepEqual(c12Preview.bossKinds, ['boss_sky_dreadnought', 'boss_dread_burrower']);

  // 2. Endless rotates all 7 bosses every 5 waves
  assert.deepEqual(
    [5, 10, 15, 20, 25, 30, 35].map((w) => getBossKindForLevel(0, w, 'maze')),
    BOSS_KINDS
  );

  // 3. Mini-boss scheduling: absent in normal campaign, present in hard (+5), insane (+10), and endless
  const s1Base = SECTORS[0].totalWaves;
  for (let w = 1; w <= s1Base; w++) {
    assert.equal(getMiniBossKindForWave(w, 1, s1Base, 'normal', 'maze'), null);
  }
  assert.ok(getMiniBossKindForWave(s1Base + 1, 1, s1Base, 'hard', 'maze'));
  assert.ok(getMiniBossKindForWave(s1Base + 3, 1, s1Base, 'hard', 'maze'));
  const insaneKinds = new Set<string>();
  for (let w = 1; w < getEffectiveTotalWaves(SECTORS[0], 'insane'); w++) {
    const mb = getMiniBossKindForWave(w, 1, s1Base, 'insane', 'maze');
    if (mb) insaneKinds.add(mb.kind);
  }
  for (const k of MINI_BOSS_KINDS) {
    assert.ok(insaneKinds.has(k), `Insane run must include mini-boss ${k}`);
  }
  assert.ok(getMiniBossKindForWave(8, 0, Infinity, 'normal', 'maze'));
  assert.ok(buildWaveQueue(8, 0, 'normal', 'maze').some((e) => isMiniBossKind(e.kind)));

  // 4. ENEMY_BARRICADE_DPS covers all 6 new kinds with expected ranges
  for (const mb of MINI_BOSS_KINDS) {
    assert.ok(ENEMY_BARRICADE_DPS[mb] >= 55 && ENEMY_BARRICADE_DPS[mb] <= 75, `${mb} DPS out of 55-75`);
  }
  assert.ok(ENEMY_BARRICADE_DPS.boss_dread_burrower >= 125 && ENEMY_BARRICADE_DPS.boss_dread_burrower <= 145);
  assert.ok(ENEMY_BARRICADE_DPS.boss_chrono_weaver >= 125 && ENEMY_BARRICADE_DPS.boss_chrono_weaver <= 145);
  assert.equal(ENEMY_BARRICADE_DPS.boss_sky_dreadnought, 0);

  // 5. Sprint 15 SFX headless safety + mock AudioContext emit & cooldown
  const prevWin = (globalThis as { window?: unknown }).window;
  try {
    delete (globalThis as { window?: unknown }).window;
    const headless = createAudioController();
    headless.unlock();
    headless.sfxPhaseShift();
    headless.sfxBileCloud();
    headless.sfxBurrow();
    headless.sfxChronoRewind();
  } finally {
    (globalThis as { window?: unknown }).window = prevWin;
  }

  let oscFired = 0;
  let noiseFired = 0;
  let fakeMs = 10000;
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class MockCtx15 {
    currentTime = 0;
    sampleRate = 44100;
    state: AudioContextState = 'running';
    destination = {};
    createGain() { return { gain: param(), connect() {} }; }
    createOscillator() {
      oscFired += 1;
      return { type: 'sine', frequency: param(), onended: null, connect() {}, start() {}, stop() {} };
    }
    createBuffer(_ch: number, len: number) {
      const buf = new Float32Array(len);
      return { getChannelData: () => buf };
    }
    createBufferSource() {
      noiseFired += 1;
      return { buffer: null, onended: null, connect() {}, start() {}, stop() {} };
    }
    createBiquadFilter() { return { type: 'lowpass', frequency: param(), Q: param(), connect() {} }; }
    suspend() { return Promise.resolve(); }
    resume() { return Promise.resolve(); }
  }
  const prevPerf = Object.getOwnPropertyDescriptor(globalThis, 'performance');
  try {
    (globalThis as { window?: unknown }).window = { AudioContext: MockCtx15 };
    Object.defineProperty(globalThis, 'performance', { configurable: true, value: { now: () => fakeMs } });
    const audio = createAudioController();
    audio.unlock();
    audio.sfxPhaseShift();
    const afterShift = oscFired;
    assert.ok(afterShift > 0 && noiseFired > 0);
    // Cooldown throttles repeat call
    fakeMs += SFX_COOLDOWNS_MS.phaseShift - 10;
    audio.sfxPhaseShift();
    assert.equal(oscFired, afterShift);
    fakeMs += 500;
    audio.sfxBileCloud();
    audio.sfxBurrow();
    audio.sfxChronoRewind();
    assert.equal(oscFired, afterShift + 7);
    assert.equal(noiseFired, 4);
  } finally {
    (globalThis as { window?: unknown }).window = prevWin;
    if (prevPerf) Object.defineProperty(globalThis, 'performance', prevPerf);
  }

  // 6. Codex entries & all 6 new .webp sprites exist on disk
  const imgDir = join(process.cwd(), 'public', 'assets', 'images');
  const codexEnemies = buildCodexEnemyEntries();
  const codexBosses = buildCodexBossEntries();
  for (const mb of MINI_BOSS_KINDS) {
    const entry = codexEnemies.find((e) => e.kind === mb);
    assert.ok(entry && entry.isMiniBoss, `Codex must include mini-boss ${mb}`);
    assert.ok(existsSync(join(imgDir, getEnemySpriteFilename(mb))), `Missing sprite for ${mb}`);
  }
  assert.equal(codexBosses.length, 7);
  for (const bk of ['boss_dread_burrower', 'boss_sky_dreadnought', 'boss_chrono_weaver'] as const) {
    const entry = codexBosses.find((b) => b.kind === bk);
    assert.ok(entry, `Codex must include boss ${bk}`);
    assert.ok(existsSync(join(imgDir, getEnemySpriteFilename(bk))), `Missing sprite for ${bk}`);
  }
  assert.equal(codexBosses.find((b) => b.kind === 'boss_sky_dreadnought')?.flying, true);

  // 7. 6-locale parity for all 31 new Sprint 15 keys
  const sprint15Keys = [
    'enemy.phase_stalker.name',
    'enemy.phase_stalker.desc',
    'enemy.bile_carrier.name',
    'enemy.bile_carrier.desc',
    'enemy.aegis_walker.name',
    'enemy.aegis_walker.desc',
    'enemy.boss_dread_burrower.name',
    'enemy.boss_dread_burrower.desc',
    'enemy.boss_sky_dreadnought.name',
    'enemy.boss_sky_dreadnought.desc',
    'enemy.boss_chrono_weaver.name',
    'enemy.boss_chrono_weaver.desc',
    'float.phase',
    'float.immune',
    'float.sporeCloud',
    'float.sporeSlow',
    'float.burrowed',
    'float.surfaced',
    'float.chronoRewind',
    'float.chronoHaste',
    'codex.miniboss.badge',
    'codex.xeno.phaseShift',
    'codex.xeno.sporeCloud',
    'codex.xeno.frontalShield',
    'codex.boss.dreadBurrow',
    'codex.boss.dreadSurface',
    'codex.boss.skyPeriodic',
    'codex.boss.skyP2',
    'codex.boss.chronoRewind',
    'codex.boss.chronoHaste',
    'codex.boss.insaneDualNote',
  ] as const;
  for (const lang of LANGS) {
    for (const key of sprint15Keys) {
      const val = getRawTranslation(lang, key);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `${lang}:${key} must be non-empty`);
    }
  }
  assert.notEqual(
    getRawTranslation('uk', 'enemy.boss_dread_burrower.name'),
    getRawTranslation('en', 'enemy.boss_dread_burrower.name')
  );
  assert.notEqual(
    getRawTranslation('uk', 'enemy.phase_stalker.name'),
    getRawTranslation('en', 'enemy.phase_stalker.name')
  );
});

test('Sprint 16: 12 new contracts, 32-contract CloudStorage <= 4096 bytes, and compact v2 round-trip', () => {
  assert.equal(CONTRACT_IDS.length, 32);
  assert.equal(MAX_CONTRACT_BONUS_STARS, 8);

  const hard5Stars: Record<number, number> = { 1: 3, 2: 3, 3: 3 };
  const hard5Classic: Record<number, number> = { 1: 3, 6: 3 };
  const hard15Stars: Record<number, number> = {};
  for (let i = 1; i <= 10; i++) hard15Stars[i] = 3;
  const hard15Classic: Record<number, number> = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 };
  const insane5Stars: Record<number, number> = { 1: 3, 2: 3, 3: 3 };
  const insane5Classic: Record<number, number> = { 1: 3, 6: 3 };

  const baseCtx = {
    event: 'victory' as const,
    mode: 'classic' as const,
    sectorId: 1,
    wave: 20,
    starsEarned: 2,
    pathLen: 0,
    fusionsCount: 0,
    soldTowersCount: 0,
    earlyCalls: 0,
    difficulty: 'normal' as const,
    campaign: { stars: {}, classicStars: {}, endlessBest: 1 },
  };

  // Negative check: none of the 12 new contracts unlock on a plain Normal win
  const plainWin = evaluateContracts(baseCtx);
  for (const id of [
    'hard_veteran',
    'hard_conqueror',
    'insane_veteran',
    'flawless_insane',
    'twin_slayer',
    'star_overlord',
    'synergy_novice',
    'synergy_master',
    'barricade_warden',
    'fortress_wall',
    'tactical_terrain',
    'boss_hunter',
  ] as const) {
    assert.ok(!plainWin.includes(id), `Did not expect ${id} on plain Normal win`);
  }

  // Positive check: hard_veteran (5), insane_veteran (5), flawless_insane, twin_slayer, synergy_novice/master, barricade/terrain/boss_hunter
  const unlockedA = evaluateContracts({
    ...baseCtx,
    difficulty: 'insane',
    starsEarned: 3,
    isDualBossVictory: true,
    synergyTriggers: 30,
    barricadesBuilt: 2,
    upgradedEnergyBarricade: true,
    hasHighAndLowGroundTowers: true,
    defeatedBosses: ['boss_dread_burrower'],
    campaign: {
      stars: {},
      classicStars: {},
      endlessBest: 1,
      starsByDifficulty: { hard: hard5Stars, insane: insane5Stars },
      classicStarsByDifficulty: { hard: hard5Classic, insane: insane5Classic },
    },
  });
  for (const id of [
    'hard_veteran',
    'insane_veteran',
    'flawless_insane',
    'twin_slayer',
    'synergy_novice',
    'synergy_master',
    'barricade_warden',
    'fortress_wall',
    'tactical_terrain',
    'boss_hunter',
  ] as const) {
    assert.ok(unlockedA.includes(id), `Expected ${id} to unlock`);
  }
  assert.ok(!unlockedA.includes('hard_conqueror'));
  assert.ok(!unlockedA.includes('star_overlord'));

  // Positive check: hard_conqueror (15) & star_overlord (75+ stars across modes/difficulties)
  const unlockedB = evaluateContracts({
    ...baseCtx,
    campaign: {
      stars: hard15Stars,
      classicStars: hard15Classic,
      endlessBest: 1,
      starsByDifficulty: { normal: hard15Stars, hard: hard15Stars },
      classicStarsByDifficulty: { normal: hard15Classic, hard: hard15Classic },
    },
  });
  assert.ok(unlockedB.includes('hard_conqueror'));
  assert.ok(unlockedB.includes('star_overlord')); // 30+30+15+15 = 90 >= 75

  // Full maxed 32-contract 3-difficulty campaign fits Telegram CloudStorage <= 4096 bytes
  const fullBucket: Record<number, number> = {};
  const fullClears: Record<number, 'insane'> = {};
  for (let i = 1; i <= 15; i++) {
    fullBucket[i] = 3;
    fullClears[i] = 'insane';
  }
  const maxed32: CampaignData = {
    stars: { ...fullBucket },
    classicStars: { ...fullBucket },
    difficultyClears: { ...fullClears },
    classicHardClears: { ...fullClears },
    starsByDifficulty: {
      normal: { ...fullBucket },
      hard: { ...fullBucket },
      insane: { ...fullBucket },
    },
    classicStarsByDifficulty: {
      normal: { ...fullBucket },
      hard: { ...fullBucket },
      insane: { ...fullBucket },
    },
    endlessBest: 50,
    contracts: CONTRACT_IDS.slice(),
    lab: {
      starting_gold: 3,
      pod_veteran: 3,
      emp_overclock: 3,
      salvage_ops: 3,
      outpost_armor: 3,
      fusion_yield: 3,
    },
    labUpdatedAt: 1700000999000,
    dailyBest: { date: '2026-12-28', wave: 12, stars: 3, pathLen: 60 },
    adBonusStars: 12,
    updatedAt: 1700000999000,
  };
  const encoded32 = JSON.stringify(maxed32);
  assert.ok(
    encoded32.length <= CLOUD_VALUE_LIMIT,
    `Maxed 32-contract campaign exceeded ${CLOUD_VALUE_LIMIT}: ${encoded32.length}`
  );

  // Compact v2 mission round-trip for st/bb/be/db
  const mission: SavedMission = {
    mode: 'classic',
    sectorId: 1,
    classicSectorId: 1,
    phase: 'BUILD_READY',
    wave: 8,
    lives: 18,
    gold: 100,
    kills: 45,
    speed: 2,
    grid: createGridForClassicMap(1),
    towers: [],
    draftQueue: [],
    draftIndex: 0,
    synergyTriggers: 14,
    barricadesBuilt: 3,
    upgradedEnergyBarricade: true,
    defeatedBosses: ['boss_dread_burrower', 'boss_chrono_weaver'],
  };
  const encMission = serializeMissionForCloud(mission);
  assert.ok(encMission.length <= CLOUD_VALUE_LIMIT);
  const dec = deserializeMissionEnvelope(encMission);
  assert.equal(dec.mission?.synergyTriggers, 14);
  assert.equal(dec.mission?.barricadesBuilt, 3);
  assert.equal(dec.mission?.upgradedEnergyBarricade, true);
  assert.deepEqual(dec.mission?.defeatedBosses, ['boss_dread_burrower', 'boss_chrono_weaver']);
});

test('Sprint 16: validateClassicMap rejects isolated low_ground and hasHighAndLowGroundTowers works', () => {
  for (const map of CLASSIC_MAPS) {
    assert.deepEqual(validateClassicMap(map), [], `Map ${map.code} should have zero validation errors`);
  }

  const baseMap = getClassicMapConfig(1);
  const isolatedDirect = {
    ...baseMap,
    buildPads: [...baseMap.buildPads, { c: 0, r: 13, type: 'low_ground' as const }],
  };
  assert.ok(
    validateClassicMap(isolatedDirect).some((e) => e.includes('low_ground') && e.includes('(0,13)')),
    'Expected direct isolated low_ground to fail validation'
  );

  const isolatedDebris = {
    ...baseMap,
    buildPads: [
      ...baseMap.buildPads,
      { c: 0, r: 13, type: 'debris' as const, clearCost: 45, revealedType: 'low_ground' as const },
    ],
  };
  assert.ok(
    validateClassicMap(isolatedDebris).some((e) => e.includes('low_ground') && e.includes('(0,13)')),
    'Expected debris revealedType low_ground to fail validation'
  );

  const c2 = getClassicMapConfig(6); // Spiral Coil has both high_ground and low_ground
  const grid = createGridForClassicMap(c2.id);
  const hgPad = c2.buildPads.find((p) => p.type === 'high_ground')!;
  const lgPad = c2.buildPads.find((p) => p.type === 'low_ground')!;
  assert.equal(
    hasHighAndLowGroundTowers(c2, grid, [
      { c: hgPad.c, r: hgPad.r, type: 'gatling', level: 1, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 },
    ]),
    false
  );
  assert.equal(
    hasHighAndLowGroundTowers(c2, grid, [
      { c: hgPad.c, r: hgPad.r, type: 'gatling', level: 1, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 },
      { c: lgPad.c, r: lgPad.r, type: 'seismic_thumper', level: 1, isTemp: false, cooldown: 0, totalDamage: 0, kills: 0 },
    ]),
    true
  );
});

test('Sprint 16: 100% refund before Wave 1 (towers, exploit guard, barricades) vs standard refund', () => {
  // isPreFirstWave handles wave === 0 and (wave === 1 && non-combat)
  assert.equal(isPreFirstWave(0), true);
  assert.equal(isPreFirstWave(1, 'BUILD_READY'), true);
  assert.equal(isPreFirstWave(1, 'BUILD_DRAFT'), true);
  assert.equal(isPreFirstWave(1, 'WAVE_COMBAT'), false);
  assert.equal(isPreFirstWave(2, 'BUILD_READY'), false);

  // Classic T1 buy + T2 evolve with fusion_yield Lab bonus: 100% refund must NOT create infinite gold!
  const c1 = getClassicMapConfig(1);
  const grid = createGridForClassicMap(c1.id);
  const pad = c1.buildPads[0];
  const towers: Tower[] = [];
  const startGold = 200;
  const bought = buyClassicTower(grid, towers, pad.c, pad.r, 'gatling', startGold)!;
  assert.equal(getTowerSellValue(bought.tower, 0, 'classic', true), 30);
  assert.equal(getTowerSellValue(bought.tower, 0, 'classic', false), 15);

  const evolved = evolveClassicTower(bought.tower, 'railgun', bought.nextGold, 0, 20)!;
  const refundAfterEvolve = getTowerSellValue(bought.tower, 0, 'classic', true);
  // Net spent = 200 - evolved.nextGold (30 + 65 - 20 = 75)
  assert.equal(refundAfterEvolve, startGold - evolved.nextGold);
  assert.equal(evolved.nextGold + refundAfterEvolve, startGold);

  // Maze T1/T2 100% refund vs standard 50%
  const mazeTw: Tower = {
    c: 1,
    r: 1,
    type: 'plasma',
    level: 2,
    isTemp: false,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
  };
  assert.equal(getTowerSellValue(mazeTw, 0, 'maze', true), 55); // 30 base + 25 upgrade
  assert.equal(getTowerSellValue(mazeTw, 0, 'maze', false), 27);

  // Barricades: all 3 tiers return full buildCost when fullRefund=true, partial when false
  const roadTile = c1.paths[0][2];
  for (const tier of ['steel', 'titanium', 'energy'] as const) {
    const bars: ClassicBarricade[] = [];
    const placed = placeBarricade(c1, bars, roadTile.c, roadTile.r, tier, 500, 0)!;
    assert.equal(getBarricadeSalvageValue(placed.barricade, true), BARRICADE_DEFS[tier].buildCost);
    const removedFull = removeBarricade(bars, roadTile.c, roadTile.r, true)!;
    assert.equal(removedFull.refund, BARRICADE_DEFS[tier].buildCost);
    const placed2 = placeBarricade(c1, bars, roadTile.c, roadTile.r, tier, 500, 0)!;
    const removedStd = removeBarricade(bars, roadTile.c, roadTile.r, false)!;
    assert.ok(removedStd.refund < BARRICADE_DEFS[tier].buildCost);
    assert.ok(placed2.cost === BARRICADE_DEFS[tier].buildCost);
  }
});

test('Sprint 16: Adaptive 25s/35s inter-wave timer, pre-Wave-1 lock, dual-boss 0.82x/7s, mini-boss rewards, non-stacking spores', () => {
  assert.equal(AUTO_WAVE_DELAY_SEC, 25);
  assert.equal(AUTO_WAVE_BOSS_DELAY_SEC, 35);
  assert.equal(DUAL_BOSS_SPAWN_INTERVAL_SEC, 7.0);
  assert.equal(INSANE_DUAL_BOSS_HP_MUL, 0.82);

  // Auto-wave disabled before Wave 1
  assert.equal(
    getInterWaveDelaySec({ wave: 0, phase: 'BUILD_READY', sectorId: 1, mode: 'classic' }),
    0
  );
  assert.equal(
    getInterWaveDelaySec({ wave: 1, phase: 'BUILD_READY', sectorId: 1, mode: 'classic' }),
    0
  );
  assert.equal(
    canAutoStartWave({
      autoWave: true,
      screen: 'playing',
      phase: 'BUILD_READY',
      drawerOpen: false,
      modalOpen: false,
      autoWaveCancelled: false,
      wave: 0,
    }),
    false
  );
  assert.equal(
    canAutoStartWave({
      autoWave: true,
      screen: 'playing',
      phase: 'BUILD_READY',
      drawerOpen: false,
      modalOpen: false,
      autoWaveCancelled: false,
      wave: 1,
    }),
    false
  );

  // Normal wave -> 25s, boss / mini-boss wave -> 35s
  assert.equal(
    getInterWaveDelaySec({ wave: 2, phase: 'BUILD_READY', sectorId: 1, difficulty: 'normal', mode: 'maze' }),
    25
  );
  const s1Base = SECTORS[0].totalWaves;
  assert.equal(
    getInterWaveDelaySec({ wave: s1Base, phase: 'BUILD_READY', sectorId: 1, difficulty: 'normal', mode: 'maze' }),
    35
  );
  assert.equal(
    getInterWaveDelaySec({ wave: s1Base + 1, phase: 'BUILD_READY', sectorId: 1, difficulty: 'hard', mode: 'maze' }),
    35
  );
  assert.equal(
    getInterWaveDelaySec({ wave: 5, phase: 'BUILD_READY', sectorId: 0, difficulty: 'normal', mode: 'maze' }),
    35
  );

  // Insane dual-boss HP multiplier = 0.82x & spawn interval = 7.0s
  const insaneS12Final = getEffectiveTotalWaves(SECTORS[11], 'insane');
  const dualQueue = buildWaveQueue(insaneS12Final, 12, 'insane', 'maze');
  const bosses = dualQueue.filter((e) => isBossKind(e.kind));
  assert.equal(bosses.length, 2);
  assert.equal(bosses[0].interval, 7.0);
  const expectedFirstBossHp = Math.round(
    ENEMY_BASE_STATS[bosses[0].kind].hp *
      getHpScale(insaneS12Final, 12, 'insane', 'maze') *
      0.82
  );
  assert.equal(bosses[0].hp, expectedFirstBossHp);

  // Mini-boss gold reward feels rewarding
  const hardS1MbWave = s1Base + 1;
  const mbQueue = buildWaveQueue(hardS1MbWave, 1, 'hard', 'maze');
  const mbSpec = mbQueue.find((e) => MINI_BOSS_KINDS.includes(e.kind as (typeof MINI_BOSS_KINDS)[number]))!;
  assert.ok(mbSpec.reward >= getMiniBossGoldReward(mbSpec.kind as 'phase_stalker', hardS1MbWave));
  assert.ok(mbSpec.reward >= 40);

  // Bile Carrier spores refresh duration and do NOT stack multiplicatively below -25%
  const tw: Tower = {
    c: 2,
    r: 2,
    type: 'gatling',
    level: 1,
    isTemp: false,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
  };
  const bc1 = makeS15Enemy({ kind: 'bile_carrier', x: 2.5, y: 2.5, maxHp: 1000, hp: 740 });
  const bc2 = makeS15Enemy({ kind: 'bile_carrier', x: 2.6, y: 2.6, maxHp: 1000, hp: 740 });
  evaluateBileCarrierSporeCloud(bc1, [tw]);
  tw.sporeSlowTimer = 1.2;
  evaluateBileCarrierSporeCloud(bc2, [tw]);
  assert.equal(tw.sporeSlowTimer, BILE_SPORE_DURATION_SEC);
  assert.equal(getTowerSporeSlowMul(tw), 0.75);
});

test('Sprint 16: getNextWaveComposition preview and 6-locale key parity (zero missing keys)', () => {
  const c12 = getClassicMapConfig(14);
  const finalWave = getEffectiveTotalWaves(c12, 'insane');
  const detail = getNextWaveComposition({
    wave: finalWave,
    sectorId: 1,
    classicSectorId: 14,
    phase: 'BUILD_READY',
    mode: 'classic',
    difficulty: 'insane',
  })!;
  assert.equal(detail.wave, finalWave);
  assert.equal(detail.isBoss, true);
  assert.equal(detail.doubleBoss, true);
  assert.ok(detail.tags.includes('boss'));
  assert.ok(detail.tags.includes('air'));
  assert.ok(detail.tags.includes('underground'));
  assert.equal(
    detail.entries.reduce((sum, e) => sum + e.count, 0),
    detail.totalCount
  );

  // Full 100% key parity across all 6 languages
  const enKeys = new Set(getTranslationKeys('en'));
  for (const lang of LANGS) {
    const keys = new Set(getTranslationKeys(lang));
    for (const k of enKeys) {
      assert.ok(keys.has(k), `Locale ${lang} missing key: ${k}`);
      const val = getRawTranslation(lang, k);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Locale ${lang} empty key: ${k}`);
    }
    assert.equal(keys.size, enKeys.size, `Locale ${lang} has extra/missing keys`);
  }
  assert.notEqual(
    getRawTranslation('uk', 'contracts.twin_slayer.name'),
    getRawTranslation('en', 'contracts.twin_slayer.name')
  );
  assert.notEqual(
    getRawTranslation('de', 'summary.synergies'),
    getRawTranslation('en', 'summary.synergies')
  );
});

test('UI Sprite Icons: getTowerIconUrl, getBarricadeIconUrl, and HTML sprite renderers with fallback', () => {
  const imgDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'images');

  const towerIds = Object.keys(TOWER_DEFS) as TowerId[];
  assert.equal(towerIds.length, 18);
  for (const id of towerIds) {
    const url = getTowerIconUrl(id);
    assert.ok(url && url.startsWith('./assets/images/') && url.endsWith('.webp'), `Bad tower URL for ${id}: ${url}`);
    const filename = url.slice('./assets/images/'.length);
    assert.ok(existsSync(join(imgDir, filename)), `Missing tower sprite file: ${filename}`);
  }
  assert.equal(getTowerIconUrl('wall'), null);

  for (const tier of BARRICADE_TIERS) {
    const url = getBarricadeIconUrl(tier);
    assert.ok(url.startsWith('./assets/images/') && url.endsWith('.webp'), `Bad barricade URL for ${tier}: ${url}`);
    const filename = url.slice('./assets/images/'.length);
    assert.ok(existsSync(join(imgDir, filename)), `Missing barricade sprite file: ${filename}`);
  }

  const plasmaHtml = renderTowerIconHtml('plasma', 44);
  assert.ok(plasmaHtml.includes('<img class="tower-sprite-icon is-sheet"'));
  assert.ok(plasmaHtml.includes('src="./assets/images/plasma_turret_idle.webp"'));
  assert.ok(plasmaHtml.includes('draggable="false"'));
  assert.ok(plasmaHtml.includes('--icon-size:44px'));
  assert.ok(plasmaHtml.includes(`--icon-accent:${TOWER_DEFS.plasma.color}`));
  assert.ok(plasmaHtml.includes('class="tower-icon-fallback"') && plasmaHtml.includes('<svg'));

  const wallHtml = renderTowerIconHtml('wall', 36);
  assert.ok(wallHtml.includes('is-fallback'));
  assert.ok(wallHtml.includes('<svg'));
  assert.ok(!wallHtml.includes('<img'));

  const energyHtml = renderBarricadeIconHtml('energy', 42);
  assert.ok(energyHtml.includes('<img class="tower-sprite-icon"'));
  assert.ok(energyHtml.includes('src="./assets/images/energy_barricade.webp"'));
  assert.ok(energyHtml.includes('draggable="false"'));
  assert.ok(!energyHtml.includes('is-sheet'));
  assert.ok(energyHtml.includes('class="tower-icon-fallback"') && energyHtml.includes('<svg'));
});

test('PWA install prompt gating, platform detection, and 6-locale pwa.install.* parity', () => {
  const eligible = {
    isTelegram: false,
    inIframe: false,
    isStandaloneMedia: false,
    isNavigatorStandalone: false,
    isInstalled: false,
  };
  assert.equal(canShowPwaInstallPrompt(eligible), true);
  assert.equal(canShowPwaInstallPrompt({ ...eligible, isTelegram: true }), false);
  assert.equal(canShowPwaInstallPrompt({ ...eligible, inIframe: true }), false);
  assert.equal(canShowPwaInstallPrompt({ ...eligible, isStandaloneMedia: true }), false);
  assert.equal(canShowPwaInstallPrompt({ ...eligible, isNavigatorStandalone: true }), false);
  assert.equal(canShowPwaInstallPrompt({ ...eligible, isInstalled: true }), false);

  assert.equal(detectPwaPlatform('Mozilla/5.0 (Linux; Android 14)', 5, true), 'native');
  assert.equal(detectPwaPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5, true), 'native');
  assert.equal(detectPwaPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5, false), 'ios');
  assert.equal(detectPwaPlatform('Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X)', 5, false), 'ios');
  assert.equal(detectPwaPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5, false), 'ios');
  assert.equal(detectPwaPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0, false), 'desktop');
  assert.equal(detectPwaPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 0, false), 'desktop');

  const pwaKeys = getTranslationKeys('en').filter((k) => k.startsWith('pwa.install.'));
  assert.equal(pwaKeys.length, 14);
  for (const lang of LANGS) {
    const langKeys = new Set(getTranslationKeys(lang).filter((k) => k.startsWith('pwa.install.')));
    assert.equal(langKeys.size, pwaKeys.length, `Locale ${lang} pwa.install.* count mismatch`);
    for (const k of pwaKeys) {
      assert.ok(langKeys.has(k), `Locale ${lang} missing key: ${k}`);
      const val = getRawTranslation(lang, k);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Locale ${lang} empty key: ${k}`);
    }
  }
});

test('v1.0.5: C16–C20 validation, bosses, C19 mini-bosses, Classic thresholds, and 60/45/105 star caps', () => {
  assert.equal(CLASSIC_MAPS.length, 20);
  assert.equal(CLASSIC_SECTOR_COUNT, 20);
  assert.equal(CLASSIC_STAR_UNLOCK_THRESHOLDS.length, CLASSIC_MAPS.length);

  // Smooth threshold progression after C15 (37)
  for (let i = 15; i < CLASSIC_STAR_UNLOCK_THRESHOLDS.length; i++) {
    const prev = CLASSIC_STAR_UNLOCK_THRESHOLDS[i - 1]!;
    const cur = CLASSIC_STAR_UNLOCK_THRESHOLDS[i]!;
    assert.ok(cur > prev, `Threshold ${i} (${cur}) must exceed previous (${prev})`);
  }

  const mech = getCodexMechanicsData();
  assert.equal(mech.classicMapCount, 20);
  assert.equal(mech.classicMaxStars, 60);
  assert.equal(mech.mazeSectorCount, 15);
  assert.equal(mech.mazeMaxStars, 45);
  assert.equal(mech.totalMaxStars, 105);

  const expectedBosses: Record<number, string> = {
    16: 'boss_dread_burrower',
    17: 'boss_sky_dreadnought',
    18: 'boss_chrono_weaver',
    19: 'boss_emp',
    20: 'boss_leviathan',
  };

  for (const map of CLASSIC_MAPS) {
    assert.deepEqual(validateClassicMap(map), [], `${map.code} should pass validateClassicMap`);
    if (map.id >= 16 && map.id <= 20) {
      const roadCells = new Set(map.paths.flat().map((p) => `${p.c},${p.r}`));
      const lowPads = map.buildPads.filter(
        (p) => p.type === 'low_ground' || p.revealedType === 'low_ground'
      );
      assert.ok(lowPads.length >= 2, `${map.code} should have >=2 low_ground pads`);
      for (const pad of lowPads) {
        const adjCount = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].filter(([dc, dr]) => roadCells.has(`${pad.c + dc},${pad.r + dr}`)).length;
        assert.ok(
          adjCount >= 2,
          `${map.code} low_ground at (${pad.c},${pad.r}) has only ${adjCount} adjacent road tiles`
        );
      }
      assert.equal(getBossKindForLevel(map.id, map.totalWaves, 'classic'), expectedBosses[map.id]);
    }
  }

  // C19 schedules all 3 mini-bosses on Normal, Hard, and Insane
  const c19 = getClassicMapConfig(19);
  for (const diff of ['normal', 'hard', 'insane'] as const) {
    const seen = new Set<string>();
    const totalW = c19.totalWaves + (diff === 'hard' ? 5 : diff === 'insane' ? 10 : 0);
    for (let w = 1; w <= totalW; w++) {
      const mb = getMiniBossKindForWave(w, 19, c19.totalWaves, diff, 'classic');
      if (mb) seen.add(mb.kind);
    }
    assert.ok(seen.has('phase_stalker'), `C19 ${diff} missing phase_stalker`);
    assert.ok(seen.has('bile_carrier'), `C19 ${diff} missing bile_carrier`);
    assert.ok(seen.has('aegis_walker'), `C19 ${diff} missing aegis_walker`);
  }

  // C20 Insane dual-boss wave
  const c20 = getClassicMapConfig(20);
  const c20InsaneBosses = getBossWaveKinds(20, c20.totalWaves + 10, 'insane', 'classic', true);
  assert.equal(c20InsaneBosses.length, 2);
  assert.equal(c20InsaneBosses[0], 'boss_leviathan');
});

test('v1.0.5: Classic Daily Sector determinism, modifiers, daily_commander, share text, and v2 round-trip', () => {
  assert.deepEqual(DAILY_BOSS_POOL, BOSS_KINDS);
  assert.equal(DAILY_MODIFIERS.length, 6);

  const specA = getDailyClassicSpec('2026-12-29');
  const specB = getDailyClassicSpec('2026-12-29');
  assert.deepEqual(specA, specB);
  assert.equal(specA.config.id, DAILY_SECTOR_ID);
  assert.equal(specA.config.totalWaves, DAILY_TOTAL_WAVES);
  assert.ok(specA.mapId >= 1 && specA.mapId <= 20);

  // Check diversity across 60 UTC dates
  const mapsSeen = new Set<number>();
  const modsSeen = new Set<string>();
  const bossesSeen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    const dt = new Date(Date.UTC(2026, 10, 1 + i));
    const dateStr = dt.toISOString().slice(0, 10);
    const sp = getDailyClassicSpec(dateStr);
    mapsSeen.add(sp.mapId);
    modsSeen.add(sp.modifier.id);
    bossesSeen.add(sp.bossKind);
    assert.ok(sp.mapId >= 1 && sp.mapId <= CLASSIC_MAPS.length);
  }
  assert.ok(mapsSeen.size >= 12, `Expected >=12 distinct Classic maps across 60 dates, got ${mapsSeen.size}`);
  assert.equal(modsSeen.size, DAILY_MODIFIERS.length, 'Expected all 6 daily modifiers across 60 dates');
  assert.equal(bossesSeen.size, DAILY_BOSS_POOL.length, 'Expected all 7 bosses across 60 dates');

  // Boss wave uses daily boss deterministically
  const dailyBossQ = buildWaveQueue(DAILY_TOTAL_WAVES, DAILY_SECTOR_ID, 'normal', 'classic', '2026-12-29');
  assert.ok(dailyBossQ.some((e) => e.kind === specA.bossKind));

  // daily_commander unlocks on Classic Daily victory (both via sectorId=-1 and isDaily flag)
  const unlockedClassicDaily = evaluateContracts({
    event: 'victory',
    mode: 'classic',
    sectorId: DAILY_SECTOR_ID,
    isDaily: true,
    wave: DAILY_TOTAL_WAVES,
    starsEarned: 2,
    pathLen: 0,
    fusionsCount: 0,
    soldTowersCount: 1,
    earlyCalls: 0,
    campaign: { stars: {}, classicStars: {}, endlessBest: 1, contracts: ['first_clear', 'classic_first'] },
  });
  assert.ok(unlockedClassicDaily.includes('daily_commander'));

  // Share text for Classic Daily uses daily header and omits Maze Path
  const shareTxt = formatShareResultText({
    mode: 'classic',
    sectorId: DAILY_SECTOR_ID,
    dailyDate: '2026-12-29',
    victory: true,
    stars: 3,
    wave: DAILY_TOTAL_WAVES,
    totalWaves: DAILY_TOTAL_WAVES,
    pathLen: 0,
  });
  assert.ok(shareTxt.includes('2026-12-29'));
  assert.ok(!shareTxt.includes('Path:'));

  // Legacy dailyBest remains backward-compatible and compact v2 mission round-trips Classic Daily
  const legacyCamp = mergeCampaignData(
    { stars: { 1: 3 }, endlessBest: 1, dailyBest: { date: '2026-12-20', wave: 12, stars: 3, pathLen: 54 }, updatedAt: 10 },
    { stars: { 1: 3 }, endlessBest: 1, updatedAt: 20 }
  );
  assert.deepEqual(legacyCamp.merged.dailyBest, { date: '2026-12-20', wave: 12, stars: 3, pathLen: 54 });

  const dailyMission: SavedMission = {
    mode: 'classic',
    sectorId: DAILY_SECTOR_ID,
    classicSectorId: specA.mapId,
    dailyDate: '2026-12-29',
    phase: 'BUILD_READY',
    wave: 5,
    lives: 19,
    gold: 140,
    kills: 50,
    speed: 2,
    grid: createGridForClassicMap(specA.mapId),
    towers: [],
    draftQueue: [],
    draftIndex: 0,
  };
  const enc = serializeMissionForCloud(dailyMission);
  assert.ok(enc.length <= CLOUD_VALUE_LIMIT);
  const dec = deserializeMissionEnvelope(enc);
  assert.equal(dec.mission?.mode, 'classic');
  assert.equal(dec.mission?.sectorId, DAILY_SECTOR_ID);
  assert.equal(dec.mission?.classicSectorId, specA.mapId);
  assert.equal(dec.mission?.dailyDate, '2026-12-29');
});

test('v1.0.5: Maxed 20 Classic + 15 Maze × 3 difficulties + 32 contracts fits CLOUD_VALUE_LIMIT and 6-locale parity', () => {
  const m15: Record<number, number> = {};
  const mClears: Record<number, 'hard' | 'insane'> = {};
  for (let i = 1; i <= 15; i++) {
    m15[i] = 3;
    mClears[i] = 'insane';
  }
  const c20: Record<number, number> = {};
  const cClears: Record<number, 'hard' | 'insane'> = {};
  for (let i = 1; i <= 20; i++) {
    c20[i] = 3;
    cClears[i] = 'insane';
  }
  const maxedProfile: CampaignData = {
    stars: { ...m15 },
    classicStars: { ...c20 },
    difficultyClears: { ...mClears },
    classicHardClears: { ...cClears },
    starsByDifficulty: { normal: { ...m15 }, hard: { ...m15 }, insane: { ...m15 } },
    classicStarsByDifficulty: { normal: { ...c20 }, hard: { ...c20 }, insane: { ...c20 } },
    endlessBest: 60,
    contracts: CONTRACT_IDS.slice(),
    lab: {
      starting_gold: 3,
      pod_veteran: 3,
      emp_overclock: 3,
      salvage_ops: 3,
      outpost_armor: 3,
      fusion_yield: 3,
    },
    labUpdatedAt: 1700000999000,
    dailyBest: { date: '2026-12-29', wave: 12, stars: 3, pathLen: 60 },
    adBonusStars: 12,
    updatedAt: 1700000999000,
  };
  const byteLen = Buffer.byteLength(JSON.stringify(maxedProfile), 'utf8');
  assert.ok(
    byteLen <= CLOUD_VALUE_LIMIT,
    `Maxed 20C+15M×3 profile exceeded ${CLOUD_VALUE_LIMIT}: ${byteLen} bytes`
  );

  // Full 6-locale parity for all 23 new v1.0.5 keys
  const v105Keys = [
    'classic.16.name',
    'classic.16.sub',
    'classic.17.name',
    'classic.17.sub',
    'classic.18.name',
    'classic.18.sub',
    'classic.19.name',
    'classic.19.sub',
    'classic.20.name',
    'classic.20.sub',
    'daily.phase.ready',
    'daily.mod.armored_vanguard.short',
    'daily.mod.armored_vanguard.desc',
    'daily.mod.aerial_assault.short',
    'daily.mod.aerial_assault.desc',
    'daily.mod.rapid_swarm.short',
    'daily.mod.rapid_swarm.desc',
    'daily.mod.bounty_surge.short',
    'daily.mod.bounty_surge.desc',
    'daily.mod.war_chest.short',
    'daily.mod.war_chest.desc',
    'daily.mod.fortified_horde.short',
    'daily.mod.fortified_horde.desc',
  ] as const;

  const enCount = getTranslationKeys('en').length;
  for (const lang of LANGS) {
    assert.equal(
      getTranslationKeys(lang).length,
      enCount,
      `Locale ${lang} key count mismatch vs EN (${enCount})`
    );
    for (const k of v105Keys) {
      const val = getRawTranslation(lang, k);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Locale ${lang} empty key: ${k}`);
    }
  }
  assert.notEqual(getRawTranslation('uk', 'classic.16.name'), getRawTranslation('en', 'classic.16.name'));
  assert.notEqual(getRawTranslation('uk', 'daily.phase.ready'), getRawTranslation('en', 'daily.phase.ready'));
  assert.notEqual(getRawTranslation('uk', 'daily.mod.bounty_surge.short'), getRawTranslation('en', 'daily.mod.bounty_surge.short'));
});

test('Sprint 17: C16 has 2 entry portals merging cleanly and all C1–C20 pass validateClassicMap', () => {
  for (const map of CLASSIC_MAPS) {
    assert.deepEqual(validateClassicMap(map), [], `${map.code} failed validateClassicMap`);
  }
  const c16 = getClassicMapConfig(16);
  const portals = getUniqueClassicPortals(c16);
  assert.equal(portals.length, 2, 'C16 should have 2 unique entry portals');
  assert.equal(c16.paths.length, 2);
  // Both paths share the narrow trench after merging at (8,1)
  const p0Keys = new Set(c16.paths[0].map((p) => `${p.c},${p.r}`));
  assert.ok(p0Keys.has('8,1'), 'C16 path 0 should pass through merge tile (8,1)');
  assert.ok(
    c16.paths[1].some((p) => p.c === 8 && p.r === 1),
    'C16 path 1 should merge into main trench at (8,1)'
  );
  // Preserves >= 2 low_ground pads and dread burrower boss
  const lowPads = c16.buildPads.filter(
    (p) => p.type === 'low_ground' || p.revealedType === 'low_ground'
  );
  assert.ok(lowPads.length >= 2, 'C16 should preserve >= 2 low_ground pads');
  assert.equal(getBossKindForLevel(16, c16.totalWaves, 'classic'), 'boss_dread_burrower');
});

test('Sprint 17: Weekly Odyssey ISO-week determinism, 3 mutators, +2 Lab stars, and CloudStorage limit', () => {
  // ISO-8601 week key format & validation
  assert.equal(getUtcIsoWeekKey(Date.UTC(2026, 11, 31)), '2026-W53');
  assert.equal(getUtcIsoWeekKey(Date.UTC(2026, 0, 1)), '2026-W01');
  assert.equal(isValidIsoWeekKey('2026-W53'), true);
  assert.equal(isValidIsoWeekKey('2026-W01'), true);
  assert.equal(isValidIsoWeekKey('2025-W53'), false, '2025 has only 52 ISO weeks');
  assert.equal(isValidIsoWeekKey('2026-W00'), false);
  assert.equal(isValidIsoWeekKey('bad'), false);

  // Determinism & escalating stage pools
  const specA = getWeeklyOdysseySpec('2026-W53');
  const specB = getWeeklyOdysseySpec('2026-W53');
  assert.deepEqual(specA, specB);
  assert.equal(specA.stages.length, WEEKLY_STAGE_COUNT);
  assert.ok(specA.stages[0].mapIndex >= 0 && specA.stages[0].mapIndex <= 6);
  assert.ok(specA.stages[1].mapIndex >= 7 && specA.stages[1].mapIndex <= 13);
  assert.ok(specA.stages[2].mapIndex >= 14 && specA.stages[2].mapIndex <= 19);

  // Find weeks hitting each of the 3 rotating mutators
  const byMutator = new Map<string, string>();
  for (let w = 1; w <= 12; w++) {
    const wk = `2026-W${String(w).padStart(2, '0')}`;
    const sp = getWeeklyOdysseySpec(wk);
    if (!byMutator.has(sp.mutator.id)) byMutator.set(sp.mutator.id, wk);
  }
  const splashWk = byMutator.get('splash_fortress');
  const twinWk = byMutator.get('twin_bosses');
  const blitzWk = byMutator.get('blitz_waves');
  assert.ok(splashWk && twinWk && blitzWk, 'All 3 weekly mutators must rotate within 12 weeks');

  // 1) splash_fortress: restricts towers & boosts barricade limit / discounts cost
  for (const allowed of WEEKLY_SPLASH_BASE_TOWERS) {
    assert.equal(isTowerAllowedInWeekly(allowed, splashWk), true);
  }
  assert.equal(isTowerAllowedInWeekly('gatling', splashWk), false);
  assert.equal(isTowerAllowedInWeekly('laser', splashWk), false);
  const barMods = getWeeklyBarricadeModifiers(splashWk);
  assert.equal(barMods.limitBonus, 2);
  assert.ok(barMods.costMul < 1);
  assert.ok(getBarricadeBuildCost('steel', barMods.costMul) < BARRICADE_DEFS.steel.buildCost);

  // 2) twin_bosses: final wave spawns 2 bosses on every stage
  const twinSpec = getWeeklyOdysseySpec(twinWk);
  for (const st of twinSpec.stages) {
    const bossKinds = getBossWaveKinds(
      WEEKLY_SECTOR_ID,
      st.config.totalWaves,
      'normal',
      'classic',
      st.config.doubleBoss,
      undefined,
      twinWk,
      st.stageIndex
    );
    assert.equal(bossKinds.length, 2, `twin_bosses stage ${st.stageIndex} should spawn 2 bosses`);
    assert.notEqual(bossKinds[0], bossKinds[1]);
  }

  // 3) blitz_waves: higher enemy speed & higher kill gold
  const blitzSpec = getWeeklyOdysseySpec(blitzWk);
  const s0 = blitzSpec.stages[0];
  const normalSpeed = getSectorSpeedScale(s0.mapId, 'normal', 'classic');
  const blitzSpeed = getSectorSpeedScale(
    WEEKLY_SECTOR_ID,
    'normal',
    'classic',
    undefined,
    blitzWk,
    0
  );
  assert.ok(blitzSpeed > normalSpeed * 1.18, `Expected blitz speed (${blitzSpeed}) > ${normalSpeed}`);
  const normalQueue = buildWaveQueue(2, s0.mapId, 'normal', 'classic');
  const blitzQueue = buildWaveQueue(2, WEEKLY_SECTOR_ID, 'normal', 'classic', undefined, blitzWk, 0);
  const normalGold = normalQueue.reduce((acc, e) => acc + e.reward, 0);
  const blitzGold = blitzQueue.reduce((acc, e) => acc + e.reward, 0);
  assert.ok(blitzGold > normalGold, `Expected blitz gold (${blitzGold}) > normal (${normalGold})`);

  // One-time +2 Lab bonus stars reward per week (across weeks)
  const mem = new Map<string, string>();
  const mockStorage: StorageLike = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => {
      mem.set(k, v);
    },
    removeItem: (k) => {
      mem.delete(k);
    },
  };
  const store = createProgressStore({ storage: mockStorage, cloud: null });
  const c1 = store.saveWeeklyStageClear('2026-W53', 0);
  assert.equal(c1.progress.clearedStages, 1);
  assert.equal(c1.newlyClaimedReward, false);
  const c2 = store.saveWeeklyStageClear('2026-W53', 1);
  assert.equal(c2.progress.clearedStages, 2);
  assert.equal(c2.newlyClaimedReward, false);
  const c3 = store.saveWeeklyStageClear('2026-W53', 2);
  assert.equal(c3.progress.clearedStages, 3);
  assert.equal(c3.newlyClaimedReward, true);
  assert.equal(c3.rewardStarsDelta, WEEKLY_REWARD_STARS);
  assert.equal(c3.campaign.weeklyBonusStars, 2);
  assert.equal(getTotalLabStarBudget(c3.campaign), 2);
  // Re-clearing stage 3 same week gives 0 extra stars
  const c3Repeat = store.saveWeeklyStageClear('2026-W53', 2);
  assert.equal(c3Repeat.newlyClaimedReward, false);
  assert.equal(c3Repeat.rewardStarsDelta, 0);
  assert.equal(c3Repeat.campaign.weeklyBonusStars, 2);
  // Next week awards +2 again cumulatively
  store.saveWeeklyStageClear('2027-W01', 0);
  store.saveWeeklyStageClear('2027-W01', 1);
  const nextWk = store.saveWeeklyStageClear('2027-W01', 2);
  assert.equal(nextWk.newlyClaimedReward, true);
  assert.equal(nextWk.campaign.weeklyBonusStars, 4);
  assert.equal(getTotalLabStarBudget(nextWk.campaign), 4);

  // Pure helper edge case
  const direct = applyWeeklyStageClear(undefined, '2026-W53', 2);
  assert.equal(direct.newlyClaimedReward, true);
  assert.equal(direct.rewardStarsDelta, 2);

  // Legacy save compatibility (without weekly fields)
  mem.set(CAMPAIGN_KEY, JSON.stringify({ stars: { 1: 3 }, endlessBest: 5 }));
  const legacy = loadCampaignData(mockStorage);
  assert.equal(legacy.stars[1], 3);
  assert.equal(legacy.weeklyProgress, undefined);
  assert.equal(legacy.weeklyBonusStars, undefined);

  // CloudStorage 4096 B limit: maxed CampaignData + weekly fields
  const classicAll: Record<number, number> = {};
  const classicClears: Record<number, 'insane'> = {};
  for (let id = 1; id <= 20; id++) {
    classicAll[id] = 3;
    classicClears[id] = 'insane';
  }
  const mazeAll: Record<number, number> = {};
  const mazeClears: Record<number, 'insane'> = {};
  for (let id = 1; id <= 15; id++) {
    mazeAll[id] = 3;
    mazeClears[id] = 'insane';
  }
  const maxedWithWeekly = {
    stars: mazeAll,
    starsByDifficulty: { normal: mazeAll, hard: mazeAll, insane: mazeAll },
    difficultyClears: mazeClears,
    classicStars: classicAll,
    classicStarsByDifficulty: { normal: classicAll, hard: classicAll, insane: classicAll },
    classicHardClears: classicClears,
    contracts: CONTRACT_IDS.slice(),
    endlessBest: 99,
    lab: {
      starting_gold: 3,
      pod_veteran: 3,
      emp_overclock: 3,
      salvage_ops: 3,
      outpost_armor: 3,
      fusion_yield: 3,
    },
    labUpdatedAt: 1700000999000,
    dailyBest: { date: '2026-12-31', wave: 12, stars: 3, pathLen: 60 },
    weeklyProgress: { weekKey: '2026-W53', clearedStages: 3, rewardClaimed: true },
    weeklyBonusStars: 12,
    adBonusStars: 12,
    updatedAt: 1700000999000,
  };
  const maxedBytes = Buffer.byteLength(JSON.stringify(maxedWithWeekly), 'utf8');
  assert.ok(
    maxedBytes <= CLOUD_VALUE_LIMIT,
    `Maxed profile with weekly fields exceeded ${CLOUD_VALUE_LIMIT}: ${maxedBytes} B`
  );

  // CloudStorage 4096 B limit: 80-tower Weekly SavedMission round-trip
  const grid = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => CELL_EMPTY as 0 | 1 | 2 | 3 | 4)
  );
  const towers = Array.from({ length: 80 }, (_, idx) => ({
    c: idx % COLS,
    r: Math.floor(idx / COLS),
    type: 'mortar' as const,
    level: 3,
    isTemp: false,
    priority: 'first' as const,
    totalDamage: 12345,
    kills: 42,
  }));
  const encWeekly = serializeMissionForCloud({
    mode: 'classic',
    sectorId: WEEKLY_SECTOR_ID,
    classicSectorId: 16,
    weeklyWeek: '2026-W53',
    weeklyStage: 2,
    phase: 'BUILD_READY',
    wave: 10,
    lives: 18,
    gold: 250,
    kills: 190,
    speed: 2,
    grid,
    towers,
    draftQueue: [],
    draftIndex: 0,
    synergyTriggers: 15,
    barricadesBuilt: 3,
    updatedAt: 1700000999000,
  });
  assert.ok(
    encWeekly.length <= CLOUD_VALUE_LIMIT,
    `80-tower weekly mission exceeded ${CLOUD_VALUE_LIMIT}: ${encWeekly.length}`
  );
  const decoded = deserializeMissionEnvelope(encWeekly).mission;
  assert.ok(decoded);
  assert.equal(decoded.weeklyWeek, '2026-W53');
  assert.equal(decoded.weeklyStage, 2);
  assert.equal(decoded.sectorId, WEEKLY_SECTOR_ID);
});

test('Sprint 17: shareCard model formatting (Victory/Endless/Weekly/Daily) and Web Share/download fallback', async () => {
  const baseLabels = {
    classic: 'CLASSIC',
    maze: 'SECTOR',
    endless: 'ENDLESS',
    daily: 'DAILY',
    weekly: 'WEEKLY',
    victory: 'SECTOR SECURED',
    defeat: 'BASE BREACHED',
    endlessEnd: 'ENDLESS BREACH',
    difficulty: 'INSANE',
    mvp: 'MVP TURRET',
    noMvp: 'No MVP data',
    wave: 'WAVE',
    kills: 'KILLS',
    synergies: 'SYNERGIES',
    damage: 'TOTAL DMG',
    dmgShort: 'DMG',
    killsShort: 'kills',
  };

  const classicVic = buildShareCardModel({
    mode: 'classic',
    sectorId: 16,
    mapCode: 'C16',
    mapName: 'Trench Gauntlet',
    difficulty: 'insane',
    victory: true,
    stars: 3,
    wave: 32,
    totalWaves: 32,
    kills: 412,
    synergies: 28,
    totalDamage: 145600,
    mvpType: 'thermite_mortar',
    mvpDamage: 54200,
    mvpKills: 138,
    dateUtc: '2026-12-31',
    labels: baseLabels,
  });
  assert.equal(classicVic.modeBadge, 'CLASSIC C16 · INSANE');
  assert.equal(classicVic.outcome, 'victory');
  assert.equal(classicVic.stars, 3);
  assert.equal(classicVic.waveValue, '32/32');
  assert.equal(classicVic.synergiesValue, '28');
  assert.equal(classicVic.damageValue, '145.6K');
  assert.equal(classicVic.footerRight, '2026-12-31');

  const endlessModel = buildShareCardModel({
    mode: 'maze',
    sectorId: 0,
    mapCode: 'EX',
    mapName: 'Endless Breach',
    difficulty: 'normal',
    victory: false,
    isEndless: true,
    stars: 0,
    wave: 28,
    totalWaves: 28,
    kills: 510,
    synergies: 19,
    totalDamage: 1200000,
    mvpType: null,
    dateUtc: '2026-12-31',
    labels: baseLabels,
  });
  assert.equal(endlessModel.modeBadge, 'ENDLESS · WAVE 28');
  assert.equal(endlessModel.outcome, 'endless');
  assert.equal(endlessModel.heroMetric, 'WAVE 28');
  assert.equal(endlessModel.damageValue, '1.2M');
  assert.equal(endlessModel.mvpName, 'No MVP data');

  const weeklyModel = buildShareCardModel({
    mode: 'classic',
    sectorId: WEEKLY_SECTOR_ID,
    mapCode: 'C18',
    mapName: 'Chrono Bifurcation',
    difficulty: 'normal',
    victory: true,
    weeklyWeek: '2026-W53',
    weeklyStage: 2,
    weeklyMutatorLabel: 'TWIN BOSSES',
    stars: 2,
    wave: 14,
    totalWaves: 14,
    kills: 230,
    synergies: 14,
    totalDamage: 88000,
    mvpType: 'tesla_coil',
    mvpDamage: 32000,
    mvpKills: 70,
    dateUtc: '2026-12-31',
    labels: baseLabels,
  });
  assert.equal(weeklyModel.modeBadge, 'WEEKLY 2026-W53 · 3/3 · C18');
  assert.equal(weeklyModel.footerMid, 'TWIN BOSSES');

  const blob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });

  // Web Share API path
  let sharedFiles = 0;
  const sharedOutcome = await shareOrDownloadResultCard({
    blob,
    title: 'Sector Zero',
    text: 'Result',
    navigatorLike: {
      canShare: (d) => Boolean(d.files && d.files.length === 1),
      share: async (d) => {
        sharedFiles = d.files?.length ?? 0;
      },
    },
  });
  assert.equal(sharedOutcome, 'shared');
  assert.equal(sharedFiles, 1);

  // AbortError returns 'cancelled'
  const cancelledOutcome = await shareOrDownloadResultCard({
    blob,
    title: 'Sector Zero',
    text: 'Result',
    navigatorLike: {
      canShare: () => true,
      share: async () => {
        const e = new Error('cancelled');
        e.name = 'AbortError';
        throw e;
      },
    },
  });
  assert.equal(cancelledOutcome, 'cancelled');

  // Fallback download path when navigator.share unavailable (e.g. CrazyGames iframe)
  let clicked = false;
  let downloadedName = '';
  let revoked = false;
  const dlOutcome = await shareOrDownloadResultCard({
    blob,
    title: 'Sector Zero',
    text: 'Result',
    navigatorLike: {},
    documentLike: {
      createElement: () => ({
        href: '',
        download: '',
        click() {
          clicked = true;
          downloadedName = this.download;
        },
      }),
      body: { appendChild: () => undefined },
    },
    urlLike: {
      createObjectURL: () => 'blob:mock',
      revokeObjectURL: () => {
        revoked = true;
      },
    },
  });
  assert.equal(dlOutcome, 'downloaded');
  assert.equal(clicked, true);
  assert.equal(downloadedName, SHARE_CARD_FILENAME);
  assert.equal(typeof revoked, 'boolean');
});

test('Sprint 17: 6-locale parity for all weekly.* and share.* keys with zero TODO-L10N stubs', () => {
  const s17Keys = [
    'classic.16.sub',
    'weekly.title',
    'weekly.continue',
    'weekly.rewardBadge',
    'weekly.rewardClaimed',
    'weekly.rewardToast',
    'weekly.ctaProgress',
    'weekly.ctaDone',
    'weekly.nextStage',
    'weekly.completeBtn',
    'weekly.phase.ready',
    'weekly.splashOnlyNote',
    'weekly.lockedTag',
    'weekly.mod.splash_fortress.short',
    'weekly.mod.splash_fortress.desc',
    'weekly.mod.twin_bosses.short',
    'weekly.mod.twin_bosses.desc',
    'weekly.mod.blitz_waves.short',
    'weekly.mod.blitz_waves.desc',
    'share.saved',
    'share.shared',
    'share.savedToast',
    'share.sharedToast',
    'share.card.classic',
    'share.card.maze',
    'share.card.endless',
    'share.card.daily',
    'share.card.weekly',
    'share.card.victory',
    'share.card.defeat',
    'share.card.endlessEnd',
    'share.card.noMvp',
    'share.card.killsShort',
  ] as const;

  const enCount = getTranslationKeys('en').length;
  for (const lang of LANGS) {
    assert.equal(
      getTranslationKeys(lang).length,
      enCount,
      `Locale ${lang} key count mismatch vs EN (${enCount})`
    );
    for (const k of s17Keys) {
      const val = getRawTranslation(lang, k);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Locale ${lang} missing/empty ${k}`);
      assert.ok(!val.includes('TODO-L10N-'), `Locale ${lang} has stub on ${k}`);
    }
  }
  assert.ok(getRawTranslation('en', 'classic.16.sub')?.includes('2 portals'));
  assert.ok(getRawTranslation('uk', 'classic.16.sub')?.includes('2 портали'));
});

test('Command Lab 2.0: 12 perks x 5 levels in 3 branches, [1,2,4,7,11] curve, and 100% legacy 6-perk save compatibility', () => {
  assert.equal(LAB_MAX_LEVEL, 5);
  assert.deepEqual(LAB_LEVEL_COSTS, [1, 2, 4, 7, 11]);
  assert.equal(LAB_PERK_IDS.length, 12);
  assert.equal(LAB_BRANCH_IDS.length, 3);
  assert.equal(getPerkSpentStars(5), 25);

  // Each branch owns 4 unique perks covering all 12 perks
  const branchPerks = LAB_BRANCH_IDS.flatMap((b) => LAB_BRANCHES[b].perks);
  assert.equal(branchPerks.length, 12);
  assert.equal(new Set(branchPerks).size, 12);
  for (const id of LAB_PERK_IDS) {
    assert.equal(LAB_PERKS[id].values.length, 5);
    assert.ok(LAB_BRANCHES[LAB_PERKS[id].branch].perks.includes(id));
  }

  // Upgrading a single perk 0 -> 5 spends 1+2+4+7+11 = 25★ and rejects Lv.6
  let camp: CampaignData = {
    stars: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3 }, // 27★
    endlessBest: 1,
  };
  const expectedCosts = [1, 2, 4, 7, 11];
  let expectedSpent = 0;
  for (let lv = 0; lv < 5; lv++) {
    assert.equal(getPerkNextCost(lv), expectedCosts[lv]);
    const next = upgradeLabPerk(camp, 'bounty_protocol', 1000 + lv);
    assert.ok(next);
    expectedSpent += expectedCosts[lv];
    assert.equal(getSpentStars(next.lab), expectedSpent);
    assert.equal(getAvailableStars(next), 27 - expectedSpent);
    camp = next;
  }
  assert.equal(getPerkNextCost(5), null);
  assert.equal(upgradeLabPerk(camp, 'bounty_protocol', 2000), null);
  assert.deepEqual(getLabBranchLevels(camp.lab, 'economy'), { current: 5, max: 20 });

  // Total cost to max all 12 perks to Lv.5 = 300★
  const maxedLab: LabAllocations = {};
  for (const id of LAB_PERK_IDS) maxedLab[id] = 5;
  assert.equal(getSpentStars(maxedLab), 300);

  // Smooth Lv.4-5 extensions on legacy 6 perks
  const lv5Bonuses = computeLabBonuses(maxedLab);
  assert.equal(lv5Bonuses.startingGoldBonus, 80);
  assert.equal(lv5Bonuses.podVeteranChance, 0.55);
  assert.equal(lv5Bonuses.empCooldownReduction, 0.52);
  assert.equal(getEffectiveEmpCooldown(lv5Bonuses), 17);
  assert.equal(getEffectiveWallRemoveCost(lv5Bonuses), 0);
  assert.equal(lv5Bonuses.sellRefundBonus, 0.25);
  assert.equal(lv5Bonuses.maxLivesBonus, 12);
  assert.equal(lv5Bonuses.fusionGoldBonus, 42);

  // Legacy 6-perk save (levels 0..3, no new perk keys) loads intact without data loss
  const legacyStars: Record<number, number> = {};
  for (let id = 1; id <= 15; id++) legacyStars[id] = 3; // 45★ budget
  const legacyRaw = JSON.stringify({
    stars: legacyStars,
    endlessBest: 12,
    lab: {
      starting_gold: 3, // 7★
      pod_veteran: 2, // 3★
      emp_overclock: 3, // 7★
      salvage_ops: 1, // 1★
      outpost_armor: 3, // 7★
      fusion_yield: 2, // 3★ -> total 28★ <= 45★
    },
    labUpdatedAt: 1700000000000,
    updatedAt: 1700000000000,
  });
  const mem = createMemStorage();
  mem.setItem(CAMPAIGN_KEY, legacyRaw);
  const loaded = loadCampaignData(mem);
  assert.deepEqual(loaded.lab, {
    starting_gold: 3,
    pod_veteran: 2,
    emp_overclock: 3,
    salvage_ops: 1,
    outpost_armor: 3,
    fusion_yield: 2,
  });
  assert.equal(getSpentStars(loaded.lab), 28);
  assert.equal(getAvailableStars(loaded), 17);

  // Free respec returns all stars cleanly
  const respecced = respecLab(loaded, 1700000005000);
  assert.deepEqual(respecced.lab, {});
  assert.equal(getAvailableStars(respecced), 45);
});

test('Command Lab 2.0: all 6 new perks apply accurately at Lv.>0 and are exact no-ops at Lv.0', () => {
  const zero = computeLabBonuses({});

  // 1) bounty_protocol (+3%..+15% kill gold, exact no-op at Lv.0)
  assert.deepEqual(computeKillBountyGold(10, zero, 0), { gold: 10, nextCarry: 0 });
  const bountyLv1 = computeLabBonuses({ bounty_protocol: 1 });
  const bountyLv5 = computeLabBonuses({ bounty_protocol: 5 });
  assert.equal(bountyLv1.killBountyBonus, 0.03);
  assert.equal(bountyLv5.killBountyBonus, 0.15);
  let carry1 = 0;
  let total1 = 0;
  let carry5 = 0;
  let total5 = 0;
  for (let i = 0; i < 100; i++) {
    const r1 = computeKillBountyGold(3, bountyLv1, carry1);
    total1 += r1.gold;
    carry1 = r1.nextCarry;
    const r5 = computeKillBountyGold(3, bountyLv5, carry5);
    total5 += r5.gold;
    carry5 = r5.nextCarry;
  }
  assert.equal(total1, 309); // exact +3% over 300 base gold
  assert.equal(total5, 345); // exact +15% over 300 base gold

  // 2) synergy_amp (+5%..+30% bonus damage across all 6 elemental synergies, no-op at Lv.0)
  const synLv5 = computeLabBonuses({ synergy_amp: 5 });
  assert.equal(synLv5.synergyDamageBonus, 0.3);
  const frostedEnemy = { slowTimer: 2, freezeTimer: 0, burnTimer: 0, armor: 5, armorPct: 0, armorHp: 0 };
  const baseCond = evaluateTowerSynergy('tesla_coil', frostedEnemy, false, zero.synergyDamageBonus);
  const ampCond = evaluateTowerSynergy('tesla_coil', frostedEnemy, false, synLv5.synergyDamageBonus);
  assert.ok(baseCond && ampCond);
  assert.equal(baseCond.damageMul, 1.15);
  assert.equal(ampCond.damageMul, 1.195); // 1 + 0.15 * 1.30

  const baseBrittle = evaluateTowerSynergy('railgun', frostedEnemy, false, zero.synergyDamageBonus);
  const ampBrittle = evaluateTowerSynergy('railgun', frostedEnemy, false, synLv5.synergyDamageBonus);
  assert.ok(baseBrittle && ampBrittle);
  assert.equal(baseBrittle.damageMul, 1.2);
  assert.equal(ampBrittle.damageMul, 1.26); // 1 + 0.20 * 1.30

  const burningEnemy = { slowTimer: 0, freezeTimer: 0, burnTimer: 3, armor: 0, armorPct: 0, armorHp: 0 };
  const baseThermal = evaluateTowerSynergy('acid_mist', burningEnemy, false, zero.synergyDamageBonus);
  const ampThermal = evaluateTowerSynergy('acid_mist', burningEnemy, false, synLv5.synergyDamageBonus);
  assert.ok(baseThermal && ampThermal);
  assert.equal(baseThermal.aoeDamageMul, 0.35);
  assert.equal(ampThermal.aoeDamageMul, 0.455); // 0.35 * 1.30

  const baseOverheat = evaluateTowerSynergy('laser', burningEnemy, false, zero.synergyDamageBonus);
  const ampOverheat = evaluateTowerSynergy('laser', burningEnemy, false, synLv5.synergyDamageBonus);
  assert.ok(baseOverheat && ampOverheat);
  assert.equal(baseOverheat.damageMul, 1.15);
  assert.equal(ampOverheat.damageMul, 1.195);

  const acidEnemy = { slowTimer: 0, freezeTimer: 0, burnTimer: 0, acidTimer: 3, armor: 0, armorPct: 0, armorHp: 0 };
  const baseCorr = evaluateTowerSynergy('gatling', acidEnemy, false, zero.synergyDamageBonus);
  const ampCorr = evaluateTowerSynergy('gatling', acidEnemy, false, synLv5.synergyDamageBonus);
  assert.ok(baseCorr && ampCorr);
  assert.equal(baseCorr.damageMul, 1.15);
  assert.equal(ampCorr.damageMul, 1.195);

  const gravEnemy = { slowTimer: 0, freezeTimer: 0, burnTimer: 0, gravityTimer: 2, armor: 0, armorPct: 0, armorHp: 0 };
  const baseSing = evaluateTowerSynergy('mortar', gravEnemy, true, zero.synergyDamageBonus);
  const ampSing = evaluateTowerSynergy('mortar', gravEnemy, true, synLv5.synergyDamageBonus);
  assert.ok(baseSing && ampSing);
  assert.equal(baseSing.damageMul, 1.15);
  assert.equal(ampSing.damageMul, 1.195);

  // 3) terrain_mastery (+2%..+12% Classic high/low ground, +2%..+10% Maze power_node, no-op at Lv.0)
  const terLv5 = computeLabBonuses({ terrain_mastery: 5 });
  assert.equal(terLv5.terrainMasteryBonus, 0.12);
  assert.equal(terLv5.powerNodeBonus, 0.1);
  const c2 = getClassicMapConfig(2);
  const c2Grid = createGridForClassicMap(2);
  const hgPad = c2.buildPads.find((p) => p.type === 'high_ground')!;
  const lgPad = c2.buildPads.find((p) => p.type === 'low_ground')!;
  const baseHg = getClassicPadBonuses(c2, hgPad.c, hgPad.r, c2Grid, 'laser', zero.terrainMasteryBonus);
  const boostHg = getClassicPadBonuses(c2, hgPad.c, hgPad.r, c2Grid, 'laser', terLv5.terrainMasteryBonus);
  assert.equal(baseHg.rangeMul, 1.2);
  assert.equal(boostHg.rangeMul, 1.32);
  const baseLg = getClassicPadBonuses(c2, lgPad.c, lgPad.r, c2Grid, 'mortar', zero.terrainMasteryBonus);
  const boostLg = getClassicPadBonuses(c2, lgPad.c, lgPad.r, c2Grid, 'mortar', terLv5.terrainMasteryBonus);
  assert.equal(baseLg.splashMul, 1.2);
  assert.equal(boostLg.splashMul, 1.32);
  assert.equal(getEffectivePowerNodeRateMul(zero), 1.2);
  assert.equal(getEffectivePowerNodeRateMul(terLv5), 1.3);

  // 4) boss_breaker (+3%..+18% vs mini-bosses & final bosses only, no-op at Lv.0)
  const bossLv5 = computeLabBonuses({ boss_breaker: 5 });
  assert.equal(bossLv5.bossDamageBonus, 0.18);
  assert.equal(getBossDamageMultiplier('boss_titan', zero), 1);
  assert.equal(getBossDamageMultiplier('phase_stalker', zero), 1);
  assert.equal(getBossDamageMultiplier('normal', bossLv5), 1);
  assert.equal(getBossDamageMultiplier('tank', bossLv5), 1);
  assert.equal(getBossDamageMultiplier('phase_stalker', bossLv5), 1.18);
  assert.equal(getBossDamageMultiplier('bile_carrier', bossLv5), 1.18);
  assert.equal(getBossDamageMultiplier('aegis_walker', bossLv5), 1.18);
  assert.equal(getBossDamageMultiplier('boss_titan', bossLv5), 1.18);
  assert.equal(getBossDamageMultiplier('boss_chrono_weaver', bossLv5), 1.18);

  // 5) barricade_engineering (+8%..+45% HP & -5%..-25% cooldown, no-op at Lv.0)
  const barLv5 = computeLabBonuses({ barricade_engineering: 5 });
  assert.equal(barLv5.barricadeHpBonus, 0.45);
  assert.equal(barLv5.barricadeCooldownReduction, 0.25);
  assert.equal(getBarricadeMaxHp('steel', 1 + zero.barricadeHpBonus), BARRICADE_DEFS.steel.maxHp);
  assert.equal(getBarricadePlaceCooldown(1 - zero.barricadeCooldownReduction), BARRICADE_PLACE_COOLDOWN_SEC);
  assert.equal(getBarricadeMaxHp('steel', 1 + barLv5.barricadeHpBonus), Math.round(220 * 1.45));
  assert.equal(getBarricadeMaxHp('energy', 1 + barLv5.barricadeHpBonus), Math.round(900 * 1.45));
  assert.equal(getBarricadePlaceCooldown(1 - barLv5.barricadeCooldownReduction), 9);

  const c1 = getClassicMapConfig(1);
  const roadTile = c1.paths[0][2];
  const bars: ClassicBarricade[] = [];
  const placed = placeBarricade(c1, bars, roadTile.c, roadTile.r, 'steel', 500, 0, {
    hpMul: 1 + barLv5.barricadeHpBonus,
    cooldownMul: 1 - barLv5.barricadeCooldownReduction,
  });
  assert.ok(placed);
  assert.equal(placed.barricade.maxHp, 319);
  assert.equal(placed.barricade.hp, 319);
  assert.equal(placed.nextCooldown, 9);
  const upgraded = upgradeBarricade(placed.barricade, 500, 1, 1 + barLv5.barricadeHpBonus);
  assert.ok(upgraded);
  assert.equal(placed.barricade.maxHp, Math.round(520 * 1.45));

  // 6) early_wave_bonus (+10%..+60% early wave call bonus gold, no-op at Lv.0)
  const earlyLv5 = computeLabBonuses({ early_wave_bonus: 5 });
  assert.equal(earlyLv5.earlyWaveGoldBonus, 0.6);
  assert.equal(getEffectiveEarlyWaveBonus(4, zero), computeEarlyWaveBonus(4));
  assert.equal(getEffectiveEarlyWaveBonus(4, earlyLv5), Math.round(computeEarlyWaveBonus(4) * 1.6));
  assert.equal(getEffectiveEarlyWaveBonus(10, earlyLv5), Math.round(24 * 1.6));
});

test('Command Lab 2.0: maxed 35 maps x 3 difficulties + 32 contracts + 12 perks Lv.5 + Weekly fits CLOUD_VALUE_LIMIT (4096 B)', () => {
  const fullMaze: Record<number, number> = {};
  const fullDiffClears: Record<number, 'insane'> = {};
  for (let id = 1; id <= 15; id++) {
    fullMaze[id] = 3;
    fullDiffClears[id] = 'insane';
  }
  const fullClassic: Record<number, number> = {};
  const fullClassicClears: Record<number, 'insane'> = {};
  for (let id = 1; id <= 20; id++) {
    fullClassic[id] = 3;
    fullClassicClears[id] = 'insane';
  }
  const fullLab: LabAllocations = {};
  for (const id of LAB_PERK_IDS) fullLab[id] = 5;

  const maxedProfile: CampaignData = {
    stars: fullMaze,
    classicStars: fullClassic,
    starsByDifficulty: {
      normal: { ...fullMaze },
      hard: { ...fullMaze },
      insane: { ...fullMaze },
    },
    classicStarsByDifficulty: {
      normal: { ...fullClassic },
      hard: { ...fullClassic },
      insane: { ...fullClassic },
    },
    difficultyClears: fullDiffClears,
    classicHardClears: fullClassicClears,
    endlessBest: 85,
    lab: fullLab,
    labUpdatedAt: 1798720000000,
    updatedAt: 1798720000000,
    contracts: [...CONTRACT_IDS],
    dailyBest: { date: '2026-12-31', wave: 16, stars: 3, pathLen: 48 },
    weeklyProgress: { weekKey: '2026-W53', clearedStages: 3, rewardClaimed: true },
    weeklyBonusStars: 12,
    adBonusStars: 6,
  };

  const json = JSON.stringify(maxedProfile);
  const byteLen = Buffer.byteLength(json, 'utf8');
  assert.ok(
    byteLen <= CLOUD_VALUE_LIMIT,
    `Maxed Lab 2.0 profile exceeded CLOUD_VALUE_LIMIT (${CLOUD_VALUE_LIMIT} B): ${byteLen} B`
  );

  // Round-trip through storage parser preserves all 12 perks at Lv.5
  const mem = createMemStorage();
  mem.setItem(CAMPAIGN_KEY, json);
  const parsed = loadCampaignData(mem);
  assert.equal(getSpentStars(parsed.lab), 300);
  for (const id of LAB_PERK_IDS) {
    assert.equal(parsed.lab?.[id], 5, `Perk ${id} did not round-trip at Lv.5`);
  }
});

test('Command Lab 2.0: 100% 6-locale parity for 3 branches, 12 perks, Lv./5, and Codex mechanics', () => {
  const lab2Keys = [
    'lab.lv',
    'codex.mech.lab.body',
    'lab.branch.economy.name',
    'lab.branch.economy.sub',
    'lab.branch.firepower.name',
    'lab.branch.firepower.sub',
    'lab.branch.defense.name',
    'lab.branch.defense.sub',
    'lab.perk.bounty_protocol.name',
    'lab.perk.bounty_protocol.desc',
    'lab.perk.synergy_amp.name',
    'lab.perk.synergy_amp.desc',
    'lab.perk.terrain_mastery.name',
    'lab.perk.terrain_mastery.desc',
    'lab.perk.boss_breaker.name',
    'lab.perk.boss_breaker.desc',
    'lab.perk.barricade_engineering.name',
    'lab.perk.barricade_engineering.desc',
    'lab.perk.early_wave_bonus.name',
    'lab.perk.early_wave_bonus.desc',
  ] as const;

  const enCount = getTranslationKeys('en').length;
  for (const lang of LANGS) {
    assert.equal(
      getTranslationKeys(lang).length,
      enCount,
      `Locale ${lang} key count mismatch vs EN (${enCount})`
    );
    for (const k of lab2Keys) {
      const val = getRawTranslation(lang, k);
      assert.ok(typeof val === 'string' && val.trim().length > 0, `Locale ${lang} missing/empty ${k}`);
      assert.ok(!val.includes('TODO-L10N-'), `Locale ${lang} has stub on ${k}`);
    }
    assert.ok(
      getRawTranslation(lang, 'lab.lv')?.includes('/5'),
      `Locale ${lang} lab.lv should reference /5`
    );
  }
  const mech = getCodexMechanicsData();
  assert.equal(mech.labPerkCount, 12);
  assert.equal(mech.labMaxLevel, 5);
  assert.deepEqual(mech.labLevelCosts, [1, 2, 4, 7, 11]);
});
