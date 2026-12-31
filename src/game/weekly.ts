import { CLASSIC_MAPS } from './classic.ts';
import { DAILY_BOSS_POOL, createMulberry32, hashSeedString } from './daily.ts';
import {
  WEEKLY_SECTOR_ID,
  type BaseElement,
  type BossKind,
  type ClassicMapConfig,
  type WeeklyMutatorId,
  type WeeklyProgressRecord,
} from './types.ts';

export { WEEKLY_SECTOR_ID };
export const WEEKLY_STAGE_COUNT = 3;
export const WEEKLY_REWARD_STARS = 2;
export const WEEKLY_STAGE_WAVES = [10, 12, 14] as const;
export const WEEKLY_SPLASH_BASE_TOWERS: readonly BaseElement[] = [
  'mortar',
  'seismic_thumper',
  'sam',
];

export interface WeeklyMutatorDef {
  id: WeeklyMutatorId;
  allowedBaseTowers: readonly BaseElement[] | null;
  barricadeLimitBonus: number;
  barricadeCostMul: number;
  doubleBoss: boolean;
  hpMul: number;
  speedMul: number;
  rewardMul: number;
  startGoldBonus: number;
}

export const WEEKLY_MUTATORS: readonly WeeklyMutatorDef[] = [
  {
    id: 'splash_fortress',
    allowedBaseTowers: WEEKLY_SPLASH_BASE_TOWERS,
    barricadeLimitBonus: 2,
    barricadeCostMul: 0.7,
    doubleBoss: false,
    hpMul: 1.0,
    speedMul: 1.0,
    rewardMul: 1.05,
    startGoldBonus: 30,
  },
  {
    id: 'twin_bosses',
    allowedBaseTowers: null,
    barricadeLimitBonus: 0,
    barricadeCostMul: 1.0,
    doubleBoss: true,
    hpMul: 1.05,
    speedMul: 1.0,
    rewardMul: 1.1,
    startGoldBonus: 35,
  },
  {
    id: 'blitz_waves',
    allowedBaseTowers: null,
    barricadeLimitBonus: 0,
    barricadeCostMul: 1.0,
    doubleBoss: false,
    hpMul: 0.95,
    speedMul: 1.24,
    rewardMul: 1.35,
    startGoldBonus: 25,
  },
];

export interface WeeklyStageSpec {
  weekKey: string;
  stageIndex: number; // 0..2
  mapId: number;
  mapCode: string;
  mapIndex: number;
  bossKind: BossKind;
  mutator: WeeklyMutatorDef;
  config: ClassicMapConfig;
}

export interface WeeklyOdysseySpec {
  weekKey: string;
  seed: number;
  mutator: WeeklyMutatorDef;
  stages: readonly [WeeklyStageSpec, WeeklyStageSpec, WeeklyStageSpec];
}

const weeklyCache = new Map<string, WeeklyOdysseySpec>();

/**
 * Returns UTC ISO-8601 week key in format `YYYY-Www` (e.g. `2026-W53`).
 * Uses the standard ISO Thursday rule so week boundaries start on Monday 00:00 UTC.
 */
export function getUtcIsoWeekKey(now: Date | number = new Date()): string {
  const src = typeof now === 'number' ? new Date(now) : now;
  const d = new Date(Date.UTC(src.getUTCFullYear(), src.getUTCMonth(), src.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function isValidIsoWeekKey(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const m = /^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$/.exec(val);
  if (!m) return false;
  const year = Number(m[1]);
  const week = Number(m[2]);
  if (!Number.isInteger(year) || year < 1970 || year > 9999) return false;
  // ISO Thursday of week `week` in `year`: Jan 4 is always in week 1
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const mondayW1 = new Date(jan4.getTime());
  mondayW1.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));
  const targetThursday = new Date(mondayW1.getTime());
  targetThursday.setUTCDate(mondayW1.getUTCDate() + (week - 1) * 7 + 3);
  return getUtcIsoWeekKey(targetThursday) === val;
}

export function getWeeklySeed(weekKey: string): number {
  return hashSeedString(`sector-zero-weekly:${weekKey}`);
}

function parseIsoWeekCoords(weekKey: string): { year: number; week: number } {
  const m = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!m) return { year: 2026, week: 1 };
  return { year: Number(m[1]), week: Number(m[2]) };
}

