import {
  CLASSIC_MAPS,
  getClassicMapConfig,
  getClassicMapOrderIndex,
  getClassicPowerNodes,
  getClassicWaveActivePathIndices,
  isClassicPowerNode,
} from './classic.ts';
import { getDailyClassicSpec, getDailyPowerNodes } from './daily.ts';
import { getWeeklyStageSpec } from './weekly.ts';
import { isDirectiveMilestoneWave, shouldOfferDirective } from './directives.ts';
import {
  ARMORED_HUSK_ARMOR_PCT,
  ARMORED_HUSK_FLAT_BLOCK,
  ARMORED_HUSK_SHELL_RATIO,
  ARMORED_HUSK_STRIPPED_SPEED_MUL,
  BANDED_ELITE_SCHEDULE,
  BOSS_DEFS,
  DROP_CARRIER_MAX_TROOPS,
  DROP_CARRIER_MIN_TROOPS,
  DROP_CARRIER_THREE_WAVE,
  DUAL_BOSS_SPAWN_INTERVAL_SEC,
  SHIELD_REGEN_DELAY_SEC,
  SHIELD_REGEN_RATE,
  SHIELD_WEAVER_SHIELD_RATIO,
  SPLITTER_CHILD_COUNT,
  getBossWaveKinds,
  getDualBossHpMultiplier,
  getMiniBossGoldReward,
  getMiniBossKindForWave,
  getUnlockedElitesForContext,
  isBossKind,
  isMiniBossKind,
} from './enemies.ts';
import { SECTORS, getSectorConfig } from './levels.ts';
import {
  AUTO_WAVE_BOSS_DELAY_SEC,
  AUTO_WAVE_DELAY_SEC,
  CELL_EMPTY,
  CELL_TEMP,
  CELL_TOWER,
  CELL_WALL,
  DAILY_SECTOR_ID,
  MAX_LIVES,
  WEEKLY_SECTOR_ID,
  type AvailableFusion,
  type BaseElement,
  type BossKind,
  type CampaignData,
  type CellValue,
  type ClassicMapConfig,
  type DifficultyId,
  type DirectiveId,
  type Enemy,
  type EnemyKind,
  type EnemySpec,
  type FusionId,
  type FusionPair,
  type FusionResult,
  type GameMode,
  type GamePhase,
  type GameScreen,
  type GameSpeed,
  type GameState,
  type GridPoint,
  type SectorConfig,
  type TargetMode,
  type Tower,
  type TowerDef,
  type TowerId,
  type TowerStats,
} from './types.ts';

export const TOWER_DEFS: Record<TowerId, TowerDef> = {
  plasma: {
    id: 'plasma',
    name: 'Plasma Bolter',
    shortName: 'Plasma',
    tier: 1,
    targets: 'both',
    color: '#f97316',
    shape: 'plasma',
    damage: 36,
    range: 2.6,
    fireRate: 1.15,
    projSpeed: 11.0,
    splash: 0,
    slow: 0,
    slowDur: 0,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Twin-barrel high DMG',
    upgradeCosts: [25, 45],
  },
  cryo: {
    id: 'cryo',
    name: 'Cryo Emitter',
    shortName: 'Cryo',
    tier: 1,
    targets: 'both',
    color: '#0ea5e9',
    shape: 'cryo',
    damage: 20,
    range: 3.2,
    fireRate: 1.1,
    projSpeed: 10.5,
    splash: 0,
    slow: 0.3,
    slowDur: 2.0,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Long range · 30% Cryo Slow',
    upgradeCosts: [25, 45],
  },
  mortar: {
    id: 'mortar',
    name: 'Siege Mortar',
    shortName: 'Mortar',
    tier: 1,
    targets: 'ground',
    color: '#22c55e',
    shape: 'mortar',
    damage: 25,
    range: 2.6,
    fireRate: 0.85,
    projSpeed: 8.5,
    splash: 1.3,
    slow: 0,
    slowDur: 0,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Explosive Splash AoE',
    upgradeCosts: [25, 45],
  },
  gatling: {
    id: 'gatling',
    name: 'Rotary Gatling',
    shortName: 'Gatling',
    tier: 1,
    targets: 'both',
    color: '#eab308',
    shape: 'gatling',
    damage: 13,
    range: 3.3,
    fireRate: 2.85,
    projSpeed: 14.5,
    splash: 0,
    slow: 0,
    slowDur: 0,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Rapid rotary AA · Anti-Swarm',
    upgradeCosts: [25, 45],
  },
  acid_mist: {
    id: 'acid_mist',
    name: 'Acid Mist',
    shortName: 'Acid Mist',
    tier: 2,
    targets: 'both',
    recipe: ['plasma', 'cryo'],
    color: '#84cc16',
    shape: 'acid_mist',
    damage: 39,
    range: 3.5,
    fireRate: 1.15,
    projSpeed: 11.2,
    splash: 1.35,
    slow: 0.24,
    slowDur: 1.8,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Long-range chemical fog + Slow',
    upgradeCosts: [45, 75],
  },
  napalm_siege: {
    id: 'napalm_siege',
    name: 'Napalm Siege',
    shortName: 'Napalm',
    tier: 2,
    targets: 'ground',
    recipe: ['plasma', 'mortar'],
    color: '#fb923c',
    shape: 'napalm_siege',
    damage: 54,
    range: 3.0,
    fireRate: 0.8,
    projSpeed: 8.8,
    splash: 1.55,
    slow: 0,
    slowDur: 0,
    burn: 16,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Burning craters · AoE + Burn DoT',
    upgradeCosts: [45, 75],
  },
  tesla_coil: {
    id: 'tesla_coil',
    name: 'Tesla Coil',
    shortName: 'Tesla',
    tier: 2,
    targets: 'both',
    recipe: ['plasma', 'gatling'],
    color: '#a855f7',
    shape: 'tesla_coil',
    damage: 45,
    range: 3.3,
    fireRate: 1.4,
    projSpeed: 0,
    splash: 0,
    slow: 0,
    slowDur: 0,
    burn: 0,
    chains: 3,
    freezeChance: 0,
    multiTarget: 1,
    role: 'High-voltage arc (3 Xenos)',
    upgradeCosts: [45, 75],
  },
  railgun: {
    id: 'railgun',
    name: 'Railgun',
    shortName: 'Railgun',
    tier: 2,
    targets: 'both',
    recipe: ['cryo', 'gatling'],
    color: '#38bdf8',
    shape: 'railgun',
    damage: 32,
    range: 3.6,
    fireRate: 1.9,
    projSpeed: 16.5,
    splash: 0,
    slow: 0.45,
    slowDur: 2.0,
    burn: 0,
    chains: 0,
    freezeChance: 0.24,
    multiTarget: 1,
    role: 'Hyper-velocity slug · Slow + Stun',
    upgradeCosts: [45, 75],
  },
  gravity_well: {
    id: 'gravity_well',
    name: 'Gravity Well',
    shortName: 'Gravity',
    tier: 2,
    targets: 'ground',
    recipe: ['cryo', 'mortar'],
    color: '#14b8a6',
    shape: 'gravity_well',
    damage: 48,
    range: 2.9,
    fireRate: 0.85,
    projSpeed: 0,
    splash: 1.8,
    slow: 0.42,
    slowDur: 2.3,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Seismic pulse · Wide AoE Slow',
    upgradeCosts: [45, 75],
  },
  flak_storm: {
    id: 'flak_storm',
    name: 'Flak Storm',
    shortName: 'Flak',
    tier: 2,
    targets: 'air',
    recipe: ['mortar', 'gatling'],
    color: '#f59e0b',
    shape: 'flak_storm',
    damage: 34,
    range: 3.25,
    fireRate: 2.15,
    projSpeed: 0,
    splash: 0,
    slow: 0,
    slowDur: 0,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 4,
    role: 'Anti-air shrapnel (up to 4 flyers)',
    upgradeCosts: [45, 75],
  },
  laser: {
    id: 'laser',
    name: 'Laser Lance',
    shortName: 'Laser',
    tier: 1,
    targets: 'both',
    color: '#ec4899',
    shape: 'laser',
    damage: 42,
    range: 3.1,
    fireRate: 0.95,
    projSpeed: 0,
    splash: 0,
    slow: 0,
    slowDur: 0,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Instant thermal beam · High DMG',
    upgradeCosts: [25, 45],
  },
  sam: {
    id: 'sam',
    name: 'SAM Battery',
    shortName: 'SAM',
    tier: 1,
    targets: 'air',
    color: '#06b6d4',
    shape: 'sam',
    damage: 38,
    range: 3.6,
    fireRate: 1.35,
    projSpeed: 15.0,
    splash: 0.85,
    slow: 0,
    slowDur: 0,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Air only · Homing AA missile',
    upgradeCosts: [25, 45],
  },
  ion_beam: {
    id: 'ion_beam',
    name: 'Ion Cannon',
    shortName: 'Ion',
    tier: 2,
    targets: 'both',
    recipe: ['laser', 'plasma'],
    color: '#f43f5e',
    shape: 'ion_beam',
    damage: 98,
    range: 3.7,
    fireRate: 0.85,
    projSpeed: 0,
    splash: 0,
    slow: 0,
    slowDur: 0,
    burn: 12,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Heavy ion beam · Anti-Boss + Burn',
    upgradeCosts: [45, 75],
  },
  frost_shard: {
    id: 'frost_shard',
    name: 'Cryo-Prism',
    shortName: 'Prism',
    tier: 2,
    targets: 'both',
    recipe: ['laser', 'cryo'],
    color: '#67e8f9',
    shape: 'frost_shard',
    damage: 58,
    range: 3.55,
    fireRate: 1.2,
    projSpeed: 0,
    splash: 0,
    slow: 0.48,
    slowDur: 2.2,
    burn: 0,
    chains: 0,
    freezeChance: 0.28,
    multiTarget: 1,
    role: 'Chilling beam · Slow + Stun',
    upgradeCosts: [45, 75],
  },
  orbital_strike: {
    id: 'orbital_strike',
    name: 'Orbital Beacon',
    shortName: 'Orbital',
    tier: 2,
    targets: 'ground',
    recipe: ['laser', 'mortar'],
    color: '#facc15',
    shape: 'orbital_strike',
    damage: 86,
    range: 3.4,
    fireRate: 0.62,
    projSpeed: 0,
    splash: 1.85,
    slow: 0,
    slowDur: 0,
    burn: 22,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Ground only · Orbital blast + Burn',
    upgradeCosts: [45, 75],
  },
  sky_shield: {
    id: 'sky_shield',
    name: 'Aegis Sky-Shield',
    shortName: 'Aegis',
    tier: 2,
    targets: 'air',
    recipe: ['sam', 'gatling'],
    color: '#2dd4bf',
    shape: 'sky_shield',
    damage: 44,
    range: 3.9,
    fireRate: 2.3,
    projSpeed: 0,
    splash: 0,
    slow: 0.2,
    slowDur: 1.4,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 5,
    role: 'Air only · 5-target AA barrage',
    upgradeCosts: [45, 75],
  },
  seismic_thumper: {
    id: 'seismic_thumper',
    name: 'Seismic Thumper',
    shortName: 'Seismic',
    tier: 1,
    classicOnly: true,
    targets: 'ground',
    color: '#f59e0b',
    shape: 'seismic_thumper',
    damage: 28,
    range: 2.15,
    fireRate: 0.78,
    projSpeed: 0,
    splash: 2.15,
    slow: 0,
    slowDur: 0,
    burn: 0,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: '360° ground shockwave · Anti-Burrower',
    upgradeCosts: [25, 45],
  },
  thermite_mortar: {
    id: 'thermite_mortar',
    name: 'Thermite Mortar',
    shortName: 'Thermite',
    tier: 2,
    classicOnly: true,
    targets: 'ground',
    recipe: ['mortar', 'seismic_thumper'],
    color: '#ff6b1a',
    shape: 'thermite_mortar',
    damage: 62,
    range: 3.15,
    fireRate: 0.72,
    projSpeed: 8.6,
    splash: 1.75,
    slow: 0,
    slowDur: 0,
    burn: 24,
    chains: 0,
    freezeChance: 0,
    multiTarget: 1,
    role: 'Ground only · Heavy thermite AoE + Burn',
    upgradeCosts: [45, 75],
  },
};

