import { getClassicMapOrderIndex } from './classic.ts';
import type {
  BarricadeTier,
  ClassicBarricade,
  ClassicMapConfig,
  Enemy,
  EnemyKind,
} from './types.ts';

export const BARRICADE_TIERS: readonly BarricadeTier[] = ['steel', 'titanium', 'energy'];
export const BARRICADE_PLACE_COOLDOWN_SEC = 12;
export const BARRICADE_MAX_EARLY = 2; // C1–C7 (1-based order 1..7)
export const BARRICADE_MAX_LATE = 3; // C8–C15 (1-based order 8..15)

export interface BarricadeDef {
  tier: BarricadeTier;
  level: 1 | 2 | 3;
  maxHp: number;
  buildCost: number;
  upgradeTo: BarricadeTier | null;
  upgradeCost: number | null;
  thornsPct: number;
  color: string;
}

export const BARRICADE_DEFS: Record<BarricadeTier, BarricadeDef> = {
  steel: {
    tier: 'steel',
    level: 1,
    maxHp: 220,
    buildCost: 25,
    upgradeTo: 'titanium',
    upgradeCost: 45,
    thornsPct: 0,
    color: '#eab308',
  },
  titanium: {
    tier: 'titanium',
    level: 2,
    maxHp: 520,
    buildCost: 70,
    upgradeTo: 'energy',
    upgradeCost: 65,
    thornsPct: 0,
    color: '#94a3b8',
  },
  energy: {
    tier: 'energy',
    level: 3,
    maxHp: 900,
    buildCost: 135,
    upgradeTo: null,
    upgradeCost: null,
    thornsPct: 0.35,
    color: '#38bdf8',
  },
};

export const ENEMY_BARRICADE_DPS: Readonly<Record<EnemyKind, number>> = {
  swarm: 8,
  fast: 12,
  burrower: 10,
  normal: 18,
  medic: 16,
  regen: 18,
  shield_weaver: 20,
  armored: 26,
  splitter: 24,
  tank: 42,
  juggernaut: 65,
  phase_stalker: 58,
  bile_carrier: 64,
  aegis_walker: 72,
  wasp: 0,
  drake: 0,
  drop_carrier: 0,
  boss_titan: 120,
  boss_matriarch: 115,
  boss_emp: 115,
  boss_leviathan: 160,
  boss_dread_burrower: 140,
  boss_sky_dreadnought: 0,
  boss_chrono_weaver: 130,
};

export interface BarricadeCostOptions {
  maxBonus?: number;
  costMul?: number;
  hpMul?: number;
  cooldownMul?: number;
}

export function isBarricadeTier(val: unknown): val is BarricadeTier {
  return val === 'steel' || val === 'titanium' || val === 'energy';
}

export function getBarricadeMaxHp(tier: BarricadeTier, hpMul = 1): number {
  const safeMul = Number.isFinite(hpMul) && hpMul > 0 ? hpMul : 1;
  return Math.max(1, Math.round(BARRICADE_DEFS[tier].maxHp * safeMul));
}

export function getBarricadePlaceCooldown(cooldownMul = 1): number {
  const safeMul = Number.isFinite(cooldownMul) && cooldownMul > 0 ? cooldownMul : 1;
  return Math.max(1, +(BARRICADE_PLACE_COOLDOWN_SEC * safeMul).toFixed(2));
}

export function getBarricadeBuildCost(tier: BarricadeTier, costMul = 1): number {
  const safeMul = Number.isFinite(costMul) && costMul > 0 ? costMul : 1;
  return Math.max(1, Math.round(BARRICADE_DEFS[tier].buildCost * safeMul));
}

export function getBarricadeUpgradeCost(tier: BarricadeTier, costMul = 1): number | null {
  const base = BARRICADE_DEFS[tier].upgradeCost;
  if (base === null) return null;
  const safeMul = Number.isFinite(costMul) && costMul > 0 ? costMul : 1;
  return Math.max(1, Math.round(base * safeMul));
}

