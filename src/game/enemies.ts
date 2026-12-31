import { getClassicMapOrderIndex } from './classic.ts';
import { getDailyClassicSpec } from './daily.ts';
import { getWeeklyStageSpec } from './weekly.ts';
import {
  COLS,
  DAILY_SECTOR_ID,
  ROWS,
  SPAWN,
  WEEKLY_SECTOR_ID,
  type BossKind,
  type ClassicMapConfig,
  type DifficultyId,
  type Enemy,
  type EnemyKind,
  type EnemySpriteVariant,
  type GameMode,
  type GridPoint,
  type MiniBossKind,
  type ThreatKind,
  type Tower,
  type TowerId,
} from './types.ts';

export const BOSS_KINDS: readonly BossKind[] = [
  'boss_titan',
  'boss_matriarch',
  'boss_emp',
  'boss_leviathan',
  'boss_dread_burrower',
  'boss_sky_dreadnought',
  'boss_chrono_weaver',
];

export const MINI_BOSS_KINDS: readonly MiniBossKind[] = [
  'phase_stalker',
  'bile_carrier',
  'aegis_walker',
];

export const THREAT_KINDS: readonly ThreatKind[] = [
  'armored',
  'drop_carrier',
  'shield_weaver',
  'splitter',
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

export function isBossKind(kind: EnemyKind): kind is BossKind {
  return (
    kind === 'boss_titan' ||
    kind === 'boss_matriarch' ||
    kind === 'boss_emp' ||
    kind === 'boss_leviathan' ||
    kind === 'boss_dread_burrower' ||
    kind === 'boss_sky_dreadnought' ||
    kind === 'boss_chrono_weaver'
  );
}

export function isMiniBossKind(kind: EnemyKind): kind is MiniBossKind {
  return kind === 'phase_stalker' || kind === 'bile_carrier' || kind === 'aegis_walker';
}

export function isThreatKind(val: unknown): val is ThreatKind {
  return typeof val === 'string' && (THREAT_KINDS as readonly string[]).includes(val);
}

// ------------------------------------------------------------------
// Archetype Combat Constants (Single Source of Truth)
// ------------------------------------------------------------------
export const ARMORED_HUSK_SHELL_RATIO = 0.55;
export const ARMORED_HUSK_ARMOR_PCT = 0.25;
export const ARMORED_HUSK_FLAT_BLOCK = 4;
export const ARMORED_HUSK_STRIPPED_SPEED_MUL = 1.6;

export const DROP_CARRIER_MIN_TROOPS = 2;
export const DROP_CARRIER_MAX_TROOPS = 3;
export const DROP_CARRIER_THREE_WAVE = 12;

export const SHIELD_WEAVER_SHIELD_RATIO = 0.65;
export const SHIELD_REGEN_DELAY_SEC = 2.7;
export const SHIELD_REGEN_RATE = 0.28;

export const SPLITTER_CHILD_COUNT = 2;
export const SPLITTER_CHILD_SPEED_MUL = 0.96;

export const MAX_SPAWNED_MINIONS = 120;
export const MAX_DEATH_SPAWN_ENEMIES = 140;

// ------------------------------------------------------------------
// Sprint 15 Mini-Boss & Boss Combat Constants
// ------------------------------------------------------------------
export const PHASE_STALKER_CYCLE_SEC = 7.0;
export const PHASE_STALKER_DURATION_SEC = 2.5;
export const PHASE_STALKER_ENERGY_DAMAGE_MUL = 1.5;

export const PHASE_KINETIC_TOWERS: ReadonlySet<TowerId> = new Set<TowerId>([
  'gatling',
  'railgun',
  'flak_storm',
  'mortar',
  'seismic_thumper',
  'sam',
]);

export const PHASE_ENERGY_TOWERS: ReadonlySet<TowerId> = new Set<TowerId>([
  'tesla_coil',
  'ion_beam',
  'laser',
  'plasma',
  'orbital_strike',
]);

export const BILE_CARRIER_THRESHOLDS = [0.75, 0.5, 0.25] as const;
export const BILE_SPORE_RADIUS = 2.4;
export const BILE_SPORE_SLOW_PCT = 0.25;
export const BILE_SPORE_DURATION_SEC = 4.0;

export const AEGIS_WALKER_DIRECT_DAMAGE_MUL = 0.6;
export const AEGIS_DIRECT_TOWERS: ReadonlySet<TowerId> = new Set<TowerId>([
  'gatling',
  'railgun',
  'plasma',
  'laser',
  'sam',
  'cryo',
  'frost_shard',
  'ion_beam',
]);
export const AEGIS_BYPASS_TOWERS: ReadonlySet<TowerId> = new Set<TowerId>([
  'mortar',
  'thermite_mortar',
  'napalm_siege',
  'seismic_thumper',
  'acid_mist',
  'gravity_well',
  'orbital_strike',
  'tesla_coil',
]);

export const DREAD_BURROWER_BURROW_HP_RATIO = 0.7;
export const DREAD_BURROWER_SURFACE_HP_RATIO = 0.4;
export const DREAD_BURROWER_EXIT_SURFACE_DIST = 1.5;
export const BURROW_VULNERABLE_TOWERS: ReadonlySet<TowerId> = new Set<TowerId>([
  'mortar',
  'thermite_mortar',
  'napalm_siege',
  'acid_mist',
  'orbital_strike',
  'seismic_thumper',
  'gravity_well',
]);

export const CHRONO_REWIND_TILES = 2.8;
export const CHRONO_HEAL_RATIO = 0.1;
export const CHRONO_ALLY_RADIUS = 2.5;
export const CHRONO_ALLY_HASTE_MUL = 1.3;
export const CHRONO_ALLY_HASTE_SEC = 3.5;

export const DUAL_BOSS_SPAWN_INTERVAL_SEC = 7.0;
export const DUAL_BOSS_HP_MUL = 0.8;
export const INSANE_DUAL_BOSS_HP_MUL = 0.82;

export function getDualBossHpMultiplier(difficulty: DifficultyId, bossCount: number): number {
  if (bossCount < 2) return 1;
  return difficulty === 'insane' ? INSANE_DUAL_BOSS_HP_MUL : DUAL_BOSS_HP_MUL;
}

export const MINI_BOSS_BASE_REWARDS: Readonly<Record<MiniBossKind, number>> = {
  phase_stalker: 32,
  bile_carrier: 36,
  aegis_walker: 38,
};

export function getMiniBossGoldReward(kind: MiniBossKind, wave: number): number {
  return Math.round(MINI_BOSS_BASE_REWARDS[kind] + Math.max(0, wave) * 1.2);
}

export const INSANE_DUAL_BOSS_PARTNER: Readonly<Record<BossKind, BossKind>> = {
  boss_titan: 'boss_emp',
  boss_emp: 'boss_titan',
  boss_dread_burrower: 'boss_sky_dreadnought',
  boss_sky_dreadnought: 'boss_dread_burrower',
  boss_chrono_weaver: 'boss_matriarch',
  boss_matriarch: 'boss_chrono_weaver',
  boss_leviathan: 'boss_sky_dreadnought',
};

// ------------------------------------------------------------------
// 7 Unique Boss Definitions (SSOT for Simulation & Codex)
// ------------------------------------------------------------------
export interface BossDef {
  id: BossKind;
  classicRangeLabel: string;
  mazeRangeLabel: string;
  accent: string;
  armorPct: number;
  armorLayers: number;
  initialShieldRatio: number;
  phase2HpRatio: number;
  phase3HpRatio: number | null;
  phase2ShieldRatio: number;
  phase2ShieldDurSec: number;
  phase2SpeedPermMul: number;
  phase2SurgeSec: number;
  phase2SurgeMul: number;
  phase3SurgeSec: number;
  phase3SurgeMul: number;
  phase3SpeedPermMul: number;
  phase2AirDrones: number;
  phase2DropTroopers: number;
  phase3DropTroopers: number;
  periodicIntervalSec: number;
  periodicSpawnCount: number;
  empRadius: number;
  empCount: number;
  empStunSec: number;
  phase2EmpRadius: number;
  phase2EmpCount: number;
  phase2EmpStunSec: number;
  phase2EmpIntervalSec: number;
  strippedVariant?: EnemySpriteVariant;
  stage3Variant?: EnemySpriteVariant;
  burrowHpRatio?: number;
  surfaceHpRatio?: number;
  exitSurfaceDist?: number;
  chronoRewindTiles?: number;
  chronoHealRatio?: number;
  chronoHasteRadius?: number;
  chronoHasteMul?: number;
  chronoHasteSec?: number;
}

export const BOSS_DEFS: Record<BossKind, BossDef> = {
  boss_titan: {
    id: 'boss_titan',
    classicRangeLabel: 'C1–C3',
    mazeRangeLabel: 'S1–S5',
    accent: '#f97316',
    armorPct: 0.2,
    armorLayers: 1,
    initialShieldRatio: 0,
    phase2HpRatio: 0.5,
    phase3HpRatio: null,
    phase2ShieldRatio: 0.22,
    phase2ShieldDurSec: 5.0,
    phase2SpeedPermMul: 1.32,
    phase2SurgeSec: 4.0,
    phase2SurgeMul: 1.2,
    phase3SurgeSec: 0,
    phase3SurgeMul: 1,
    phase3SpeedPermMul: 1,
    phase2AirDrones: 0,
    phase2DropTroopers: 0,
    phase3DropTroopers: 0,
    periodicIntervalSec: 0,
    periodicSpawnCount: 0,
    empRadius: 0,
    empCount: 0,
    empStunSec: 0,
    phase2EmpRadius: 0,
    phase2EmpCount: 0,
    phase2EmpStunSec: 0,
    phase2EmpIntervalSec: 0,
    strippedVariant: 'boss_titan_stripped',
  },
  boss_matriarch: {
    id: 'boss_matriarch',
    classicRangeLabel: 'C4–C6',
    mazeRangeLabel: 'S6–S10',
    accent: '#ec4899',
    armorPct: 0.1,
    armorLayers: 0,
    initialShieldRatio: 0,
    phase2HpRatio: 0.5,
    phase3HpRatio: null,
    phase2ShieldRatio: 0,
    phase2ShieldDurSec: 0,
    phase2SpeedPermMul: 1.0,
    phase2SurgeSec: 3.0,
    phase2SurgeMul: 1.15,
    phase3SurgeSec: 0,
    phase3SurgeMul: 1,
    phase3SpeedPermMul: 1,
    phase2AirDrones: 4,
    phase2DropTroopers: 0,
    phase3DropTroopers: 0,
    periodicIntervalSec: 6.5,
    periodicSpawnCount: 2,
    empRadius: 0,
    empCount: 0,
    empStunSec: 0,
    phase2EmpRadius: 0,
    phase2EmpCount: 0,
    phase2EmpStunSec: 0,
    phase2EmpIntervalSec: 0,
  },
  boss_emp: {
    id: 'boss_emp',
    classicRangeLabel: 'C7–C9',
    mazeRangeLabel: 'S11',
    accent: '#38bdf8',
    armorPct: 0.1,
    armorLayers: 0,
    initialShieldRatio: 0.2,
    phase2HpRatio: 0.5,
    phase3HpRatio: null,
    phase2ShieldRatio: 0,
    phase2ShieldDurSec: 0,
    phase2SpeedPermMul: 1.0,
    phase2SurgeSec: 3.5,
    phase2SurgeMul: 1.18,
    phase3SurgeSec: 0,
    phase3SurgeMul: 1,
    phase3SpeedPermMul: 1,
    phase2AirDrones: 0,
    phase2DropTroopers: 0,
    phase3DropTroopers: 0,
    periodicIntervalSec: 7.0,
    periodicSpawnCount: 0,
    empRadius: 2.8,
    empCount: 2,
    empStunSec: 2.5,
    phase2EmpRadius: 4.2,
    phase2EmpCount: 3,
    phase2EmpStunSec: 3.0,
    phase2EmpIntervalSec: 5.5,
  },
  boss_leviathan: {
    id: 'boss_leviathan',
    classicRangeLabel: 'C10, C15',
    mazeRangeLabel: 'S14',
    accent: '#ef4444',
    armorPct: 0.3,
    armorLayers: 2,
    initialShieldRatio: 0,
    phase2HpRatio: 0.66,
    phase3HpRatio: 0.33,
    phase2ShieldRatio: 0,
    phase2ShieldDurSec: 0,
    phase2SpeedPermMul: 1.0,
    phase2SurgeSec: 3.5,
    phase2SurgeMul: 1.28,
    phase3SurgeSec: 4.0,
    phase3SurgeMul: 1.35,
    phase3SpeedPermMul: 1.15,
    phase2AirDrones: 0,
    phase2DropTroopers: 3,
    phase3DropTroopers: 3,
    periodicIntervalSec: 0,
    periodicSpawnCount: 0,
    empRadius: 0,
    empCount: 0,
    empStunSec: 0,
    phase2EmpRadius: 0,
    phase2EmpCount: 0,
    phase2EmpStunSec: 0,
    phase2EmpIntervalSec: 0,
    strippedVariant: 'boss_leviathan_p2',
    stage3Variant: 'boss_leviathan_p3',
  },
  boss_dread_burrower: {
    id: 'boss_dread_burrower',
    classicRangeLabel: 'C11',
    mazeRangeLabel: 'S12',
    accent: '#f59e0b',
    armorPct: 0.25,
    armorLayers: 0,
    initialShieldRatio: 0,
    phase2HpRatio: DREAD_BURROWER_BURROW_HP_RATIO,
    phase3HpRatio: DREAD_BURROWER_SURFACE_HP_RATIO,
    phase2ShieldRatio: 0,
    phase2ShieldDurSec: 0,
    phase2SpeedPermMul: 1.0,
    phase2SurgeSec: 2.5,
    phase2SurgeMul: 1.15,
    phase3SurgeSec: 3.5,
    phase3SurgeMul: 1.25,
    phase3SpeedPermMul: 1.1,
    phase2AirDrones: 0,
    phase2DropTroopers: 0,
    phase3DropTroopers: 0,
    periodicIntervalSec: 0,
    periodicSpawnCount: 0,
    empRadius: 0,
    empCount: 0,
    empStunSec: 0,
    phase2EmpRadius: 0,
    phase2EmpCount: 0,
    phase2EmpStunSec: 0,
    phase2EmpIntervalSec: 0,
    burrowHpRatio: DREAD_BURROWER_BURROW_HP_RATIO,
    surfaceHpRatio: DREAD_BURROWER_SURFACE_HP_RATIO,
    exitSurfaceDist: DREAD_BURROWER_EXIT_SURFACE_DIST,
  },
  boss_sky_dreadnought: {
    id: 'boss_sky_dreadnought',
    classicRangeLabel: 'C12',
    mazeRangeLabel: 'S13',
    accent: '#0ea5e9',
    armorPct: 0.15,
    armorLayers: 0,
    initialShieldRatio: 0.15,
    phase2HpRatio: 0.5,
    phase3HpRatio: null,
    phase2ShieldRatio: 0,
    phase2ShieldDurSec: 0,
    phase2SpeedPermMul: 1.0,
    phase2SurgeSec: 3.5,
    phase2SurgeMul: 1.18,
    phase3SurgeSec: 0,
    phase3SurgeMul: 1,
    phase3SpeedPermMul: 1,
    phase2AirDrones: 2,
    phase2DropTroopers: 3,
    phase3DropTroopers: 0,
    periodicIntervalSec: 6.0,
    periodicSpawnCount: 2,
    empRadius: 0,
    empCount: 0,
    empStunSec: 0,
    phase2EmpRadius: 0,
    phase2EmpCount: 0,
    phase2EmpStunSec: 0,
    phase2EmpIntervalSec: 0,
  },
  boss_chrono_weaver: {
    id: 'boss_chrono_weaver',
    classicRangeLabel: 'C13–C14',
    mazeRangeLabel: 'S15',
    accent: '#a855f7',
    armorPct: 0.15,
    armorLayers: 0,
    initialShieldRatio: 0.15,
    phase2HpRatio: 0.6,
    phase3HpRatio: 0.3,
    phase2ShieldRatio: 0,
    phase2ShieldDurSec: 0,
    phase2SpeedPermMul: 1.0,
    phase2SurgeSec: 3.0,
    phase2SurgeMul: 1.15,
    phase3SurgeSec: 3.5,
    phase3SurgeMul: 1.2,
    phase3SpeedPermMul: 1,
    phase2AirDrones: 0,
    phase2DropTroopers: 0,
    phase3DropTroopers: 0,
    periodicIntervalSec: 0,
    periodicSpawnCount: 0,
    empRadius: 0,
    empCount: 0,
    empStunSec: 0,
    phase2EmpRadius: 0,
    phase2EmpCount: 0,
    phase2EmpStunSec: 0,
    phase2EmpIntervalSec: 0,
    chronoRewindTiles: CHRONO_REWIND_TILES,
    chronoHealRatio: CHRONO_HEAL_RATIO,
    chronoHasteRadius: CHRONO_ALLY_RADIUS,
    chronoHasteMul: CHRONO_ALLY_HASTE_MUL,
    chronoHasteSec: CHRONO_ALLY_HASTE_SEC,
  },
};

// ------------------------------------------------------------------
// 5-Band Progressive Introduction Curve
// ------------------------------------------------------------------
export type ProgressionBand = 1 | 2 | 3 | 4 | 5;

export interface EliteUnlockEntry {
  kind: Exclude<EnemyKind, BossKind>;
  unlockWave: number;
  every: number;
  minBand: ProgressionBand;
}

export const BANDED_ELITE_SCHEDULE: readonly EliteUnlockEntry[] = [
  { kind: 'armored', unlockWave: 4, every: 4, minBand: 2 },
  { kind: 'drop_carrier', unlockWave: 5, every: 6, minBand: 3 },
  { kind: 'splitter', unlockWave: 6, every: 5, minBand: 5 },
  { kind: 'shield_weaver', unlockWave: 7, every: 5, minBand: 4 },
  { kind: 'regen', unlockWave: 8, every: 5, minBand: 2 },
  { kind: 'burrower', unlockWave: 9, every: 6, minBand: 2 },
  { kind: 'medic', unlockWave: 11, every: 7, minBand: 3 },
  { kind: 'juggernaut', unlockWave: 13, every: 7, minBand: 4 },
];

const DAILY_ELITE_UNLOCKS: ReadonlyArray<{ kind: Exclude<EnemyKind, BossKind>; unlockWave: number; every: number }> = [
  { kind: 'armored', unlockWave: 3, every: 4 },
  { kind: 'drop_carrier', unlockWave: 5, every: 6 },
  { kind: 'regen', unlockWave: 6, every: 5 },
  { kind: 'shield_weaver', unlockWave: 7, every: 5 },
  { kind: 'burrower', unlockWave: 8, every: 6 },
  { kind: 'splitter', unlockWave: 9, every: 5 },
  { kind: 'medic', unlockWave: 10, every: 7 },
  { kind: 'juggernaut', unlockWave: 11, every: 7 },
];

const ENDLESS_ELITE_UNLOCKS: ReadonlyArray<{ kind: Exclude<EnemyKind, BossKind>; unlockWave: number; every: number }> = [
  { kind: 'armored', unlockWave: 4, every: 4 },
  { kind: 'regen', unlockWave: 6, every: 5 },
  { kind: 'drop_carrier', unlockWave: 7, every: 6 },
  { kind: 'burrower', unlockWave: 8, every: 5 },
  { kind: 'shield_weaver', unlockWave: 10, every: 5 },
  { kind: 'medic', unlockWave: 11, every: 7 },
  { kind: 'splitter', unlockWave: 13, every: 5 },
  { kind: 'juggernaut', unlockWave: 14, every: 7 },
];

export function getProgressionBand(sectorId: number, mode: GameMode = 'maze'): ProgressionBand {
  if (mode === 'classic') {
    const rank = getClassicMapOrderIndex(sectorId) + 1;
    if (rank <= 2) return 1;
    if (rank <= 4) return 2;
    if (rank <= 6) return 3;
    if (rank <= 8) return 4;
    return 5;
  }
  if (sectorId <= 0) return 5; // Daily (-1) & Endless (0) have custom wave schedules
  if (sectorId <= 3) return 1;
  if (sectorId <= 6) return 2;
  if (sectorId <= 9) return 3;
  if (sectorId <= 12) return 4;
  return 5;
}

export function getUnlockedElitesForContext(
  wave: number,
  sectorId: number,
  mode: GameMode = 'maze'
): Array<{ kind: Exclude<EnemyKind, BossKind>; unlockWave: number; every: number }> {
  if (mode !== 'classic' && sectorId === -1) {
    return DAILY_ELITE_UNLOCKS.filter((e) => wave >= e.unlockWave);
  }
  if (mode !== 'classic' && sectorId === 0) {
    return ENDLESS_ELITE_UNLOCKS.filter((e) => wave >= e.unlockWave);
  }
  const band = getProgressionBand(sectorId, mode);
  if (band <= 1) return [];
  return BANDED_ELITE_SCHEDULE.filter((e) => e.minBand <= band && wave >= e.unlockWave);
}

export function isArchetypeUnlockedInContext(
  kind: EnemyKind,
  wave: number,
  sectorId: number,
  mode: GameMode = 'maze'
): boolean {
  return getUnlockedElitesForContext(wave, sectorId, mode).some((e) => e.kind === kind);
}

export function getBossKindForLevel(
  sectorId: number,
  wave: number,
  mode: GameMode = 'maze',
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): BossKind {
  if (sectorId === WEEKLY_SECTOR_ID || (mode === 'classic' && Boolean(weeklyWeek))) {
    return getWeeklyStageSpec(weeklyWeek, weeklyStage ?? 0).bossKind;
  }
  if (sectorId === DAILY_SECTOR_ID || (mode === 'classic' && Boolean(dailyDate))) {
    return getDailyClassicSpec(dailyDate).bossKind;
  }
  if (mode === 'classic') {
    const rank = getClassicMapOrderIndex(sectorId) + 1;
    if (rank <= 3) return 'boss_titan';
    if (rank <= 6) return 'boss_matriarch';
    if (rank <= 9) return 'boss_emp';
    if (rank === 10) return 'boss_leviathan';
    if (rank === 11) return 'boss_dread_burrower';
    if (rank === 12) return 'boss_sky_dreadnought';
    if (rank <= 14) return 'boss_chrono_weaver';
    if (rank === 15) return 'boss_leviathan';
    if (rank === 16) return 'boss_dread_burrower';
    if (rank === 17) return 'boss_sky_dreadnought';
    if (rank === 18) return 'boss_chrono_weaver';
    if (rank === 19) return 'boss_emp';
    return 'boss_leviathan';
  }
  if (sectorId === 0) {
    const idx = Math.max(0, Math.floor(Math.max(1, wave) / 5) - 1);
    return BOSS_KINDS[idx % BOSS_KINDS.length];
  }
  if (sectorId <= 5) return 'boss_titan';
  if (sectorId <= 10) return 'boss_matriarch';
  if (sectorId === 11) return 'boss_emp';
  if (sectorId === 12) return 'boss_dread_burrower';
  if (sectorId === 13) return 'boss_sky_dreadnought';
  if (sectorId === 14) return 'boss_leviathan';
  return 'boss_chrono_weaver';
}

export function getBossWaveKinds(
  sectorId: number,
  wave: number,
  difficulty: DifficultyId = 'normal',
  mode: GameMode = 'maze',
  doubleBoss = false,
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): BossKind[] {
  const isWeekly = sectorId === WEEKLY_SECTOR_ID || (mode === 'classic' && Boolean(weeklyWeek));
  const primary = getBossKindForLevel(sectorId, wave, mode, dailyDate, weeklyWeek, weeklyStage);
  if (sectorId !== 0 && difficulty === 'insane') {
    return [primary, INSANE_DUAL_BOSS_PARTNER[primary]];
  }
  if (isWeekly && doubleBoss) {
    return [primary, INSANE_DUAL_BOSS_PARTNER[primary]];
  }
  if (sectorId !== 0 && doubleBoss) {
    return [primary, primary];
  }
  return [primary];
}

export function getMiniBossKindForWave(
  wave: number,
  sectorId: number,
  baseTotalWaves: number,
  difficulty: DifficultyId = 'normal',
  mode: GameMode = 'maze'
): { kind: MiniBossKind; count: number } | null {
  if (mode !== 'classic' && sectorId === 0) {
    if (wave >= 8 && wave % 5 === 3) {
      const idx = Math.floor((wave - 8) / 5) % MINI_BOSS_KINDS.length;
      return { kind: MINI_BOSS_KINDS[idx], count: wave >= 23 ? 2 : 1 };
    }
    return null;
  }
  if (sectorId <= 0 || !Number.isFinite(baseTotalWaves)) return null;

  const sectorRank =
    mode === 'classic' ? getClassicMapOrderIndex(sectorId) : Math.max(0, sectorId - 1);

  // C19 (Obsidian Vault) guarantees all 3 mini-bosses across Normal, Hard, and Insane
  if (mode === 'classic' && sectorId === 19) {
    if (difficulty === 'normal') {
      if (wave === 9) return { kind: 'phase_stalker', count: 1 };
      if (wave === 15) return { kind: 'bile_carrier', count: 1 };
      if (wave === 20) return { kind: 'aegis_walker', count: 1 };
      return null;
    }
    if (difficulty === 'hard' && wave === 15) {
      return { kind: MINI_BOSS_KINDS[(sectorRank + 2) % MINI_BOSS_KINDS.length], count: 1 };
    }
  }

  if (difficulty === 'normal') return null;

  if (difficulty === 'hard') {
    if (wave === baseTotalWaves + 1) {
      return { kind: MINI_BOSS_KINDS[sectorRank % MINI_BOSS_KINDS.length], count: 1 };
    }
    if (wave === baseTotalWaves + 3) {
      return { kind: MINI_BOSS_KINDS[(sectorRank + 1) % MINI_BOSS_KINDS.length], count: 1 };
    }
    return null;
  }

  // Insane: mid-battle mini-boss + 3 escalations across the +10 extra waves
  const midWave = Math.max(6, Math.floor(baseTotalWaves * 0.65));
  if (wave === midWave) {
    return { kind: MINI_BOSS_KINDS[sectorRank % MINI_BOSS_KINDS.length], count: 1 };
  }
  if (wave === baseTotalWaves + 1) {
    return { kind: MINI_BOSS_KINDS[(sectorRank + 1) % MINI_BOSS_KINDS.length], count: 1 };
  }
  if (wave === baseTotalWaves + 4) {
    return { kind: MINI_BOSS_KINDS[(sectorRank + 2) % MINI_BOSS_KINDS.length], count: 1 };
  }
  if (wave === baseTotalWaves + 7) {
    return { kind: MINI_BOSS_KINDS[(sectorRank + 3) % MINI_BOSS_KINDS.length], count: 2 };
  }
  return null;
}

export function getArchetypeCodexBandLabel(kind: EnemyKind): string | null {
  switch (kind) {
    case 'armored':
      return 'C3–C4 · S4–S6';
    case 'drop_carrier':
      return 'C5–C6 · S7–S9';
    case 'shield_weaver':
      return 'C7–C8 · S10–S12';
    case 'splitter':
      return 'C9–C10 · S13–S15';
    case 'regen':
    case 'burrower':
      return 'C3+ · S4+';
    case 'medic':
      return 'C5+ · S7+';
    case 'juggernaut':
      return 'C7+ · S10+';
    case 'phase_stalker':
    case 'bile_carrier':
    case 'aegis_walker':
      return 'HARD · INSANE · EX';
    default:
      return null;
  }
}

export function getArchetypeFirstUnlockWave(kind: EnemyKind): number | null {
  const found = BANDED_ELITE_SCHEDULE.find((e) => e.kind === kind);
  return found?.unlockWave ?? null;
}

// ------------------------------------------------------------------
// Damage / Shield / Carapace / Boss Phase Pure Simulation Helpers
// ------------------------------------------------------------------
export interface ShieldedDamageResult {
  totalDealt: number;
  hpDealt: number;
  shieldDealt: number;
  armorDealt: number;
  shieldBroken: boolean;
  armorShattered: boolean;
  killed: boolean;
}

export function applyShieldedDamage(
  enemy: Enemy,
  rawDmg: number,
  isBurn = false,
  armorIgnorePct = 0
): ShieldedDamageResult {
  const out: ShieldedDamageResult = {
    totalDealt: 0,
    hpDealt: 0,
    shieldDealt: 0,
    armorDealt: 0,
    shieldBroken: false,
    armorShattered: false,
    killed: false,
  };
  if (enemy.dead || rawDmg <= 0) return out;

  // Any damage resets Shield Weaver regeneration delay.
  if (enemy.shieldRegenDelay > 0 && enemy.shieldRegenRate > 0) {
    enemy.shieldDelayTimer = enemy.shieldRegenDelay;
  }

  let remaining = rawDmg;

  // 1. Energy Shield absorbs damage first (burn also drains shield and keeps delay reset).
  if (enemy.shield > 0) {
    const abs = Math.min(enemy.shield, remaining);
    enemy.shield = Math.max(0, enemy.shield - abs);
    remaining -= abs;
    out.shieldDealt = abs;
    out.totalDealt += abs;
    if (enemy.shield <= 0) {
      out.shieldBroken = true;
    }
    if (remaining <= 0) return out;
  }

  // 2. Direct hit damage reduction via armor / armorPct (burn bypasses carapace & armor).
  let effectiveHit = remaining;
  if (!isBurn) {
    const basePct = Math.max(0, Math.min(0.9, enemy.armorPct));
    const armorFactor = armorIgnorePct > 0 ? 1 - Math.max(0, Math.min(1, armorIgnorePct)) : 1;
    const clampedPct = basePct * armorFactor;
    const effArmor = Math.max(0, enemy.armor) * armorFactor;
    effectiveHit = Math.max(1, Math.round(remaining * (1 - clampedPct) - effArmor));
  }

  // 3. Breakable outer carapace shell (Armored Husk) absorbs direct hits before HP.
  if (!isBurn && enemy.armorHp > 0) {
    const prevArmor = enemy.armorHp;
    if (effectiveHit >= prevArmor) {
      enemy.armorHp = 0;
      out.armorDealt = prevArmor;
      out.totalDealt += prevArmor;
      out.armorShattered = true;
      enemy.armorBroken = true;
      enemy.armor = 0;
      enemy.armorPct = 0;
      if ((enemy.strippedSpeedMul ?? 1) > 1) {
        enemy.speed = +(enemy.speed * (enemy.strippedSpeedMul ?? 1)).toFixed(3);
      }
      if (enemy.kind === 'armored') {
        enemy.visualVariant = 'armored_stripped';
      }
      effectiveHit = Math.max(0, effectiveHit - prevArmor);
    } else {
      enemy.armorHp -= effectiveHit;
      out.armorDealt = effectiveHit;
      out.totalDealt += effectiveHit;
      return out;
    }
  }

  // 4. Apply remaining damage to HP.
  if (effectiveHit > 0) {
    const prevHp = Math.max(0, enemy.hp);
    enemy.hp -= effectiveHit;
    const hpDealt = Math.min(prevHp, effectiveHit);
    out.hpDealt = hpDealt;
    out.totalDealt += hpDealt;
    if (enemy.hp <= 0) {
      out.killed = true;
    }
  }

  return out;
}

export function stepEnemyShield(
  enemy: Enemy,
  dt: number
): { rechargedFromZero: boolean; expired: boolean } {
  let rechargedFromZero = false;
  let expired = false;
  if ((enemy.shieldFlash ?? 0) > 0) {
    enemy.shieldFlash = Math.max(0, (enemy.shieldFlash ?? 0) - dt);
  }
  if ((enemy.shieldExpireTimer ?? 0) > 0) {
    enemy.shieldExpireTimer = Math.max(0, (enemy.shieldExpireTimer ?? 0) - dt);
    if (enemy.shieldExpireTimer <= 0 && enemy.shield > 0) {
      enemy.shield = 0;
      expired = true;
    }
  }
  if (enemy.maxShield > 0 && enemy.shieldRegenRate > 0 && enemy.shield < enemy.maxShield) {
    if (enemy.shieldDelayTimer > 0) {
      enemy.shieldDelayTimer = Math.max(0, enemy.shieldDelayTimer - dt);
    } else {
      const wasZero = enemy.shield <= 0;
      enemy.shield = Math.min(enemy.maxShield, enemy.shield + enemy.maxShield * enemy.shieldRegenRate * dt);
      if (wasZero && enemy.shield > 0) {
        rechargedFromZero = true;
        enemy.shieldFlash = 0.35;
      }
    }
  }
  return { rechargedFromZero, expired };
}

export function stepPhaseStalker(
  enemy: Enemy,
  dt: number
): { enteredPhase: boolean; exitedPhase: boolean } {
  if (enemy.kind !== 'phase_stalker' || enemy.dead) {
    return { enteredPhase: false, exitedPhase: false };
  }
  // Freeze pauses entering phase, while an already active phase still counts down to expire.
  if (!enemy.phaseActive && enemy.freezeTimer > 0) {
    return { enteredPhase: false, exitedPhase: false };
  }
  const timer = (enemy.phaseTimer ?? PHASE_STALKER_CYCLE_SEC) - dt;
  if (timer > 0) {
    enemy.phaseTimer = timer;
    return { enteredPhase: false, exitedPhase: false };
  }
  const nextActive = !enemy.phaseActive;
  enemy.phaseActive = nextActive;
  enemy.phaseTimer = nextActive ? PHASE_STALKER_DURATION_SEC : PHASE_STALKER_CYCLE_SEC;
  return { enteredPhase: nextActive, exitedPhase: !nextActive };
}

export function getPhaseStalkerDamageMod(
  enemy: Pick<Enemy, 'kind' | 'phaseActive'>,
  towerType: TowerId | undefined
): { immune: boolean; damageMul: number } {
  if (enemy.kind !== 'phase_stalker' || !enemy.phaseActive || !towerType) {
    return { immune: false, damageMul: 1 };
  }
  if (PHASE_KINETIC_TOWERS.has(towerType)) {
    return { immune: true, damageMul: 0 };
  }
  if (PHASE_ENERGY_TOWERS.has(towerType)) {
    return { immune: false, damageMul: PHASE_STALKER_ENERGY_DAMAGE_MUL };
  }
  return { immune: false, damageMul: 1 };
}

export function evaluateBileCarrierSporeCloud(
  enemy: Enemy,
  towers: Tower[]
): { triggeredCount: number; affectedTowers: Tower[]; radius: number } | null {
  if (enemy.kind !== 'bile_carrier' || enemy.dead || enemy.hp <= 0 || enemy.maxHp <= 0) {
    return null;
  }
  const ratio = enemy.hp / enemy.maxHp;
  let crossed = 0;
  for (let i = 0; i < BILE_CARRIER_THRESHOLDS.length; i++) {
    if (ratio <= BILE_CARRIER_THRESHOLDS[i]) crossed += 1;
  }
  const prev = enemy.sporeThresholdsTriggered ?? 0;
  if (crossed <= prev) return null;
  enemy.sporeThresholdsTriggered = crossed;

  const affectedTowers: Tower[] = [];
  for (let i = 0; i < towers.length; i++) {
    const tw = towers[i];
    if (tw.isTemp) continue;
    if (Math.hypot(tw.c + 0.5 - enemy.x, tw.r + 0.5 - enemy.y) <= BILE_SPORE_RADIUS) {
      tw.sporeSlowTimer = Math.max(tw.sporeSlowTimer ?? 0, BILE_SPORE_DURATION_SEC);
      affectedTowers.push(tw);
    }
  }
  return {
    triggeredCount: crossed - prev,
    affectedTowers,
    radius: BILE_SPORE_RADIUS,
  };
}

export function getTowerSporeSlowMul(tower: Pick<Tower, 'sporeSlowTimer'>): number {
  return (tower.sporeSlowTimer ?? 0) > 0 ? 1 - BILE_SPORE_SLOW_PCT : 1;
}

export function getAegisWalkerDamageMod(
  enemy: Pick<Enemy, 'kind'>,
  towerType: TowerId | undefined,
  isSplash = false
): { blocked: boolean; damageMul: number } {
  if (enemy.kind !== 'aegis_walker' || isSplash || !towerType || AEGIS_BYPASS_TOWERS.has(towerType)) {
    return { blocked: false, damageMul: 1 };
  }
  if (AEGIS_DIRECT_TOWERS.has(towerType)) {
    return { blocked: true, damageMul: AEGIS_WALKER_DIRECT_DAMAGE_MUL };
  }
  return { blocked: false, damageMul: 1 };
}

export function isEnemyBurrowed(enemy: Pick<Enemy, 'kind' | 'burrowed'>): boolean {
  return enemy.kind === 'boss_dread_burrower' && Boolean(enemy.burrowed);
}

export function canTowerTargetOrDamageBurrowed(
  towerType: TowerId | undefined,
  isSplash = false
): boolean {
  if (towerType) return BURROW_VULNERABLE_TOWERS.has(towerType);
  return isSplash;
}

export function checkDreadBurrowerExitSurface(enemy: Enemy, exitDistTiles: number): boolean {
  if (
    enemy.kind !== 'boss_dread_burrower' ||
    !enemy.burrowed ||
    enemy.dead ||
    exitDistTiles > DREAD_BURROWER_EXIT_SURFACE_DIST
  ) {
    return false;
  }
  enemy.burrowed = false;
  enemy.burrowSurfaced = true;
  enemy.phase3Triggered = true;
  const def = BOSS_DEFS.boss_dread_burrower;
  enemy.speed = +(enemy.speed * def.phase3SpeedPermMul).toFixed(3);
  enemy.enrageTimer = Math.max(enemy.enrageTimer ?? 0, def.phase3SurgeSec);
  return true;
}

export function getEnemyChronoHasteMul(enemy: Pick<Enemy, 'chronoHasteTimer'>): number {
  return (enemy.chronoHasteTimer ?? 0) > 0 ? CHRONO_ALLY_HASTE_MUL : 1;
}

export function applyChronoAllyHaste(
  boss: Pick<Enemy, 'x' | 'y'>,
  allies: Enemy[],
  radius = CHRONO_ALLY_RADIUS,
  durationSec = CHRONO_ALLY_HASTE_SEC
): Enemy[] {
  const hastened: Enemy[] = [];
  for (let i = 0; i < allies.length; i++) {
    const ally = allies[i];
    if (ally.dead || ally.kind === 'boss_chrono_weaver') continue;
    if (Math.hypot(ally.x - boss.x, ally.y - boss.y) <= radius) {
      ally.chronoHasteTimer = Math.max(ally.chronoHasteTimer ?? 0, durationSec);
      hastened.push(ally);
    }
  }
  return hastened;
}

export function rewindChronoWeaver(
  enemy: Enemy,
  ctx:
    | { mode: 'classic'; classicMap: ClassicMapConfig }
    | { mode: 'maze'; distField: number[][] | null; currentPath?: readonly GridPoint[] },
  tiles = CHRONO_REWIND_TILES
): { fromX: number; fromY: number; toX: number; toY: number; movedDist: number } {
  const fromX = enemy.x;
  const fromY = enemy.y;
  let remaining = Math.max(0, tiles);

  if (ctx.mode === 'classic') {
    const paths = ctx.classicMap.paths;
    const pIdx =
      typeof enemy.pathIndex === 'number' && enemy.pathIndex >= 0 && enemy.pathIndex < paths.length
        ? enemy.pathIndex
        : 0;
    const path = paths[pIdx];
    if (path && path.length > 0) {
      const wpIdx =
        typeof enemy.waypointIndex === 'number' && Number.isFinite(enemy.waypointIndex)
          ? Math.max(0, Math.min(path.length - 1, Math.floor(enemy.waypointIndex)))
          : 1;
      let prevIdx = Math.max(0, wpIdx - 1);
      let cx = enemy.x;
      let cy = enemy.y;
      while (remaining > 1e-6 && prevIdx >= 0) {
        const pt = path[prevIdx];
        const tx = pt.c + 0.5;
        const ty = pt.r + 0.5;
        const dx = tx - cx;
        const dy = ty - cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= remaining) {
          cx = tx;
          cy = ty;
          remaining -= dist;
          if (prevIdx === 0) break;
          prevIdx -= 1;
        } else if (dist > 0) {
          cx += (dx / dist) * remaining;
          cy += (dy / dist) * remaining;
          remaining = 0;
        }
      }
      enemy.x = Math.max(0.5, Math.min(COLS - 0.5, cx));
      enemy.y = Math.max(0.5, Math.min(ROWS - 0.5, cy));
      const nextWp = Math.min(path.length - 1, prevIdx + 1);
      enemy.waypointIndex = nextWp;
      const fwd = path[nextWp];
      if (fwd) {
        const fdx = fwd.c + 0.5 - enemy.x;
        const fdy = fwd.r + 0.5 - enemy.y;
        if (Math.hypot(fdx, fdy) > 0.001) {
          enemy.heading = Math.atan2(fdy, fdx);
        }
      }
    }
    return {
      fromX,
      fromY,
      toX: enemy.x,
      toY: enemy.y,
      movedDist: Math.hypot(enemy.x - fromX, enemy.y - fromY),
    };
  }

  // Maze mode: prefer explicit currentPath when enemy is near it, else walk up distField.
  const path = ctx.currentPath;
  if (path && path.length > 0) {
    let bestIdx = -1;
    let bestDistSq = 2.25; // within 1.5 tiles
    for (let i = 0; i < path.length; i++) {
      const dSq = (path[i].c + 0.5 - enemy.x) ** 2 + (path[i].r + 0.5 - enemy.y) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      let prevIdx = Math.max(0, bestIdx - 1);
      let cx = enemy.x;
      let cy = enemy.y;
      while (remaining > 1e-6 && prevIdx >= 0) {
        const pt = path[prevIdx];
        const tx = pt.c + 0.5;
        const ty = pt.r + 0.5;
        const dx = tx - cx;
        const dy = ty - cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= remaining) {
          cx = tx;
          cy = ty;
          remaining -= dist;
          if (prevIdx === 0) break;
          prevIdx -= 1;
        } else if (dist > 0) {
          cx += (dx / dist) * remaining;
          cy += (dy / dist) * remaining;
          remaining = 0;
        }
      }
      enemy.x = Math.max(0.5, Math.min(COLS - 0.5, cx));
      enemy.y = Math.max(0.5, Math.min(ROWS - 0.5, cy));
      const fwd = path[Math.min(path.length - 1, prevIdx + 1)];
      if (fwd) {
        const fdx = fwd.c + 0.5 - enemy.x;
        const fdy = fwd.r + 0.5 - enemy.y;
        if (Math.hypot(fdx, fdy) > 0.001) {
          enemy.heading = Math.atan2(fdy, fdx);
        }
      }
      return {
        fromX,
        fromY,
        toX: enemy.x,
        toY: enemy.y,
        movedDist: Math.hypot(enemy.x - fromX, enemy.y - fromY),
      };
    }
  }

  // Fallback maze rewind using distance field uphill walk toward SPAWN.
  const df = ctx.distField;
  if (df && df.length === ROWS) {
    let cc = Math.max(0, Math.min(COLS - 1, Math.floor(enemy.x)));
    let cr = Math.max(0, Math.min(ROWS - 1, Math.floor(enemy.y)));
    const steps = Math.max(1, Math.round(remaining));
    const dirs: ReadonlyArray<[number, number]> = [
      [0, -1],
      [-1, 0],
      [1, 0],
      [0, 1],
    ];
    for (let s = 0; s < steps; s++) {
      const curD = df[cr]?.[cc] ?? Infinity;
      if (!Number.isFinite(curD)) break;
      let bestC = cc;
      let bestR = cr;
      let bestSpawnDist = Infinity;
      for (let d = 0; d < 4; d++) {
        const nc = cc + dirs[d][0];
        const nr = cr + dirs[d][1];
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        if (df[nr]?.[nc] === curD + 1) {
          const sd = Math.hypot(nc - SPAWN.c, nr - SPAWN.r);
          if (sd < bestSpawnDist) {
            bestSpawnDist = sd;
            bestC = nc;
            bestR = nr;
          }
        }
      }
      if (bestC === cc && bestR === cr) break;
      cc = bestC;
      cr = bestR;
    }
    enemy.x = Math.max(0.5, Math.min(COLS - 0.5, cc + 0.5));
    enemy.y = Math.max(0.5, Math.min(ROWS - 0.5, cr + 0.5));
  } else {
    // Minimal safe clamp toward SPAWN when neither path nor distField is available
    const dx = SPAWN.c + 0.5 - enemy.x;
    const dy = SPAWN.r + 0.5 - enemy.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001) {
      const move = Math.min(dist, remaining);
      enemy.x = Math.max(0.5, Math.min(COLS - 0.5, enemy.x + (dx / dist) * move));
      enemy.y = Math.max(0.5, Math.min(ROWS - 0.5, enemy.y + (dy / dist) * move));
    }
  }
  return {
    fromX,
    fromY,
    toX: enemy.x,
    toY: enemy.y,
    movedDist: Math.hypot(enemy.x - fromX, enemy.y - fromY),
  };
}

