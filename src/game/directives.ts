import { CELL_WALL, COLS, DAILY_SECTOR_ID, ROWS, type CellValue, type DirectiveId, type TargetMode } from './types.ts';

export const CAMPAIGN_DIRECTIVE_WAVES = [4, 9, 14, 19] as const;
export const DAILY_DIRECTIVE_WAVES = [4, 8] as const;
export const ENDLESS_DIRECTIVE_INTERVAL = 4;
export const FIELD_REPAIR_IMMEDIATE_LIVES = 3;

export const DIRECTIVE_IDS: readonly DirectiveId[] = [
  'cryo_shatter',
  'fortified_fire',
  'kinetic_overdrive',
  'sky_watch',
  'fusion_rebate',
  'bounty_hunter',
  'thermal_burn',
  'emp_surge',
  'field_repair',
  'range_optics',
];

export type DirectiveCategory = 'offense' | 'economy' | 'tactical';

export interface DirectiveDef {
  id: DirectiveId;
  icon: string;
  accent: string;
  category: DirectiveCategory;
}

export const DIRECTIVE_DEFS: Record<DirectiveId, DirectiveDef> = {
  cryo_shatter: { id: 'cryo_shatter', icon: '❄', accent: '#38bdf8', category: 'offense' },
  fortified_fire: { id: 'fortified_fire', icon: '⛨', accent: '#f59e0b', category: 'tactical' },
  kinetic_overdrive: { id: 'kinetic_overdrive', icon: '»', accent: '#fb923c', category: 'offense' },
  sky_watch: { id: 'sky_watch', icon: '▲', accent: '#0ea5e9', category: 'offense' },
  fusion_rebate: { id: 'fusion_rebate', icon: '◈', accent: '#fde047', category: 'economy' },
  bounty_hunter: { id: 'bounty_hunter', icon: '◆', accent: '#f59e0b', category: 'economy' },
  thermal_burn: { id: 'thermal_burn', icon: '♨', accent: '#f97316', category: 'offense' },
  emp_surge: { id: 'emp_surge', icon: '⚡', accent: '#7dd3fc', category: 'tactical' },
  field_repair: { id: 'field_repair', icon: '✚', accent: '#22c55e', category: 'tactical' },
  range_optics: { id: 'range_optics', icon: '◎', accent: '#a78bfa', category: 'tactical' },
};

export interface DirectiveModifiers {
  cryoShatterMul: number;
  fortifiedWallDmgPerWall: number;
  fortifiedWallMaxBonus: number;
  fireRateMul: number;
  airRangeMul: number;
  airDamageMul: number;
  fusionBonusGold: number;
  bountyKillInterval: number;
  bountyKillGold: number;
  burnDurMul: number;
  burnDpsMul: number;
  empFreezeBonusSec: number;
  bossHealLives: number;
  rangeMul: number;
}

export function isDirectiveId(val: unknown): val is DirectiveId {
  return typeof val === 'string' && DIRECTIVE_IDS.includes(val as DirectiveId);
}

export function isDirectiveMilestoneWave(
  wave: number,
  sectorId: number,
  totalWaves: number
): boolean {
  if (wave <= 0) return false;
  if (sectorId !== 0 && wave >= totalWaves) return false;
  if (sectorId === DAILY_SECTOR_ID) {
    return (DAILY_DIRECTIVE_WAVES as readonly number[]).includes(wave);
  }
  if (sectorId === 0) {
    return wave % ENDLESS_DIRECTIVE_INTERVAL === 0;
  }
  return (CAMPAIGN_DIRECTIVE_WAVES as readonly number[]).includes(wave);
}

export function shouldOfferDirective(
  clearedWave: number,
  sectorId: number,
  totalWaves: number,
  taken: readonly DirectiveId[]
): boolean {
  if (clearedWave <= 0) return false;
  if (sectorId !== 0 && clearedWave >= totalWaves) return false;
  if (taken.length >= DIRECTIVE_IDS.length) return false;
  let milestones = 0;
  if (sectorId === DAILY_SECTOR_ID) {
    milestones = DAILY_DIRECTIVE_WAVES.filter((w) => w <= clearedWave && w < totalWaves).length;
  } else if (sectorId === 0) {
    milestones = Math.floor(clearedWave / ENDLESS_DIRECTIVE_INTERVAL);
  } else {
    milestones = CAMPAIGN_DIRECTIVE_WAVES.filter((w) => w <= clearedWave && w < totalWaves).length;
  }
  return milestones > taken.length;
}

export function rollDirectiveChoices(
  taken: readonly DirectiveId[],
  count = 3,
  rng: () => number = Math.random
): DirectiveId[] {
  const takenSet = new Set(taken);
  const pool = DIRECTIVE_IDS.filter((id) => !takenSet.has(id));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function computeDirectiveModifiers(active: readonly DirectiveId[]): DirectiveModifiers {
  const set = new Set(active);
  return {
    cryoShatterMul: set.has('cryo_shatter') ? 1.2 : 1,
    fortifiedWallDmgPerWall: set.has('fortified_fire') ? 0.06 : 0,
    fortifiedWallMaxBonus: set.has('fortified_fire') ? 0.24 : 0,
    fireRateMul: set.has('kinetic_overdrive') ? 1.15 : 1,
    airRangeMul: set.has('sky_watch') ? 1.2 : 1,
    airDamageMul: set.has('sky_watch') ? 1.15 : 1,
    fusionBonusGold: set.has('fusion_rebate') ? 15 : 0,
    bountyKillInterval: set.has('bounty_hunter') ? 3 : 0,
    bountyKillGold: set.has('bounty_hunter') ? 1 : 0,
    burnDurMul: set.has('thermal_burn') ? 1.5 : 1,
    burnDpsMul: set.has('thermal_burn') ? 1.25 : 1,
    empFreezeBonusSec: set.has('emp_surge') ? 0.8 : 0,
    bossHealLives: set.has('field_repair') ? 1 : 0,
    rangeMul: set.has('range_optics') ? 1.12 : 1,
  };
}

export function getFortifiedWallDamageMul(
  grid: CellValue[][],
  c: number,
  r: number,
  mods: DirectiveModifiers
): number {
  if (mods.fortifiedWallDmgPerWall <= 0) return 1;
  let walls = 0;
  if (c > 0 && grid[r]?.[c - 1] === CELL_WALL) walls += 1;
  if (c + 1 < COLS && grid[r]?.[c + 1] === CELL_WALL) walls += 1;
  if (r > 0 && grid[r - 1]?.[c] === CELL_WALL) walls += 1;
  if (r + 1 < ROWS && grid[r + 1]?.[c] === CELL_WALL) walls += 1;
  return 1 + Math.min(mods.fortifiedWallMaxBonus, walls * mods.fortifiedWallDmgPerWall);
}

export function getEffectiveTowerRange(
  baseRange: number,
  targets: TargetMode,
  mods: DirectiveModifiers,
  targetFlying?: boolean
): number {
  let range = baseRange * mods.rangeMul;
  if (targetFlying === true || (targetFlying === undefined && targets === 'air')) {
    range *= mods.airRangeMul;
  }
  return range;
}