export function getWeeklyOdysseySpec(weekKeyInput?: string): WeeklyOdysseySpec {
  const weekKey = isValidIsoWeekKey(weekKeyInput) ? weekKeyInput : getUtcIsoWeekKey();
  const cached = weeklyCache.get(weekKey);
  if (cached) return cached;

  const seed = getWeeklySeed(weekKey);
  const rng = createMulberry32(seed);
  const { year, week } = parseIsoWeekCoords(weekKey);
  const mutator = WEEKLY_MUTATORS[(year * 53 + week) % WEEKLY_MUTATORS.length];

  const easyPool = CLASSIC_MAPS.slice(0, 7); // C1–C7
  const midPool = CLASSIC_MAPS.slice(7, 14); // C8–C14
  const hardPool = CLASSIC_MAPS.slice(14, 20); // C15–C20
  const pools = [easyPool, midPool, hardPool] as const;
  const baseHps = [1.05, 1.45, 2.05] as const;
  const baseGolds = [110, 140, 175] as const;

  // Shuffle boss pool deterministically for 3 distinct stage bosses
  const bossPool = DAILY_BOSS_POOL.slice();
  for (let i = bossPool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = bossPool[i];
    bossPool[i] = bossPool[j];
    bossPool[j] = tmp;
  }

  const stageList: WeeklyStageSpec[] = [];
  for (let i = 0; i < WEEKLY_STAGE_COUNT; i++) {
    const pool = pools[i];
    const map = pool[Math.floor(rng() * pool.length)];
    const mapIndex = CLASSIC_MAPS.findIndex((m) => m.id === map.id);
    const totalWaves = WEEKLY_STAGE_WAVES[i];
    const hpMult = +(baseHps[i] * mutator.hpMul).toFixed(2);
    const startGold = Math.round(baseGolds[i] + mutator.startGoldBonus);
    const config: ClassicMapConfig = {
      ...map,
      id: WEEKLY_SECTOR_ID,
      code: 'WK',
      name: 'Weekly Odyssey',
      subtitle: `${weekKey} · ${i + 1}/${WEEKLY_STAGE_COUNT}`,
      wavesBeforeBoss: totalWaves - 1,
      totalWaves,
      doubleBoss: mutator.doubleBoss || map.doubleBoss,
      hpMult,
      startGold,
    };
    stageList.push({
      weekKey,
      stageIndex: i,
      mapId: map.id,
      mapCode: map.code,
      mapIndex: mapIndex >= 0 ? mapIndex : 0,
      bossKind: bossPool[i % bossPool.length],
      mutator,
      config,
    });
  }

  const spec: WeeklyOdysseySpec = {
    weekKey,
    seed,
    mutator,
    stages: [stageList[0], stageList[1], stageList[2]],
  };
  weeklyCache.set(weekKey, spec);
  return spec;
}

export function getWeeklyStageSpec(weekKey?: string, stageIndex = 0): WeeklyStageSpec {
  const idx = Math.max(0, Math.min(WEEKLY_STAGE_COUNT - 1, Math.floor(stageIndex)));
  return getWeeklyOdysseySpec(weekKey).stages[idx];
}

export function isTowerAllowedInWeekly(type: BaseElement, weekKey?: string): boolean {
  const allowed = getWeeklyOdysseySpec(weekKey).mutator.allowedBaseTowers;
  if (!allowed) return true;
  return allowed.includes(type);
}