export interface BossPhaseAction {
  triggered: boolean;
  stage: 2 | 3;
  armorShattered: boolean;
  shieldGranted: number;
  stunnedTowers: Tower[];
  empRadius: number;
  spawnAirDrones: number;
  dropTroopers: number;
  burrowedChanged?: 'burrow' | 'surface';
  chronoRewind?: boolean;
  chronoHealed?: number;
}

function stunNearestTowers(
  enemy: Pick<Enemy, 'x' | 'y'>,
  towers: Tower[],
  count: number,
  durationSec: number
): Tower[] {
  if (count <= 0 || durationSec <= 0) return [];
  const candidates = towers
    .filter((t) => !t.isTemp)
    .map((t) => ({
      tower: t,
      dist: Math.hypot(t.c + 0.5 - enemy.x, t.r + 0.5 - enemy.y),
    }))
    .sort((a, b) => a.dist - b.dist || a.tower.r - b.tower.r || a.tower.c - b.tower.c);
  return candidates.slice(0, count).map((item) => {
    item.tower.stunTimer = Math.max(item.tower.stunTimer ?? 0, durationSec);
    return item.tower;
  });
}

function stunTowersInRadius(
  enemy: Pick<Enemy, 'x' | 'y'>,
  towers: Tower[],
  radius: number,
  count: number,
  durationSec: number
): Tower[] {
  if (count <= 0 || durationSec <= 0) return [];
  const candidates = towers
    .filter((t) => !t.isTemp)
    .map((t) => ({
      tower: t,
      dist: Math.hypot(t.c + 0.5 - enemy.x, t.r + 0.5 - enemy.y),
    }))
    .filter((item) => item.dist <= radius)
    .sort((a, b) => a.dist - b.dist || a.tower.r - b.tower.r || a.tower.c - b.tower.c);
  return candidates.slice(0, count).map((item) => {
    item.tower.stunTimer = Math.max(item.tower.stunTimer ?? 0, durationSec);
    return item.tower;
  });
}

