import {
  CELL_EMPTY,
  CELL_OBSTACLE,
  CELL_TEMP,
  COLS,
  EXIT,
  ROWS,
  SPAWN,
  type CellValue,
  type GridPoint,
  type PlacementCheck,
} from './types.ts';

export function computeDistanceField(grid: CellValue[][]): number[][] {
  const dist: number[][] = [];
  for (let r = 0; r < ROWS; r++) {
    dist.push(new Array<number>(COLS).fill(Infinity));
  }
  if (grid[EXIT.r][EXIT.c] !== CELL_EMPTY) {
    return dist;
  }
  const queue = new Int16Array(COLS * ROWS * 2);
  let head = 0;
  let tail = 0;
  dist[EXIT.r][EXIT.c] = 0;
  queue[tail++] = EXIT.c;
  queue[tail++] = EXIT.r;

  const dirs: ReadonlyArray<[number, number]> = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  while (head < tail) {
    const c = queue[head++];
    const r = queue[head++];
    const nextDist = dist[r][c] + 1;
    for (let i = 0; i < 4; i++) {
      const nc = c + dirs[i][0];
      const nr = r + dirs[i][1];
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (grid[nr][nc] !== CELL_EMPTY) continue;
      if (dist[nr][nc] > nextDist) {
        dist[nr][nc] = nextDist;
        queue[tail++] = nc;
        queue[tail++] = nr;
      }
    }
  }
  return dist;
}

export function reconstructPath(
  dist: number[][],
  startC: number,
  startR: number
): GridPoint[] | null {
  if (!Number.isFinite(dist[startR]?.[startC])) return null;
  const path: GridPoint[] = [{ c: startC, r: startR }];
  let c = startC;
  let r = startR;
  const dirs: ReadonlyArray<[number, number]> = [
    [0, 1],
    [-1, 0],
    [1, 0],
    [0, -1],
  ];
  let safety = COLS * ROWS + 2;
  while ((c !== EXIT.c || r !== EXIT.r) && safety-- > 0) {
    const curD = dist[r][c];
    let bestC = -1;
    let bestR = -1;
    for (let i = 0; i < 4; i++) {
      const nc = c + dirs[i][0];
      const nr = r + dirs[i][1];
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (dist[nr][nc] === curD - 1) {
        bestC = nc;
        bestR = nr;
        break;
      }
    }
    if (bestC === -1) return null;
    c = bestC;
    r = bestR;
    path.push({ c, r });
  }
  return path;
}

export function checkPlacement(
  grid: CellValue[][],
  c: number,
  r: number,
  enemies?: ReadonlyArray<{ x: number; y: number; dead: boolean }>
): PlacementCheck {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) {
    return { valid: false, reason: 'Out of sector bounds', dist: null, path: null };
  }
  if ((c === SPAWN.c && r === SPAWN.r) || (c === EXIT.c && r === EXIT.r)) {
    return { valid: false, reason: 'Cannot block Breach or Blast Door', dist: null, path: null };
  }
  if (grid[r][c] === CELL_OBSTACLE) {
    return { valid: false, reason: 'Impassable terrain obstacle', dist: null, path: null };
  }
  if (grid[r][c] !== CELL_EMPTY) {
    return { valid: false, reason: 'Sector tile occupied', dist: null, path: null };
  }

  const prev = grid[r][c];
  grid[r][c] = CELL_TEMP;
  const dist = computeDistanceField(grid);
  grid[r][c] = prev;

  if (!Number.isFinite(dist[SPAWN.r][SPAWN.c])) {
    return { valid: false, reason: 'Blocks route from Breach to Blast Door', dist: null, path: null };
  }

  if (enemies && enemies.length > 0) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.dead) continue;
      const ec = Math.max(0, Math.min(COLS - 1, Math.floor(e.x)));
      const er = Math.max(0, Math.min(ROWS - 1, Math.floor(e.y)));
      if (!Number.isFinite(dist[er][ec])) {
        return { valid: false, reason: 'Would trap active Xenos', dist: null, path: null };
      }
    }
  }

  const path = reconstructPath(dist, SPAWN.c, SPAWN.r);
  if (!path) {
    return { valid: false, reason: 'No valid path', dist: null, path: null };
  }
  return { valid: true, reason: '', dist, path };
}

export function getEnemyExitDistance(
  enemy: { x: number; y: number; flying?: boolean },
  distField: number[][] | null
): number {
  const euclid = Math.hypot(EXIT.c + 0.5 - enemy.x, EXIT.r + 0.5 - enemy.y);
  if (enemy.flying) return euclid;
  const ec = Math.max(0, Math.min(COLS - 1, Math.floor(enemy.x)));
  const er = Math.max(0, Math.min(ROWS - 1, Math.floor(enemy.y)));
  const bfsDist = distField?.[er]?.[ec];
  return Number.isFinite(bfsDist) ? (bfsDist as number) : euclid + COLS * ROWS;
}

export function findNearestWalkableMazeCell(
  x: number,
  y: number,
  distField: number[][] | null
): GridPoint {
  const startC = Math.max(0, Math.min(COLS - 1, Math.floor(x)));
  const startR = Math.max(0, Math.min(ROWS - 1, Math.floor(y)));
  if (distField && Number.isFinite(distField[startR]?.[startC])) {
    return { c: startC, r: startR };
  }
  if (!distField) {
    return { c: startC, r: startR };
  }
  let bestC: number = SPAWN.c;
  let bestR: number = SPAWN.r;
  let bestDistSq = Infinity;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!Number.isFinite(distField[r]?.[c])) continue;
      const dSq = (c + 0.5 - x) * (c + 0.5 - x) + (r + 0.5 - y) * (r + 0.5 - y);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestC = c;
        bestR = r;
      }
    }
  }
  return { c: bestC, r: bestR };
}