export const FUSION_RECIPES: FusionId[] = [
  'acid_mist',
  'napalm_siege',
  'thermite_mortar',
  'tesla_coil',
  'railgun',
  'gravity_well',
  'flak_storm',
  'ion_beam',
  'frost_shard',
  'orbital_strike',
  'sky_shield',
];

export function canTargetEnemy(mode: TargetMode, flying: boolean): boolean {
  if (mode === 'both') return true;
  return mode === 'air' ? flying : !flying;
}

export function getTowerStats(type: TowerId, level: number): TowerStats {
  const def = TOWER_DEFS[type];
  const lv = Math.max(1, Math.min(3, level || 1));
  const dmgMult = lv === 1 ? 1 : lv === 2 ? 1.48 : 2.15;
  const rangeBonus = (lv - 1) * 0.2;
  const rateMult = lv === 1 ? 1 : lv === 2 ? 1.1 : 1.22;
  return {
    ...def,
    level: lv,
    damage: Math.round(def.damage * dmgMult),
    range: +(def.range + rangeBonus).toFixed(2),
    splash: type === 'seismic_thumper' ? +(def.splash + rangeBonus).toFixed(2) : def.splash,
    fireRate: +(def.fireRate * rateMult).toFixed(2),
    nextUpgradeCost: lv < 3 ? def.upgradeCosts[lv - 1] : null,
  };
}

export const SEISMIC_BURROWER_DAMAGE_MUL = 1.65;
export const SEISMIC_BURROWER_ARMOR_IGNORE_PCT = 1.0;

export function getSeismicHitMods(
  towerType: TowerId | undefined,
  enemyKind: EnemyKind
): { damageMul: number; armorIgnorePct: number } {
  if (towerType === 'seismic_thumper' && enemyKind === 'burrower') {
    return {
      damageMul: SEISMIC_BURROWER_DAMAGE_MUL,
      armorIgnorePct: SEISMIC_BURROWER_ARMOR_IGNORE_PCT,
    };
  }
  return { damageMul: 1, armorIgnorePct: 0 };
}

export function findFusionPair(
  towers: Tower[],
  recipeId: FusionId,
  preferredHostKey?: string | null
): FusionPair | null {
  const def = TOWER_DEFS[recipeId];
  if (!def || !def.recipe) return null;
  const [elA, elB] = def.recipe;
  const listA: Tower[] = [];
  const listB: Tower[] = [];
  for (let i = 0; i < towers.length; i++) {
    const t = towers[i];
    if (t.isTemp) continue;
    if (t.type === elA) listA.push(t);
    else if (t.type === elB) listB.push(t);
  }
  if (listA.length === 0 || listB.length === 0) return null;

  if (preferredHostKey) {
    const prefA = listA.find((t) => `${t.c},${t.r}` === preferredHostKey);
    if (prefA) return { host: prefA, partner: listB[0] };
    const prefB = listB.find((t) => `${t.c},${t.r}` === preferredHostKey);
    if (prefB) return { host: prefB, partner: listA[0] };
  }
  return { host: listA[0], partner: listB[0] };
}

export function getAvailableFusions(
  towers: Tower[],
  preferredHostKey?: string | null
): AvailableFusion[] {
  const available: AvailableFusion[] = [];
  for (let i = 0; i < FUSION_RECIPES.length; i++) {
    const id = FUSION_RECIPES[i];
    const pair = findFusionPair(towers, id, preferredHostKey);
    if (pair) available.push({ id, pair });
  }
  return available;
}

export function getTowerUpgradeRefund(tower: Tower): number {
  const def = TOWER_DEFS[tower.type];
  if (!def || tower.level <= 1) return 0;
  let refund = 0;
  for (let i = 0; i < Math.min(tower.level - 1, def.upgradeCosts.length); i++) {
    refund += def.upgradeCosts[i];
  }
  return refund;
}

export const TOWER_BASE_COST_T1 = 30;
export const TOWER_BASE_COST_T2 = 60;

export const CLASSIC_TOWER_COSTS: Record<BaseElement, number> = {
  gatling: 30,
  cryo: 35,
  plasma: 40,
  sam: 40,
  mortar: 45,
  laser: 50,
  seismic_thumper: 45,
};
export const CLASSIC_EVOLUTION_BASE_COST = 65;
export const CLASSIC_T2_SELL_BASE = 85;

export function getMissionSectorConfig(
  sectorId: number,
  mode: GameMode = 'maze',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): SectorConfig {
  if (mode === 'classic') {
    if (Boolean(weeklyWeek) || sectorId === WEEKLY_SECTOR_ID) {
      return getWeeklyStageSpec(weeklyWeek, weeklyStage ?? 0).config;
    }
    if (Boolean(dailyDate) || sectorId === DAILY_SECTOR_ID) {
      return getDailyClassicSpec(dailyDate).config;
    }
    return getClassicMapConfig(sectorId);
  }
  return getSectorConfig(sectorId, dailyDate);
}

export function getNextUnclearedLevel(
  mode: GameMode,
  campaign: CampaignData
): { id: number; code: string } {
  if (mode === 'classic') {
    const next =
      CLASSIC_MAPS.find((m) => (campaign.classicStars?.[m.id] || 0) <= 0) ??
      CLASSIC_MAPS[CLASSIC_MAPS.length - 1];
    return { id: next.id, code: next.code };
  }
  const next =
    SECTORS.find((s) => (campaign.stars[s.id] || 0) <= 0) ?? SECTORS[SECTORS.length - 1];
  return { id: next.id, code: next.code };
}

export function getClassicTowerCost(type: BaseElement): number {
  return CLASSIC_TOWER_COSTS[type] ?? TOWER_BASE_COST_T1;
}

export function getClassicEvolutions(baseType: BaseElement): FusionId[] {
  return FUSION_RECIPES.filter((id) => {
    const recipe = TOWER_DEFS[id].recipe;
    return Boolean(recipe && (recipe[0] === baseType || recipe[1] === baseType));
  });
}

export function getClassicEvolutionCost(fusionRebateGold = 0): number {
  return Math.max(40, CLASSIC_EVOLUTION_BASE_COST - Math.max(0, Math.round(fusionRebateGold)));
}

export function getTowerSellValue(
  tower: Tower,
  sellRefundBonus = 0,
  mode: GameMode = 'maze',
  fullRefund = false
): number {
  const def = TOWER_DEFS[tower.type];
  if (!def) return 0;
  let baseCost: number;
  if (mode === 'classic') {
    baseCost =
      def.tier >= 2
        ? CLASSIC_T2_SELL_BASE
        : CLASSIC_TOWER_COSTS[tower.type as BaseElement] ?? TOWER_BASE_COST_T1;
  } else {
    baseCost = def.tier >= 2 ? TOWER_BASE_COST_T2 : TOWER_BASE_COST_T1;
  }
  if (fullRefund) {
    if (typeof tower.investedGold === 'number' && Number.isFinite(tower.investedGold)) {
      return Math.max(0, Math.round(tower.investedGold));
    }
    return baseCost + getTowerUpgradeRefund(tower);
  }
  return Math.floor((baseCost + getTowerUpgradeRefund(tower)) * (0.5 + sellRefundBonus));
}

