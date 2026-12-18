import {
  CELL_EMPTY,
  CELL_OBSTACLE,
  COLS,
  EXIT,
  ROWS,
  SPAWN,
  type CellValue,
  type SectorConfig,
} from './types.ts';

export const SECTORS: SectorConfig[] = [
  {
    id: 1,
    code: '01',
    name: 'Dust Outpost',
    subtitle: 'Martian perimeter · 2 rock pillars',
    wavesBeforeBoss: 9,
    totalWaves: 10,
    doubleBoss: false,
    hpMult: 1.0,
    startGold: 55,
    bgColor: '#271a14',
    plateColor: '#2f2019',
    gridLine: '#422c22',
    accent: '#f97316',
    obstacleStyle: 'rock',
    obstacles: [
      { c: 3, r: 7 },
      { c: 6, r: 7 },
    ],
  },
  {
    id: 2,
    code: '02',
    name: 'Derelict Deck',
    subtitle: 'Cargo hull · Staggered bulkheads',
    wavesBeforeBoss: 14,
    totalWaves: 15,
    doubleBoss: false,
    hpMult: 1.12,
    startGold: 60,
    bgColor: '#1e242b',
    plateColor: '#252c35',
    gridLine: '#343f4d',
    accent: '#94a3b8',
    obstacleStyle: 'bulkhead',
    obstacles: [
      { c: 0, r: 5 },
      { c: 1, r: 5 },
      { c: 2, r: 5 },
      { c: 3, r: 5 },
      { c: 4, r: 5 },
      { c: 5, r: 9 },
      { c: 6, r: 9 },
      { c: 7, r: 9 },
      { c: 8, r: 9 },
      { c: 9, r: 9 },
    ],
  },
  {
    id: 3,
    code: '03',
    name: 'Cryo Trench',
    subtitle: 'Glacial fissure · Twin ice ridges',
    wavesBeforeBoss: 16,
    totalWaves: 17,
    doubleBoss: false,
    hpMult: 1.24,
    startGold: 65,
    bgColor: '#0f1f2e',
    plateColor: '#14283b',
    gridLine: '#1f3e59',
    accent: '#0ea5e9',
    obstacleStyle: 'ice',
    obstacles: [
      { c: 3, r: 5 },
      { c: 3, r: 6 },
      { c: 3, r: 7 },
      { c: 3, r: 8 },
      { c: 3, r: 9 },
      { c: 6, r: 5 },
      { c: 6, r: 6 },
      { c: 6, r: 7 },
      { c: 6, r: 8 },
      { c: 6, r: 9 },
    ],
  },
  {
    id: 4,
    code: '04',
    name: 'Acid Marsh',
    subtitle: 'Toxic basin · 4 bio-craters',
    wavesBeforeBoss: 17,
    totalWaves: 18,
    doubleBoss: false,
    hpMult: 1.36,
    startGold: 70,
    bgColor: '#162118',
    plateColor: '#1c2b1f',
    gridLine: '#2a412f',
    accent: '#84cc16',
    obstacleStyle: 'crater',
    obstacles: [
      { c: 2, r: 4 },
      { c: 3, r: 4 },
      { c: 6, r: 6 },
      { c: 7, r: 6 },
      { c: 2, r: 9 },
      { c: 3, r: 9 },
      { c: 6, r: 11 },
      { c: 7, r: 11 },
    ],
  },
  {
    id: 5,
    code: '05',
    name: 'Hive Core',
    subtitle: 'Volcanic spire · Tight choke + Dual Boss',
    wavesBeforeBoss: 19,
    totalWaves: 20,
    doubleBoss: true,
    hpMult: 1.5,
    startGold: 80,
    bgColor: '#231214',
    plateColor: '#2c171a',
    gridLine: '#47252a',
    accent: '#ef4444',
    obstacleStyle: 'hive',
    obstacles: [
      { c: 0, r: 7 },
      { c: 1, r: 7 },
      { c: 2, r: 7 },
      { c: 3, r: 7 },
      { c: 6, r: 7 },
      { c: 7, r: 7 },
      { c: 8, r: 7 },
      { c: 9, r: 7 },
    ],
  },
];

export const ENDLESS_BIOME: SectorConfig = {
  id: 0,
  code: 'EX',
  name: 'Endless Breach',
  subtitle: 'Unending Xenos Assault',
  wavesBeforeBoss: 0,
  totalWaves: Infinity,
  doubleBoss: false,
  hpMult: 1.0,
  startGold: 60,
  bgColor: '#141920',
  plateColor: '#1a212a',
  gridLine: '#2a3544',
  accent: '#f59e0b',
  obstacleStyle: 'bulkhead',
  obstacles: [
    { c: 2, r: 7 },
    { c: 7, r: 7 },
  ],
};

export function getSectorConfig(sectorId: number): SectorConfig {
  if (!sectorId || sectorId === 0) return ENDLESS_BIOME;
  return SECTORS.find((s) => s.id === sectorId) || SECTORS[0];
}

export function createGridForSector(sectorId: number): CellValue[][] {
  const grid: CellValue[][] = [];
  for (let r = 0; r < ROWS; r++) {
    grid.push(new Array<CellValue>(COLS).fill(CELL_EMPTY));
  }
  const sector = getSectorConfig(sectorId);
  for (let i = 0; i < sector.obstacles.length; i++) {
    const obs = sector.obstacles[i];
    if (
      obs.c >= 0 &&
      obs.c < COLS &&
      obs.r >= 0 &&
      obs.r < ROWS &&
      !(obs.c === SPAWN.c && obs.r === SPAWN.r) &&
      !(obs.c === EXIT.c && obs.r === EXIT.r)
    ) {
      grid[obs.r][obs.c] = CELL_OBSTACLE;
    }
  }
  return grid;
}
