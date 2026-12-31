import {
  CELL_EMPTY,
  CELL_OBSTACLE,
  COLS,
  ROWS,
  type CellValue,
  type ClassicBuildPad,
  type ClassicMapConfig,
  type ClassicPadType,
  type Enemy,
  type GridPoint,
  type Tower,
  type TowerId,
} from './types.ts';

export const CLASSIC_HIGH_GROUND_RANGE_MUL = 1.2;
export const CLASSIC_HIGH_GROUND_SPLASH_MUL = 0.85;
export const CLASSIC_LOW_GROUND_SPLASH_MUL = 1.2;
export const CLASSIC_LOW_GROUND_RANGE_MUL = 0.9;
export const CLASSIC_OVERCHARGE_RATE_MUL = 1.15;
export const CLASSIC_DEBRIS_DEFAULT_COST = 50;
export const CLASSIC_DEBRIS_MIN_COST = 40;
export const CLASSIC_DEBRIS_MAX_COST = 70;

export const HIGH_GROUND_RANGE_TOWERS: ReadonlySet<TowerId> = new Set<TowerId>([
  'gatling',
  'railgun',
  'laser',
  'plasma',
  'sam',
  'ion_beam',
  'flak_storm',
  'sky_shield',
]);

export const TERRAIN_SPLASH_TOWERS: ReadonlySet<TowerId> = new Set<TowerId>([
  'seismic_thumper',
  'acid_mist',
  'gravity_well',
  'mortar',
  'napalm_siege',
  'thermite_mortar',
]);

export const LOW_GROUND_RANGE_PENALTY_TOWERS: ReadonlySet<TowerId> = new Set<TowerId>([
  'laser',
  'ion_beam',
  'railgun',
  'plasma',
  'gatling',
  'sam',
]);

function expandOrthogonalPath(corners: readonly GridPoint[]): GridPoint[] {
  if (corners.length === 0) return [];
  const out: GridPoint[] = [{ c: corners[0].c, r: corners[0].r }];
  for (let i = 1; i < corners.length; i++) {
    const prev = corners[i - 1];
    const next = corners[i];
    const dc = next.c - prev.c;
    const dr = next.r - prev.r;
    if (dc !== 0 && dr !== 0) {
      throw new Error(
        `Classic map path corner (${prev.c},${prev.r}) -> (${next.c},${next.r}) is not orthogonal`
      );
    }
    const steps = Math.abs(dc) + Math.abs(dr);
    const sc = Math.sign(dc);
    const sr = Math.sign(dr);
    for (let s = 1; s <= steps; s++) {
      out.push({ c: prev.c + sc * s, r: prev.r + sr * s });
    }
  }
  return out;
}