export function evaluateBossPhaseTransition(enemy: Enemy, towers: Tower[]): BossPhaseAction | null {
  if (!isBossKind(enemy.kind) || enemy.dead || enemy.hp <= 0) return null;
  const def = BOSS_DEFS[enemy.kind];
  const ratio = enemy.hp / enemy.maxHp;

  if (enemy.kind === 'boss_titan') {
    if (enemy.phase2Triggered || ratio > def.phase2HpRatio) return null;
    enemy.phase2Triggered = true;
    enemy.armorPct = 0;
    enemy.armorLayer = 0;
    enemy.armorBroken = true;
    enemy.visualVariant = def.strippedVariant;
    const shieldAmt = Math.round(enemy.maxHp * def.phase2ShieldRatio);
    enemy.shield = shieldAmt;
    enemy.maxShield = Math.max(enemy.maxShield, shieldAmt);
    enemy.shieldExpireTimer = def.phase2ShieldDurSec;
    enemy.shieldFlash = 0.4;
    enemy.speed = +(enemy.speed * def.phase2SpeedPermMul).toFixed(3);
    enemy.enrageTimer = def.phase2SurgeSec;
    return {
      triggered: true,
      stage: 2,
      armorShattered: true,
      shieldGranted: shieldAmt,
      stunnedTowers: [],
      empRadius: 0,
      spawnAirDrones: 0,
      dropTroopers: 0,
    };
  }

  if (enemy.kind === 'boss_matriarch') {
    if (enemy.phase2Triggered || ratio > def.phase2HpRatio) return null;
    enemy.phase2Triggered = true;
    enemy.enrageTimer = def.phase2SurgeSec;
    return {
      triggered: true,
      stage: 2,
      armorShattered: false,
      shieldGranted: 0,
      stunnedTowers: [],
      empRadius: 0,
      spawnAirDrones: def.phase2AirDrones,
      dropTroopers: 0,
    };
  }

  if (enemy.kind === 'boss_emp') {
    if (enemy.phase2Triggered || ratio > def.phase2HpRatio) return null;
    enemy.phase2Triggered = true;
    enemy.enrageTimer = def.phase2SurgeSec;
    enemy.empPulseRadius = def.phase2EmpRadius;
    enemy.empPulseCount = def.phase2EmpCount;
    enemy.empPulseStunSec = def.phase2EmpStunSec;
    enemy.empPulseInterval = def.phase2EmpIntervalSec;
    enemy.bossAbilityTimer = def.phase2EmpIntervalSec;
    const stunned = stunTowersInRadius(enemy, towers, def.phase2EmpRadius, def.phase2EmpCount, def.phase2EmpStunSec);
    // Guarantee at least nearest target hit if boss is right outside range of sparse layouts
    const finalStunned =
      stunned.length > 0 ? stunned : stunNearestTowers(enemy, towers, Math.min(2, def.phase2EmpCount), def.phase2EmpStunSec);
    return {
      triggered: true,
      stage: 2,
      armorShattered: false,
      shieldGranted: 0,
      stunnedTowers: finalStunned,
      empRadius: def.phase2EmpRadius,
      spawnAirDrones: 0,
      dropTroopers: 0,
    };
  }

  if (enemy.kind === 'boss_dread_burrower') {
    if (!enemy.phase2Triggered && ratio <= def.phase2HpRatio) {
      enemy.phase2Triggered = true;
      enemy.burrowTriggered = true;
      if (def.phase3HpRatio !== null && ratio <= def.phase3HpRatio) {
        enemy.phase3Triggered = true;
        enemy.burrowed = false;
        enemy.burrowSurfaced = true;
        enemy.speed = +(enemy.speed * def.phase3SpeedPermMul).toFixed(3);
        enemy.enrageTimer = def.phase3SurgeSec;
        return {
          triggered: true,
          stage: 3,
          armorShattered: false,
          shieldGranted: 0,
          stunnedTowers: [],
          empRadius: 0,
          spawnAirDrones: 0,
          dropTroopers: 0,
          burrowedChanged: 'surface',
        };
      }
      enemy.burrowed = true;
      enemy.enrageTimer = def.phase2SurgeSec;
      return {
        triggered: true,
        stage: 2,
        armorShattered: false,
        shieldGranted: 0,
        stunnedTowers: [],
        empRadius: 0,
        spawnAirDrones: 0,
        dropTroopers: 0,
        burrowedChanged: 'burrow',
      };
    }
    if (enemy.burrowed && def.phase3HpRatio !== null && !enemy.phase3Triggered && ratio <= def.phase3HpRatio) {
      enemy.phase3Triggered = true;
      enemy.burrowed = false;
      enemy.burrowSurfaced = true;
      enemy.speed = +(enemy.speed * def.phase3SpeedPermMul).toFixed(3);
      enemy.enrageTimer = def.phase3SurgeSec;
      return {
        triggered: true,
        stage: 3,
        armorShattered: false,
        shieldGranted: 0,
        stunnedTowers: [],
        empRadius: 0,
        spawnAirDrones: 0,
        dropTroopers: 0,
        burrowedChanged: 'surface',
      };
    }
    return null;
  }

  if (enemy.kind === 'boss_sky_dreadnought') {
    if (enemy.phase2Triggered || ratio > def.phase2HpRatio) return null;
    enemy.phase2Triggered = true;
    enemy.enrageTimer = def.phase2SurgeSec;
    return {
      triggered: true,
      stage: 2,
      armorShattered: false,
      shieldGranted: 0,
      stunnedTowers: [],
      empRadius: 0,
      spawnAirDrones: def.phase2AirDrones,
      dropTroopers: def.phase2DropTroopers,
    };
  }

  if (enemy.kind === 'boss_chrono_weaver') {
    let stage: 2 | 3 | null = null;
    if (!enemy.phase2Triggered && ratio <= def.phase2HpRatio) {
      enemy.phase2Triggered = true;
      stage = 2;
    } else if (def.phase3HpRatio !== null && !enemy.phase3Triggered && ratio <= def.phase3HpRatio) {
      enemy.phase3Triggered = true;
      stage = 3;
    }
    if (stage === null) return null;
    enemy.chronoRewindCount = (enemy.chronoRewindCount ?? 0) + 1;
    const prevHp = enemy.hp;
    const healAmt = Math.round(enemy.maxHp * (def.chronoHealRatio ?? CHRONO_HEAL_RATIO));
    enemy.hp = Math.min(enemy.maxHp, enemy.hp + healAmt);
    const actualHealed = Math.max(0, enemy.hp - prevHp);
    // Cleanse all negative status effects on temporal rewind
    enemy.slowTimer = 0;
    enemy.slowFactor = 0;
    enemy.freezeTimer = 0;
    enemy.burnTimer = 0;
    enemy.burnDps = 0;
    enemy.burnSource = undefined;
    enemy.acidTimer = 0;
    enemy.gravityTimer = 0;
    enemy.enrageTimer = stage === 3 ? def.phase3SurgeSec : def.phase2SurgeSec;
    return {
      triggered: true,
      stage,
      armorShattered: false,
      shieldGranted: 0,
      stunnedTowers: [],
      empRadius: 0,
      spawnAirDrones: 0,
      dropTroopers: 0,
      chronoRewind: true,
      chronoHealed: actualHealed,
    };
  }

  // boss_leviathan — 2 armor shedding thresholds (66% and 33% HP)
  let triggered = false;
  let stage: 2 | 3 = 2;
  let dropTroopers = 0;

  if (!enemy.phase2Triggered && ratio <= def.phase2HpRatio) {
    enemy.phase2Triggered = true;
    enemy.armorLayer = 1;
    enemy.armorPct = 0.15;
    enemy.visualVariant = def.strippedVariant;
    enemy.enrageTimer = def.phase2SurgeSec;
    dropTroopers += def.phase2DropTroopers;
    triggered = true;
    stage = 2;
  }

  if (def.phase3HpRatio !== null && !enemy.phase3Triggered && ratio <= def.phase3HpRatio) {
    enemy.phase3Triggered = true;
    enemy.armorLayer = 0;
    enemy.armorPct = 0;
    enemy.armorBroken = true;
    enemy.visualVariant = def.stage3Variant;
    enemy.enrageTimer = def.phase3SurgeSec;
    enemy.speed = +(enemy.speed * def.phase3SpeedPermMul).toFixed(3);
    dropTroopers += def.phase3DropTroopers;
    triggered = true;
    stage = 3;
  }

  if (!triggered) return null;
  return {
    triggered: true,
    stage,
    armorShattered: true,
    shieldGranted: 0,
    stunnedTowers: [],
    empRadius: 0,
    spawnAirDrones: 0,
    dropTroopers,
  };
}