export function buyClassicTower(
  grid: CellValue[][],
  towers: Tower[],
  c: number,
  r: number,
  type: BaseElement,
  gold: number
): { tower: Tower; nextGold: number; cost: number } | null {
  const cost = getClassicTowerCost(type);
  if (gold < cost) return null;
  if (!grid[r] || grid[r][c] !== CELL_EMPTY) return null;
  if (towers.some((tw) => tw.c === c && tw.r === r)) return null;
  const tower: Tower = {
    c,
    r,
    type,
    level: 1,
    isTemp: false,
    cooldown: 0,
    totalDamage: 0,
    kills: 0,
    priority: 'first',
    angle: -Math.PI / 2,
    targetAngle: -Math.PI / 2,
    recoil: 0,
    muzzleFlash: 0,
    investedGold: cost,
  };
  grid[r][c] = CELL_TOWER;
  towers.push(tower);
  return { tower, nextGold: gold - cost, cost };
}

export function evolveClassicTower(
  tower: Tower,
  targetId: FusionId,
  gold: number,
  fusionRebateGold = 0,
  labFusionBonusGold = 0
): { cost: number; upgradeRefund: number; labBonus: number; nextGold: number } | null {
  if (tower.isTemp) return null;
  const curDef = TOWER_DEFS[tower.type];
  if (!curDef || curDef.tier !== 1) return null;
  const allowed = getClassicEvolutions(tower.type as BaseElement);
  if (!allowed.includes(targetId)) return null;
  const cost = getClassicEvolutionCost(fusionRebateGold);
  if (gold < cost) return null;
  const upgradeRefund = getTowerUpgradeRefund(tower);
  const labBonus = Math.max(0, Math.round(labFusionBonusGold));
  const prevInvested =
    typeof tower.investedGold === 'number' && Number.isFinite(tower.investedGold)
      ? tower.investedGold
      : (CLASSIC_TOWER_COSTS[tower.type as BaseElement] ?? TOWER_BASE_COST_T1) + upgradeRefund;
  tower.type = targetId;
  tower.level = 1;
  tower.cooldown = 0;
  tower.investedGold = Math.max(0, prevInvested + cost - upgradeRefund - labBonus);
  return {
    cost,
    upgradeRefund,
    labBonus,
    nextGold: gold - cost + upgradeRefund + labBonus,
  };
}

export const EARLY_WAVE_BONUS_BASE = 4;
export const EARLY_WAVE_BONUS_PER_ENEMY = 2;
export const EARLY_WAVE_BONUS_MIN = 6;
export const EARLY_WAVE_BONUS_MAX = 24;
export const WASP_UNLOCK_WAVE = 6;
export const DRAKE_UNLOCK_WAVE = 12;
export const ENDLESS_BOSS_INTERVAL = 5;

export function computeEarlyWaveBonus(aliveEnemies: number): number {
  return Math.max(
    EARLY_WAVE_BONUS_MIN,
    Math.min(
      EARLY_WAVE_BONUS_MAX,
      EARLY_WAVE_BONUS_BASE + Math.max(0, Math.floor(aliveEnemies)) * EARLY_WAVE_BONUS_PER_ENEMY
    )
  );
}

export function canCallWaveEarly(input: {
  phase: GamePhase;
  spawnQueueLength: number;
  aliveEnemies: number;
  wave: number;
  sectorId: number;
  totalWaves: number;
  pendingDirectivesCount: number;
  takenDirectives?: readonly DirectiveId[];
}): boolean {
  if (input.phase !== 'WAVE_COMBAT') return false;
  if (input.spawnQueueLength !== 0 || input.aliveEnemies <= 0) return false;
  if (input.pendingDirectivesCount !== 0) return false;
  if (input.sectorId !== 0 && input.wave >= input.totalWaves) return false;
  const offersDirective =
    input.takenDirectives !== undefined
      ? shouldOfferDirective(input.wave, input.sectorId, input.totalWaves, input.takenDirectives)
      : isDirectiveMilestoneWave(input.wave, input.sectorId, input.totalWaves);
  return !offersDirective;
}

export const EMP_COOLDOWN_SEC = 35;
export const EMP_FREEZE_SEC = 2.2;
export const EMP_BASE_DMG = 28;
export const EMP_WAVE_DMG_STEP = 2;

export const TARGET_PRIORITIES: readonly ('first' | 'strong' | 'close' | 'last')[] = [
  'first',
  'strong',
  'close',
  'last',
];

export function nextTargetPriority(
  cur: 'first' | 'strong' | 'close' | 'last' | undefined
): 'first' | 'strong' | 'close' | 'last' {
  const idx = TARGET_PRIORITIES.indexOf(cur ?? 'first');
  return TARGET_PRIORITIES[(idx + 1) % TARGET_PRIORITIES.length];
}

export interface AdjacencyBuffs {
  cryoNeighbors: number;
  hasteNeighbors: number;
  dmgMul: number;
  rateMul: number;
}

export type WaveMutatorId = 'none' | 'armored_convoy' | 'ion_storm' | 'overclock_rush';

export interface WaveMutator {
  id: WaveMutatorId;
  hpMul: number;
  speedMul: number;
  rewardMul: number;
  towerRateMul: number;
}

export const WAVE_MUTATORS: Record<WaveMutatorId, WaveMutator> = {
  none: { id: 'none', hpMul: 1, speedMul: 1, rewardMul: 1, towerRateMul: 1 },
  armored_convoy: { id: 'armored_convoy', hpMul: 1.2, speedMul: 1, rewardMul: 1.25, towerRateMul: 1 },
  ion_storm: { id: 'ion_storm', hpMul: 1, speedMul: 1, rewardMul: 1, towerRateMul: 1.15 },
  overclock_rush: { id: 'overclock_rush', hpMul: 1, speedMul: 1.15, rewardMul: 1.35, towerRateMul: 1 },
};

const MUTATOR_CYCLE: readonly WaveMutatorId[] = [
  'armored_convoy',
  'ion_storm',
  'overclock_rush',
];

export function getWaveMutator(wave: number): WaveMutator {
  if (wave > 0 && wave % 3 === 0) {
    const id = MUTATOR_CYCLE[(Math.floor(wave / 3) - 1) % MUTATOR_CYCLE.length];
    return WAVE_MUTATORS[id];
  }
  return WAVE_MUTATORS.none;
}

export const POWER_NODE_RATE_MUL = 1.2;

const SECTOR_POWER_NODES: Record<number, readonly { c: number; r: number }[]> = {
  0: [{ c: 2, r: 4 }, { c: 5, r: 7 }],
  1: [{ c: 2, r: 5 }, { c: 5, r: 5 }],
  2: [{ c: 3, r: 3 }, { c: 4, r: 7 }],
  3: [{ c: 1, r: 5 }, { c: 8, r: 5 }],
  4: [{ c: 2, r: 3 }, { c: 5, r: 7 }],
  5: [{ c: 3, r: 4 }, { c: 4, r: 6 }],
  6: [{ c: 5, r: 4 }, { c: 5, r: 8 }],
  7: [{ c: 3, r: 7 }, { c: 6, r: 7 }],
  8: [{ c: 2, r: 6 }, { c: 7, r: 8 }],
  9: [{ c: 3, r: 5 }, { c: 6, r: 9 }],
  10: [{ c: 4, r: 5 }, { c: 5, r: 9 }],
  11: [{ c: 0, r: 7 }, { c: 5, r: 3 }, { c: 9, r: 11 }],
  12: [{ c: 5, r: 4 }, { c: 2, r: 8 }, { c: 8, r: 6 }],
  13: [{ c: 4, r: 7 }, { c: 0, r: 7 }, { c: 9, r: 7 }],
  14: [{ c: 3, r: 4 }, { c: 6, r: 11 }, { c: 1, r: 8 }],
  15: [{ c: 4, r: 7 }, { c: 5, r: 7 }, { c: 2, r: 12 }],
};

export function getPowerNodes(
  sectorId: number,
  dailyDate?: string,
  mode: GameMode = 'maze'
): readonly { c: number; r: number }[] {
  if (mode === 'classic') return getClassicPowerNodes(sectorId);
  if (sectorId === DAILY_SECTOR_ID) return getDailyPowerNodes(dailyDate);
  return SECTOR_POWER_NODES[sectorId] ?? SECTOR_POWER_NODES[0];
}

export function isPowerNode(
  sectorId: number,
  c: number,
  r: number,
  dailyDate?: string,
  mode: GameMode = 'maze'
): boolean {
  if (mode === 'classic') return isClassicPowerNode(sectorId, c, r);
  const nodes = getPowerNodes(sectorId, dailyDate, mode);
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].c === c && nodes[i].r === r) return true;
  }
  return false;
}

export function getAdjacencyBuffs(tower: Tower, allTowers: Tower[]): AdjacencyBuffs {
  let cryoNeighbors = 0;
  let hasteNeighbors = 0;
  if (!tower.isTemp) {
    for (let i = 0; i < allTowers.length; i++) {
      const other = allTowers[i];
      if (other === tower || other.isTemp) continue;
      const dist = Math.abs(other.c - tower.c) + Math.abs(other.r - tower.r);
      if (dist !== 1) continue;
      if (other.type === 'cryo' || other.type === 'frost_shard') {
        cryoNeighbors += 1;
      }
      if (other.type === 'tesla_coil' || other.type === 'plasma' || other.type === 'ion_beam') {
        hasteNeighbors += 1;
      }
    }
  }
  return {
    cryoNeighbors,
    hasteNeighbors,
    dmgMul: 1 + Math.min(cryoNeighbors, 2) * 0.12,
    rateMul: 1 + Math.min(hasteNeighbors, 2) * 0.1,
  };
}