export const CLASSIC_MAPS: ClassicMapConfig[] = [
  // ---- 1 PORTAL (C1–C3)
  {
    id: 1,
    code: 'C1',
    name: 'S-Corridor',
    subtitle: 'Single breach · Winding kill-zone',
    wavesBeforeBoss: 11,
    totalWaves: 12,
    doubleBoss: false,
    hpMult: 1.0,
    startGold: 95,
    bgColor: '#271a14',
    plateColor: '#2f2019',
    gridLine: '#422c22',
    accent: '#f97316',
    obstacleStyle: 'rock',
    paths: [
      expandOrthogonalPath([
        { c: 1, r: 0 },
        { c: 1, r: 2 },
        { c: 8, r: 2 },
        { c: 8, r: 6 },
        { c: 1, r: 6 },
        { c: 1, r: 10 },
        { c: 8, r: 10 },
        { c: 8, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 3, r: 1 },
      { c: 5, r: 1 },
      { c: 6, r: 1 },
      { c: 2, r: 3 },
      { c: 7, r: 3 },
      { c: 2, r: 4 },
      { c: 4, r: 4, type: 'overcharge', powerNode: true },
      { c: 6, r: 4, type: 'high_ground' },
      { c: 9, r: 4 },
      { c: 3, r: 5 },
      { c: 5, r: 5 },
      { c: 3, r: 7 },
      { c: 6, r: 7 },
      { c: 3, r: 8 },
      { c: 5, r: 8, type: 'overcharge', powerNode: true },
      { c: 7, r: 8, type: 'high_ground' },
      { c: 4, r: 9 },
      { c: 6, r: 9 },
      { c: 4, r: 12 },
      { c: 6, r: 12 },
    ],
    obstacles: [
      { c: 0, r: 4 },
      { c: 9, r: 1 },
      { c: 0, r: 12 },
      { c: 2, r: 13 },
      { c: 9, r: 8 },
    ],
  },
  {
    id: 6,
    code: 'C2',
    name: 'Spiral Coil',
    subtitle: 'Center portal · Outward spiral',
    wavesBeforeBoss: 12,
    totalWaves: 13,
    doubleBoss: false,
    hpMult: 1.1,
    startGold: 100,
    bgColor: '#1f1c16',
    plateColor: '#28241c',
    gridLine: '#3d3629',
    accent: '#eab308',
    obstacleStyle: 'bulkhead',
    paths: [
      expandOrthogonalPath([
        { c: 4, r: 4 },
        { c: 4, r: 6 },
        { c: 2, r: 6 },
        { c: 2, r: 2 },
        { c: 7, r: 2 },
        { c: 7, r: 8 },
        { c: 2, r: 8 },
        { c: 2, r: 11 },
        { c: 7, r: 11 },
        { c: 7, r: 14 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 2, r: 1 },
      { c: 4, r: 1, type: 'high_ground' },
      { c: 6, r: 1 },
      { c: 1, r: 3 },
      { c: 8, r: 3 },
      { c: 3, r: 4, type: 'low_ground' },
      { c: 5, r: 4, type: 'overcharge', powerNode: true },
      { c: 1, r: 5 },
      { c: 8, r: 5 },
      { c: 5, r: 6, type: 'debris', clearCost: 40, revealedType: 'high_ground' },
      { c: 4, r: 7 },
      { c: 6, r: 7, type: 'low_ground' },
      { c: 8, r: 7 },
      { c: 1, r: 9 },
      { c: 4, r: 9, type: 'overcharge', powerNode: true },
      { c: 6, r: 9 },
      { c: 1, r: 10 },
      { c: 6, r: 10 },
      { c: 4, r: 12, type: 'high_ground' },
      { c: 5, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 7 },
      { c: 9, r: 8 },
      { c: 0, r: 13 },
      { c: 9, r: 13 },
    ],
  },
  {
    id: 2,
    code: 'C3',
    name: 'Split Junction',
    subtitle: 'Twin branches · Re-converging exit',
    wavesBeforeBoss: 13,
    totalWaves: 14,
    doubleBoss: false,
    hpMult: 1.2,
    startGold: 105,
    bgColor: '#1e242b',
    plateColor: '#252c35',
    gridLine: '#343f4d',
    accent: '#94a3b8',
    obstacleStyle: 'bulkhead',
    paths: [
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 2 },
        { c: 1, r: 2 },
        { c: 1, r: 6 },
        { c: 3, r: 6 },
        { c: 3, r: 9 },
        { c: 1, r: 9 },
        { c: 1, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 2 },
        { c: 8, r: 2 },
        { c: 8, r: 6 },
        { c: 6, r: 6 },
        { c: 6, r: 9 },
        { c: 8, r: 9 },
        { c: 8, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 3, r: 1 },
      { c: 7, r: 1 },
      { c: 2, r: 3 },
      { c: 7, r: 3 },
      { c: 3, r: 4 },
      { c: 5, r: 4, type: 'overcharge', powerNode: true },
      { c: 6, r: 4 },
      { c: 2, r: 5, type: 'low_ground' },
      { c: 7, r: 5, type: 'low_ground' },
      { c: 2, r: 7 },
      { c: 4, r: 7, type: 'high_ground' },
      { c: 5, r: 7, type: 'debris', clearCost: 45, revealedType: 'overcharge' },
      { c: 7, r: 7 },
      { c: 4, r: 8 },
      { c: 5, r: 8 },
      { c: 4, r: 10 },
      { c: 5, r: 10, type: 'overcharge', powerNode: true },
      { c: 6, r: 10, type: 'high_ground' },
      { c: 3, r: 13 },
      { c: 7, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 4 },
      { c: 9, r: 4 },
      { c: 0, r: 10 },
      { c: 9, r: 10 },
      { c: 0, r: 0 },
      { c: 9, r: 0 },
    ],
  },

  // ---- 2 PORTALS (C4–C8)
  {
    id: 3,
    code: 'C4',
    name: 'Twin Breach',
    subtitle: '2 portals · Central crossfire',
    wavesBeforeBoss: 13,
    totalWaves: 14,
    doubleBoss: false,
    hpMult: 1.32,
    startGold: 112,
    bgColor: '#0f1f2e',
    plateColor: '#14283b',
    gridLine: '#1f3e59',
    accent: '#0ea5e9',
    obstacleStyle: 'ice',
    paths: [
      expandOrthogonalPath([
        { c: 0, r: 2 },
        { c: 3, r: 2 },
        { c: 3, r: 6 },
        { c: 5, r: 6 },
        { c: 5, r: 8 },
        { c: 8, r: 8 },
        { c: 8, r: 11 },
        { c: 2, r: 11 },
        { c: 2, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 2 },
        { c: 6, r: 2 },
        { c: 6, r: 6 },
        { c: 5, r: 6 },
        { c: 5, r: 8 },
        { c: 8, r: 8 },
        { c: 8, r: 11 },
        { c: 2, r: 11 },
        { c: 2, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 2, r: 1 },
      { c: 7, r: 1 },
      { c: 1, r: 3 },
      { c: 8, r: 3 },
      { c: 1, r: 4 },
      { c: 4, r: 4, type: 'high_ground' },
      { c: 5, r: 4 },
      { c: 8, r: 4 },
      { c: 2, r: 7 },
      { c: 4, r: 7, type: 'overcharge', powerNode: true },
      { c: 6, r: 7, type: 'debris', clearCost: 45, revealedType: 'high_ground' },
      { c: 8, r: 7 },
      { c: 3, r: 12, type: 'low_ground' },
      { c: 6, r: 9, type: 'overcharge', powerNode: true },
      { c: 7, r: 9, type: 'low_ground' },
      { c: 1, r: 10 },
      { c: 4, r: 10 },
      { c: 6, r: 10 },
      { c: 4, r: 12, type: 'high_ground' },
      { c: 7, r: 12 },
    ],
    obstacles: [
      { c: 4, r: 1 },
      { c: 5, r: 1 },
      { c: 0, r: 7 },
      { c: 9, r: 6 },
      { c: 0, r: 13 },
      { c: 9, r: 13 },
    ],
  },
  {
    id: 11,
    code: 'C5',
    name: 'Sniper Canyon',
    subtitle: '2 portals · High-ground ridges',
    wavesBeforeBoss: 14,
    totalWaves: 15,
    doubleBoss: false,
    hpMult: 1.44,
    startGold: 118,
    bgColor: '#241914',
    plateColor: '#2e201a',
    gridLine: '#4a3228',
    accent: '#34d399',
    obstacleStyle: 'rock',
    paths: [
      expandOrthogonalPath([
        { c: 0, r: 1 },
        { c: 3, r: 1 },
        { c: 3, r: 5 },
        { c: 1, r: 5 },
        { c: 1, r: 9 },
        { c: 4, r: 9 },
        { c: 4, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 1 },
        { c: 6, r: 1 },
        { c: 6, r: 5 },
        { c: 8, r: 5 },
        { c: 8, r: 9 },
        { c: 5, r: 9 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 1, r: 2 },
      { c: 4, r: 2, type: 'high_ground' },
      { c: 5, r: 2, type: 'high_ground' },
      { c: 8, r: 2 },
      { c: 2, r: 4 },
      { c: 4, r: 4, type: 'overcharge', powerNode: true },
      { c: 5, r: 4 },
      { c: 7, r: 4 },
      { c: 3, r: 6, type: 'high_ground' },
      { c: 6, r: 6, type: 'high_ground' },
      { c: 2, r: 7 },
      { c: 4, r: 7, type: 'debris', clearCost: 50, revealedType: 'high_ground' },
      { c: 5, r: 7, type: 'overcharge', powerNode: true },
      { c: 7, r: 7 },
      { c: 3, r: 8 },
      { c: 6, r: 8 },
      { c: 2, r: 10 },
      { c: 7, r: 10 },
      { c: 3, r: 11, type: 'debris', clearCost: 50 },
      { c: 6, r: 11, type: 'high_ground' },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 7 },
      { c: 9, r: 7 },
      { c: 0, r: 13 },
      { c: 9, r: 13 },
    ],
  },
  {
    id: 7,
    code: 'C6',
    name: 'Crossfire Canyon',
    subtitle: '2 portals · Crossing kill-box',
    wavesBeforeBoss: 14,
    totalWaves: 15,
    doubleBoss: false,
    hpMult: 1.56,
    startGold: 124,
    bgColor: '#21181c',
    plateColor: '#2b1f25',
    gridLine: '#45303b',
    accent: '#fb923c',
    obstacleStyle: 'rock',
    paths: [
      expandOrthogonalPath([
        { c: 1, r: 0 },
        { c: 1, r: 4 },
        { c: 4, r: 4 },
        { c: 4, r: 7 },
        { c: 8, r: 7 },
        { c: 8, r: 11 },
        { c: 5, r: 11 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 8, r: 0 },
        { c: 8, r: 4 },
        { c: 5, r: 4 },
        { c: 5, r: 7 },
        { c: 1, r: 7 },
        { c: 1, r: 11 },
        { c: 4, r: 11 },
        { c: 4, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 3, r: 1 },
      { c: 6, r: 1 },
      { c: 2, r: 2 },
      { c: 7, r: 2 },
      { c: 3, r: 3, type: 'high_ground' },
      { c: 6, r: 3, type: 'high_ground' },
      { c: 2, r: 5 },
      { c: 7, r: 5 },
      { c: 3, r: 6, type: 'overcharge', powerNode: true },
      { c: 6, r: 6, type: 'debris', clearCost: 50, revealedType: 'overcharge' },
      { c: 2, r: 8, type: 'low_ground' },
      { c: 3, r: 8 },
      { c: 6, r: 8 },
      { c: 7, r: 8, type: 'low_ground' },
      { c: 4, r: 9, type: 'overcharge', powerNode: true },
      { c: 5, r: 9, type: 'high_ground' },
      { c: 3, r: 10 },
      { c: 6, r: 10 },
      { c: 2, r: 12 },
      { c: 7, r: 12, type: 'debris', clearCost: 45 },
    ],
    obstacles: [
      { c: 4, r: 1 },
      { c: 5, r: 1 },
      { c: 0, r: 6 },
      { c: 9, r: 6 },
      { c: 0, r: 13 },
      { c: 9, r: 13 },
    ],
  },
  {
    id: 12,
    code: 'C7',
    name: 'Reactor Ring',
    subtitle: '2 portals · Overcharged core island',
    wavesBeforeBoss: 15,
    totalWaves: 16,
    doubleBoss: false,
    hpMult: 1.68,
    startGold: 130,
    bgColor: '#0e1b29',
    plateColor: '#132436',
    gridLine: '#1e3a54',
    accent: '#38bdf8',
    obstacleStyle: 'bulkhead',
    paths: [
      expandOrthogonalPath([
        { c: 2, r: 0 },
        { c: 2, r: 3 },
        { c: 1, r: 3 },
        { c: 1, r: 10 },
        { c: 3, r: 10 },
        { c: 3, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 7, r: 0 },
        { c: 7, r: 3 },
        { c: 8, r: 3 },
        { c: 8, r: 10 },
        { c: 6, r: 10 },
        { c: 6, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 4, r: 1 },
      { c: 5, r: 1 },
      { c: 0, r: 4 },
      { c: 3, r: 4, type: 'overcharge', powerNode: true },
      { c: 6, r: 4, type: 'overcharge', powerNode: true },
      { c: 9, r: 4 },
      { c: 4, r: 5, type: 'high_ground' },
      { c: 5, r: 5 },
      { c: 2, r: 9, type: 'low_ground' },
      { c: 7, r: 9, type: 'low_ground' },
      { c: 4, r: 7, type: 'debris', clearCost: 55, revealedType: 'overcharge' },
      { c: 5, r: 7, type: 'overcharge', powerNode: true },
      { c: 0, r: 8 },
      { c: 3, r: 8, type: 'overcharge', powerNode: true },
      { c: 6, r: 8 },
      { c: 9, r: 8 },
      { c: 4, r: 9 },
      { c: 5, r: 9, type: 'high_ground' },
      { c: 2, r: 11, type: 'debris', clearCost: 50 },
      { c: 7, r: 11 },
      { c: 4, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 6 },
      { c: 9, r: 6 },
      { c: 0, r: 13 },
      { c: 9, r: 13 },
    ],
  },
  {
    id: 4,
    code: 'C8',
    name: 'Dual Fronts',
    subtitle: '2 portals · Split flanking lanes',
    wavesBeforeBoss: 15,
    totalWaves: 16,
    doubleBoss: false,
    hpMult: 1.8,
    startGold: 136,
    bgColor: '#162118',
    plateColor: '#1c2b1f',
    gridLine: '#2a412f',
    accent: '#84cc16',
    obstacleStyle: 'crater',
    paths: [
      expandOrthogonalPath([
        { c: 2, r: 0 },
        { c: 2, r: 3 },
        { c: 0, r: 3 },
        { c: 0, r: 7 },
        { c: 3, r: 7 },
        { c: 3, r: 11 },
        { c: 1, r: 11 },
        { c: 1, r: 14 },
        { c: 2, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 7, r: 0 },
        { c: 7, r: 3 },
        { c: 9, r: 3 },
        { c: 9, r: 7 },
        { c: 6, r: 7 },
        { c: 6, r: 11 },
        { c: 8, r: 11 },
        { c: 8, r: 14 },
        { c: 7, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 1, r: 1 },
      { c: 8, r: 1 },
      { c: 4, r: 2, type: 'high_ground' },
      { c: 5, r: 2 },
      { c: 3, r: 4 },
      { c: 6, r: 4 },
      { c: 2, r: 5 },
      { c: 4, r: 5, type: 'overcharge', powerNode: true },
      { c: 5, r: 5, type: 'debris', clearCost: 55, revealedType: 'overcharge' },
      { c: 7, r: 5 },
      { c: 1, r: 6, type: 'low_ground' },
      { c: 8, r: 6, type: 'low_ground' },
      { c: 1, r: 8 },
      { c: 4, r: 8, type: 'high_ground' },
      { c: 5, r: 8, type: 'overcharge', powerNode: true },
      { c: 8, r: 8 },
      { c: 1, r: 10 },
      { c: 8, r: 10 },
      { c: 4, r: 12, type: 'debris', clearCost: 50, revealedType: 'high_ground' },
      { c: 3, r: 13 },
      { c: 6, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 4, r: 0 },
      { c: 5, r: 0 },
      { c: 4, r: 14 },
      { c: 5, r: 14 },
    ],
  },

  // ---- 3 PORTALS (C9–C13)
  {
    id: 8,
    code: 'C9',
    name: 'Tri-Sector Nexus',
    subtitle: '3 portals · Converging ring',
    wavesBeforeBoss: 16,
    totalWaves: 17,
    doubleBoss: false,
    hpMult: 1.94,
    startGold: 142,
    bgColor: '#0e1d26',
    plateColor: '#142733',
    gridLine: '#214054',
    accent: '#22d3ee',
    obstacleStyle: 'ice',
    paths: [
      expandOrthogonalPath([
        { c: 0, r: 3 },
        { c: 3, r: 3 },
        { c: 3, r: 6 },
        { c: 4, r: 6 },
        { c: 4, r: 9 },
        { c: 2, r: 9 },
        { c: 2, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 6 },
        { c: 4, r: 6 },
        { c: 4, r: 9 },
        { c: 7, r: 9 },
        { c: 7, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 3 },
        { c: 6, r: 3 },
        { c: 6, r: 6 },
        { c: 5, r: 6 },
        { c: 5, r: 9 },
        { c: 7, r: 9 },
        { c: 7, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 2, r: 1 },
      { c: 4, r: 1 },
      { c: 7, r: 1 },
      { c: 1, r: 2 },
      { c: 8, r: 2 },
      { c: 1, r: 4 },
      { c: 4, r: 4, type: 'high_ground' },
      { c: 8, r: 4 },
      { c: 2, r: 5 },
      { c: 7, r: 5 },
      { c: 3, r: 10, type: 'low_ground' },
      { c: 6, r: 7, type: 'overcharge', powerNode: true },
      { c: 8, r: 7 },
      { c: 1, r: 8 },
      { c: 3, r: 8, type: 'debris', clearCost: 55, revealedType: 'high_ground' },
      { c: 7, r: 8 },
      { c: 4, r: 10, type: 'overcharge', powerNode: true },
      { c: 5, r: 10, type: 'debris', clearCost: 55 },
      { c: 3, r: 11, type: 'high_ground' },
      { c: 6, r: 11, type: 'low_ground' },
      { c: 3, r: 13 },
      { c: 7, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 8 },
      { c: 9, r: 8 },
      { c: 0, r: 13 },
      { c: 9, r: 13 },
    ],
  },
  {
    id: 13,
    code: 'C10',
    name: 'Collapsed Locks',
    subtitle: '3 portals · Debris-choked junctions',
    wavesBeforeBoss: 16,
    totalWaves: 17,
    doubleBoss: false,
    hpMult: 2.08,
    startGold: 148,
    bgColor: '#221c18',
    plateColor: '#2b241f',
    gridLine: '#44382f',
    accent: '#f59e0b',
    obstacleStyle: 'bulkhead',
    paths: [
      expandOrthogonalPath([
        { c: 0, r: 3 },
        { c: 2, r: 3 },
        { c: 2, r: 7 },
        { c: 4, r: 7 },
        { c: 4, r: 11 },
        { c: 5, r: 11 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 4 },
        { c: 4, r: 4 },
        { c: 4, r: 11 },
        { c: 5, r: 11 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 3 },
        { c: 7, r: 3 },
        { c: 7, r: 7 },
        { c: 5, r: 7 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 2, r: 1 },
      { c: 7, r: 1 },
      { c: 3, r: 2 },
      { c: 6, r: 2 },
      { c: 1, r: 4 },
      { c: 3, r: 4, type: 'high_ground' },
      { c: 6, r: 4, type: 'high_ground' },
      { c: 8, r: 4 },
      { c: 1, r: 6 },
      { c: 3, r: 6, type: 'debris', clearCost: 55, revealedType: 'overcharge' },
      { c: 6, r: 6, type: 'debris', clearCost: 55, revealedType: 'high_ground' },
      { c: 8, r: 6 },
      { c: 3, r: 8, type: 'debris', clearCost: 60, revealedType: 'overcharge' },
      { c: 6, r: 8, type: 'debris', clearCost: 60, revealedType: 'low_ground' },
      { c: 3, r: 9, type: 'low_ground' },
      { c: 6, r: 9, type: 'low_ground' },
      { c: 3, r: 10, type: 'overcharge', powerNode: true },
      { c: 6, r: 10, type: 'overcharge', powerNode: true },
      { c: 3, r: 12, type: 'high_ground' },
      { c: 6, r: 12 },
      { c: 4, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 9 },
      { c: 9, r: 9 },
      { c: 0, r: 14 },
      { c: 9, r: 14 },
    ],
  },
  {
    id: 5,
    code: 'C11',
    name: 'Omega Trident',
    subtitle: '3 portals · Dual boss siege',
    wavesBeforeBoss: 17,
    totalWaves: 18,
    doubleBoss: true,
    hpMult: 2.22,
    startGold: 154,
    bgColor: '#231214',
    plateColor: '#2c171a',
    gridLine: '#47252a',
    accent: '#f43f5e',
    obstacleStyle: 'hive',
    paths: [
      expandOrthogonalPath([
        { c: 1, r: 0 },
        { c: 1, r: 6 },
        { c: 3, r: 6 },
        { c: 3, r: 9 },
        { c: 5, r: 9 },
        { c: 5, r: 11 },
        { c: 8, r: 11 },
        { c: 8, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 3 },
        { c: 4, r: 3 },
        { c: 4, r: 5 },
        { c: 5, r: 5 },
        { c: 5, r: 9 },
        { c: 5, r: 11 },
        { c: 8, r: 11 },
        { c: 8, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 8, r: 0 },
        { c: 8, r: 6 },
        { c: 6, r: 6 },
        { c: 6, r: 9 },
        { c: 5, r: 9 },
        { c: 5, r: 11 },
        { c: 8, r: 11 },
        { c: 8, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 3, r: 1 },
      { c: 6, r: 1 },
      { c: 3, r: 2 },
      { c: 6, r: 2 },
      { c: 2, r: 4, type: 'high_ground' },
      { c: 7, r: 4, type: 'high_ground' },
      { c: 3, r: 5, type: 'low_ground' },
      { c: 6, r: 5, type: 'low_ground' },
      { c: 2, r: 7 },
      { c: 4, r: 7, type: 'overcharge', powerNode: true },
      { c: 7, r: 7 },
      { c: 2, r: 8 },
      { c: 4, r: 8, type: 'debris', clearCost: 60, revealedType: 'high_ground' },
      { c: 7, r: 8 },
      { c: 4, r: 10, type: 'overcharge', powerNode: true },
      { c: 6, r: 10, type: 'debris', clearCost: 60 },
      { c: 7, r: 10, type: 'low_ground' },
      { c: 3, r: 12 },
      { c: 5, r: 12, type: 'overcharge', powerNode: true },
      { c: 6, r: 12 },
      { c: 3, r: 14 },
    ],
    obstacles: [
      { c: 0, r: 2 },
      { c: 9, r: 2 },
      { c: 0, r: 9 },
      { c: 9, r: 9 },
      { c: 0, r: 13 },
      { c: 1, r: 13 },
    ],
  },
  {
    id: 14,
    code: 'C12',
    name: 'Air Corridor',
    subtitle: '3 portals · Ground loops & direct air lane',
    wavesBeforeBoss: 17,
    totalWaves: 18,
    doubleBoss: true,
    hpMult: 2.36,
    startGold: 160,
    bgColor: '#0f1b2b',
    plateColor: '#15253a',
    gridLine: '#233d5e',
    accent: '#60a5fa',
    obstacleStyle: 'ice',
    paths: [
      expandOrthogonalPath([
        { c: 0, r: 2 },
        { c: 2, r: 2 },
        { c: 2, r: 5 },
        { c: 0, r: 5 },
        { c: 0, r: 8 },
        { c: 2, r: 8 },
        { c: 2, r: 11 },
        { c: 0, r: 11 },
        { c: 0, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 1 },
        { c: 3, r: 1 },
        { c: 3, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 2 },
        { c: 7, r: 2 },
        { c: 7, r: 5 },
        { c: 9, r: 5 },
        { c: 9, r: 8 },
        { c: 7, r: 8 },
        { c: 7, r: 11 },
        { c: 9, r: 11 },
        { c: 9, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 1, r: 0 },
      { c: 8, r: 0 },
      { c: 4, r: 2, type: 'high_ground' },
      { c: 6, r: 2, type: 'high_ground' },
      { c: 1, r: 3 },
      { c: 5, r: 3, type: 'overcharge', powerNode: true },
      { c: 8, r: 3 },
      { c: 4, r: 4 },
      { c: 6, r: 4 },
      { c: 5, r: 5, type: 'debris', clearCost: 60, revealedType: 'high_ground' },
      { c: 1, r: 6 },
      { c: 4, r: 6, type: 'overcharge', powerNode: true },
      { c: 6, r: 6, type: 'overcharge', powerNode: true },
      { c: 8, r: 6 },
      { c: 4, r: 8, type: 'high_ground' },
      { c: 6, r: 8, type: 'high_ground' },
      { c: 1, r: 9 },
      { c: 5, r: 9, type: 'debris', clearCost: 65, revealedType: 'overcharge' },
      { c: 8, r: 9 },
      { c: 4, r: 10 },
      { c: 6, r: 10 },
      { c: 1, r: 12 },
      { c: 8, r: 12 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 1, r: 4 },
      { c: 8, r: 4 },
      { c: 0, r: 14 },
      { c: 9, r: 14 },
    ],
  },
  {
    id: 9,
    code: 'C13',
    name: 'Hydra Convergence',
    subtitle: '3 portals · Split dual exits',
    wavesBeforeBoss: 18,
    totalWaves: 19,
    doubleBoss: true,
    hpMult: 2.52,
    startGold: 166,
    bgColor: '#101f17',
    plateColor: '#162a1f',
    gridLine: '#244533',
    accent: '#10b981',
    obstacleStyle: 'hive',
    paths: [
      expandOrthogonalPath([
        { c: 0, r: 2 },
        { c: 2, r: 2 },
        { c: 2, r: 5 },
        { c: 0, r: 5 },
        { c: 0, r: 9 },
        { c: 3, r: 9 },
        { c: 3, r: 12 },
        { c: 2, r: 12 },
        { c: 2, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 3 },
        { c: 4, r: 3 },
        { c: 4, r: 7 },
        { c: 3, r: 7 },
        { c: 3, r: 12 },
        { c: 2, r: 12 },
        { c: 2, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 3 },
        { c: 6, r: 3 },
        { c: 6, r: 7 },
        { c: 6, r: 12 },
        { c: 7, r: 12 },
        { c: 7, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 2 },
        { c: 7, r: 2 },
        { c: 7, r: 5 },
        { c: 9, r: 5 },
        { c: 9, r: 9 },
        { c: 6, r: 9 },
        { c: 6, r: 12 },
        { c: 7, r: 12 },
        { c: 7, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 3, r: 1 },
      { c: 7, r: 1 },
      { c: 3, r: 2 },
      { c: 6, r: 2 },
      { c: 1, r: 4 },
      { c: 3, r: 4, type: 'high_ground' },
      { c: 5, r: 4, type: 'overcharge', powerNode: true },
      { c: 8, r: 4 },
      { c: 2, r: 6, type: 'low_ground' },
      { c: 5, r: 6, type: 'debris', clearCost: 60, revealedType: 'high_ground' },
      { c: 7, r: 6, type: 'low_ground' },
      { c: 1, r: 8 },
      { c: 5, r: 8, type: 'overcharge', powerNode: true },
      { c: 8, r: 8 },
      { c: 2, r: 10 },
      { c: 7, r: 10 },
      { c: 1, r: 11 },
      { c: 4, r: 11, type: 'overcharge', powerNode: true },
      { c: 5, r: 11, type: 'debris', clearCost: 65, revealedType: 'high_ground' },
      { c: 8, r: 11 },
      { c: 4, r: 13, type: 'high_ground' },
      { c: 5, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 13 },
      { c: 9, r: 13 },
      { c: 0, r: 14 },
      { c: 9, r: 14 },
    ],
  },

  // ---- 4 PORTALS (C14–C15)
  {
    id: 10,
    code: 'C14',
    name: 'Quad Citadel',
    subtitle: '4 portals · Citadel perimeter siege',
    wavesBeforeBoss: 19,
    totalWaves: 20,
    doubleBoss: true,
    hpMult: 2.7,
    startGold: 174,
    bgColor: '#1b1024',
    plateColor: '#241530',
    gridLine: '#3d2452',
    accent: '#e879f9',
    obstacleStyle: 'crater',
    paths: [
      expandOrthogonalPath([
        { c: 1, r: 0 },
        { c: 1, r: 3 },
        { c: 4, r: 3 },
        { c: 4, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 8, r: 0 },
        { c: 8, r: 3 },
        { c: 5, r: 3 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 0, r: 6 },
        { c: 2, r: 6 },
        { c: 2, r: 9 },
        { c: 0, r: 9 },
        { c: 0, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 6 },
        { c: 7, r: 6 },
        { c: 7, r: 9 },
        { c: 9, r: 9 },
        { c: 9, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 3, r: 1 },
      { c: 6, r: 1 },
      { c: 2, r: 2 },
      { c: 7, r: 2 },
      { c: 2, r: 4, type: 'high_ground' },
      { c: 7, r: 4, type: 'high_ground' },
      { c: 1, r: 5 },
      { c: 3, r: 5, type: 'low_ground' },
      { c: 6, r: 5, type: 'low_ground' },
      { c: 8, r: 5 },
      { c: 1, r: 7 },
      { c: 3, r: 7, type: 'overcharge', powerNode: true },
      { c: 6, r: 7, type: 'overcharge', powerNode: true },
      { c: 8, r: 7 },
      { c: 1, r: 8 },
      { c: 3, r: 8, type: 'debris', clearCost: 65, revealedType: 'high_ground' },
      { c: 6, r: 8, type: 'debris', clearCost: 65 },
      { c: 8, r: 8 },
      { c: 2, r: 10, type: 'low_ground' },
      { c: 7, r: 10 },
      { c: 3, r: 11, type: 'high_ground' },
      { c: 6, r: 11 },
      { c: 4, r: 13, type: 'overcharge', powerNode: true },
      { c: 6, r: 13 },
    ],
    obstacles: [
      { c: 4, r: 0 },
      { c: 5, r: 0 },
      { c: 0, r: 3 },
      { c: 9, r: 3 },
      { c: 0, r: 14 },
      { c: 9, r: 14 },
    ],
  },
  {
    id: 15,
    code: 'C15',
    name: 'Citadel Zero',
    subtitle: '4 portals · All tactical pads · Final Leviathan',
    wavesBeforeBoss: 20,
    totalWaves: 21,
    doubleBoss: true,
    hpMult: 2.95,
    startGold: 185,
    bgColor: '#1f0d1b',
    plateColor: '#2a1224',
    gridLine: '#4a1f40',
    accent: '#fb7185',
    obstacleStyle: 'crater',
    paths: [
      expandOrthogonalPath([
        { c: 0, r: 1 },
        { c: 3, r: 1 },
        { c: 3, r: 5 },
        { c: 4, r: 5 },
        { c: 4, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 1 },
        { c: 6, r: 1 },
        { c: 6, r: 5 },
        { c: 5, r: 5 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 0, r: 8 },
        { c: 2, r: 8 },
        { c: 2, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 8 },
        { c: 7, r: 8 },
        { c: 7, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 4, r: 2, type: 'high_ground' },
      { c: 5, r: 2, type: 'high_ground' },
      { c: 1, r: 3 },
      { c: 8, r: 3 },
      { c: 2, r: 4, type: 'low_ground' },
      { c: 4, r: 4, type: 'overcharge', powerNode: true },
      { c: 5, r: 4, type: 'overcharge', powerNode: true },
      { c: 7, r: 4, type: 'low_ground' },
      { c: 1, r: 6 },
      { c: 3, r: 6, type: 'debris', clearCost: 65, revealedType: 'high_ground' },
      { c: 6, r: 6, type: 'debris', clearCost: 65, revealedType: 'high_ground' },
      { c: 8, r: 6 },
      { c: 3, r: 8, type: 'overcharge', powerNode: true },
      { c: 6, r: 8, type: 'overcharge', powerNode: true },
      { c: 1, r: 10, type: 'low_ground' },
      { c: 3, r: 10, type: 'debris', clearCost: 70, revealedType: 'overcharge' },
      { c: 6, r: 10, type: 'debris', clearCost: 70, revealedType: 'overcharge' },
      { c: 8, r: 10 },
      { c: 1, r: 13 },
      { c: 3, r: 13, type: 'high_ground' },
      { c: 6, r: 13, type: 'high_ground' },
      { c: 8, r: 13 },
    ],
    obstacles: [
      { c: 4, r: 0 },
      { c: 5, r: 0 },
      { c: 0, r: 5 },
      { c: 9, r: 5 },
      { c: 0, r: 14 },
      { c: 9, r: 14 },
    ],
  },

  // ---- ENDGAME EXPANSION (C16–C20)
  {
    id: 16,
    code: 'C16',
    name: 'Trench Gauntlet',
    subtitle: '2 portals · Twin-entry canyon & splash basins',
    wavesBeforeBoss: 21,
    totalWaves: 22,
    doubleBoss: false,
    hpMult: 3.12,
    startGold: 192,
    bgColor: '#221712',
    plateColor: '#2c1e17',
    gridLine: '#432d22',
    accent: '#f59e0b',
    obstacleStyle: 'rock',
    paths: [
      expandOrthogonalPath([
        { c: 1, r: 0 },
        { c: 1, r: 1 },
        { c: 8, r: 1 },
        { c: 8, r: 3 },
        { c: 2, r: 3 },
        { c: 2, r: 6 },
        { c: 7, r: 6 },
        { c: 7, r: 9 },
        { c: 2, r: 9 },
        { c: 2, r: 12 },
        { c: 8, r: 12 },
        { c: 8, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 8, r: 0 },
        { c: 8, r: 3 },
        { c: 2, r: 3 },
        { c: 2, r: 6 },
        { c: 7, r: 6 },
        { c: 7, r: 9 },
        { c: 2, r: 9 },
        { c: 2, r: 12 },
        { c: 8, r: 12 },
        { c: 8, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 3, r: 0 },
      { c: 6, r: 0 },
      { c: 2, r: 2 },
      { c: 4, r: 2, type: 'overcharge', powerNode: true },
      { c: 6, r: 2, type: 'high_ground' },
      { c: 7, r: 2, type: 'low_ground' },
      { c: 3, r: 4, type: 'low_ground' },
      { c: 5, r: 4, type: 'high_ground' },
      { c: 4, r: 5 },
      { c: 5, r: 5, type: 'overcharge', powerNode: true },
      { c: 6, r: 5 },
      { c: 3, r: 7 },
      { c: 5, r: 7, type: 'debris', clearCost: 55, revealedType: 'overcharge' },
      { c: 4, r: 8, type: 'high_ground' },
      { c: 6, r: 8, type: 'low_ground' },
      { c: 4, r: 10, type: 'overcharge', powerNode: true },
      { c: 6, r: 10, type: 'high_ground' },
      { c: 3, r: 11 },
      { c: 5, r: 11, type: 'debris', clearCost: 55, revealedType: 'high_ground' },
      { c: 7, r: 11 },
      { c: 4, r: 13 },
      { c: 6, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 2 },
      { c: 0, r: 5 },
      { c: 0, r: 9 },
      { c: 0, r: 12 },
      { c: 9, r: 2 },
      { c: 9, r: 6 },
      { c: 9, r: 10 },
      { c: 9, r: 13 },
    ],
  },
  {
    id: 17,
    code: 'C17',
    name: 'Sky Spire Citadel',
    subtitle: '2 portals · Elevated AA ridges & air corridors',
    wavesBeforeBoss: 21,
    totalWaves: 22,
    doubleBoss: false,
    hpMult: 3.28,
    startGold: 198,
    bgColor: '#0e1d2d',
    plateColor: '#14283d',
    gridLine: '#234263',
    accent: '#38bdf8',
    obstacleStyle: 'ice',
    paths: [
      expandOrthogonalPath([
        { c: 1, r: 0 },
        { c: 1, r: 4 },
        { c: 3, r: 4 },
        { c: 3, r: 7 },
        { c: 1, r: 7 },
        { c: 1, r: 11 },
        { c: 4, r: 11 },
        { c: 4, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 8, r: 0 },
        { c: 8, r: 4 },
        { c: 6, r: 4 },
        { c: 6, r: 7 },
        { c: 8, r: 7 },
        { c: 8, r: 11 },
        { c: 5, r: 11 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 2, r: 1 },
      { c: 7, r: 1 },
      { c: 3, r: 2, type: 'high_ground' },
      { c: 6, r: 2, type: 'high_ground' },
      { c: 2, r: 3 },
      { c: 4, r: 3, type: 'overcharge', powerNode: true },
      { c: 5, r: 3, type: 'overcharge', powerNode: true },
      { c: 7, r: 3 },
      { c: 2, r: 5, type: 'low_ground' },
      { c: 4, r: 5, type: 'high_ground' },
      { c: 5, r: 5, type: 'high_ground' },
      { c: 7, r: 5 },
      { c: 4, r: 7, type: 'overcharge', powerNode: true },
      { c: 5, r: 7, type: 'high_ground' },
      { c: 2, r: 8 },
      { c: 7, r: 8 },
      { c: 3, r: 9, type: 'high_ground' },
      { c: 6, r: 9, type: 'high_ground' },
      { c: 2, r: 10 },
      { c: 4, r: 10, type: 'debris', clearCost: 60, revealedType: 'high_ground' },
      { c: 7, r: 10 },
      { c: 3, r: 12 },
      { c: 6, r: 12, type: 'debris', clearCost: 55, revealedType: 'low_ground' },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 6 },
      { c: 9, r: 6 },
      { c: 0, r: 13 },
      { c: 9, r: 13 },
    ],
  },
  {
    id: 18,
    code: 'C18',
    name: 'Chrono Bifurcation',
    subtitle: '2 portals · Symmetric crossing & central choke',
    wavesBeforeBoss: 22,
    totalWaves: 23,
    doubleBoss: false,
    hpMult: 3.45,
    startGold: 205,
    bgColor: '#161429',
    plateColor: '#1f1c38',
    gridLine: '#342f5c',
    accent: '#a78bfa',
    obstacleStyle: 'bulkhead',
    paths: [
      expandOrthogonalPath([
        { c: 2, r: 0 },
        { c: 2, r: 3 },
        { c: 5, r: 3 },
        { c: 5, r: 6 },
        { c: 8, r: 6 },
        { c: 8, r: 10 },
        { c: 5, r: 10 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 7, r: 0 },
        { c: 7, r: 3 },
        { c: 4, r: 3 },
        { c: 4, r: 6 },
        { c: 1, r: 6 },
        { c: 1, r: 10 },
        { c: 5, r: 10 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 3, r: 1 },
      { c: 6, r: 1 },
      { c: 4, r: 2, type: 'high_ground' },
      { c: 5, r: 2, type: 'high_ground' },
      { c: 2, r: 4, type: 'overcharge', powerNode: true },
      { c: 3, r: 4, type: 'low_ground' },
      { c: 6, r: 4, type: 'low_ground' },
      { c: 7, r: 4, type: 'overcharge', powerNode: true },
      { c: 2, r: 5 },
      { c: 7, r: 5 },
      { c: 3, r: 7, type: 'high_ground' },
      { c: 6, r: 7, type: 'high_ground' },
      { c: 2, r: 8, type: 'debris', clearCost: 60, revealedType: 'overcharge' },
      { c: 4, r: 8, type: 'overcharge', powerNode: true },
      { c: 5, r: 8, type: 'overcharge', powerNode: true },
      { c: 7, r: 8, type: 'debris', clearCost: 60, revealedType: 'overcharge' },
      { c: 2, r: 9, type: 'low_ground' },
      { c: 7, r: 9, type: 'low_ground' },
      { c: 4, r: 11, type: 'high_ground' },
      { c: 6, r: 11, type: 'high_ground' },
      { c: 4, r: 12 },
      { c: 6, r: 12 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 5 },
      { c: 9, r: 5 },
      { c: 0, r: 12 },
      { c: 9, r: 12 },
      { c: 2, r: 13 },
      { c: 7, r: 13 },
    ],
  },
  {
    id: 19,
    code: 'C19',
    name: 'Obsidian Vault',
    subtitle: '3 portals · All terrain & mini-boss gauntlet',
    wavesBeforeBoss: 23,
    totalWaves: 24,
    doubleBoss: false,
    hpMult: 3.65,
    startGold: 212,
    bgColor: '#13171d',
    plateColor: '#1b2029',
    gridLine: '#2d3544',
    accent: '#34d399',
    obstacleStyle: 'crater',
    paths: [
      expandOrthogonalPath([
        { c: 4, r: 0 },
        { c: 4, r: 3 },
        { c: 3, r: 3 },
        { c: 3, r: 7 },
        { c: 5, r: 7 },
        { c: 5, r: 11 },
        { c: 4, r: 11 },
        { c: 4, r: 13 },
        { c: 5, r: 13 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 0, r: 4 },
        { c: 1, r: 4 },
        { c: 1, r: 9 },
        { c: 3, r: 9 },
        { c: 3, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 4 },
        { c: 8, r: 4 },
        { c: 8, r: 9 },
        { c: 6, r: 9 },
        { c: 6, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 2, r: 1 },
      { c: 5, r: 1 },
      { c: 2, r: 2, type: 'high_ground' },
      { c: 5, r: 2, type: 'high_ground' },
      { c: 2, r: 4, type: 'low_ground' },
      { c: 4, r: 4, type: 'overcharge', powerNode: true },
      { c: 7, r: 4 },
      { c: 2, r: 6, type: 'overcharge', powerNode: true },
      { c: 4, r: 6, type: 'low_ground' },
      { c: 6, r: 6, type: 'high_ground' },
      { c: 7, r: 6 },
      { c: 2, r: 8, type: 'debris', clearCost: 65, revealedType: 'high_ground' },
      { c: 4, r: 8, type: 'overcharge', powerNode: true },
      { c: 6, r: 8, type: 'debris', clearCost: 65, revealedType: 'overcharge' },
      { c: 7, r: 8, type: 'low_ground' },
      { c: 2, r: 10, type: 'high_ground' },
      { c: 4, r: 10, type: 'low_ground' },
      { c: 7, r: 10, type: 'high_ground' },
      { c: 2, r: 12 },
      { c: 7, r: 12 },
      { c: 3, r: 13, type: 'high_ground' },
      { c: 6, r: 13, type: 'overcharge', powerNode: true },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 10 },
      { c: 9, r: 10 },
      { c: 0, r: 14 },
      { c: 9, r: 14 },
    ],
  },
  {
    id: 20,
    code: 'C20',
    name: 'Apex Protocol',
    subtitle: '3 portals · Crossing arena · Dual apex finale',
    wavesBeforeBoss: 24,
    totalWaves: 25,
    doubleBoss: true,
    hpMult: 3.9,
    startGold: 220,
    bgColor: '#210c15',
    plateColor: '#2d111d',
    gridLine: '#4d1e32',
    accent: '#f43f5e',
    obstacleStyle: 'hive',
    paths: [
      expandOrthogonalPath([
        { c: 5, r: 0 },
        { c: 5, r: 3 },
        { c: 4, r: 3 },
        { c: 4, r: 6 },
        { c: 5, r: 6 },
        { c: 5, r: 9 },
        { c: 4, r: 9 },
        { c: 4, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 0, r: 3 },
        { c: 2, r: 3 },
        { c: 2, r: 6 },
        { c: 7, r: 6 },
        { c: 7, r: 11 },
        { c: 5, r: 11 },
        { c: 5, r: 14 },
      ]),
      expandOrthogonalPath([
        { c: 9, r: 3 },
        { c: 7, r: 3 },
        { c: 7, r: 9 },
        { c: 2, r: 9 },
        { c: 2, r: 12 },
        { c: 5, r: 12 },
        { c: 5, r: 14 },
      ]),
    ],
    buildPads: [
      { c: 4, r: 1 },
      { c: 6, r: 1 },
      { c: 2, r: 2, type: 'high_ground' },
      { c: 7, r: 2, type: 'high_ground' },
      { c: 1, r: 4 },
      { c: 3, r: 4, type: 'low_ground' },
      { c: 5, r: 4, type: 'overcharge', powerNode: true },
      { c: 8, r: 4 },
      { c: 3, r: 5, type: 'overcharge', powerNode: true },
      { c: 6, r: 5, type: 'low_ground' },
      { c: 3, r: 7, type: 'high_ground' },
      { c: 4, r: 7, type: 'debris', clearCost: 65, revealedType: 'overcharge' },
      { c: 6, r: 7, type: 'low_ground' },
      { c: 8, r: 7 },
      { c: 4, r: 8, type: 'low_ground' },
      { c: 6, r: 8, type: 'debris', clearCost: 65, revealedType: 'high_ground' },
      { c: 1, r: 10 },
      { c: 3, r: 10, type: 'overcharge', powerNode: true },
      { c: 5, r: 10, type: 'high_ground' },
      { c: 6, r: 10, type: 'overcharge', powerNode: true },
      { c: 8, r: 10 },
      { c: 6, r: 12, type: 'high_ground' },
      { c: 4, r: 13, type: 'high_ground' },
      { c: 6, r: 13 },
    ],
    obstacles: [
      { c: 0, r: 0 },
      { c: 9, r: 0 },
      { c: 0, r: 7 },
      { c: 9, r: 7 },
      { c: 0, r: 14 },
      { c: 9, r: 14 },
    ],
  },
];

export function getClassicMapConfig(mapId: number): ClassicMapConfig {
  return CLASSIC_MAPS.find((m) => m.id === mapId) ?? CLASSIC_MAPS[0];
}

export function getClassicMapOrderIndex(mapId: number): number {
  const idx = CLASSIC_MAPS.findIndex((m) => m.id === mapId);
  return idx >= 0 ? idx : 0;
}

export function getNextClassicMap(mapId: number): ClassicMapConfig | null {
  const idx = CLASSIC_MAPS.findIndex((m) => m.id === mapId);
  if (idx < 0 || idx >= CLASSIC_MAPS.length - 1) return null;
  return CLASSIC_MAPS[idx + 1];
}

export function getPrevClassicMap(mapId: number): ClassicMapConfig | null {
  const idx = CLASSIC_MAPS.findIndex((m) => m.id === mapId);
  if (idx <= 0) return null;
  return CLASSIC_MAPS[idx - 1];
}

export function getClassicMapByParam(param: string | null | undefined): ClassicMapConfig | null {
  if (!param) return null;
  const trimmed = param.trim();
  if (!trimmed) return null;
  const upper = trimmed.toUpperCase();
  const byCode = CLASSIC_MAPS.find((m) => m.code.toUpperCase() === upper);
  if (byCode) return byCode;
  if (/^\d+$/.test(trimmed)) {
    const num = parseInt(trimmed, 10);
    return CLASSIC_MAPS.find((m) => m.id === num) ?? null;
  }
  return null;
}

export function getClassicPadBaseType(pad: ClassicBuildPad): ClassicPadType {
  if (pad.type) return pad.type;
  return pad.powerNode ? 'overcharge' : 'normal';
}

export function isClassicDebrisBlocked(
  grid: readonly (readonly CellValue[])[] | null | undefined,
  pad: ClassicBuildPad
): boolean {
  if (getClassicPadBaseType(pad) !== 'debris') return false;
  if (!grid) return true;
  return grid[pad.r]?.[pad.c] === CELL_OBSTACLE;
}

export function getClassicPadEffectiveType(
  pad: ClassicBuildPad,
  grid?: readonly (readonly CellValue[])[] | null
): ClassicPadType {
  const base = getClassicPadBaseType(pad);
  if (base !== 'debris') return base;
  if (grid && grid[pad.r]?.[pad.c] !== CELL_OBSTACLE) {
    return pad.revealedType ?? 'normal';
  }
  return 'debris';
}

export function getClassicPadClearCost(pad: ClassicBuildPad): number {
  return typeof pad.clearCost === 'number' && Number.isFinite(pad.clearCost) && pad.clearCost > 0
    ? Math.round(pad.clearCost)
    : CLASSIC_DEBRIS_DEFAULT_COST;
}

export function clearClassicDebris(
  grid: CellValue[][],
  pad: ClassicBuildPad,
  gold: number
): {
  nextGold: number;
  cost: number;
  revealedType: 'normal' | 'high_ground' | 'low_ground' | 'overcharge';
} | null {
  if (!isClassicDebrisBlocked(grid, pad)) return null;
  const cost = getClassicPadClearCost(pad);
  if (gold < cost) return null;
  grid[pad.r][pad.c] = CELL_EMPTY;
  return {
    nextGold: gold - cost,
    cost,
    revealedType: pad.revealedType ?? 'normal',
  };
}

export function getClassicTerrainTowerMods(
  padType: ClassicPadType | null,
  towerType?: TowerId,
  terrainBonus = 0
): { rangeMul: number; fireRateMul: number; splashMul: number } {
  if (!padType || padType === 'normal' || padType === 'debris') {
    return { rangeMul: 1, fireRateMul: 1, splashMul: 1 };
  }
  if (padType === 'overcharge') {
    return { rangeMul: 1, fireRateMul: CLASSIC_OVERCHARGE_RATE_MUL, splashMul: 1 };
  }
  const extra = Number.isFinite(terrainBonus) && terrainBonus > 0 ? terrainBonus : 0;
  if (padType === 'high_ground') {
    const highRangeMul = extra > 0 ? +(CLASSIC_HIGH_GROUND_RANGE_MUL + extra).toFixed(4) : CLASSIC_HIGH_GROUND_RANGE_MUL;
    if (towerType === undefined) {
      return {
        rangeMul: highRangeMul,
        fireRateMul: 1,
        splashMul: CLASSIC_HIGH_GROUND_SPLASH_MUL,
      };
    }
    return {
      rangeMul: HIGH_GROUND_RANGE_TOWERS.has(towerType) ? highRangeMul : 1,
      fireRateMul: 1,
      splashMul: TERRAIN_SPLASH_TOWERS.has(towerType) ? CLASSIC_HIGH_GROUND_SPLASH_MUL : 1,
    };
  }
  // low_ground
  const lowSplashMul = extra > 0 ? +(CLASSIC_LOW_GROUND_SPLASH_MUL + extra).toFixed(4) : CLASSIC_LOW_GROUND_SPLASH_MUL;
  if (towerType === undefined) {
    return {
      rangeMul: CLASSIC_LOW_GROUND_RANGE_MUL,
      fireRateMul: 1,
      splashMul: lowSplashMul,
    };
  }
  return {
    rangeMul: LOW_GROUND_RANGE_PENALTY_TOWERS.has(towerType) ? CLASSIC_LOW_GROUND_RANGE_MUL : 1,
    fireRateMul: 1,
    splashMul: TERRAIN_SPLASH_TOWERS.has(towerType) ? lowSplashMul : 1,
  };
}

export function getClassicPadBonuses(
  map: ClassicMapConfig,
  c: number,
  r: number,
  grid?: readonly (readonly CellValue[])[] | null,
  towerType?: TowerId,
  terrainBonus = 0
): {
  rangeMul: number;
  fireRateMul: number;
  splashMul: number;
  effectiveType: ClassicPadType | null;
} {
  const pad = getClassicBuildPad(map, c, r);
  if (!pad) return { rangeMul: 1, fireRateMul: 1, splashMul: 1, effectiveType: null };
  const effectiveType = getClassicPadEffectiveType(pad, grid);
  const mods = getClassicTerrainTowerMods(effectiveType, towerType, terrainBonus);
  return {
    ...mods,
    effectiveType,
  };
}

export function createGridForClassicMap(mapId: number): CellValue[][] {
  const grid: CellValue[][] = [];
  for (let r = 0; r < ROWS; r++) {
    grid.push(new Array<CellValue>(COLS).fill(CELL_EMPTY));
  }
  const map = getClassicMapConfig(mapId);
  for (let i = 0; i < map.obstacles.length; i++) {
    const obs = map.obstacles[i];
    if (obs.c >= 0 && obs.c < COLS && obs.r >= 0 && obs.r < ROWS) {
      grid[obs.r][obs.c] = CELL_OBSTACLE;
    }
  }
  for (let i = 0; i < map.buildPads.length; i++) {
    const pad = map.buildPads[i];
    if (getClassicPadBaseType(pad) === 'debris') {
      if (pad.c >= 0 && pad.c < COLS && pad.r >= 0 && pad.r < ROWS) {
        grid[pad.r][pad.c] = CELL_OBSTACLE;
      }
    }
  }
  return grid;
}

export function getClassicBuildPad(
  map: ClassicMapConfig,
  c: number,
  r: number
): ClassicBuildPad | null {
  for (let i = 0; i < map.buildPads.length; i++) {
    const pad = map.buildPads[i];
    if (pad.c === c && pad.r === r) return pad;
  }
  return null;
}

export function getClassicPowerNodes(mapId: number): GridPoint[] {
  const map = getClassicMapConfig(mapId);
  return map.buildPads
    .filter((p) => getClassicPadBaseType(p) === 'overcharge')
    .map((p) => ({ c: p.c, r: p.r }));
}

export function isClassicPowerNode(mapId: number, c: number, r: number): boolean {
  const pad = getClassicBuildPad(getClassicMapConfig(mapId), c, r);
  return Boolean(pad && getClassicPadBaseType(pad) === 'overcharge');
}

export function getUniqueClassicPortals(map: ClassicMapConfig): GridPoint[] {
  const seen = new Set<string>();
  const out: GridPoint[] = [];
  for (const path of map.paths) {
    if (path.length === 0) continue;
    const p = path[0];
    const key = `${p.c},${p.r}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(p);
    }
  }
  return out;
}

export function getUniqueClassicExits(map: ClassicMapConfig): GridPoint[] {
  const seen = new Set<string>();
  const out: GridPoint[] = [];
  for (const path of map.paths) {
    if (path.length === 0) continue;
    const p = path[path.length - 1];
    const key = `${p.c},${p.r}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(p);
    }
  }
  return out;
}

export function getClassicWaveActivePathIndices(map: ClassicMapConfig, wave: number): number[] {
  const groups: number[][] = [];
  const keyToGroup = new Map<string, number>();
  for (let i = 0; i < map.paths.length; i++) {
    const path = map.paths[i];
    if (path.length === 0) continue;
    const p = path[0];
    const key = `${p.c},${p.r}`;
    let g = keyToGroup.get(key);
    if (g === undefined) {
      g = groups.length;
      keyToGroup.set(key, g);
      groups.push([]);
    }
    groups[g].push(i);
  }
  const portalCount = groups.length;
  if (portalCount <= 1) {
    return map.paths.map((_, idx) => idx);
  }
  const w = Math.max(1, Math.floor(wave));
  let activePortalIndices: number[];
  if (w >= map.totalWaves - 2 || w % 4 === 0) {
    activePortalIndices = groups.map((_, idx) => idx);
  } else if (portalCount === 2) {
    const mod = w % 4;
    activePortalIndices = mod === 1 ? [0] : mod === 2 ? [1] : [0, 1];
  } else if (portalCount === 3) {
    if (w === 1) activePortalIndices = [0];
    else if (w === 2) activePortalIndices = [1, 2];
    else if (w === 3) activePortalIndices = [0, 2];
    else {
      const mod = w % 4;
      activePortalIndices = mod === 1 ? [0, 1] : mod === 2 ? [1, 2] : [0, 2];
    }
  } else {
    if (w === 1) activePortalIndices = [0, 1];
    else if (w === 2) activePortalIndices = [2, 3];
    else if (w === 3) activePortalIndices = [0, 1, 2];
    else {
      const mod = w % 4;
      activePortalIndices = mod === 1 ? [0, 2] : mod === 2 ? [1, 3] : [0, 1, 2, 3];
    }
  }

  const out: number[] = [];
  for (const pIdx of activePortalIndices) {
    const grp = groups[pIdx];
    if (!grp) continue;
    for (const pathIdx of grp) out.push(pathIdx);
  }
  out.sort((a, b) => a - b);
  return out;
}

export function validateClassicMap(map: ClassicMapConfig): string[] {
  const errors: string[] = [];
  const inBounds = (p: GridPoint): boolean => p.c >= 0 && p.c < COLS && p.r >= 0 && p.r < ROWS;
  const pathCells = new Set<string>();

  if (map.paths.length === 0) {
    errors.push(`Map ${map.id}: must have at least 1 path`);
  }

  for (let pi = 0; pi < map.paths.length; pi++) {
    const path = map.paths[pi];
    if (path.length < 2) {
      errors.push(`Map ${map.id} path ${pi}: length < 2`);
      continue;
    }
    const selfCells = new Set<string>();
    for (let i = 0; i < path.length; i++) {
      const p = path[i];
      if (!inBounds(p)) {
        errors.push(`Map ${map.id} path ${pi}[${i}]: (${p.c},${p.r}) out of bounds`);
      }
      const key = `${p.c},${p.r}`;
      if (selfCells.has(key)) {
        errors.push(`Map ${map.id} path ${pi}[${i}]: self-overlap at (${p.c},${p.r})`);
      }
      selfCells.add(key);
      pathCells.add(key);
      if (i > 0) {
        const prev = path[i - 1];
        const manhattan = Math.abs(p.c - prev.c) + Math.abs(p.r - prev.r);
        if (manhattan !== 1) {
          errors.push(
            `Map ${map.id} path ${pi}: non-orthogonal step (${prev.c},${prev.r}) -> (${p.c},${p.r})`
          );
        }
      }
    }
  }

  const padCells = new Set<string>();
  for (let i = 0; i < map.buildPads.length; i++) {
    const pad = map.buildPads[i];
    if (!inBounds(pad)) {
      errors.push(`Map ${map.id} pad ${i}: (${pad.c},${pad.r}) out of bounds`);
    }
    const key = `${pad.c},${pad.r}`;
    if (padCells.has(key)) {
      errors.push(`Map ${map.id} pad ${i}: duplicate pad at (${pad.c},${pad.r})`);
    }
    if (pathCells.has(key)) {
      errors.push(`Map ${map.id} pad ${i}: overlaps path at (${pad.c},${pad.r})`);
    }
    padCells.add(key);
  }

  const obsCells = new Set<string>();
  for (let i = 0; i < map.obstacles.length; i++) {
    const obs = map.obstacles[i];
    if (!inBounds(obs)) {
      errors.push(`Map ${map.id} obstacle ${i}: (${obs.c},${obs.r}) out of bounds`);
    }
    const key = `${obs.c},${obs.r}`;
    if (obsCells.has(key)) {
      errors.push(`Map ${map.id} obstacle ${i}: duplicate obstacle at (${obs.c},${obs.r})`);
    }
    if (pathCells.has(key)) {
      errors.push(`Map ${map.id} obstacle ${i}: overlaps path at (${obs.c},${obs.r})`);
    }
    if (padCells.has(key)) {
      errors.push(`Map ${map.id} obstacle ${i}: overlaps pad at (${obs.c},${obs.r})`);
    }
    obsCells.add(key);
  }

  for (let i = 0; i < map.buildPads.length; i++) {
    const pad = map.buildPads[i];
    if (pad.type === 'low_ground' || pad.revealedType === 'low_ground') {
      const hasAdjRoad =
        pathCells.has(`${pad.c + 1},${pad.r}`) ||
        pathCells.has(`${pad.c - 1},${pad.r}`) ||
        pathCells.has(`${pad.c},${pad.r + 1}`) ||
        pathCells.has(`${pad.c},${pad.r - 1}`);
      if (!hasAdjRoad) {
        errors.push(
          `Map ${map.id} pad ${i}: low_ground at (${pad.c},${pad.r}) is not orthogonally adjacent to any road`
        );
      }
    }
  }

  return errors;
}

export function hasHighAndLowGroundTowers(
  map: ClassicMapConfig,
  grid: readonly (readonly CellValue[])[],
  towers: readonly Tower[]
): boolean {
  let hasHigh = false;
  let hasLow = false;
  for (let i = 0; i < towers.length; i++) {
    const tw = towers[i];
    if (tw.isTemp) continue;
    const pad = getClassicBuildPad(map, tw.c, tw.r);
    if (!pad) continue;
    const eff = getClassicPadEffectiveType(pad, grid as CellValue[][]);
    if (eff === 'high_ground') hasHigh = true;
    if (eff === 'low_ground') hasLow = true;
    if (hasHigh && hasLow) return true;
  }
  return false;
}

export function spawnClassicEnemyInit(
  map: ClassicMapConfig,
  spawnOrdinal: number,
  flying: boolean,
  explicitPathIndex?: number
): { x: number; y: number; heading: number; pathIndex: number; waypointIndex: number } {
  const pathIndex =
    typeof explicitPathIndex === 'number' &&
    Number.isInteger(explicitPathIndex) &&
    explicitPathIndex >= 0 &&
    explicitPathIndex < map.paths.length
      ? explicitPathIndex
      : Math.abs(Math.floor(spawnOrdinal)) % map.paths.length;
  const path = map.paths[pathIndex];
  const start = path[0];
  const target = flying ? path[path.length - 1] : path[Math.min(1, path.length - 1)];
  const x = start.c + 0.5;
  const y = start.r + 0.5;
  const tx = target.c + 0.5;
  const ty = target.r + 0.5;
  const heading = tx === x && ty === y ? Math.PI / 2 : Math.atan2(ty - y, tx - x);
  return {
    x,
    y,
    heading,
    pathIndex,
    waypointIndex: flying ? path.length - 1 : Math.min(1, path.length - 1),
  };
}

export function stepClassicEnemyMovement(
  enemy: Enemy,
  map: ClassicMapConfig,
  effSpeed: number,
  simDt: number
): { reachedExit: boolean; exitX: number; exitY: number } {
  const pathIdx =
    typeof enemy.pathIndex === 'number' && enemy.pathIndex >= 0 && enemy.pathIndex < map.paths.length
      ? enemy.pathIndex
      : 0;
  const path = map.paths[pathIdx];
  const exitPt = path[path.length - 1];
  const exitX = exitPt.c + 0.5;
  const exitY = exitPt.r + 0.5;

  let remaining = Math.max(0, effSpeed * simDt);
  if (enemy.flying) {
    const dx = exitX - enemy.x;
    const dy = exitY - enemy.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001) enemy.heading = Math.atan2(dy, dx);
    if (dist <= remaining) {
      enemy.x = exitX;
      enemy.y = exitY;
    } else if (dist > 0) {
      enemy.x += (dx / dist) * remaining;
      enemy.y += (dy / dist) * remaining;
    }
    return {
      reachedExit: Math.hypot(enemy.x - exitX, enemy.y - exitY) < 0.22,
      exitX,
      exitY,
    };
  }

  let wpIdx =
    typeof enemy.waypointIndex === 'number' && enemy.waypointIndex >= 0
      ? Math.min(path.length - 1, Math.floor(enemy.waypointIndex))
      : 1;

  let safety = path.length + 2;
  while (remaining > 1e-6 && wpIdx < path.length && safety-- > 0) {
    const wp = path[wpIdx];
    const tx = wp.c + 0.5;
    const ty = wp.r + 0.5;
    const dx = tx - enemy.x;
    const dy = ty - enemy.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001) {
      enemy.heading = Math.atan2(dy, dx);
    }
    if (dist <= remaining) {
      enemy.x = tx;
      enemy.y = ty;
      remaining -= dist;
      if (wpIdx < path.length - 1) {
        wpIdx += 1;
      } else {
        remaining = 0;
        break;
      }
    } else {
      enemy.x += (dx / dist) * remaining;
      enemy.y += (dy / dist) * remaining;
      remaining = 0;
    }
  }
  enemy.waypointIndex = wpIdx;

  return {
    reachedExit: Math.hypot(enemy.x - exitX, enemy.y - exitY) < 0.22,
    exitX,
    exitY,
  };
}

export function getClassicEnemyExitDistance(enemy: Enemy, map: ClassicMapConfig): number {
  const pathIdx =
    typeof enemy.pathIndex === 'number' && enemy.pathIndex >= 0 && enemy.pathIndex < map.paths.length
      ? enemy.pathIndex
      : 0;
  const path = map.paths[pathIdx];
  const exitPt = path[path.length - 1];
  if (enemy.flying) {
    return Math.hypot(exitPt.c + 0.5 - enemy.x, exitPt.r + 0.5 - enemy.y);
  }
  const wpIdx =
    typeof enemy.waypointIndex === 'number' && enemy.waypointIndex >= 0
      ? Math.min(path.length - 1, Math.floor(enemy.waypointIndex))
      : 1;
  const wp = path[wpIdx];
  const distToWp = Math.hypot(wp.c + 0.5 - enemy.x, wp.r + 0.5 - enemy.y);
  return distToWp + Math.max(0, path.length - 1 - wpIdx);
}

export function createClassicSplitChildParams(
  parent: Enemy,
  index: number,
  total: number
): { x: number; y: number; heading: number; pathIndex: number; waypointIndex: number } {
  const jitter = (index - (total - 1) / 2) * 0.18;
  return {
    x: Math.max(0.3, Math.min(COLS - 0.3, parent.x + Math.cos(parent.heading + Math.PI / 2) * jitter)),
    y: Math.max(0.3, Math.min(ROWS - 0.3, parent.y + Math.sin(parent.heading + Math.PI / 2) * jitter)),
    heading: parent.heading,
    pathIndex: parent.pathIndex ?? 0,
    waypointIndex: parent.waypointIndex ?? 1,
  };
}

export function findNearestClassicPathWaypoint(
  x: number,
  y: number,
  map: ClassicMapConfig,
  preferredPathIndex?: number
): { x: number; y: number; heading: number; pathIndex: number; waypointIndex: number } {
  const pathIndex =
    typeof preferredPathIndex === 'number' &&
    preferredPathIndex >= 0 &&
    preferredPathIndex < map.paths.length
      ? preferredPathIndex
      : 0;
  const path = map.paths[pathIndex];
  if (!path || path.length === 0) {
    return { x, y, heading: Math.PI / 2, pathIndex: 0, waypointIndex: 0 };
  }
  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < path.length; i++) {
    const px = path[i].c + 0.5;
    const py = path[i].r + 0.5;
    const dSq = (px - x) * (px - x) + (py - y) * (py - y);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIdx = i;
    }
  }
  const exitPt = path[path.length - 1];
  const exitDist = Math.hypot(exitPt.c + 0.5 - x, exitPt.r + 0.5 - y);
  if (bestIdx === path.length - 1 && path.length > 1 && exitDist >= 0.7) {
    bestIdx = path.length - 2;
  }
  const wp = path[bestIdx];
  const wx = wp.c + 0.5;
  const wy = wp.r + 0.5;
  const nextIdx = Math.min(path.length - 1, bestIdx + 1);
  const next = path[nextIdx];
  const heading =
    next.c === wp.c && next.r === wp.r
      ? Math.PI / 2
      : Math.atan2(next.r - wp.r, next.c - wp.c);
  return {
    x: wx,
    y: wy,
    heading,
    pathIndex,
    waypointIndex: nextIdx,
  };
}