export interface BossPeriodicAction {
  spawnSwarmlings: number;
  dropTroopers?: number;
  stunnedTowers: Tower[];
  empRadius: number;
}

export function stepBossPeriodicAbility(
  enemy: Enemy,
  dt: number,
  towers: Tower[]
): BossPeriodicAction | null {
  if (!isBossKind(enemy.kind) || enemy.dead || enemy.freezeTimer > 0) return null;
  const def = BOSS_DEFS[enemy.kind];
  const interval = enemy.empPulseInterval ?? def.periodicIntervalSec;
  if (interval <= 0) return null;

  enemy.bossAbilityTimer = (enemy.bossAbilityTimer ?? interval) - dt;
  if (enemy.bossAbilityTimer > 0) return null;
  enemy.bossAbilityTimer = interval;

  if (enemy.kind === 'boss_matriarch' && def.periodicSpawnCount > 0) {
    return {
      spawnSwarmlings: def.periodicSpawnCount,
      stunnedTowers: [],
      empRadius: 0,
    };
  }

  if (enemy.kind === 'boss_sky_dreadnought' && def.periodicSpawnCount > 0) {
    return {
      spawnSwarmlings: 0,
      dropTroopers: def.periodicSpawnCount,
      stunnedTowers: [],
      empRadius: 0,
    };
  }

  if (enemy.kind === 'boss_emp') {
    const radius = enemy.empPulseRadius ?? def.empRadius;
    const count = enemy.empPulseCount ?? def.empCount;
    const stunSec = enemy.empPulseStunSec ?? def.empStunSec;
    const stunned = stunTowersInRadius(enemy, towers, radius, count, stunSec);
    return {
      spawnSwarmlings: 0,
      stunnedTowers: stunned,
      empRadius: radius,
    };
  }

  return null;
}

export function getBossEnrageSpeedMul(
  enemy: Pick<Enemy, 'kind' | 'enrageTimer' | 'phase3Triggered'>
): number {
  if ((enemy.enrageTimer ?? 0) <= 0) return 1;
  if (isBossKind(enemy.kind)) {
    const def = BOSS_DEFS[enemy.kind];
    if (enemy.phase3Triggered && def.phase3SurgeMul > 1) {
      return def.phase3SurgeMul;
    }
    return def.phase2SurgeMul;
  }
  return 1.25;
}

// ------------------------------------------------------------------
// First-Encounter Threat Selection
// ------------------------------------------------------------------
export function pickFirstUnseenThreat(
  queue: ReadonlyArray<{ kind: EnemyKind }>,
  seen: ReadonlySet<ThreatKind>
): ThreatKind | null {
  // Prefer unseen boss first so players are warned about the boss archetype before the wave starts.
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i].kind;
    if (isBossKind(k) && !seen.has(k)) {
      return k;
    }
  }
  for (let i = 0; i < THREAT_KINDS.length; i++) {
    const tk = THREAT_KINDS[i];
    if (!seen.has(tk) && queue.some((spec) => spec.kind === tk)) {
      return tk;
    }
  }
  return null;
}