export function nextGameSpeed(speed: GameSpeed): GameSpeed {
  if (speed === 1) return 2;
  if (speed === 2) return 3;
  return 1;
}

export function isPreFirstWave(wave: number, phase?: GamePhase): boolean {
  if (wave <= 0) return true;
  if (wave === 1 && phase !== undefined && phase !== 'WAVE_COMBAT') return true;
  return false;
}

export function getInterWaveDelaySec(input: {
  wave: number;
  phase?: GamePhase;
  sectorId: number;
  difficulty?: DifficultyId;
  mode?: GameMode;
  dailyDate?: string;
  weeklyWeek?: string;
  weeklyStage?: number;
}): number {
  if (isPreFirstWave(input.wave, input.phase)) return 0;
  const mode: GameMode = input.mode ?? 'maze';
  const difficulty: DifficultyId = input.difficulty ?? 'normal';
  const sec = getMissionSectorConfig(
    input.sectorId,
    mode,
    input.dailyDate,
    input.weeklyWeek,
    input.weeklyStage
  );
  const totalWaves = getEffectiveTotalWaves(sec, difficulty);
  const nextWave = input.phase === 'WAVE_COMBAT' ? input.wave + 1 : input.wave;
  if (sec.id !== 0 && nextWave > totalWaves) return 0;
  const isBoss = sec.id !== 0 ? nextWave === totalWaves : nextWave % 5 === 0;
  const isClassicWeekly =
    mode === 'classic' && (Boolean(input.weeklyWeek) || input.sectorId === WEEKLY_SECTOR_ID);
  const isClassicDaily =
    !isClassicWeekly &&
    mode === 'classic' &&
    (Boolean(input.dailyDate) || input.sectorId === DAILY_SECTOR_ID);
  const hasMiniBoss =
    !isBoss &&
    getMiniBossKindForWave(
      nextWave,
      isClassicWeekly ? WEEKLY_SECTOR_ID : isClassicDaily ? DAILY_SECTOR_ID : input.sectorId,
      sec.totalWaves,
      difficulty,
      mode
    ) !== null;
  return isBoss || hasMiniBoss ? AUTO_WAVE_BOSS_DELAY_SEC : AUTO_WAVE_DELAY_SEC;
}

export function canAutoStartWave(input: {
  autoWave: boolean;
  screen: GameScreen;
  phase: GamePhase;
  drawerOpen: boolean;
  modalOpen: boolean;
  autoWaveCancelled: boolean;
  wave?: number;
}): boolean {
  if (input.wave !== undefined && isPreFirstWave(input.wave, input.phase)) {
    return false;
  }
  return (
    input.autoWave &&
    input.screen === 'playing' &&
    input.phase === 'BUILD_READY' &&
    !input.drawerOpen &&
    !input.modalOpen &&
    !input.autoWaveCancelled
  );
}

export function undoLastDraftPod(
  grid: CellValue[][],
  towers: Tower[],
  draftStack: GridPoint[]
): GridPoint | null {
  const last = draftStack.pop();
  if (!last) return null;
  for (let i = towers.length - 1; i >= 0; i--) {
    const tw = towers[i];
    if (tw.isTemp && tw.c === last.c && tw.r === last.r) {
      towers.splice(i, 1);
      break;
    }
  }
  if (grid[last.r]?.[last.c] === CELL_TEMP) {
    grid[last.r][last.c] = CELL_EMPTY;
  }
  return last;
}

export function recordTowerDamage(tower: Tower, dealt: number, killed: boolean): void {
  tower.totalDamage = (tower.totalDamage ?? 0) + Math.max(0, dealt);
  if (killed) {
    tower.kills = (tower.kills ?? 0) + 1;
  }
}

export function getMvpTower(towers: readonly Tower[]): Tower | null {
  let best: Tower | null = null;
  for (let i = 0; i < towers.length; i++) {
    const tw = towers[i];
    if (tw.isTemp) continue;
    const dmg = tw.totalDamage ?? 0;
    const kills = tw.kills ?? 0;
    if (dmg <= 0 && kills <= 0) continue;
    if (
      !best ||
      dmg > (best.totalDamage ?? 0) ||
      (dmg === (best.totalDamage ?? 0) && kills > (best.kills ?? 0)) ||
      (dmg === (best.totalDamage ?? 0) && kills === (best.kills ?? 0) && tw.level > best.level)
    ) {
      best = tw;
    }
  }
  return best;
}

export function applyFusion(
  grid: CellValue[][],
  towers: Tower[],
  recipeId: FusionId,
  preferredHostKey?: string | null
): FusionResult | null {
  const pair = findFusionPair(towers, recipeId, preferredHostKey);
  if (!pair) return null;
  const { host, partner } = pair;
  const refundGold = getTowerUpgradeRefund(host) + getTowerUpgradeRefund(partner);
  host.totalDamage = (host.totalDamage ?? 0) + (partner.totalDamage ?? 0);
  host.kills = (host.kills ?? 0) + (partner.kills ?? 0);
  host.type = recipeId;
  host.level = 1;
  host.cooldown = 0;
  const idx = towers.indexOf(partner);
  if (idx !== -1) {
    towers.splice(idx, 1);
  }
  grid[partner.r][partner.c] = CELL_WALL;
  return { host, consumedWall: { c: partner.c, r: partner.r }, refundGold };
}

export function calculateStars(livesLeft: number, maxLives: number): number {
  if (livesLeft <= 0) return 0;
  if (livesLeft >= maxLives) return 3;
  if (livesLeft >= Math.ceil(maxLives * 0.5)) return 2;
  return 1;
}

export type EnemyBase = {
  hp: number;
  speed: number;
  reward: number;
  lifeCost: number;
  radius: number;
  interval: number;
  flying?: boolean;
};

export const ENEMY_BASE_STATS: Record<EnemyKind, EnemyBase> = {
  normal: { hp: 64, speed: 1.52, reward: 3, lifeCost: 1, radius: 0.27, interval: 0.72 },
  swarm: { hp: 32, speed: 2.1, reward: 2, lifeCost: 1, radius: 0.21, interval: 0.38 },
  fast: { hp: 46, speed: 2.5, reward: 3, lifeCost: 1, radius: 0.24, interval: 0.54 },
  tank: { hp: 168, speed: 1.0, reward: 5, lifeCost: 1, radius: 0.34, interval: 0.95 },
  armored: { hp: 115, speed: 0.95, reward: 6, lifeCost: 1, radius: 0.32, interval: 0.92 },
  regen: { hp: 90, speed: 1.35, reward: 4, lifeCost: 1, radius: 0.29, interval: 0.8 },
  splitter: { hp: 145, speed: 1.18, reward: 6, lifeCost: 1, radius: 0.33, interval: 0.95 },
  medic: { hp: 70, speed: 1.3, reward: 6, lifeCost: 1, radius: 0.26, interval: 0.8 },
  burrower: { hp: 82, speed: 2.35, reward: 5, lifeCost: 1, radius: 0.27, interval: 0.65 },
  juggernaut: { hp: 290, speed: 0.82, reward: 9, lifeCost: 2, radius: 0.37, interval: 1.2 },
  wasp: { hp: 58, speed: 2.05, reward: 4, lifeCost: 1, radius: 0.25, interval: 0.62, flying: true },
  drake: { hp: 165, speed: 1.32, reward: 7, lifeCost: 2, radius: 0.33, interval: 1.0, flying: true },
  drop_carrier: { hp: 175, speed: 1.15, reward: 8, lifeCost: 2, radius: 0.35, interval: 1.15, flying: true },
  shield_weaver: { hp: 110, speed: 1.28, reward: 7, lifeCost: 1, radius: 0.3, interval: 0.9 },
  boss_titan: { hp: 720, speed: 0.86, reward: 38, lifeCost: 5, radius: 0.42, interval: 1.6 },
  boss_matriarch: { hp: 780, speed: 0.78, reward: 42, lifeCost: 5, radius: 0.43, interval: 1.7 },
  boss_emp: { hp: 760, speed: 0.88, reward: 46, lifeCost: 5, radius: 0.42, interval: 1.65 },
  boss_leviathan: { hp: 980, speed: 0.74, reward: 60, lifeCost: 6, radius: 0.46, interval: 1.85 },
  phase_stalker: { hp: 360, speed: 1.32, reward: 32, lifeCost: 2, radius: 0.35, interval: 1.25 },
  bile_carrier: { hp: 420, speed: 0.94, reward: 36, lifeCost: 2, radius: 0.38, interval: 1.35 },
  aegis_walker: { hp: 460, speed: 0.88, reward: 38, lifeCost: 2, radius: 0.38, interval: 1.35 },
  boss_dread_burrower: { hp: 860, speed: 0.82, reward: 50, lifeCost: 5, radius: 0.44, interval: 1.75 },
  boss_sky_dreadnought: { hp: 820, speed: 0.84, reward: 52, lifeCost: 5, radius: 0.45, interval: 1.75, flying: true },
  boss_chrono_weaver: { hp: 900, speed: 0.8, reward: 56, lifeCost: 6, radius: 0.44, interval: 1.8 },
};

export const ALL_ENEMY_KINDS: EnemyKind[] = [
  'normal',
  'swarm',
  'fast',
  'tank',
  'armored',
  'regen',
  'splitter',
  'medic',
  'burrower',
  'juggernaut',
  'wasp',
  'drake',
  'drop_carrier',
  'shield_weaver',
  'phase_stalker',
  'bile_carrier',
  'aegis_walker',
  'boss_titan',
  'boss_matriarch',
  'boss_emp',
  'boss_leviathan',
  'boss_dread_burrower',
  'boss_sky_dreadnought',
  'boss_chrono_weaver',
];

