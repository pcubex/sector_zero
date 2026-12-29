import { CLASSIC_MAPS } from './classic.ts';
import { computeDistanceField, reconstructPath } from './pathfinding.ts';
import {
  CELL_EMPTY,
  CELL_OBSTACLE,
  COLS,
  DAILY_SECTOR_ID,
  EXIT,
  MAZE_DRAFT_ELEMENTS,
  PODS_PER_DRAFT,
  ROWS,
  SPAWN,
  type BaseElement,
  type BossKind,
  type CellValue,
  type ClassicMapConfig,
  type EnemyKind,
  type GridPoint,
  type ObstacleStyle,
  type SectorConfig,
} from './types.ts';

export { DAILY_SECTOR_ID };
export const DAILY_TOTAL_WAVES = 12;

export const DAILY_BOSS_POOL: readonly BossKind[] = [
  'boss_titan',
  'boss_matriarch',
  'boss_emp',
  'boss_leviathan',
  'boss_dread_burrower',
  'boss_sky_dreadnought',
  'boss_chrono_weaver',
];

export type DailyModifierId =
  | 'armored_vanguard'
  | 'aerial_assault'
  | 'rapid_swarm'
  | 'bounty_surge'
  | 'war_chest'
  | 'fortified_horde';

export interface DailyModifierDef {
  id: DailyModifierId;
  hpMul: number;
  speedMul: number;
  startGoldBonus: number;
  rewardMul: number;
  featuredEnemy?: Exclude<EnemyKind, BossKind>;
  extraAir?: boolean;
}

export const DAILY_MODIFIERS: readonly DailyModifierDef[] = [
  {
    id: 'armored_vanguard',
    hpMul: 1.08,
    speedMul: 1.0,
    startGoldBonus: 20,
    rewardMul: 1.05,
    featuredEnemy: 'armored',
  },
  {
    id: 'aerial_assault',
    hpMul: 1.0,
    speedMul: 1.04,
    startGoldBonus: 25,
    rewardMul: 1.05,
    extraAir: true,
  },
  {
    id: 'rapid_swarm',
    hpMul: 0.94,
    speedMul: 1.12,
    startGoldBonus: 20,
    rewardMul: 1.05,
    featuredEnemy: 'fast',
  },
  {
    id: 'bounty_surge',
    hpMul: 1.15,
    speedMul: 1.05,
    startGoldBonus: 0,
    rewardMul: 1.25,
  },
  {
    id: 'war_chest',
    hpMul: 1.12,
    speedMul: 1.0,
    startGoldBonus: 45,
    rewardMul: 1.0,
  },
  {
    id: 'fortified_horde',
    hpMul: 1.1,
    speedMul: 0.98,
    startGoldBonus: 30,
    rewardMul: 1.1,
    featuredEnemy: 'shield_weaver',
  },
];

export interface DailyClassicSpec {
  date: string;
  seed: number;
  mapId: number;
  mapCode: string;
  mapIndex: number;
  modifier: DailyModifierDef;
  bossKind: BossKind;
  config: ClassicMapConfig;
}

const dailyClassicCache = new Map<string, DailyClassicSpec>();

interface DailyBiomePalette {
  style: ObstacleStyle;
  bgColor: string;
  plateColor: string;
  gridLine: string;
  accent: string;
}

const DAILY_BIOMES: readonly DailyBiomePalette[] = [
  {
    style: 'rock',
    bgColor: '#241b16',
    plateColor: '#2d221c',
    gridLine: '#423228',
    accent: '#f97316',
  },
  {
    style: 'bulkhead',
    bgColor: '#1a2129',
    plateColor: '#222b35',
    gridLine: '#323f4e',
    accent: '#94a3b8',
  },
  {
    style: 'ice',
    bgColor: '#12202b',
    plateColor: '#182b3a',
    gridLine: '#254157',
    accent: '#38bdf8',
  },
  {
    style: 'crater',
    bgColor: '#162015',
    plateColor: '#1d2b1c',
    gridLine: '#2b4029',
    accent: '#84cc16',
  },
  {
    style: 'hive',
    bgColor: '#211319',
    plateColor: '#2b1820',
    gridLine: '#452433',
    accent: '#fb7185',
  },
];

export interface DailySectorSpec {
  date: string;
  seed: number;
  biomeKey: ObstacleStyle;
  config: SectorConfig;
  powerNodes: GridPoint[];
  initialPathLen: number;
}

const dailyCache = new Map<string, DailySectorSpec>();