export function getMaxBarricadesForClassicMap(mapId: number, maxBonus = 0): number {
  const rank = getClassicMapOrderIndex(mapId) + 1;
  const base = rank <= 7 ? BARRICADE_MAX_EARLY : BARRICADE_MAX_LATE;
  const bonus = Number.isFinite(maxBonus) && maxBonus > 0 ? Math.floor(maxBonus) : 0;
  return base + bonus;
}

export function isClassicRoadTile(map: ClassicMapConfig, c: number, r: number): boolean {
  for (let pi = 0; pi < map.paths.length; pi++) {
    const path = map.paths[pi];
    if (path.length === 0) continue;
    const first = path[0];
    const last = path[path.length - 1];
    if ((first.c === c && first.r === r) || (last.c === c && last.r === r)) {
      return false;
    }
  }
  for (let pi = 0; pi < map.paths.length; pi++) {
    const path = map.paths[pi];
    for (let i = 1; i < path.length - 1; i++) {
      if (path[i].c === c && path[i].r === r) return true;
    }
  }
  return false;
}

export function getBarricadeAt(
  barricades: readonly ClassicBarricade[],
  c: number,
  r: number
): ClassicBarricade | null {
  for (let i = 0; i < barricades.length; i++) {
    const b = barricades[i];
    if (b.hp > 0 && b.c === c && b.r === r) return b;
  }
  return null;
}

export function canEnemyBypassBarricade(
  enemy: Pick<Enemy, 'kind' | 'flying' | 'burrowed'>
): boolean {
  return (
    Boolean(enemy.flying) ||
    enemy.kind === 'burrower' ||
    (enemy.kind === 'boss_dread_burrower' && Boolean(enemy.burrowed))
  );
}

export function getEnemyBarricadeDps(kind: EnemyKind): number {
  return ENEMY_BARRICADE_DPS[kind] ?? 18;
}

export function placeBarricade(
  map: ClassicMapConfig,
  barricades: ClassicBarricade[],
  c: number,
  r: number,
  tier: BarricadeTier,
  gold: number,
  cooldown: number,
  opts?: BarricadeCostOptions
): {
  barricade: ClassicBarricade;
  nextGold: number;
  cost: number;
  nextCooldown: number;
} | null {
  if (!isBarricadeTier(tier)) return null;
  if (!isClassicRoadTile(map, c, r)) return null;
  if (getBarricadeAt(barricades, c, r)) return null;
  const maxActive = getMaxBarricadesForClassicMap(map.id, opts?.maxBonus ?? 0);
  const activeCount = barricades.filter((b) => b.hp > 0).length;
  if (activeCount >= maxActive) return null;
  if (cooldown > 0) return null;
  const buildCost = getBarricadeBuildCost(tier, opts?.costMul ?? 1);
  if (gold < buildCost) return null;
  const maxHp = getBarricadeMaxHp(tier, opts?.hpMul ?? 1);

  const barricade: ClassicBarricade = {
    c,
    r,
    tier,
    hp: maxHp,
    maxHp,
    hitFlash: 0,
  };
  barricades.push(barricade);
  return {
    barricade,
    nextGold: gold - buildCost,
    cost: buildCost,
    nextCooldown: getBarricadePlaceCooldown(opts?.cooldownMul ?? 1),
  };
}

export function upgradeBarricade(
  barricade: ClassicBarricade,
  gold: number,
  costMul = 1,
  hpMul = 1
): { nextTier: BarricadeTier; nextGold: number; cost: number } | null {
  const curDef = BARRICADE_DEFS[barricade.tier];
  const upgradeCost = getBarricadeUpgradeCost(barricade.tier, costMul);
  if (!curDef || !curDef.upgradeTo || upgradeCost === null) return null;
  if (gold < upgradeCost) return null;
  const nextDef = BARRICADE_DEFS[curDef.upgradeTo];
  const nextMaxHp = getBarricadeMaxHp(nextDef.tier, hpMul);
  barricade.tier = nextDef.tier;
  barricade.maxHp = nextMaxHp;
  barricade.hp = nextMaxHp;
  return {
    nextTier: nextDef.tier,
    nextGold: gold - upgradeCost,
    cost: upgradeCost,
  };
}