/** Elite kinds, the wave they first appear on, and how often (every N-th slot) they show up. */
export const ELITE_SCHEDULE: ReadonlyArray<{ kind: EnemyKind; unlockWave: number; every: number }> =
  BANDED_ELITE_SCHEDULE.map(({ kind, unlockWave, every }) => ({ kind, unlockWave, every }));

/** Per-wave HP growth. */
export const HP_GROWTH_CAMPAIGN = 1.16;
export const HP_GROWTH_ENDLESS = 1.22;

export interface DifficultyConfig {
  id: DifficultyId;
  hpMul: number;
  speedMul: number;
  clearGoldMul: number;
  baseLives: number;
  maxLivesCap: number | null;
  extraWaves: number;
}

export const DIFFICULTY_IDS: readonly DifficultyId[] = ['normal', 'hard', 'insane'];

export const DIFFICULTY_CONFIGS: Record<DifficultyId, DifficultyConfig> = {
  normal: {
    id: 'normal',
    hpMul: 1.0,
    speedMul: 1.0,
    clearGoldMul: 1.0,
    baseLives: MAX_LIVES,
    maxLivesCap: null,
    extraWaves: 0,
  },
  hard: {
    id: 'hard',
    hpMul: 1.32,
    speedMul: 1.1,
    clearGoldMul: 0.92,
    baseLives: MAX_LIVES,
    maxLivesCap: null,
    extraWaves: 5,
  },
  insane: {
    id: 'insane',
    hpMul: 1.72,
    speedMul: 1.16,
    clearGoldMul: 0.85,
    baseLives: 12,
    maxLivesCap: 14,
    extraWaves: 10,
  },
};

export function isDifficultyId(val: unknown): val is DifficultyId {
  return typeof val === 'string' && DIFFICULTY_IDS.includes(val as DifficultyId);
}

export function getDifficultyConfig(difficulty: DifficultyId = 'normal'): DifficultyConfig {
  return DIFFICULTY_CONFIGS[difficulty] ?? DIFFICULTY_CONFIGS.normal;
}

export function getEffectiveTotalWaves(
  sector: Pick<SectorConfig, 'id' | 'totalWaves'>,
  difficulty: DifficultyId = 'normal'
): number {
  if (!Number.isFinite(sector.totalWaves) || sector.id === 0 || sector.id === DAILY_SECTOR_ID) {
    return sector.totalWaves;
  }
  return sector.totalWaves + getDifficultyConfig(difficulty).extraWaves;
}

export function getEffectiveWavesBeforeBoss(
  sector: Pick<SectorConfig, 'id' | 'wavesBeforeBoss' | 'totalWaves'>,
  difficulty: DifficultyId = 'normal'
): number {
  if (!Number.isFinite(sector.totalWaves) || sector.id === 0 || sector.id === DAILY_SECTOR_ID) {
    return sector.wavesBeforeBoss;
  }
  return sector.wavesBeforeBoss + getDifficultyConfig(difficulty).extraWaves;
}

export function getStartingMaxLives(difficulty: DifficultyId, maxLivesBonus: number): number {
  const cfg = getDifficultyConfig(difficulty);
  const raw = cfg.baseLives + Math.max(0, Math.round(maxLivesBonus));
  return cfg.maxLivesCap !== null ? Math.min(cfg.maxLivesCap, raw) : raw;
}

export function computeWaveClearGold(
  clearedWave: number,
  difficulty: DifficultyId = 'normal'
): number {
  const cfg = getDifficultyConfig(difficulty);
  return Math.max(1, Math.round((15 + clearedWave * 3) * cfg.clearGoldMul));
}

const CLASSIC_SPEED_SCALES = [1.0, 1.02, 1.04, 1.07, 1.1, 1.13, 1.16, 1.19, 1.22, 1.26] as const;

export function getSectorSpeedScale(
  sectorId: number,
  difficulty: DifficultyId = 'normal',
  mode: GameMode = 'maze',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): number {
  let sectorMul = 1;
  if (mode === 'classic') {
    const isClassicWeekly = Boolean(weeklyWeek) || sectorId === WEEKLY_SECTOR_ID;
    const isClassicDaily = !isClassicWeekly && (Boolean(dailyDate) || sectorId === DAILY_SECTOR_ID);
    const weekly = isClassicWeekly ? getWeeklyStageSpec(weeklyWeek, weeklyStage ?? 0) : null;
    const daily = isClassicDaily ? getDailyClassicSpec(dailyDate) : null;
    const mapId = weekly ? weekly.mapId : daily ? daily.mapId : sectorId;
    const idx = Math.max(
      0,
      Math.min(CLASSIC_SPEED_SCALES.length - 1, getClassicMapOrderIndex(mapId))
    );
    sectorMul =
      CLASSIC_SPEED_SCALES[idx] *
      (weekly ? weekly.mutator.speedMul : daily ? daily.modifier.speedMul : 1);
  } else if (sectorId >= 4 && sectorId <= 10) {
    sectorMul = 1 + (sectorId - 3) * 0.03;
  } else if (sectorId >= 11) {
    sectorMul = 1.21 + Math.min(5, sectorId - 10) * 0.02;
  }
  return +(sectorMul * getDifficultyConfig(difficulty).speedMul).toFixed(4);
}

export function computeDirectDamage(effDmg: number, armor: number, armorPct = 0): number {
  const clampedPct = Math.max(0, Math.min(0.9, armorPct));
  return Math.max(1, Math.round(effDmg * (1 - clampedPct) - Math.max(0, armor)));
}

export const BOSS_SLOW_RESIST = 0.5;
export const BOSS_FREEZE_CONVERT_SLOW = 0.35;
export const BOSS_FREEZE_DUR_MUL = 0.5;
export const BOSS_PHASE2_HP_RATIO = 0.5;
export const BOSS_PHASE2_STUN_COUNT = 2;
export const BOSS_PHASE2_STUN_SEC = 3.5;
export const BOSS_PHASE2_SURGE_MUL = 1.25;
export const BOSS_PHASE2_SURGE_SEC = 4.0;
export const BOSS_PHASE2_ESCORT_COUNT = 3;

export function applySlowToEnemy(
  enemy: Pick<Enemy, 'kind' | 'slowFactor' | 'slowTimer'>,
  slowFactor: number,
  duration: number
): void {
  const effectiveSlow =
    isBossKind(enemy.kind) ? slowFactor * (1 - BOSS_SLOW_RESIST) : slowFactor;
  if (effectiveSlow >= enemy.slowFactor || enemy.slowTimer <= 0) {
    enemy.slowFactor = effectiveSlow;
  }
  enemy.slowTimer = Math.max(enemy.slowTimer, duration);
}

export function applyFreezeToEnemy(
  enemy: Pick<Enemy, 'kind' | 'freezeTimer' | 'slowFactor' | 'slowTimer'>,
  duration: number
): boolean {
  if (isBossKind(enemy.kind)) {
    if (BOSS_FREEZE_CONVERT_SLOW >= enemy.slowFactor || enemy.slowTimer <= 0) {
      enemy.slowFactor = BOSS_FREEZE_CONVERT_SLOW;
    }
    enemy.slowTimer = Math.max(enemy.slowTimer, duration * BOSS_FREEZE_DUR_MUL);
    return false;
  }
  enemy.freezeTimer = Math.max(enemy.freezeTimer, duration);
  return true;
}

export function triggerBossPhase2IfReady(enemy: Enemy, towers: Tower[]): Tower[] | null {
  if (
    !isBossKind(enemy.kind) ||
    enemy.dead ||
    enemy.phase2Triggered ||
    enemy.hp <= 0 ||
    enemy.hp > enemy.maxHp * BOSS_PHASE2_HP_RATIO
  ) {
    return null;
  }
  enemy.phase2Triggered = true;
  enemy.enrageTimer = BOSS_PHASE2_SURGE_SEC;
  const candidates = towers
    .filter((t) => !t.isTemp)
    .map((t) => ({
      tower: t,
      dist: Math.hypot(t.c + 0.5 - enemy.x, t.r + 0.5 - enemy.y),
    }))
    .sort((a, b) => a.dist - b.dist || a.tower.r - b.tower.r || a.tower.c - b.tower.c)
    .slice(0, BOSS_PHASE2_STUN_COUNT);
  const stunned: Tower[] = [];
  for (const item of candidates) {
    item.tower.stunTimer = Math.max(item.tower.stunTimer ?? 0, BOSS_PHASE2_STUN_SEC);
    stunned.push(item.tower);
  }
  return stunned;
}

export function getHpScale(
  wave: number,
  sectorId: number,
  difficulty: DifficultyId = 'normal',
  mode: GameMode = 'maze',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): number {
  const sector = getMissionSectorConfig(sectorId, mode, dailyDate, weeklyWeek, weeklyStage);
  const growth = sector.id !== 0 ? HP_GROWTH_CAMPAIGN : HP_GROWTH_ENDLESS;
  return Math.pow(growth, wave - 1) * sector.hpMult * getDifficultyConfig(difficulty).hpMul;
}