export function getUtcDateString(now: Date | number = new Date()): string {
  const d = typeof now === 'number' ? new Date(now) : now;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isValidUtcDateString(val: unknown): val is string {
  if (typeof val !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const ms = Date.parse(`${val}T00:00:00Z`);
  if (!Number.isFinite(ms)) return false;
  return getUtcDateString(ms) === val;
}

export function hashSeedString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailySeed(dateStr: string): number {
  return hashSeedString(`sector-zero-daily:${dateStr}`);
}

function makeEmptyGrid(): CellValue[][] {
  const grid: CellValue[][] = [];
  for (let r = 0; r < ROWS; r++) {
    grid.push(new Array<CellValue>(COLS).fill(CELL_EMPTY));
  }
  return grid;
}

function isProtectedTile(c: number, r: number): boolean {
  if (c === SPAWN.c && r === SPAWN.r) return true;
  if (c === EXIT.c && r === EXIT.r) return true;
  // Keep spawn/exit immediate approaches open
  if (r <= 1 && Math.abs(c - SPAWN.c) <= 1) return true;
  if (r >= ROWS - 2 && Math.abs(c - EXIT.c) <= 1) return true;
  return false;
}

function getPathLen(grid: CellValue[][]): number {
  const dist = computeDistanceField(grid);
  if (!Number.isFinite(dist[SPAWN.r][SPAWN.c])) return -1;
  const path = reconstructPath(dist, SPAWN.c, SPAWN.r);
  if (!path) return -1;
  return Math.max(0, path.length - 1);
}

function shuffleInPlace<T>(arr: T[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

export function generateDailySector(dateStr?: string): DailySectorSpec {
  const date = isValidUtcDateString(dateStr) ? dateStr : getUtcDateString();
  const cached = dailyCache.get(date);
  if (cached) return cached;

  const seed = getDailySeed(date);
  const rng = createMulberry32(seed);
  const biome = DAILY_BIOMES[Math.floor(rng() * DAILY_BIOMES.length)];
  const targetObs = 10 + Math.floor(rng() * 5); // 10..14

  const grid = makeEmptyGrid();
  const obstacles: GridPoint[] = [];

  const tryAddObstacle = (c: number, r: number): boolean => {
    if (c < 0 || c >= COLS || r < 2 || r > 12) return false;
    if (isProtectedTile(c, r) || grid[r][c] !== CELL_EMPTY) return false;
    grid[r][c] = CELL_OBSTACLE;
    const len = getPathLen(grid);
    if (len < 0) {
      grid[r][c] = CELL_EMPTY;
      return false;
    }
    obstacles.push({ c, r });
    return true;
  };

  // Seed deterministic chicanes across col 5 so the path always bends around obstacles (>= 16 steps)
  const topChicaneRow = 4 + Math.floor(rng() * 3); // 4..6
  const botChicaneRow = 8 + Math.floor(rng() * 3); // 8..10
  const topSpan = 1 + Math.floor(rng() * 2); // 1..2 extra lateral blocks
  const botSpan = 1 + Math.floor(rng() * 2);
  const topDir = rng() < 0.5 ? -1 : 1;
  const botDir = -topDir;

  tryAddObstacle(SPAWN.c, topChicaneRow);
  for (let i = 1; i <= topSpan && obstacles.length < targetObs; i++) {
    tryAddObstacle(SPAWN.c + topDir * i, topChicaneRow);
  }

  tryAddObstacle(SPAWN.c, botChicaneRow);
  for (let i = 1; i <= botSpan && obstacles.length < targetObs; i++) {
    tryAddObstacle(SPAWN.c + botDir * i, botChicaneRow);
  }

  // Fill remaining obstacles across interior rows via seeded Fisher-Yates
  const candidates: GridPoint[] = [];
  for (let r = 2; r <= 12; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isProtectedTile(c, r) && grid[r][c] === CELL_EMPTY) {
        candidates.push({ c, r });
      }
    }
  }
  shuffleInPlace(candidates, rng);
  for (let i = 0; i < candidates.length && obstacles.length < targetObs; i++) {
    tryAddObstacle(candidates[i].c, candidates[i].r);
  }

  // Guarantee path length >= 16 even on unusual seeds
  let initialPathLen = getPathLen(grid);
  if (initialPathLen < 16) {
    for (let r = 2; r <= 12 && initialPathLen < 16; r++) {
      if (tryAddObstacle(SPAWN.c, r)) {
        initialPathLen = getPathLen(grid);
      }
    }
  }
  if (initialPathLen < 16) {
    // Fallback: replace last obstacle with a guaranteed col-5 detour block
    const popped = obstacles.pop();
    if (popped) grid[popped.r][popped.c] = CELL_EMPTY;
    for (let r = 3; r <= 11 && initialPathLen < 16; r++) {
      if (tryAddObstacle(SPAWN.c, r)) {
        initialPathLen = getPathLen(grid);
      }
    }
  }

  // Deterministically pick 2..3 Power Nodes on empty interior tiles
  const nodeCount = 2 + Math.floor(rng() * 2); // 2..3
  const nodeCandidates: GridPoint[] = [];
  for (let r = 3; r <= 11; r++) {
    for (let c = 1; c <= 8; c++) {
      if (grid[r][c] === CELL_EMPTY && !isProtectedTile(c, r)) {
        nodeCandidates.push({ c, r });
      }
    }
  }
  shuffleInPlace(nodeCandidates, rng);
  const powerNodes: GridPoint[] = [];
  for (let pass = 0; pass < 2 && powerNodes.length < nodeCount; pass++) {
    const minDist = pass === 0 ? 3 : 1;
    for (let i = 0; i < nodeCandidates.length && powerNodes.length < nodeCount; i++) {
      const pt = nodeCandidates[i];
      if (powerNodes.some((n) => n.c === pt.c && n.r === pt.r)) continue;
      if (powerNodes.every((n) => Math.abs(n.c - pt.c) + Math.abs(n.r - pt.r) >= minDist)) {
        powerNodes.push(pt);
      }
    }
  }

  const config: SectorConfig = {
    id: DAILY_SECTOR_ID,
    code: 'DL',
    name: `Daily Sector`,
    subtitle: date,
    wavesBeforeBoss: DAILY_TOTAL_WAVES - 1,
    totalWaves: DAILY_TOTAL_WAVES,
    doubleBoss: false,
    hpMult: 1.25,
    startGold: 70,
    bgColor: biome.bgColor,
    plateColor: biome.plateColor,
    gridLine: biome.gridLine,
    accent: biome.accent,
    obstacleStyle: biome.style,
    obstacles,
  };

  const spec: DailySectorSpec = {
    date,
    seed,
    biomeKey: biome.style,
    config,
    powerNodes,
    initialPathLen,
  };
  dailyCache.set(date, spec);
  return spec;
}

export function getDailySectorConfig(dateStr?: string): SectorConfig {
  return generateDailySector(dateStr).config;
}

export function getDailyPowerNodes(dateStr?: string): readonly GridPoint[] {
  return generateDailySector(dateStr).powerNodes;
}

export function rollDailyDraftQueue(dateStr: string, wave: number): BaseElement[] {
  const rng = createMulberry32(hashSeedString(`daily-draft:${dateStr}:${wave}`));
  const q: BaseElement[] = [];
  for (let i = 0; i < PODS_PER_DRAFT; i++) {
    q.push(MAZE_DRAFT_ELEMENTS[Math.floor(rng() * MAZE_DRAFT_ELEMENTS.length)]);
  }
  return q;
}

export function rollDailyDraftLevels(
  dateStr: string,
  wave: number,
  podVeteranChance: number
): number[] {
  const rng = createMulberry32(hashSeedString(`daily-draft-lv:${dateStr}:${wave}`));
  const lv: number[] = [];
  for (let i = 0; i < PODS_PER_DRAFT; i++) {
    lv.push(podVeteranChance > 0 && rng() < podVeteranChance ? 2 : 1);
  }
  return lv;
}

export function getDailyDirectiveRng(dateStr: string, wave: number): () => number {
  return createMulberry32(hashSeedString(`daily-dir:${dateStr}:${wave}`));
}

export function getDailyClassicSpec(dateStr?: string): DailyClassicSpec {
  const date = isValidUtcDateString(dateStr) ? dateStr : getUtcDateString();
  const cached = dailyClassicCache.get(date);
  if (cached) return cached;

  const seed = getDailySeed(date);
  const rng = createMulberry32(seed);
  const mapIndex = Math.floor(rng() * CLASSIC_MAPS.length);
  const map = CLASSIC_MAPS[mapIndex];
  const modifier = DAILY_MODIFIERS[Math.floor(rng() * DAILY_MODIFIERS.length)];
  const bossKind = DAILY_BOSS_POOL[seed % DAILY_BOSS_POOL.length];

  const baseHp = 1.15 + mapIndex * 0.02;
  const hpMult = +(baseHp * modifier.hpMul).toFixed(2);
  const startGold = Math.round(115 + mapIndex * 2 + modifier.startGoldBonus);

  const config: ClassicMapConfig = {
    ...map,
    id: DAILY_SECTOR_ID,
    code: 'DL',
    name: 'Daily Sector',
    subtitle: date,
    wavesBeforeBoss: DAILY_TOTAL_WAVES - 1,
    totalWaves: DAILY_TOTAL_WAVES,
    doubleBoss: false,
    hpMult,
    startGold,
  };

  const spec: DailyClassicSpec = {
    date,
    seed,
    mapId: map.id,
    mapCode: map.code,
    mapIndex,
    modifier,
    bossKind,
    config,
  };
  dailyClassicCache.set(date, spec);
  return spec;
}

export function getDailyClassicConfig(dateStr?: string): ClassicMapConfig {
  return getDailyClassicSpec(dateStr).config;
}
