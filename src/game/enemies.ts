import { getClassicMapOrderIndex } from './classic.ts';
import { getDailySeed, getUtcDateString } from './daily.ts';
import type {
  BossKind,
  Enemy,
  EnemyKind,
  EnemySpriteVariant,
  GameMode,
  ThreatKind,
  Tower,
} from './types.ts';

export const BOSS_KINDS: readonly BossKind[] = [
  'boss_titan',
  'boss_matriarch',
  'boss_emp',
  'boss_leviathan',
];

export const THREAT_KINDS: readonly ThreatKind[] = [
  'armored',
  'drop_carrier',
  'shield_weaver',
  'splitter',
  'boss_titan',
  'boss_matriarch',
  'boss_emp',
  'boss_leviathan',
];

export function isBossKind(kind: EnemyKind): kind is BossKind {
  return (
    kind === 'boss_titan' ||
    kind === 'boss_matriarch' ||
    kind === 'boss_emp' ||
    kind === 'boss_leviathan'
  );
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
// 4 Unique Boss Definitions (SSOT for Simulation & Codex)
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
    mazeRangeLabel: 'S11–S13',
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
    classicRangeLabel: 'C10',
    mazeRangeLabel: 'S14–S15',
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
  dailyDate?: string
): BossKind {
  if (mode === 'classic') {
    const rank = getClassicMapOrderIndex(sectorId) + 1;
    if (rank <= 3) return 'boss_titan';
    if (rank <= 6) return 'boss_matriarch';
    if (rank <= 9) return 'boss_emp';
    return 'boss_leviathan';
  }
  if (sectorId === -1) {
    const seed = getDailySeed(dailyDate ?? getUtcDateString());
    return BOSS_KINDS[seed % BOSS_KINDS.length];
  }
  if (sectorId === 0) {
    const idx = Math.max(0, Math.floor(Math.max(1, wave) / 5) - 1);
    return BOSS_KINDS[idx % BOSS_KINDS.length];
  }
  if (sectorId <= 5) return 'boss_titan';
  if (sectorId <= 10) return 'boss_matriarch';
  if (sectorId <= 13) return 'boss_emp';
  return 'boss_leviathan';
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

export interface BossPhaseAction {
  triggered: boolean;
  stage: 2 | 3;
  armorShattered: boolean;
  shieldGranted: number;
  stunnedTowers: Tower[];
  empRadius: number;
  spawnAirDrones: number;
  dropTroopers: number;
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
    if (enemy.kind === 'boss_leviathan') {
      return enemy.phase3Triggered ? def.phase3SurgeMul : def.phase2SurgeMul;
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