export function getWeeklyBarricadeModifiers(weekKey?: string): {
  limitBonus: number;
  costMul: number;
} {
  const mut = getWeeklyOdysseySpec(weekKey).mutator;
  return {
    limitBonus: mut.barricadeLimitBonus,
    costMul: mut.barricadeCostMul,
  };
}

export function sanitizeWeeklyProgress(raw: unknown): WeeklyProgressRecord | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<WeeklyProgressRecord>;
  if (!isValidIsoWeekKey(r.weekKey)) return undefined;
  const clearedStages =
    typeof r.clearedStages === 'number' && Number.isFinite(r.clearedStages)
      ? Math.max(0, Math.min(WEEKLY_STAGE_COUNT, Math.floor(r.clearedStages)))
      : 0;
  const rewardClaimed = Boolean(r.rewardClaimed) && clearedStages >= WEEKLY_STAGE_COUNT;
  return {
    weekKey: r.weekKey,
    clearedStages,
    rewardClaimed,
  };
}

export function isBetterWeeklyProgress(
  candidate: WeeklyProgressRecord,
  current: WeeklyProgressRecord | undefined
): boolean {
  if (!current) return true;
  if (candidate.weekKey > current.weekKey) return true;
  if (candidate.weekKey < current.weekKey) return false;
  if (candidate.clearedStages !== current.clearedStages) {
    return candidate.clearedStages > current.clearedStages;
  }
  return candidate.rewardClaimed && !current.rewardClaimed;
}

export function weeklyProgressEqual(
  a: WeeklyProgressRecord | undefined,
  b: WeeklyProgressRecord | undefined
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    a.weekKey === b.weekKey &&
    a.clearedStages === b.clearedStages &&
    a.rewardClaimed === b.rewardClaimed
  );
}

export function mergeWeeklyProgress(
  a: WeeklyProgressRecord | undefined,
  b: WeeklyProgressRecord | undefined
): WeeklyProgressRecord | undefined {
  const ca = sanitizeWeeklyProgress(a);
  const cb = sanitizeWeeklyProgress(b);
  if (!ca) return cb;
  if (!cb) return ca;
  if (ca.weekKey > cb.weekKey) return ca;
  if (cb.weekKey > ca.weekKey) return cb;
  const clearedStages = Math.max(ca.clearedStages, cb.clearedStages);
  const rewardClaimed =
    clearedStages >= WEEKLY_STAGE_COUNT && (ca.rewardClaimed || cb.rewardClaimed);
  return {
    weekKey: ca.weekKey,
    clearedStages,
    rewardClaimed,
  };
}

export function applyWeeklyStageClear(
  prev: WeeklyProgressRecord | undefined,
  weekKeyInput: string,
  stageIndex: number
): {
  next: WeeklyProgressRecord;
  newlyClaimedReward: boolean;
  rewardStarsDelta: number;
} {
  const weekKey = isValidIsoWeekKey(weekKeyInput) ? weekKeyInput : getUtcIsoWeekKey();
  const stageNum = Math.max(1, Math.min(WEEKLY_STAGE_COUNT, Math.floor(stageIndex) + 1));
  const cleanPrev = sanitizeWeeklyProgress(prev);
  const sameWeek = cleanPrev && cleanPrev.weekKey === weekKey;
  const clearedStages = sameWeek
    ? Math.min(WEEKLY_STAGE_COUNT, Math.max(cleanPrev.clearedStages, stageNum))
    : Math.min(WEEKLY_STAGE_COUNT, stageNum);
  const alreadyClaimed = sameWeek ? cleanPrev.rewardClaimed : false;
  const newlyClaimedReward = clearedStages >= WEEKLY_STAGE_COUNT && !alreadyClaimed;
  const rewardClaimed = alreadyClaimed || newlyClaimedReward;
  return {
    next: { weekKey, clearedStages, rewardClaimed },
    newlyClaimedReward,
    rewardStarsDelta: newlyClaimedReward ? WEEKLY_REWARD_STARS : 0,
  };
}