export function getBarricadeRepairCost(barricade: ClassicBarricade, costMul = 1): number {
  if (barricade.hp >= barricade.maxHp) return 0;
  const buildCost = getBarricadeBuildCost(barricade.tier, costMul);
  const missingRatio = Math.max(0, 1 - Math.max(0, barricade.hp) / Math.max(1, barricade.maxHp));
  return Math.max(5, Math.ceil(missingRatio * buildCost * 0.45));
}

export function repairBarricade(
  barricade: ClassicBarricade,
  gold: number,
  costMul = 1
): { nextGold: number; cost: number; healed: number } | null {
  const cost = getBarricadeRepairCost(barricade, costMul);
  if (cost <= 0 || gold < cost) return null;
  const healed = Math.max(0, barricade.maxHp - barricade.hp);
  barricade.hp = barricade.maxHp;
  return {
    nextGold: gold - cost,
    cost,
    healed,
  };
}

export function getBarricadeSalvageValue(
  barricade: ClassicBarricade,
  fullRefund = false,
  costMul = 1
): number {
  const buildCost = getBarricadeBuildCost(barricade.tier, costMul);
  if (fullRefund) return buildCost;
  const hpRatio = Math.max(0.2, Math.min(1, barricade.hp / Math.max(1, barricade.maxHp)));
  return Math.max(5, Math.floor(buildCost * 0.5 * hpRatio));
}

export function removeBarricade(
  barricades: ClassicBarricade[],
  c: number,
  r: number,
  fullRefund = false,
  costMul = 1
): { removed: ClassicBarricade; refund: number } | null {
  const idx = barricades.findIndex((b) => b.c === c && b.r === r);
  if (idx < 0) return null;
  const [removed] = barricades.splice(idx, 1);
  return {
    removed,
    refund: getBarricadeSalvageValue(removed, fullRefund, costMul),
  };
}

export function findBlockingBarricadeForEnemy(
  enemy: Pick<Enemy, 'kind' | 'flying' | 'burrowed' | 'x' | 'y' | 'pathIndex' | 'waypointIndex'>,
  map: ClassicMapConfig,
  barricades: readonly ClassicBarricade[]
): ClassicBarricade | null {
  if (barricades.length === 0 || canEnemyBypassBarricade(enemy)) return null;
  const curC = Math.floor(enemy.x);
  const curR = Math.floor(enemy.y);
  const onTile = getBarricadeAt(barricades, curC, curR);
  if (onTile) return onTile;

  const pathIdx =
    typeof enemy.pathIndex === 'number' &&
    enemy.pathIndex >= 0 &&
    enemy.pathIndex < map.paths.length
      ? enemy.pathIndex
      : 0;
  const path = map.paths[pathIdx];
  if (!path || path.length === 0) return null;
  const wpIdx =
    typeof enemy.waypointIndex === 'number' && enemy.waypointIndex >= 0
      ? Math.min(path.length - 1, Math.floor(enemy.waypointIndex))
      : 1;
  const wp = path[wpIdx];
  const nextBar = getBarricadeAt(barricades, wp.c, wp.r);
  if (nextBar && Math.hypot(wp.c + 0.5 - enemy.x, wp.r + 0.5 - enemy.y) <= 0.62) {
    return nextBar;
  }
  return null;
}

export function stepBarricadeCombat(
  enemy: Pick<Enemy, 'kind'>,
  barricade: ClassicBarricade,
  dt: number
): { barricadeDmg: number; thornsDmg: number; destroyed: boolean } {
  const safeDt = Math.max(0, dt);
  const dps = getEnemyBarricadeDps(enemy.kind);
  const barricadeDmg = dps * safeDt;
  if (barricadeDmg > 0) {
    barricade.hp = Math.max(0, barricade.hp - barricadeDmg);
    barricade.hitFlash = 0.12;
  }
  const def = BARRICADE_DEFS[barricade.tier];
  const thornsDmg = def.thornsPct > 0 ? barricadeDmg * def.thornsPct : 0;
  return {
    barricadeDmg,
    thornsDmg,
    destroyed: barricade.hp <= 0,
  };
}