export function isAirWave(
  wave: number,
  sectorId: number,
  mode: GameMode = 'maze',
  difficulty: DifficultyId = 'normal',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): boolean {
  const sector = getMissionSectorConfig(sectorId, mode, dailyDate, weeklyWeek, weeklyStage);
  const isFiniteSector = sector.id !== 0;
  const totalWaves = getEffectiveTotalWaves(sector, difficulty);
  const isBossWave = isFiniteSector ? wave === totalWaves : wave % 5 === 0;
  if (isBossWave) return false;
  if (mode === 'classic') {
    const isClassicWeekly = Boolean(weeklyWeek) || sectorId === WEEKLY_SECTOR_ID;
    const isClassicDaily = !isClassicWeekly && (Boolean(dailyDate) || sectorId === DAILY_SECTOR_ID);
    const mapId = isClassicWeekly
      ? getWeeklyStageSpec(weeklyWeek, weeklyStage ?? 0).mapId
      : isClassicDaily
        ? getDailyClassicSpec(dailyDate).mapId
        : sectorId;
    const classicRank = getClassicMapOrderIndex(mapId) + 1;
    if (classicRank >= 5) return wave >= 4 && wave % 4 === 0;
    return wave >= 6 && wave % 4 === 2;
  }
  if (sectorId >= 11) {
    return wave >= 4 && wave % 4 === 0;
  }
  if (wave < 6) return false;
  return wave % 4 === 2;
}

export function isMixedAirSector(
  sectorId: number,
  mode: GameMode = 'maze',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): boolean {
  if (mode === 'classic') {
    const isClassicWeekly = Boolean(weeklyWeek) || sectorId === WEEKLY_SECTOR_ID;
    if (isClassicWeekly) {
      const weekly = getWeeklyStageSpec(weeklyWeek, weeklyStage ?? 0);
      return getClassicMapOrderIndex(weekly.mapId) + 1 >= 4;
    }
    const isClassicDaily = Boolean(dailyDate) || sectorId === DAILY_SECTOR_ID;
    if (isClassicDaily) {
      const daily = getDailyClassicSpec(dailyDate);
      return Boolean(daily.modifier.extraAir) || getClassicMapOrderIndex(daily.mapId) + 1 >= 4;
    }
    return getClassicMapOrderIndex(sectorId) + 1 >= 4;
  }
  return sectorId === DAILY_SECTOR_ID || sectorId >= 4;
}

export function isMixedAirWave(
  wave: number,
  sectorId: number,
  mode: GameMode = 'maze',
  difficulty: DifficultyId = 'normal',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): boolean {
  if (!isMixedAirSector(sectorId, mode, dailyDate, weeklyWeek, weeklyStage)) return false;
  const sector = getMissionSectorConfig(sectorId, mode, dailyDate, weeklyWeek, weeklyStage);
  const isFiniteSector = sector.id !== 0;
  const totalWaves = getEffectiveTotalWaves(sector, difficulty);
  const isBossWave = isFiniteSector ? wave === totalWaves : wave % 5 === 0;
  if (isBossWave) return true;
  if (isAirWave(wave, sectorId, mode, difficulty, dailyDate, weeklyWeek, weeklyStage)) return false;
  const isClassicWeekly =
    mode === 'classic' && (Boolean(weeklyWeek) || sectorId === WEEKLY_SECTOR_ID);
  if (!isClassicWeekly && mode === 'classic' && (Boolean(dailyDate) || sectorId === DAILY_SECTOR_ID)) {
    const daily = getDailyClassicSpec(dailyDate);
    if (daily.modifier.extraAir) {
      return wave >= 3 && wave % 2 === 1;
    }
  }
  if (mode !== 'classic' && sectorId >= 11) {
    return wave >= 6 && wave % 3 === 0;
  }
  return wave > 6 && wave % 3 === 0;
}

const EXTRA_WAVE_FALLBACK_ELITES: readonly EnemyKind[] = ['armored', 'regen', 'burrower'];

/** Which elite is the "featured" one for this wave (debut on its unlock wave, then rotating). */
export function getFeaturedElite(
  wave: number,
  sectorId = 1,
  mode: GameMode = 'maze',
  difficulty: DifficultyId = 'normal',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): { kind: EnemyKind; every: number } | null {
  const isClassicWeekly =
    mode === 'classic' && (Boolean(weeklyWeek) || sectorId === WEEKLY_SECTOR_ID);
  const weekly = isClassicWeekly ? getWeeklyStageSpec(weeklyWeek, weeklyStage ?? 0) : null;
  const isClassicDaily =
    !isClassicWeekly && mode === 'classic' && (Boolean(dailyDate) || sectorId === DAILY_SECTOR_ID);
  const daily = isClassicDaily ? getDailyClassicSpec(dailyDate) : null;
  const unlocked = getUnlockedElitesForContext(
    wave,
    weekly ? weekly.mapId : daily ? daily.mapId : sectorId,
    mode
  );
  const sector = getMissionSectorConfig(sectorId, mode, dailyDate, weeklyWeek, weeklyStage);
  const isFiniteCampaign = sector.id > 0 && Number.isFinite(sector.totalWaves);
  const isExtraEliteWave =
    isFiniteCampaign && difficulty !== 'normal' && wave >= sector.totalWaves;

  if (daily?.modifier.featuredEnemy && wave >= 3 && (wave % 2 === 1 || unlocked.length === 0)) {
    return { kind: daily.modifier.featuredEnemy, every: 3 };
  }

  if (unlocked.length === 0) {
    if (!isExtraEliteWave) return null;
    const fallbackKind = EXTRA_WAVE_FALLBACK_ELITES[wave % EXTRA_WAVE_FALLBACK_ELITES.length];
    return { kind: fallbackKind, every: difficulty === 'insane' ? 3 : 4 };
  }
  const debut = unlocked.find((e) => e.unlockWave === wave);
  const pick = debut ?? unlocked[wave % unlocked.length];
  const every = isExtraEliteWave
    ? Math.max(2, pick.every - (difficulty === 'insane' ? 2 : 1))
    : pick.every;
  return { kind: pick.kind, every };
}

export interface NextWavePreview {
  wave: number;
  isBoss: boolean;
  bossKind: BossKind | null;
  bossKinds?: BossKind[];
  doubleBoss: boolean;
  isPureAir: boolean;
  hasMixedAir: boolean;
  hasAir: boolean;
  hasElite: boolean;
  eliteKind: EnemyKind | null;
  mutator: WaveMutatorId;
}

export function getNextWavePreview(
  state: Pick<GameState, 'wave' | 'sectorId' | 'phase' | 'dailyDate' | 'weeklyWeek' | 'weeklyStage'> & {
    mode?: GameMode;
    classicSectorId?: number;
    difficulty?: DifficultyId;
  }
): NextWavePreview | null {
  const mode: GameMode = state.mode ?? 'maze';
  const difficulty: DifficultyId = state.difficulty ?? 'normal';
  const isClassicWeekly =
    mode === 'classic' && (Boolean(state.weeklyWeek) || state.sectorId === WEEKLY_SECTOR_ID);
  const weekly = isClassicWeekly
    ? getWeeklyStageSpec(state.weeklyWeek, state.weeklyStage ?? 0)
    : null;
  const isClassicDaily =
    !isClassicWeekly &&
    mode === 'classic' &&
    (Boolean(state.dailyDate) || state.sectorId === DAILY_SECTOR_ID);
  const daily = isClassicDaily ? getDailyClassicSpec(state.dailyDate) : null;
  const effectiveId = mode === 'classic' ? state.classicSectorId ?? state.sectorId : state.sectorId;
  const sec = getMissionSectorConfig(
    effectiveId,
    mode,
    state.dailyDate,
    state.weeklyWeek,
    state.weeklyStage
  );
  const totalWaves = getEffectiveTotalWaves(sec, difficulty);
  const targetWave = state.phase === 'WAVE_COMBAT' ? state.wave + 1 : state.wave;
  if (targetWave <= 0) return null;
  if (sec.id !== 0 && targetWave > totalWaves) return null;

  const isBoss = sec.id !== 0 ? targetWave === totalWaves : targetWave % 5 === 0;
  const bossKinds = isBoss
    ? getBossWaveKinds(
        isClassicWeekly ? WEEKLY_SECTOR_ID : isClassicDaily ? DAILY_SECTOR_ID : effectiveId,
        targetWave,
        difficulty,
        mode,
        sec.id !== 0 && sec.doubleBoss,
        state.dailyDate,
        state.weeklyWeek,
        state.weeklyStage
      )
    : undefined;
  const bossKind = bossKinds ? bossKinds[0] : null;
  const doubleBoss = Boolean(bossKinds && bossKinds.length >= 2);
  const isPureAir = isAirWave(
    targetWave,
    effectiveId,
    mode,
    difficulty,
    state.dailyDate,
    state.weeklyWeek,
    state.weeklyStage
  );
  const hasMixedAir =
    !isPureAir &&
    isMixedAirWave(
      targetWave,
      effectiveId,
      mode,
      difficulty,
      state.dailyDate,
      state.weeklyWeek,
      state.weeklyStage
    );
  const classicRank =
    mode === 'classic'
      ? getClassicMapOrderIndex(weekly ? weekly.mapId : daily ? daily.mapId : effectiveId) + 1
      : 0;
  const drakeWave =
    mode === 'classic' ? (classicRank >= 7 ? 8 : classicRank >= 4 ? 9 : 12) : effectiveId >= 11 ? 8 : 12;
  const featured = isPureAir
    ? null
    : getFeaturedElite(
        targetWave,
        effectiveId,
        mode,
        difficulty,
        state.dailyDate,
        state.weeklyWeek,
        state.weeklyStage
      );
  const miniBoss = isBoss
    ? null
    : getMiniBossKindForWave(
        targetWave,
        isClassicWeekly ? WEEKLY_SECTOR_ID : isClassicDaily ? DAILY_SECTOR_ID : effectiveId,
        sec.totalWaves,
        difficulty,
        mode
      );
  const carrierInWave =
    featured?.kind === 'drop_carrier' ||
    ((isPureAir || hasMixedAir) &&
      getUnlockedElitesForContext(targetWave, daily ? daily.mapId : effectiveId, mode).some(
        (e) => e.kind === 'drop_carrier'
      ));
  const hasFlyingBoss = Boolean(bossKinds?.some((k) => ENEMY_BASE_STATS[k].flying));
  const hasAir = isPureAir || hasMixedAir || hasFlyingBoss || targetWave >= drakeWave || carrierInWave;
  const eliteKind = miniBoss?.kind ?? featured?.kind ?? null;

  return {
    wave: targetWave,
    isBoss,
    bossKind,
    bossKinds,
    doubleBoss,
    isPureAir,
    hasMixedAir,
    hasAir,
    hasElite: eliteKind !== null,
    eliteKind,
    mutator: getWaveMutator(targetWave).id,
  };
}

export type WaveThreatTag = 'air' | 'armor' | 'underground' | 'miniboss' | 'boss';

const WAVE_THREAT_TAG_ORDER: readonly WaveThreatTag[] = [
  'boss',
  'miniboss',
  'air',
  'armor',
  'underground',
];

export interface NextWaveCompositionEntry {
  kind: EnemyKind;
  count: number;
  tags: WaveThreatTag[];
}

export interface NextWaveDetail {
  wave: number;
  totalCount: number;
  isBoss: boolean;
  isMiniBoss: boolean;
  doubleBoss: boolean;
  entries: NextWaveCompositionEntry[];
  tags: WaveThreatTag[];
  mutator: WaveMutatorId;
}

export function getEnemyThreatTags(kind: EnemyKind): WaveThreatTag[] {
  const tags: WaveThreatTag[] = [];
  if (isBossKind(kind)) tags.push('boss');
  if (isMiniBossKind(kind)) tags.push('miniboss');
  if (ENEMY_BASE_STATS[kind].flying) tags.push('air');
  if (
    kind === 'armored' ||
    kind === 'juggernaut' ||
    kind === 'aegis_walker' ||
    (isBossKind(kind) && BOSS_DEFS[kind].armorPct > 0)
  ) {
    tags.push('armor');
  }
  if (kind === 'burrower' || kind === 'boss_dread_burrower') {
    tags.push('underground');
  }
  return tags;
}

function getPreviewEntrySortPriority(kind: EnemyKind): number {
  if (isBossKind(kind)) return 0;
  if (isMiniBossKind(kind)) return 1;
  if (
    ENEMY_BASE_STATS[kind].flying ||
    kind === 'armored' ||
    kind === 'juggernaut' ||
    kind === 'shield_weaver' ||
    kind === 'splitter' ||
    kind === 'burrower' ||
    kind === 'medic' ||
    kind === 'regen'
  ) {
    return 2;
  }
  return 3;
}

export function getNextWaveComposition(
  state: Pick<GameState, 'wave' | 'sectorId' | 'phase' | 'dailyDate' | 'weeklyWeek' | 'weeklyStage'> & {
    mode?: GameMode;
    classicSectorId?: number;
    difficulty?: DifficultyId;
  }
): NextWaveDetail | null {
  const mode: GameMode = state.mode ?? 'maze';
  const difficulty: DifficultyId = state.difficulty ?? 'normal';
  const effectiveId = mode === 'classic' ? state.classicSectorId ?? state.sectorId : state.sectorId;
  const sec = getMissionSectorConfig(
    effectiveId,
    mode,
    state.dailyDate,
    state.weeklyWeek,
    state.weeklyStage
  );
  const totalWaves = getEffectiveTotalWaves(sec, difficulty);
  const targetWave = state.phase === 'WAVE_COMBAT' ? state.wave + 1 : state.wave;
  if (targetWave <= 0) return null;
  if (sec.id !== 0 && targetWave > totalWaves) return null;

  const queue = buildWaveQueue(
    targetWave,
    effectiveId,
    difficulty,
    mode,
    state.dailyDate,
    state.weeklyWeek,
    state.weeklyStage
  );
  const counts = new Map<EnemyKind, { count: number; order: number }>();
  for (let i = 0; i < queue.length; i++) {
    const kind = queue[i].kind;
    const prev = counts.get(kind);
    if (prev) {
      prev.count += 1;
    } else {
      counts.set(kind, { count: 1, order: i });
    }
  }

  const tagSet = new Set<WaveThreatTag>();
  const entriesWithOrder: Array<NextWaveCompositionEntry & { order: number; priority: number }> = [];
  for (const [kind, info] of counts.entries()) {
    const tags = getEnemyThreatTags(kind);
    for (const tg of tags) tagSet.add(tg);
    entriesWithOrder.push({
      kind,
      count: info.count,
      tags,
      order: info.order,
      priority: getPreviewEntrySortPriority(kind),
    });
  }

  entriesWithOrder.sort((a, b) => a.priority - b.priority || a.order - b.order);
  const entries: NextWaveCompositionEntry[] = entriesWithOrder.map(({ kind, count, tags }) => ({
    kind,
    count,
    tags,
  }));
  const tags = WAVE_THREAT_TAG_ORDER.filter((tg) => tagSet.has(tg));
  const bossCount = queue.reduce((acc, spec) => acc + (isBossKind(spec.kind) ? 1 : 0), 0);
  const isBoss = sec.id !== 0 ? targetWave === totalWaves : targetWave % 5 === 0;
  const isMiniBoss = !isBoss && tagSet.has('miniboss');

  return {
    wave: targetWave,
    totalCount: queue.length,
    isBoss,
    isMiniBoss,
    doubleBoss: bossCount >= 2,
    entries,
    tags,
    mutator: getWaveMutator(targetWave).id,
  };
}

export function makeEnemySpec(
  kind: EnemyKind,
  wave: number,
  hpScale: number,
  speedScale = 1
): EnemySpec {
  const base = ENEMY_BASE_STATS[kind];
  const spec: EnemySpec = {
    kind,
    hp: Math.round(base.hp * hpScale),
    speed: +(base.speed * speedScale).toFixed(3),
    reward: base.reward,
    lifeCost: base.lifeCost,
    radius: base.radius,
    interval: base.interval,
    flying: !!base.flying,
  };
  if (kind === 'armored') {
    spec.armorPct = ARMORED_HUSK_ARMOR_PCT;
    spec.armor = ARMORED_HUSK_FLAT_BLOCK;
    spec.armorHp = Math.round(spec.hp * ARMORED_HUSK_SHELL_RATIO);
    spec.strippedSpeedMul = ARMORED_HUSK_STRIPPED_SPEED_MUL;
  }
  if (kind === 'burrower') spec.armor = 3 + Math.floor(wave / 4);
  if (kind === 'juggernaut') spec.armorPct = 0.35;
  if (kind === 'regen') spec.regen = 0.05;
  if (kind === 'medic') spec.heal = 0.06;
  if (kind === 'splitter') {
    spec.splits = SPLITTER_CHILD_COUNT;
    spec.splitHp = Math.round(ENEMY_BASE_STATS.swarm.hp * 0.9 * hpScale);
  }
  if (kind === 'drop_carrier') {
    spec.dropCount = wave >= DROP_CARRIER_THREE_WAVE ? DROP_CARRIER_MAX_TROOPS : DROP_CARRIER_MIN_TROOPS;
    spec.dropHp = Math.round(ENEMY_BASE_STATS.fast.hp * 0.9 * hpScale);
  }
  if (kind === 'shield_weaver') {
    spec.shield = Math.round(spec.hp * SHIELD_WEAVER_SHIELD_RATIO);
    spec.shieldRegenDelay = SHIELD_REGEN_DELAY_SEC;
    spec.shieldRegenRate = SHIELD_REGEN_RATE;
  }
  if (isBossKind(kind)) {
    const bDef = BOSS_DEFS[kind];
    spec.armorPct = bDef.armorPct;
    spec.armorLayers = bDef.armorLayers;
    if (bDef.initialShieldRatio > 0) {
      spec.shield = Math.round(spec.hp * bDef.initialShieldRatio);
    }
  }
  return spec;
}

export function buildWaveQueue(
  wave: number,
  sectorId: number,
  difficulty: DifficultyId = 'normal',
  mode: GameMode = 'maze',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): EnemySpec[] {
  const isClassicWeekly =
    mode === 'classic' && (Boolean(weeklyWeek) || sectorId === WEEKLY_SECTOR_ID);
  const weeklySpec = isClassicWeekly ? getWeeklyStageSpec(weeklyWeek, weeklyStage ?? 0) : null;
  const isClassicDaily =
    !isClassicWeekly && mode === 'classic' && (Boolean(dailyDate) || sectorId === DAILY_SECTOR_ID);
  const dailySpec = isClassicDaily ? getDailyClassicSpec(dailyDate) : null;
  const classicMapId = weeklySpec ? weeklySpec.mapId : dailySpec ? dailySpec.mapId : sectorId;
  const effectiveSectorId = isClassicWeekly
    ? WEEKLY_SECTOR_ID
    : isClassicDaily
      ? DAILY_SECTOR_ID
      : sectorId;
  const sector = getMissionSectorConfig(sectorId, mode, dailyDate, weeklyWeek, weeklyStage);
  const queue: EnemySpec[] = [];
  const hpScale = getHpScale(wave, sectorId, difficulty, mode, dailyDate, weeklyWeek, weeklyStage);
  const speedScale = getSectorSpeedScale(
    sectorId,
    difficulty,
    mode,
    dailyDate,
    weeklyWeek,
    weeklyStage
  );
  const isCampaign = sector.id !== 0;
  const totalWaves = getEffectiveTotalWaves(sector, difficulty);
  const isBossWave = isCampaign ? wave === totalWaves : wave % 5 === 0;
  const featured = getFeaturedElite(
    wave,
    sectorId,
    mode,
    difficulty,
    dailyDate,
    weeklyWeek,
    weeklyStage
  );
  const unlockedElites = getUnlockedElitesForContext(wave, classicMapId, mode);
  const canCarrier = unlockedElites.some((e) => e.kind === 'drop_carrier');
  const classicRank = mode === 'classic' ? getClassicMapOrderIndex(classicMapId) + 1 : 0;
  const drakeWave =
    mode === 'classic' ? (classicRank >= 7 ? 8 : classicRank >= 4 ? 9 : 12) : sectorId >= 11 ? 8 : 12;

  const stampClassicPaths = (): EnemySpec[] => {
    const rewardMul = weeklySpec
      ? weeklySpec.mutator.rewardMul
      : dailySpec
        ? dailySpec.modifier.rewardMul
        : 1;
    if (rewardMul !== 1) {
      for (let i = 0; i < queue.length; i++) {
        queue[i].reward = Math.max(1, Math.round(queue[i].reward * rewardMul));
      }
    }
    if (mode !== 'classic') return queue;
    const activePaths = getClassicWaveActivePathIndices(
      weeklySpec ? weeklySpec.config : dailySpec ? dailySpec.config : getClassicMapConfig(sectorId),
      wave
    );
    if (activePaths.length === 0) return queue;
    for (let i = 0; i < queue.length; i++) {
      queue[i].classicPathIndex = activePaths[i % activePaths.length];
    }
    return queue;
  };

  if (isBossWave) {
    const escorts = 4 + Math.floor(wave * 0.55);
    const mixedAir = isMixedAirSector(sectorId, mode, dailyDate, weeklyWeek, weeklyStage);
    const airCount = mixedAir ? (wave >= 16 ? 4 : 3) : 0;
    const airStep = airCount > 0 ? Math.max(1, Math.floor(escorts / airCount)) : 0;
    let airAdded = 0;

    for (let i = 0; i < escorts; i++) {
      if (mixedAir && airAdded < airCount && i % airStep === 0) {
        const airKind: EnemyKind =
          canCarrier && airAdded === 0
            ? 'drop_carrier'
            : wave >= drakeWave && airAdded === airCount - 1
              ? 'drake'
              : 'wasp';
        queue.push({ ...makeEnemySpec(airKind, wave, hpScale, speedScale), interval: 0.45 });
        airAdded += 1;
      }
      if (!mixedAir && wave >= drakeWave && i % 4 === 3) {
        queue.push({ ...makeEnemySpec('wasp', wave, hpScale, speedScale), interval: 0.62 });
        continue;
      }
      if (featured && i % 3 === 2) {
        queue.push({ ...makeEnemySpec(featured.kind, wave, hpScale, speedScale), interval: 0.62 });
        continue;
      }
      const isSwarm = i % 2 === 0;
      queue.push({
        kind: isSwarm ? 'swarm' : 'normal',
        hp: Math.round((isSwarm ? 36 : 64) * hpScale),
        speed: +((isSwarm ? 2.25 : 1.5) * speedScale).toFixed(3),
        reward: isSwarm ? 2 : 3,
        lifeCost: 1,
        radius: isSwarm ? 0.21 : 0.26,
        interval: 0.62,
        flying: false,
      });
    }
    while (airAdded < airCount) {
      const airKind: EnemyKind =
        canCarrier && airAdded === 0
          ? 'drop_carrier'
          : wave >= drakeWave && airAdded === airCount - 1
            ? 'drake'
            : 'wasp';
      queue.push({ ...makeEnemySpec(airKind, wave, hpScale, speedScale), interval: 0.45 });
      airAdded += 1;
    }

    const bossKinds = getBossWaveKinds(
      effectiveSectorId,
      wave,
      difficulty,
      mode,
      isCampaign && sector.doubleBoss,
      dailyDate,
      weeklyWeek,
      weeklyStage
    );
    const isDualBoss = bossKinds.length >= 2;
    const dualHpMul = getDualBossHpMultiplier(difficulty, bossKinds.length);
    for (let b = 0; b < bossKinds.length; b++) {
      const spec = makeEnemySpec(bossKinds[b], wave, hpScale * dualHpMul, speedScale);
      spec.reward = Math.max(spec.reward, 35 + wave * 2);
      if (isDualBoss && b === 0) {
        spec.interval = DUAL_BOSS_SPAWN_INTERVAL_SEC;
      }
      queue.push(spec);
    }
    return stampClassicPaths();
  }

  const miniBoss = getMiniBossKindForWave(wave, effectiveSectorId, sector.totalWaves, difficulty, mode);
  const pushMiniBosses = (): void => {
    if (!miniBoss) return;
    for (let m = 0; m < miniBoss.count; m++) {
      const mbSpec = makeEnemySpec(miniBoss.kind, wave, hpScale, speedScale);
      mbSpec.reward = Math.max(mbSpec.reward, getMiniBossGoldReward(miniBoss.kind, wave));
      mbSpec.interval = 1.4;
      queue.push(mbSpec);
    }
  };

  if (isAirWave(wave, sectorId, mode, difficulty, dailyDate, weeklyWeek, weeklyStage)) {
    const count = 8 + Math.min(16, Math.floor(wave * 1.1));
    for (let i = 0; i < count; i++) {
      let kind: EnemyKind = 'wasp';
      if (canCarrier && i % 6 === 5) kind = 'drop_carrier';
      else if (wave >= drakeWave && i % 4 === 3) kind = 'drake';
      else if (i % 5 === 0) kind = 'fast'; // light ground scout mix
      queue.push(makeEnemySpec(kind, wave, hpScale, speedScale));
    }
    pushMiniBosses();
    return stampClassicPaths();
  }

  const count = 8 + Math.min(20, wave * 2);
  const mixedAir = isMixedAirWave(wave, sectorId, mode, difficulty, dailyDate, weeklyWeek, weeklyStage);
  const airCount = mixedAir ? (wave >= drakeWave ? 4 : 3) : 0;
  const airStep = airCount > 0 ? Math.max(1, Math.floor(count / airCount)) : 0;
  let airAdded = 0;

  for (let i = 0; i < count; i++) {
    let kind: EnemyKind = 'normal';
    if (featured && i % featured.every === featured.every - 1) kind = featured.kind;
    else if (wave >= drakeWave && i % 9 === 8) kind = 'wasp';
    else if (wave >= 4 && i % 5 === 4) kind = 'tank';
    else if (wave >= 2 && i % 3 === 1) kind = 'swarm';
    else if (wave >= 3 && i % 4 === 2) kind = 'fast';
    queue.push(makeEnemySpec(kind, wave, hpScale, speedScale));

    if (mixedAir && airAdded < airCount && i > 0 && i % airStep === 0) {
      const airKind: EnemyKind =
        canCarrier && airAdded === 0
          ? 'drop_carrier'
          : wave >= drakeWave && airAdded === airCount - 1
            ? 'drake'
            : 'wasp';
      queue.push({ ...makeEnemySpec(airKind, wave, hpScale, speedScale), interval: 0.45 });
      airAdded += 1;
    }
  }
  while (airAdded < airCount) {
    const airKind: EnemyKind =
      canCarrier && airAdded === 0
        ? 'drop_carrier'
        : wave >= drakeWave && airAdded === airCount - 1
          ? 'drake'
          : 'wasp';
    queue.push({ ...makeEnemySpec(airKind, wave, hpScale, speedScale), interval: 0.45 });
    airAdded += 1;
  }
  pushMiniBosses();
  return stampClassicPaths();
}

export interface ClassicPortalPreview {
  point: GridPoint;
  active: boolean;
  hasAir: boolean;
  hasBoss: boolean;
  pathIndices: number[];
  startDirs: Array<{ dc: number; dr: number }>;
}

export function getClassicWavePortalPreviews(
  map: ClassicMapConfig,
  wave: number,
  difficulty: DifficultyId = 'normal',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): ClassicPortalPreview[] {
  const activeSet = new Set(getClassicWaveActivePathIndices(map, wave));
  const queue = buildWaveQueue(
    wave,
    map.id,
    difficulty,
    'classic',
    dailyDate,
    weeklyWeek,
    weeklyStage
  );
  const airByPath = new Set<number>();
  const bossByPath = new Set<number>();
  for (let i = 0; i < queue.length; i++) {
    const spec = queue[i];
    const pIdx = spec.classicPathIndex ?? 0;
    if (spec.flying) airByPath.add(pIdx);
    if (isBossKind(spec.kind)) bossByPath.add(pIdx);
  }

  const out: ClassicPortalPreview[] = [];
  const keyToIdx = new Map<string, number>();
  for (let pi = 0; pi < map.paths.length; pi++) {
    const path = map.paths[pi];
    if (path.length === 0) continue;
    const pt = path[0];
    const key = `${pt.c},${pt.r}`;
    let entryIdx = keyToIdx.get(key);
    if (entryIdx === undefined) {
      entryIdx = out.length;
      keyToIdx.set(key, entryIdx);
      out.push({
        point: pt,
        active: false,
        hasAir: false,
        hasBoss: false,
        pathIndices: [],
        startDirs: [],
      });
    }
    const entry = out[entryIdx];
    entry.pathIndices.push(pi);
    if (activeSet.has(pi)) {
      entry.active = true;
      if (airByPath.has(pi)) entry.hasAir = true;
      if (bossByPath.has(pi)) entry.hasBoss = true;
      if (path.length >= 2) {
        const dc = Math.sign(path[1].c - pt.c);
        const dr = Math.sign(path[1].r - pt.r);
        if (!entry.startDirs.some((d) => d.dc === dc && d.dr === dr)) {
          entry.startDirs.push({ dc, dr });
        }
      }
    }
  }
  return out;
}
