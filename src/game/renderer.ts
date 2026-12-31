import { BARRICADE_DEFS } from './barricades.ts';
import {
  getClassicBuildPad,
  getClassicMapConfig,
  getClassicPadBonuses,
  getClassicPadClearCost,
  getClassicPadEffectiveType,
  getUniqueClassicExits,
  isClassicDebrisBlocked,
} from './classic.ts';
import { t } from './i18n.ts';
import {
  TOWER_DEFS,
  getClassicWavePortalPreviews,
  getPowerNodes,
  getTowerStats,
  type ClassicPortalPreview,
} from './config.ts';
import { getDailyClassicSpec } from './daily.ts';
import { computeDirectiveModifiers, getEffectiveTowerRange } from './directives.ts';
import { isBossKind } from './enemies.ts';
import { getSectorConfig } from './levels.ts';
import { getSprites } from './sprites.ts';
import {
  CELL_OBSTACLE,
  CELL_WALL,
  COLS,
  EXIT,
  MAX_FLOATING_TEXT,
  MAX_PARTICLES,
  ROWS,
  SPAWN,
  type BarricadeTier,
  type CanvasLayout,
  type ClassicBarricade,
  type ClassicMapConfig,
  type Enemy,
  type FloatingText,
  type GameMode,
  type GameState,
  type GridPoint,
  type ObstacleStyle,
  type Particle,
  type SectorConfig,
  type TowerId,
} from './types.ts';

interface TurretDrawParams {
  type: TowerId;
  level: number;
  angle: number;
  recoil: number;
  muzzleFlash: number;
  fireAnimTimer?: number;
  fireAnimDur?: number;
}

// Deterministic hash for stable per-tile grime/scratches/rivets
function tileHash(a: number, b: number, salt = 0): number {
  let n = (a * 374761393 + b * 668265263 + salt * 1442695041) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

// Offscreen floor texture cache (rebuilt only when sector, mode, cell size, or DPR changes)
let floorCache: {
  key: string;
  canvas: HTMLCanvasElement;
} | null = null;

function getSectorFloorCanvas(
  sec: SectorConfig,
  cell: number,
  w: number,
  h: number,
  dpr: number,
  mode: GameMode = 'maze'
): HTMLCanvasElement {
  const key = `${mode}:${sec.id}:${sec.code}:${sec.subtitle}:${sec.bgColor}:${sec.obstacleStyle}:${cell}:${w}:${h}:${dpr}`;
  if (floorCache && floorCache.key === key) return floorCache.canvas;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Base fill
  ctx.fillStyle = sec.bgColor;
  ctx.fillRect(0, 0, w, h);

  // Weathered industrial deck tiles with bevels, rivets, scratches & oil grime
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * cell;
      const y = r * cell;
      const h1 = tileHash(c, r, 1 + sec.id);
      const h2 = tileHash(c, r, 7 + sec.id);
      const h3 = tileHash(c, r, 19 + sec.id);

      // Alternating plate base
      ctx.fillStyle = (r + c) % 2 === 0 ? sec.plateColor : sec.bgColor;
      ctx.fillRect(x, y, cell, cell);

      // Subtle shade variation per tile
      if (h1 > 0.5) {
        ctx.fillStyle = `rgba(255,255,255,${((h1 - 0.5) * 0.055).toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(0,0,0,${((0.5 - h1) * 0.14).toFixed(3)})`;
      }
      ctx.fillRect(x, y, cell, cell);

      // Top-left bevel highlight & bottom-right shadow seam
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(x + 1, y + 1, cell - 2, 1.5);
      ctx.fillRect(x + 1, y + 1, 1.5, cell - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(x + 1, y + cell - 2, cell - 1, 1.5);
      ctx.fillRect(x + cell - 2, y + 1, 1.5, cell - 1);

      // Recessed grating / floor plate variation
      if (h2 > 0.72) {
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const pad = cell * 0.2;
        for (let g = pad; g < cell - pad; g += 4) {
          ctx.moveTo(x + pad, y + g);
          ctx.lineTo(x + cell - pad, y + g);
        }
        ctx.stroke();
      } else if (h2 < 0.2) {
        // Oil / scorch stain
        const grad = ctx.createRadialGradient(
          x + cell * (0.3 + h3 * 0.4),
          y + cell * (0.3 + h1 * 0.4),
          1,
          x + cell * 0.5,
          y + cell * 0.5,
          cell * 0.42
        );
        grad.addColorStop(0, 'rgba(0,0,0,0.28)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cell, cell);
      }

      // Surface scratches
      if (h3 > 0.58) {
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(x + cell * (0.15 + h1 * 0.3), y + cell * (0.2 + h2 * 0.4));
        ctx.lineTo(x + cell * (0.55 + h3 * 0.3), y + cell * (0.35 + h1 * 0.35));
        ctx.stroke();
      }

      // Corner rivets on metal deck sectors
      const rOff = 3;
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(x + rOff, y + rOff, 1.8, 1.8);
      ctx.fillRect(x + cell - rOff - 1.8, y + rOff, 1.8, 1.8);
      ctx.fillRect(x + rOff, y + cell - rOff - 1.8, 1.8, 1.8);
      ctx.fillRect(x + cell - rOff - 1.8, y + cell - rOff - 1.8, 1.8, 1.8);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + rOff, y + rOff, 1, 1);
      ctx.fillRect(x + cell - rOff - 1.8, y + rOff, 1, 1);
    }
  }

  // Subtle grime dots across whole arena
  for (let i = 0; i < 260; i++) {
    const px = tileHash(i, 3, sec.id) * w;
    const py = tileHash(i, 11, sec.id) * h;
    const sz = 0.8 + tileHash(i, 17, sec.id) * 1.8;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(255,240,210,0.035)';
    ctx.fillRect(px, py, sz, sz);
  }

  // Grid weld lines
  ctx.strokeStyle = sec.gridLine;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let c = 0; c <= COLS; c++) {
    const x = c * cell + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let r = 0; r <= ROWS; r++) {
    const y = r * cell + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Heavy industrial perimeter shadow / vignette
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.25,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.72
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  floorCache = { key, canvas };
  return canvas;
}

export function getTowerSvg(type: TowerId | 'wall', size?: number): string {
  const s = size || 22;
  if (type === 'wall') {
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><rect x="2.5" y="3.5" width="19" height="17" rx="2" fill="#2b333d" stroke="#64748b" stroke-width="1.4"/><path d="M5 17L9 7h3l-4 10H5zm6 0L15 7h3l-4 10h-3z" fill="#eab308"/><rect x="4" y="5" width="2" height="2" fill="#94a3b8"/><rect x="18" y="5" width="2" height="2" fill="#94a3b8"/></svg>`;
  }
  const def = TOWER_DEFS[type];
  if (!def) return '';
  const c = def.color;
  const base = `<polygon points="7,2 17,2 22,7 22,17 17,22 7,22 2,17 2,7" fill="#222a33" stroke="#64748b" stroke-width="1.3"/>`;
  let inner = '';
  switch (type) {
    case 'plasma':
      inner = `<rect x="8" y="3" width="3" height="10" rx="1" fill="${c}"/><rect x="13" y="3" width="3" height="10" rx="1" fill="${c}"/><circle cx="12" cy="14" r="4.5" fill="#182028" stroke="${c}" stroke-width="1.8"/><circle cx="12" cy="14" r="2" fill="#fed7aa"/>`;
      break;
    case 'cryo':
      inner = `<polygon points="12,3 19,12 12,21 5,12" fill="#182028" stroke="${c}" stroke-width="1.8"/><polygon points="12,7 15.5,12 12,17 8.5,12" fill="${c}"/>`;
      break;
    case 'mortar':
      inner = `<circle cx="12" cy="13" r="6" fill="#182028" stroke="${c}" stroke-width="2"/><circle cx="12" cy="13" r="3" fill="#0d1117" stroke="${c}" stroke-width="1.4"/><rect x="10" y="3" width="4" height="5" rx="1" fill="${c}"/>`;
      break;
    case 'gatling':
      inner = `<rect x="7" y="3" width="2.2" height="10" fill="${c}"/><rect x="10.9" y="2.5" width="2.2" height="10.5" fill="${c}"/><rect x="14.8" y="3" width="2.2" height="10" fill="${c}"/><rect x="7" y="12" width="10" height="6" rx="2" fill="#182028" stroke="${c}" stroke-width="1.6"/>`;
      break;
    case 'acid_mist':
      inner = `<circle cx="10" cy="13" r="4" fill="${c}" fill-opacity="0.8"/><circle cx="14.5" cy="12" r="3.5" fill="${c}"/><circle cx="12" cy="8.5" r="3" fill="#d9f99d"/>`;
      break;
    case 'napalm_siege':
      inner = `<path d="M12 3c2.5 3.5 5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 2.5-5.5 5-9z" fill="${c}"/><path d="M12 9c1.2 1.8 2.2 2.8 2.2 4.3a2.2 2.2 0 0 1-4.4 0c0-1.5 1-2.5 2.2-4.3z" fill="#fef08a"/>`;
      break;
    case 'tesla_coil':
      inner = `<path d="M13 3L7 13h4.5L10.5 21L17 11h-4.5L13 3z" fill="${c}" stroke="#f3e8ff" stroke-width="0.6"/>`;
      break;
    case 'railgun':
      inner = `<rect x="8.5" y="2.5" width="2" height="13" fill="${c}"/><rect x="13.5" y="2.5" width="2" height="13" fill="${c}"/><rect x="7" y="13" width="10" height="5" rx="1.5" fill="#182028" stroke="${c}" stroke-width="1.5"/><line x1="12" y1="3" x2="12" y2="12" stroke="#e0f2fe" stroke-width="1.5"/>`;
      break;
    case 'gravity_well':
      inner = `<circle cx="12" cy="12" r="6.5" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="3.8" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="1.8" fill="#ccfbf1"/>`;
      break;
    case 'flak_storm':
      inner = `<path d="M12 4v5M12 15v5M4 12h5M15 12h5M6.5 6.5l3.5 3.5M14 14l3.5 3.5M17.5 6.5L14 10M10 14l-3.5 3.5" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="2.2" fill="#fef3c7"/>`;
      break;
    case 'laser':
      inner = `<rect x="10.5" y="2.5" width="3" height="12" rx="1" fill="${c}"/><circle cx="12" cy="15" r="4.5" fill="#182028" stroke="${c}" stroke-width="1.8"/><circle cx="12" cy="15" r="1.8" fill="#fbcfe8"/>`;
      break;
    case 'sam':
      inner = `<rect x="6" y="7" width="12" height="10" rx="2" fill="#182028" stroke="${c}" stroke-width="1.6"/><polygon points="9,4 11,9 7,9" fill="${c}"/><polygon points="15,4 17,9 13,9" fill="${c}"/><circle cx="9" cy="13.5" r="1.5" fill="#cffafe"/><circle cx="15" cy="13.5" r="1.5" fill="#cffafe"/>`;
      break;
    case 'ion_beam':
      inner = `<rect x="9.5" y="2" width="5" height="13" rx="1.5" fill="${c}"/><line x1="12" y1="2" x2="12" y2="15" stroke="#ffe4e6" stroke-width="1.6"/><circle cx="12" cy="15.5" r="4.5" fill="#182028" stroke="${c}" stroke-width="1.8"/>`;
      break;
    case 'frost_shard':
      inner = `<polygon points="12,2.5 18,9.5 14.5,20 9.5,20 6,9.5" fill="#182028" stroke="${c}" stroke-width="1.7"/><polygon points="12,5 15,10.5 12,16.5 9,10.5" fill="${c}"/>`;
      break;
    case 'orbital_strike':
      inner = `<circle cx="12" cy="12" r="7" fill="none" stroke="${c}" stroke-width="1.6"/><line x1="12" y1="2.5" x2="12" y2="21.5" stroke="${c}" stroke-width="1.4"/><line x1="2.5" y1="12" x2="21.5" y2="12" stroke="${c}" stroke-width="1.4"/><circle cx="12" cy="12" r="2.6" fill="#fef9c3"/>`;
      break;
    case 'sky_shield':
      inner = `<polygon points="12,3 20,8 17,18 12,21 7,18 4,8" fill="#182028" stroke="${c}" stroke-width="1.7"/><path d="M12 6l4 5h-3v6h-2v-6H8l4-5z" fill="${c}"/>`;
      break;
    case 'seismic_thumper':
      inner = `<circle cx="12" cy="12" r="6.8" fill="#182028" stroke="${c}" stroke-width="1.8"/><circle cx="12" cy="12" r="3.4" fill="none" stroke="#fde047" stroke-width="1.4" stroke-dasharray="2.5 1.8"/><circle cx="12" cy="12" r="1.6" fill="${c}"/><rect x="10.8" y="2.8" width="2.4" height="3.2" fill="#94a3b8"/><rect x="10.8" y="18" width="2.4" height="3.2" fill="#94a3b8"/><rect x="2.8" y="10.8" width="3.2" height="2.4" fill="#94a3b8"/><rect x="18" y="10.8" width="3.2" height="2.4" fill="#94a3b8"/>`;
      break;
    case 'thermite_mortar':
      inner = `<circle cx="11.5" cy="13" r="6" fill="#182028" stroke="${c}" stroke-width="1.9"/><rect x="9.3" y="2.5" width="4.4" height="7" rx="1" fill="#f97316" stroke="#fef08a" stroke-width="0.9"/><circle cx="6.2" cy="16.5" r="2.1" fill="#fb923c"/><circle cx="17.2" cy="16.5" r="2.1" fill="#fb923c"/><circle cx="11.5" cy="13" r="2.3" fill="#fff7ed"/>`;
      break;
  }
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24">${base}${inner}</svg>`;
}

export function getBarricadeSvg(tier: BarricadeTier, size = 22): string {
  const s = size;
  if (tier === 'steel') {
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="10" rx="1.8" fill="#2c3540" stroke="#94a3b8" stroke-width="1.3"/><path d="M5.5 16L9 8h2.6l-3.5 8H5.5zm5 0L14 8h2.6l-3.5 8h-2.6zm5 0L18.5 9.2V16H15.5z" fill="#eab308"/></svg>`;
  }
  if (tier === 'energy') {
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><rect x="2" y="6.5" width="5" height="11" rx="1" fill="#2c3540" stroke="#94a3b8" stroke-width="1.2"/><rect x="17" y="6.5" width="5" height="11" rx="1" fill="#2c3540" stroke="#94a3b8" stroke-width="1.2"/><rect x="7" y="8.5" width="10" height="7" fill="rgba(56,189,248,0.42)" stroke="#7dd3fc" stroke-width="1"/><path d="M7 12h3l1.5-2 1.5 4 1.5-2H17" fill="none" stroke="#e0f2fe" stroke-width="1.3" stroke-linecap="round"/></svg>`;
  }
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><rect x="2.5" y="3.5" width="19" height="17" rx="2" fill="#2b333d" stroke="#cbd5e1" stroke-width="1.4"/><path d="M5 17L9 7h3l-4 10H5zm6 0L15 7h3l-4 10h-3z" fill="#eab308"/><rect x="4" y="5" width="2" height="2" fill="#cbd5e1"/><rect x="18" y="5" width="2" height="2" fill="#cbd5e1"/></svg>`;
}

export function createCanvasLayout(): CanvasLayout {
  return { cell: 32, width: 320, height: 480, dpr: 1 };
}

export function resizeCanvas(
  canvasWrap: HTMLElement,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  layout: CanvasLayout
): void {
  const rect = canvasWrap.getBoundingClientRect();
  const availW = Math.max(200, rect.width - 16);
  const availH = Math.max(300, rect.height - 12);
  const cell = Math.max(18, Math.floor(Math.min(availW / COLS, availH / ROWS)));
  const cssW = cell * COLS;
  const cssH = cell * ROWS;
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

  layout.cell = cell;
  layout.width = cssW;
  layout.height = cssH;
  layout.dpr = dpr;

  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function screenToGrid(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number
): GridPoint | null {
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const c = Math.floor((x / rect.width) * COLS);
  const r = Math.floor((y / rect.height) * ROWS);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
  return { c, r };
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rotation: number
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHazardBarricade(
  ctx: CanvasRenderingContext2D,
  c: number,
  r: number,
  cell: number
): void {
  const sp = getSprites()?.barricade;
  if (sp && sp.loaded) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fillRect(c * cell + 4, r * cell + 5, cell - 4, cell - 4);
    ctx.drawImage(sp.img, c * cell + 1, r * cell + 1, cell - 2, cell - 2);
    ctx.restore();
    return;
  }
  const x = c * cell + 2;
  const y = r * cell + 2;
  const s = cell - 4;
  const ext = Math.max(2.5, cell * 0.11);

  // Cast shadow to bottom-right
  ctx.fillStyle = 'rgba(0,0,0,0.48)';
  ctx.fillRect(x + 2.5, y + 3.5, s, s);

  // Extruded dark steel front skirt (2.5D thickness)
  ctx.fillStyle = '#141a22';
  ctx.fillRect(x, y + s - ext, s, ext + 0.5);

  // Main beveled armor block gradient
  const grad = ctx.createLinearGradient(x, y, x, y + s - ext);
  grad.addColorStop(0, '#465261');
  grad.addColorStop(0.55, '#2d3744');
  grad.addColorStop(1, '#1c242e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, s, s - ext * 0.7);

  // Outer weld outline
  ctx.strokeStyle = '#090d12';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);

  // Top edge specular highlight
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(x + 1.5, y + 1.2, s - 3, 1.3);

  // Recessed armored center hatch
  ctx.fillStyle = '#1a222c';
  ctx.fillRect(x + s * 0.16, y + s * 0.16, s * 0.68, s * 0.36);
  ctx.strokeStyle = '#526072';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(x + s * 0.16, y + s * 0.16, s * 0.68, s * 0.36);

  // Diagonal yellow/black hazard caution band
  const bandX = x + 2;
  const bandY = y + s * 0.58;
  const bandW = s - 4;
  const bandH = Math.max(4.5, s * 0.22);
  ctx.save();
  ctx.beginPath();
  ctx.rect(bandX, bandY, bandW, bandH);
  ctx.clip();
  ctx.fillStyle = '#101318';
  ctx.fillRect(bandX, bandY, bandW, bandH);
  ctx.fillStyle = '#d99a08';
  const step = Math.max(5, bandH * 1.15);
  for (let dx = -bandH; dx < bandW + bandH; dx += step * 1.6) {
    ctx.beginPath();
    ctx.moveTo(bandX + dx, bandY + bandH);
    ctx.lineTo(bandX + dx + step * 0.8, bandY + bandH);
    ctx.lineTo(bandX + dx + step * 0.8 + bandH * 0.7, bandY);
    ctx.lineTo(bandX + dx + bandH * 0.7, bandY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Subtle grime & corner rivets
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + 3, y + 3, 2, 2);
  ctx.fillRect(x + s - 5, y + 3, 2, 2);
  ctx.fillStyle = '#9aa8ba';
  ctx.fillRect(x + 3, y + 3, 1.1, 1.1);
  ctx.fillRect(x + s - 5, y + 3, 1.1, 1.1);
}

function drawSectorObstacle(
  ctx: CanvasRenderingContext2D,
  c: number,
  r: number,
  cell: number,
  style: ObstacleStyle,
  animTime: number
): void {
  const cx = (c + 0.5) * cell;
  const cy = (r + 0.5) * cell;
  const s = cell - 3;
  const x = c * cell + 1.5;
  const y = r * cell + 1.5;

  const sp = getSprites()?.obstacles[style];
  if (sp && sp.loaded) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 3, cell * 0.44, cell * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    const drawW = sp.img.naturalWidth >= sp.img.naturalHeight ? cell * 1.02 : cell * 1.02 * (sp.img.naturalWidth / sp.img.naturalHeight);
    const drawH = sp.img.naturalHeight >= sp.img.naturalWidth ? cell * 1.02 : cell * 1.02 * (sp.img.naturalHeight / sp.img.naturalWidth);
    ctx.drawImage(sp.img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    ctx.restore();
    return;
  }

  ctx.save();
  // Cast ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.46)';
  ctx.beginPath();
  ctx.ellipse(cx + 2, cy + 3, cell * 0.43, cell * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'bulkhead') {
    const grad = ctx.createLinearGradient(x, y, x + s, y + s);
    grad.addColorStop(0, '#44505e');
    grad.addColorStop(0.5, '#2b3440');
    grad.addColorStop(1, '#141a21');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#090d12';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    ctx.strokeStyle = '#1b222b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 4);
    ctx.lineTo(x + s - 4, y + s - 4);
    ctx.moveTo(x + s - 4, y + 4);
    ctx.lineTo(x + 4, y + s - 4);
    ctx.stroke();
    // Center bolt cap
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x + 2, y + 1.5, s - 4, 1.3);
  } else if (style === 'ice') {
    const grad = ctx.createLinearGradient(cx - cell * 0.35, cy - cell * 0.35, cx + cell * 0.35, cy + cell * 0.35);
    grad.addColorStop(0, '#38bdf8');
    grad.addColorStop(0.45, '#1e4a73');
    grad.addColorStop(1, '#0c2238');
    ctx.fillStyle = grad;
    drawPolygon(ctx, cx, cy, cell * 0.43, 6, 0.25);
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(224,242,254,0.35)';
    drawPolygon(ctx, cx - cell * 0.08, cy - cell * 0.08, cell * 0.18, 5, 0.6);
    ctx.fill();
  } else if (style === 'crater') {
    ctx.fillStyle = '#0e1610';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, cell * 0.32);
    glow.addColorStop(0, 'rgba(163, 230, 53, 0.85)');
    glow.addColorStop(0.55, 'rgba(77, 124, 15, 0.55)');
    glow.addColorStop(1, 'rgba(20, 40, 12, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.32, 0, Math.PI * 2);
    ctx.fill();
    // Rising bubble
    const bp = (animTime * 0.9 + c * 0.7 + r * 0.3) % 1;
    ctx.strokeStyle = `rgba(217,249,157,${(1 - bp) * 0.7})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(c + r) * cell * 0.08, cy, cell * (0.04 + bp * 0.16), 0, Math.PI * 2);
    ctx.stroke();
  } else if (style === 'hive') {
    const pulse = 0.7 + Math.sin(animTime * 3.2 + c + r) * 0.25;
    const grad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, cell * 0.45);
    grad.addColorStop(0, '#7f1d1d');
    grad.addColorStop(0.6, '#3b1116');
    grad.addColorStop(1, '#18070a');
    ctx.fillStyle = grad;
    drawPolygon(ctx, cx, cy, cell * 0.44, 7, 0.4);
    ctx.fill();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = `rgba(239, 68, 68, ${(0.55 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Craggy Martian rock pillar with directional shading
    const grad = ctx.createLinearGradient(cx - cell * 0.35, cy - cell * 0.35, cx + cell * 0.35, cy + cell * 0.35);
    grad.addColorStop(0, '#7a4b36');
    grad.addColorStop(0.5, '#4c2c1e');
    grad.addColorStop(1, '#26140d');
    ctx.fillStyle = grad;
    drawPolygon(ctx, cx, cy, cell * 0.43, 6, 0.35);
    ctx.fill();
    ctx.strokeStyle = '#190d08';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,210,180,0.14)';
    drawPolygon(ctx, cx - cell * 0.08, cy - cell * 0.08, cell * 0.2, 5, 0.8);
    ctx.fill();
  }
  ctx.restore();
}

function drawTurret(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cell: number,
  tower: TurretDrawParams
): void {
  const def = TOWER_DEFS[tower.type];
  const r = cell * 0.39;
  const sp = getSprites()?.towers[tower.type];
  if (sp && sp.loaded) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 3, cell * 0.42, cell * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    const timer = tower.fireAnimTimer ?? 0;
    const dur = Math.max(0.05, tower.fireAnimDur ?? 0.36);
    let frameIdx = 0;
    if (timer > 0) {
      const progress = Math.min(1, Math.max(0, 1 - timer / dur));
      frameIdx = 1 + Math.min(sp.frames - 2, Math.floor(progress * (sp.frames - 1)));
    }
    ctx.translate(cx, cy);
    ctx.rotate(tower.angle);
    const kick = -tower.recoil * cell * 0.08;
    ctx.translate(kick, 0);
    const sz = cell * 1.18;
    ctx.drawImage(sp.img, frameIdx * sp.frameSize, 0, sp.frameSize, sp.img.naturalHeight, -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
    if (tower.level > 1) {
      ctx.save();
      const pipY = cy + cell * 0.38;
      const gap = 5.5;
      const startX = cx - ((tower.level - 1) * gap) / 2;
      for (let i = 0; i < tower.level; i++) {
        ctx.fillStyle = '#090d12';
        ctx.fillRect(startX + i * gap - 2, pipY - 2, 4, 4);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(startX + i * gap - 1.4, pipY - 1.4, 2.8, 2.8);
      }
      ctx.restore();
    }
    if (def.targets !== 'both') {
      ctx.save();
      const px = cx + cell * 0.33;
      const py = cy - cell * 0.33;
      ctx.fillStyle = '#090d12';
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.targets === 'air' ? '#38bdf8' : '#f59e0b';
      if (def.targets === 'air') {
        ctx.beginPath();
        ctx.moveTo(px, py - 2.6);
        ctx.lineTo(px + 2.6, py + 2);
        ctx.lineTo(px - 2.6, py + 2);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }
      ctx.restore();
    }
    return;
  }

  ctx.save();
  // Cast ground drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  drawPolygon(ctx, cx + 2, cy + 3, r, 8, Math.PI / 8);
  ctx.fill();

  // Heavy beveled octagonal steel bunker base
  const baseGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  baseGrad.addColorStop(0, '#3e4a59');
  baseGrad.addColorStop(0.45, '#262f3b');
  baseGrad.addColorStop(1, '#121820');
  ctx.fillStyle = baseGrad;
  ctx.strokeStyle = '#090d12';
  ctx.lineWidth = 1.4;
  drawPolygon(ctx, cx, cy, r, 8, Math.PI / 8);
  ctx.fill();
  ctx.stroke();

  // Inner metallic trim & bolts
  ctx.strokeStyle = 'rgba(255,255,255,0.11)';
  ctx.lineWidth = 1;
  drawPolygon(ctx, cx, cy, r * 0.86, 8, Math.PI / 8);
  ctx.stroke();

  ctx.fillStyle = '#8b99ab';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const rx = cx + Math.cos(a) * r * 0.72;
    const ry = cy + Math.sin(a) * r * 0.72;
    ctx.fillRect(rx - 1.1, ry - 1.1, 2.2, 2.2);
  }

  // Element power ring with soft glow
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 1.8;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Rotating Turret Head & Recoiling Barrels
  ctx.translate(cx, cy);
  ctx.rotate(tower.angle);
  const kick = -tower.recoil * cell * 0.1;
  ctx.translate(kick, 0);

  const headR = cell * 0.21;
  const barrelGrad = ctx.createLinearGradient(0, -headR * 0.6, 0, headR * 0.6);
  barrelGrad.addColorStop(0, '#64748b');
  barrelGrad.addColorStop(0.5, '#334155');
  barrelGrad.addColorStop(1, '#0f172a');

  ctx.strokeStyle = '#090d12';
  ctx.lineWidth = 1.1;

  if (tower.type === 'plasma') {
    ctx.fillStyle = barrelGrad;
    ctx.fillRect(0, -headR * 0.68, cell * 0.36, headR * 0.44);
    ctx.fillRect(0, headR * 0.24, cell * 0.36, headR * 0.44);
    ctx.fillStyle = def.color;
    ctx.fillRect(cell * 0.16, -headR * 0.56, cell * 0.15, headR * 0.2);
    ctx.fillRect(cell * 0.16, headR * 0.36, cell * 0.15, headR * 0.2);
    ctx.fillStyle = '#1b2430';
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(-1, -1, headR * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (tower.type === 'cryo') {
    ctx.fillStyle = barrelGrad;
    ctx.fillRect(0, -headR * 0.28, cell * 0.28, headR * 0.56);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cell * 0.18, 0, headR * 0.85, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.fillStyle = '#1b2430';
    ctx.strokeStyle = '#090d12';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (tower.type === 'mortar') {
    ctx.fillStyle = barrelGrad;
    ctx.fillRect(-headR * 0.2, -headR * 0.58, cell * 0.37, headR * 1.16);
    ctx.strokeRect(-headR * 0.2, -headR * 0.58, cell * 0.37, headR * 1.16);
    ctx.fillStyle = def.color;
    ctx.fillRect(cell * 0.18, -headR * 0.56, cell * 0.08, headR * 1.12);
    ctx.fillStyle = '#1b2430';
    ctx.beginPath();
    ctx.arc(-headR * 0.12, 0, headR * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tower.type === 'gatling') {
    ctx.fillStyle = barrelGrad;
    ctx.fillRect(0, -headR * 0.54, cell * 0.39, headR * 0.22);
    ctx.fillRect(0, -headR * 0.11, cell * 0.41, headR * 0.22);
    ctx.fillRect(0, headR * 0.32, cell * 0.39, headR * 0.22);
    ctx.fillStyle = def.color;
    ctx.fillRect(cell * 0.23, -headR * 0.58, 2.8, headR * 1.16);
    ctx.fillStyle = '#1b2430';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tower.type === 'railgun') {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, -headR * 0.5, cell * 0.45, headR * 0.28);
    ctx.fillRect(0, headR * 0.22, cell * 0.45, headR * 0.28);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(cell * 0.08, -1.1, cell * 0.32, 2.2);
    ctx.fillStyle = '#1b2430';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tower.type === 'tesla_coil') {
    ctx.fillStyle = barrelGrad;
    ctx.fillRect(0, -headR * 0.62, cell * 0.31, headR * 0.25);
    ctx.fillRect(0, headR * 0.37, cell * 0.31, headR * 0.25);
    const orb = ctx.createRadialGradient(cell * 0.12, 0, 1, cell * 0.12, 0, headR * 0.9);
    orb.addColorStop(0, '#ffffff');
    orb.addColorStop(0.4, def.color);
    orb.addColorStop(1, 'rgba(168,85,247,0)');
    ctx.fillStyle = orb;
    ctx.beginPath();
    ctx.arc(cell * 0.12, 0, headR * 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (tower.type === 'laser' || tower.type === 'ion_beam') {
    const isIon = tower.type === 'ion_beam';
    ctx.fillStyle = barrelGrad;
    ctx.fillRect(0, -headR * (isIon ? 0.56 : 0.4), cell * (isIon ? 0.44 : 0.39), headR * (isIon ? 1.12 : 0.8));
    ctx.fillStyle = def.color;
    ctx.fillRect(cell * 0.08, -headR * (isIon ? 0.24 : 0.16), cell * (isIon ? 0.34 : 0.29), headR * (isIon ? 0.48 : 0.32));
    ctx.fillStyle = '#1b2430';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isIon ? '#ffe4e6' : '#fbcfe8';
    ctx.beginPath();
    ctx.arc(cell * 0.32, 0, headR * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (tower.type === 'sam' || tower.type === 'sky_shield') {
    const isAegis = tower.type === 'sky_shield';
    ctx.fillStyle = '#1b2430';
    ctx.fillRect(-headR * 0.85, -headR * 0.95, headR * 1.7, headR * 1.9);
    ctx.strokeRect(-headR * 0.85, -headR * 0.95, headR * 1.7, headR * 1.9);
    ctx.fillStyle = def.color;
    const rows = isAegis ? [-0.55, 0, 0.55] : [-0.42, 0.42];
    for (const ry of rows) {
      ctx.fillRect(headR * 0.1, ry * headR - 2.2, cell * 0.24, 4.4);
      ctx.fillStyle = '#cffafe';
      ctx.fillRect(cell * 0.26, ry * headR - 1.4, 3, 2.8);
      ctx.fillStyle = def.color;
    }
  } else if (tower.type === 'frost_shard') {
    ctx.fillStyle = def.color;
    drawPolygon(ctx, cell * 0.08, 0, headR * 1.15, 5, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ecfeff';
    drawPolygon(ctx, cell * 0.06, 0, headR * 0.52, 4, Math.PI / 4);
    ctx.fill();
  } else if (tower.type === 'seismic_thumper') {
    // Heavy circular ground pounder with 4 radial hydraulic hammers & amber seismic core
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#090d12';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, headR * 1.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const px = Math.cos(a) * headR * 0.96;
      const py = Math.sin(a) * headR * 0.96;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillRect(-headR * 0.2, -headR * 0.22, headR * 0.44, headR * 0.44);
      ctx.strokeRect(-headR * 0.2, -headR * 0.22, headR * 0.44, headR * 0.44);
      ctx.restore();
    }
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.34, 0, Math.PI * 2);
    ctx.fill();
  } else if (tower.type === 'thermite_mortar') {
    // Upgraded T2 artillery chassis with twin amber fuel capsules and glowing thermite barrel
    ctx.fillStyle = '#2b3440';
    drawPolygon(ctx, 0, 0, headR * 1.12, 6, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(-headR * 0.55, -headR * 0.62, headR * 0.26, 0, Math.PI * 2);
    ctx.arc(-headR * 0.55, headR * 0.62, headR * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(-headR * 0.1, -headR * 0.36, cell * 0.48, headR * 0.72);
    ctx.strokeRect(-headR * 0.1, -headR * 0.36, cell * 0.48, headR * 0.72);
    ctx.fillStyle = '#ff6b1a';
    ctx.fillRect(cell * 0.24, -headR * 0.32, cell * 0.16, headR * 0.64);
    ctx.fillStyle = '#fff7ed';
    ctx.fillRect(cell * 0.32, -headR * 0.18, cell * 0.08, headR * 0.36);
  } else if (tower.type === 'orbital_strike') {
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, headR * 1.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-headR * 1.35, 0);
    ctx.lineTo(headR * 1.35, 0);
    ctx.moveTo(0, -headR * 1.35);
    ctx.lineTo(0, headR * 1.35);
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tier 2 heavy armored chassis
    ctx.fillStyle = barrelGrad;
    ctx.fillRect(0, -headR * 0.62, cell * 0.37, headR * 0.42);
    ctx.fillRect(0, headR * 0.2, cell * 0.37, headR * 0.42);
    ctx.fillStyle = def.color;
    drawPolygon(ctx, 0, 0, headR * 1.06, 6, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Muzzle flash with additive bloom
  if (tower.muzzleFlash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flashGrad = ctx.createRadialGradient(cell * 0.4, 0, 1, cell * 0.4, 0, cell * 0.26);
    flashGrad.addColorStop(0, '#ffffff');
    flashGrad.addColorStop(0.45, '#fde047');
    flashGrad.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = flashGrad;
    ctx.beginPath();
    ctx.arc(cell * 0.4, 0, cell * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Mk.2 / Mk.3 brass chevrons
  if (tower.level > 1) {
    ctx.save();
    const pipY = cy + cell * 0.36;
    const gap = 5.5;
    const startX = cx - ((tower.level - 1) * gap) / 2;
    for (let i = 0; i < tower.level; i++) {
      ctx.fillStyle = '#090d12';
      ctx.fillRect(startX + i * gap - 2, pipY - 2, 4, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(startX + i * gap - 1.4, pipY - 1.4, 2.8, 2.8);
    }
    ctx.restore();
  }
  if (def.targets !== 'both') {
    ctx.save();
    const px = cx + cell * 0.33;
    const py = cy - cell * 0.33;
    ctx.fillStyle = '#090d12';
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.targets === 'air' ? '#38bdf8' : '#f59e0b';
    if (def.targets === 'air') {
      ctx.beginPath();
      ctx.moveTo(px, py - 2.6);
      ctx.lineTo(px + 2.6, py + 2);
      ctx.lineTo(px - 2.6, py + 2);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
    ctx.restore();
  }
}

function drawFreezeOverlay(
  ctx: CanvasRenderingContext2D,
  ex: number,
  ey: number,
  er: number
): void {
  const r = er * 1.24;
  ctx.save();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    const vx = ex + Math.cos(a) * r;
    const vy = ey + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Four crisp corner ice ticks
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i + Math.PI / 4;
    ctx.moveTo(ex + Math.cos(a) * (r * 0.88), ey + Math.sin(a) * (r * 0.88));
    ctx.lineTo(ex + Math.cos(a) * (r * 1.22), ey + Math.sin(a) * (r * 1.22));
  }
  ctx.stroke();
  ctx.restore();
}

function drawHitFlashOverlay(
  ctx: CanvasRenderingContext2D,
  ex: number,
  ey: number,
  er: number,
  hitFlash: number
): void {
  const alpha = Math.min(0.85, (hitFlash / 0.08) * 0.85);
  const flashR = er * 1.15;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const grad = ctx.createRadialGradient(ex, ey, 0, ex, ey, flashR);
  grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
  grad.addColorStop(0.55, `rgba(248, 250, 252, ${(alpha * 0.52).toFixed(2)})`);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(ex, ey, flashR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHexShieldOverlay(
  ctx: CanvasRenderingContext2D,
  ex: number,
  ey: number,
  er: number,
  animTime: number,
  shieldFlash: number,
  ratio: number
): void {
  const r = er * 1.24 + (shieldFlash > 0 ? 2.5 : Math.sin(animTime * 6) * 0.8);
  const alpha = shieldFlash > 0 ? 0.92 : 0.42 + ratio * 0.32;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(animTime * 0.55);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const vx = Math.cos(a) * r;
    const vy = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fillStyle = shieldFlash > 0
    ? 'rgba(56, 189, 248, 0.32)'
    : `rgba(56, 189, 248, ${(0.08 + ratio * 0.1).toFixed(2)})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(125, 211, 252, ${alpha.toFixed(2)})`;
  ctx.lineWidth = shieldFlash > 0 ? 2.4 : 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawEnemyOverheadBars(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  ex: number,
  ey: number,
  er: number
): void {
  const isBoss = isBossKind(e.kind);
  ctx.save();
  const barW = Math.max(isBoss ? 28 : 16, er * 2.35);
  const barH = isBoss ? 4.5 : 3;
  const bx = ex - barW / 2;
  let curY = ey - er - 8;

  // HP bar
  ctx.fillStyle = 'rgba(5, 7, 10, 0.94)';
  ctx.fillRect(bx - 0.8, curY - 0.8, barW + 1.6, barH + 1.6);
  const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
  ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#eab308' : '#ef4444';
  ctx.fillRect(bx, curY, barW * ratio, barH);

  // Breakable carapace Armor bar (Armored Husk)
  if (e.maxArmorHp > 0 && e.armorHp > 0) {
    curY -= 4;
    const armH = 2.6;
    ctx.fillStyle = 'rgba(5, 7, 10, 0.94)';
    ctx.fillRect(bx - 0.8, curY - 0.6, barW + 1.6, armH + 1.2);
    const armRatio = Math.max(0, Math.min(1, e.armorHp / e.maxArmorHp));
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bx, curY, barW * armRatio, armH);
  } else if (isBoss && (e.armorLayer ?? 0) > 0) {
    // Segmented carapace layer pips for Titan / Leviathan
    const layers = e.armorLayer ?? 0;
    const maxLayers = e.kind === 'boss_leviathan' ? 2 : 1;
    curY -= 4.5;
    const gap = 2;
    const pipW = (barW - gap * (maxLayers - 1)) / maxLayers;
    for (let i = 0; i < maxLayers; i++) {
      const px = bx + i * (pipW + gap);
      ctx.fillStyle = 'rgba(5, 7, 10, 0.9)';
      ctx.fillRect(px - 0.5, curY - 0.5, pipW + 1, 3.2);
      ctx.fillStyle = i < layers ? '#f59e0b' : 'rgba(100, 116, 139, 0.35)';
      ctx.fillRect(px, curY, pipW, 2.2);
    }
  }

  // Energy Shield bar (Shield Weaver, EMP Disruptor, Titan Phase 2)
  if (e.maxShield > 0 && e.shield > 0) {
    curY -= 4;
    const shH = 2.6;
    ctx.fillStyle = 'rgba(5, 7, 10, 0.94)';
    ctx.fillRect(bx - 0.8, curY - 0.6, barW + 1.6, shH + 1.2);
    const shRatio = Math.max(0, Math.min(1, e.shield / e.maxShield));
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(bx, curY, barW * shRatio, shH);
  }

  ctx.restore();
}

function drawSynergyStatusOverlays(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  ex: number,
  ey: number,
  er: number,
  animTime: number
): void {
  if ((e.acidTimer ?? 0) > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(132, 204, 22, 0.72)';
    ctx.fillStyle = '#84cc16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ex, ey, er + 1.4, 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 3; k++) {
      const ang = animTime * 2.4 + e.id * 1.1 + k * ((Math.PI * 2) / 3);
      const dx = ex + Math.cos(ang) * (er + 2.2);
      const dy = ey + Math.sin(ang) * (er + 2.2) + Math.sin(animTime * 5 + k) * 0.9;
      ctx.beginPath();
      ctx.arc(dx, dy, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  if ((e.gravityTimer ?? 0) > 0) {
    const phase = (animTime * 2.2 + e.id * 0.17) % 1;
    const pullR = er + 2.4 + (1 - phase) * 3.4;
    ctx.save();
    ctx.strokeStyle = `rgba(168, 85, 247, ${(0.35 + phase * 0.5).toFixed(2)})`;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(ex, ey, pullR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSprint15EnemyOverlays(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  ex: number,
  ey: number,
  er: number,
  animTime: number
): void {
  if (e.kind === 'aegis_walker') {
    const arcR = er * 1.18;
    const pulse = 0.72 + 0.28 * Math.sin(animTime * 6 + e.id);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(e.heading);
    ctx.strokeStyle = `rgba(125, 211, 252, ${pulse.toFixed(2)})`;
    ctx.lineWidth = Math.max(2.6, er * 0.2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, arcR, -0.88, 0.88);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, arcR + 1.5, -0.78, 0.78);
    ctx.stroke();
    ctx.restore();
  }
  if (e.kind === 'boss_chrono_weaver') {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(animTime * 1.4 + e.id);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, er * 1.28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-animTime * 3.1);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, er * 1.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  if (e.kind === 'boss_sky_dreadnought') {
    const bayPulse = 0.45 + 0.4 * Math.sin(animTime * 5 + e.id);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(e.heading);
    ctx.strokeStyle = `rgba(56, 189, 248, ${bayPulse.toFixed(2)})`;
    ctx.lineWidth = 1.5;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(-er * 0.12, sgn * er * 0.62, er * 0.22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  if ((e.chronoHasteTimer ?? 0) > 0) {
    const hPulse = 0.45 + 0.4 * Math.sin(animTime * 11 + e.id);
    ctx.save();
    ctx.strokeStyle = `rgba(250, 204, 21, ${hPulse.toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.arc(ex, ey, er + 3.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  if (e.kind === 'phase_stalker' && e.phaseActive) {
    const gPulse = 0.6 + 0.4 * Math.sin(animTime * 22);
    ctx.save();
    ctx.strokeStyle = `rgba(34, 211, 238, ${gPulse.toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(ex, ey, er + 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `700 ${Math.max(8, Math.round(er * 0.56))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('PHASE', ex + 1, ey - er - 9);
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('PHASE', ex, ey - er - 10);
    ctx.restore();
  }
}

function drawXenosEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  cell: number,
  animTime: number
): void {
  const isAir = !!e.flying;
  const isBoss = isBossKind(e.kind);
  const isHeavyAir = e.kind === 'drop_carrier' || e.kind === 'boss_sky_dreadnought';
  const isPhased = e.kind === 'phase_stalker' && Boolean(e.phaseActive);
  const hoverBob = isAir ? Math.sin(animTime * (isHeavyAir ? 4.5 : 7) + e.id) * cell * (isHeavyAir ? 0.05 : 0.07) : 0;
  const glitchDx = isPhased ? Math.sin(animTime * 48 + e.id) * 2.2 : 0;
  const ex = e.x * cell + glitchDx;
  const ey = e.y * cell + hoverBob;
  const er = e.radius * cell;
  const pulse = 1 + Math.sin(animTime * 8 + e.id) * 0.07;
  const legSwing = Math.sin(animTime * 16 + e.id) * 0.3;

  // Subterranean burrowed Dread Burrower: moving soil fissure, dirt mound & AoE pulse
  if (e.kind === 'boss_dread_burrower' && e.burrowed) {
    const tremor = Math.sin(animTime * 24 + e.id) * 1.4;
    ctx.save();
    ctx.translate(ex + tremor, ey);
    ctx.rotate(e.heading);
    // Trailing cracked soil wake behind the boss
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 2.2;
    for (let k = 1; k <= 3; k++) {
      const tx = -er * (0.45 + k * 0.55);
      const rMound = er * (0.58 - k * 0.11);
      ctx.fillStyle = `rgba(69, 26, 3, ${(0.55 - k * 0.12).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(tx, Math.sin(animTime * 14 + k * 2) * 2, rMound, rMound * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Primary rumbling mound
    ctx.fillStyle = 'rgba(41, 22, 12, 0.88)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, er * 0.92, er * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing ground fracture lines
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-er * 0.65, -er * 0.18);
    ctx.lineTo(-er * 0.15, er * 0.08);
    ctx.lineTo(er * 0.45, -er * 0.14);
    ctx.moveTo(-er * 0.4, er * 0.28);
    ctx.lineTo(er * 0.15, -er * 0.04);
    ctx.lineTo(er * 0.62, er * 0.2);
    ctx.stroke();
    ctx.restore();
    // AoE-targetable dashed indicator ring
    const pRing = 0.45 + 0.4 * Math.sin(animTime * 9);
    ctx.save();
    ctx.strokeStyle = `rgba(251, 146, 60, ${pRing.toFixed(2)})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(ex, ey, er * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    drawEnemyOverheadBars(ctx, e, ex, ey, er);
    return;
  }

  // Contact / elevated shadow (deeper & offset under heavy flyers to separate air/ground)
  ctx.save();
  ctx.fillStyle = isHeavyAir ? 'rgba(0,0,0,0.44)' : isAir ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.44)';
  ctx.beginPath();
  ctx.ellipse(
    ex + (isHeavyAir ? cell * 0.26 : isAir ? cell * 0.18 : 1.5),
    e.y * cell + (isHeavyAir ? cell * 0.36 : isAir ? cell * 0.24 : 2.5),
    er * (isHeavyAir ? 1.02 : isAir ? 0.85 : 1.05),
    er * (isHeavyAir ? 0.66 : isAir ? 0.56 : 0.72),
    e.heading,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.restore();

  // Chill ring under enemy when slowed (not frozen)
  if (e.slowTimer > 0 && e.freezeTimer <= 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.62)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ex, ey, er * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const spLib = getSprites();
  const sp = e.visualVariant ? spLib?.enemyVariants[e.visualVariant] ?? spLib?.enemies[e.kind] : spLib?.enemies[e.kind];
  if (sp && sp.loaded) {
    const speedMul = e.freezeTimer > 0 ? 0 : Math.max(0.25, 1 - e.slowFactor);
    const frameIdx = e.freezeTimer > 0 ? 0 : Math.floor((animTime * 14 * speedMul + e.id * 3)) % sp.frames;
    const sz = Math.max(cell * 0.92, er * (isBoss ? 4.0 : 3.85));
    ctx.save();
    if (isPhased) {
      ctx.globalAlpha = 0.45 + 0.13 * Math.sin(animTime * 20);
    }
    ctx.translate(ex, ey);
    ctx.rotate(e.heading);
    ctx.drawImage(sp.img, frameIdx * sp.frameSize, 0, sp.frameSize, sp.img.naturalHeight, -sz / 2, -sz / 2, sz, sz);
    ctx.restore();
    if (e.shield > 0 && e.maxShield > 0) {
      drawHexShieldOverlay(ctx, ex, ey, er, animTime, e.shieldFlash ?? 0, e.shield / e.maxShield);
    }
    if (e.freezeTimer > 0) {
      drawFreezeOverlay(ctx, ex, ey, er);
    }
    if (e.hitFlash > 0) {
      drawHitFlashOverlay(ctx, ex, ey, er, e.hitFlash);
    }
    if (e.burnTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ex, ey, er + 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawSynergyStatusOverlays(ctx, e, ex, ey, er, animTime);
    drawSprint15EnemyOverlays(ctx, e, ex, ey, er, animTime);
    if (isBoss && (e.enrageTimer ?? 0) > 0) {
      const auraPulse = 0.55 + 0.45 * Math.sin(animTime * 14);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle =
        e.kind === 'boss_emp' || e.kind === 'boss_sky_dreadnought'
          ? `rgba(56, 189, 248, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`
          : e.kind === 'boss_matriarch'
            ? `rgba(236, 72, 153, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`
            : e.kind === 'boss_chrono_weaver'
              ? `rgba(168, 85, 247, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`
              : e.kind === 'boss_dread_burrower'
                ? `rgba(245, 158, 11, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`
                : `rgba(244, 63, 94, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ex, ey, er + 4 + auraPulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawEnemyOverheadBars(ctx, e, ex, ey, er);
    return;
  }

  ctx.save();
  if (isPhased) {
    ctx.globalAlpha = 0.46 + 0.14 * Math.sin(animTime * 20);
  }
  ctx.translate(ex, ey);
  ctx.rotate(e.heading);
  ctx.scale(pulse, 2 - pulse);

  let bodyColor = '#b91c1c';
  let carapaceColor = '#661212';
  let coreColor = '#fca5a5';
  if (e.kind === 'swarm') {
    bodyColor = '#ef4444';
    carapaceColor = '#7f1d1d';
  } else if (e.kind === 'fast') {
    bodyColor = '#f59e0b';
    carapaceColor = '#78350f';
    coreColor = '#fef08a';
  } else if (e.kind === 'tank') {
    bodyColor = '#be123c';
    carapaceColor = '#4c0519';
    coreColor = '#fbbf24';
  } else if (e.kind === 'armored') {
    bodyColor = e.armorBroken ? '#7f1d1d' : '#64748b';
    carapaceColor = e.armorBroken ? '#450a0a' : '#1e293b';
    coreColor = e.armorBroken ? '#fb923c' : '#cbd5e1';
  } else if (e.kind === 'regen') {
    bodyColor = '#16a34a';
    carapaceColor = '#14532d';
    coreColor = '#bbf7d0';
  } else if (e.kind === 'splitter') {
    bodyColor = '#a855f7';
    carapaceColor = '#4c1d95';
    coreColor = '#f3e8ff';
  } else if (e.kind === 'medic') {
    bodyColor = '#22d3ee';
    carapaceColor = '#155e75';
    coreColor = '#ffffff';
  } else if (e.kind === 'burrower') {
    bodyColor = '#ea580c';
    carapaceColor = '#431407';
    coreColor = '#fed7aa';
  } else if (e.kind === 'juggernaut') {
    bodyColor = '#475569';
    carapaceColor = '#0f172a';
    coreColor = '#f97316';
  } else if (e.kind === 'phase_stalker') {
    bodyColor = '#7c3aed';
    carapaceColor = '#1e1b4b';
    coreColor = '#22d3ee';
  } else if (e.kind === 'bile_carrier') {
    bodyColor = '#4d7c0f';
    carapaceColor = '#292524';
    coreColor = '#a3e635';
  } else if (e.kind === 'aegis_walker') {
    bodyColor = '#475569';
    carapaceColor = '#1e293b';
    coreColor = '#38bdf8';
  } else if (e.kind === 'wasp') {
    bodyColor = '#38bdf8';
    carapaceColor = '#0c4a6e';
    coreColor = '#e0f2fe';
  } else if (e.kind === 'drake') {
    bodyColor = '#0284c7';
    carapaceColor = '#082f49';
    coreColor = '#fde047';
  } else if (e.kind === 'drop_carrier') {
    bodyColor = '#334155';
    carapaceColor = '#0f172a';
    coreColor = '#fbbf24';
  } else if (e.kind === 'shield_weaver') {
    bodyColor = '#0ea5e9';
    carapaceColor = '#0c4a6e';
    coreColor = '#bae6fd';
  } else if (e.kind === 'boss_titan') {
    bodyColor = e.armorBroken ? '#ea580c' : '#475569';
    carapaceColor = '#1e293b';
    coreColor = '#fbbf24';
  } else if (e.kind === 'boss_matriarch') {
    bodyColor = '#9d174d';
    carapaceColor = '#3b0724';
    coreColor = '#f472b6';
  } else if (e.kind === 'boss_emp') {
    bodyColor = '#1d4ed8';
    carapaceColor = '#0f172a';
    coreColor = '#38bdf8';
  } else if (e.kind === 'boss_leviathan') {
    bodyColor = e.phase3Triggered ? '#b91c1c' : e.phase2Triggered ? '#c2410c' : '#334155';
    carapaceColor = '#0f172a';
    coreColor = '#f97316';
  } else if (e.kind === 'boss_dread_burrower') {
    bodyColor = '#78350f';
    carapaceColor = '#1c1917';
    coreColor = '#f59e0b';
  } else if (e.kind === 'boss_sky_dreadnought') {
    bodyColor = '#0369a1';
    carapaceColor = '#0f172a';
    coreColor = '#fbbf24';
  } else if (e.kind === 'boss_chrono_weaver') {
    bodyColor = '#581c87';
    carapaceColor = '#1e1b4b';
    coreColor = '#fbbf24';
  }

  if (e.hitFlash > 0) {
    bodyColor = '#ffffff';
    carapaceColor = '#e2e8f0';
    coreColor = '#ffffff';
  } else if (e.freezeTimer > 0) {
    bodyColor = '#38bdf8';
    carapaceColor = '#0284c7';
  } else if (e.slowTimer > 0) {
    bodyColor = '#60a5fa';
    carapaceColor = '#1d4ed8';
  }

  if (isAir) {
    // Flapping translucent wings for aerial Xenos
    const flap = Math.sin(animTime * (e.kind === 'drake' || isHeavyAir ? 14 : 26) + e.id) * 0.45;
    const wSpan = isHeavyAir ? er * 1.95 : e.kind === 'drake' ? er * 1.95 : er * 1.55;
    ctx.save();
    ctx.fillStyle = isHeavyAir
      ? 'rgba(56, 189, 248, 0.38)'
      : e.kind === 'drake'
        ? 'rgba(56, 189, 248, 0.45)'
        : 'rgba(224, 242, 254, 0.55)';
    ctx.strokeStyle = carapaceColor;
    ctx.lineWidth = 1.1;
    // Left wing
    ctx.beginPath();
    ctx.moveTo(er * 0.2, -er * 0.2);
    ctx.lineTo(-er * 0.4, -wSpan * (0.85 + flap * 0.35));
    ctx.lineTo(-er * 0.85, -er * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right wing
    ctx.beginPath();
    ctx.moveTo(er * 0.2, er * 0.2);
    ctx.lineTo(-er * 0.4, wSpan * (0.85 + flap * 0.35));
    ctx.lineTo(-er * 0.85, er * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Articulated chitin legs (ground only)
  const legPairs = isAir ? 0 : isBoss ? 4 : e.kind === 'juggernaut' || e.kind === 'aegis_walker' ? 4 : 3;
  ctx.strokeStyle = carapaceColor;
  ctx.lineWidth = isBoss ? 2.4 : 1.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < legPairs; i++) {
    const lx = -er * 0.45 + (i * er * 0.9) / Math.max(1, legPairs - 1);
    const swing = (i % 2 === 0 ? 1 : -1) * legSwing * er;
    ctx.beginPath();
    ctx.moveTo(lx, -er * 0.38);
    ctx.lineTo(lx + swing * 0.5, -er * 0.85);
    ctx.lineTo(lx + swing, -er * 1.18);
    ctx.moveTo(lx, er * 0.38);
    ctx.lineTo(lx - swing * 0.5, er * 0.85);
    ctx.lineTo(lx - swing, er * 1.18);
    ctx.stroke();
  }

  // Segmented carapace body
  const isWide =
    e.kind === 'tank' ||
    isBoss ||
    e.kind === 'armored' ||
    e.kind === 'splitter' ||
    e.kind === 'bile_carrier' ||
    e.kind === 'aegis_walker' ||
    isHeavyAir;
  ctx.fillStyle = carapaceColor;
  ctx.strokeStyle = '#07090d';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(-er * 0.12, 0, isWide ? er * 0.95 : er * 1.02, isWide ? er * 0.84 : er * 0.66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner glossy shell highlight
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(er * 0.05, -er * 0.08, isWide ? er * 0.72 : er * 0.78, isWide ? er * 0.56 : er * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glowing core / ridge
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(-er * 0.18, 0, er * 0.22, 0, Math.PI * 2);
  ctx.fill();

  // Elite markers
  if (e.kind === 'armored' && !e.armorBroken) {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(0, 0, er * 0.82, -Math.PI * 0.58, Math.PI * 0.58);
    ctx.stroke();
  } else if (e.kind === 'regen') {
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, er * (1.1 + Math.sin(animTime * 5 + e.id) * 0.12), 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.kind === 'splitter') {
    ctx.fillStyle = '#e9d5ff';
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath();
      ctx.arc(-er * 0.45, k * er * 0.34, er * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.kind === 'bile_carrier') {
    ctx.fillStyle = '#a3e635';
    for (const [sx, sy, sr] of [
      [-0.36, -0.28, 0.19],
      [-0.36, 0.28, 0.19],
      [-0.08, 0, 0.21],
    ]) {
      ctx.beginPath();
      ctx.arc(er * sx, er * sy, er * sr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.kind === 'medic') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-er * 0.45, -er * 0.12, er * 0.9, er * 0.24);
    ctx.fillRect(-er * 0.12, -er * 0.45, er * 0.24, er * 0.9);
  }

  // Mandibles
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(er * 0.72, -er * 0.26);
  ctx.lineTo(er * 1.18, -er * 0.08);
  ctx.moveTo(er * 0.72, er * 0.26);
  ctx.lineTo(er * 1.18, er * 0.08);
  ctx.stroke();

  ctx.restore();

  if (e.shield > 0 && e.maxShield > 0) {
    drawHexShieldOverlay(ctx, ex, ey, er, animTime, e.shieldFlash ?? 0, e.shield / e.maxShield);
  }
  if (e.freezeTimer > 0) {
    drawFreezeOverlay(ctx, ex, ey, er);
  }
  if (e.hitFlash > 0) {
    drawHitFlashOverlay(ctx, ex, ey, er, e.hitFlash);
  }

  // Burn aura
  if (e.burnTimer > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ex, ey, er + 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawSynergyStatusOverlays(ctx, e, ex, ey, er, animTime);
  drawSprint15EnemyOverlays(ctx, e, ex, ey, er, animTime);

  // Boss Phase 2 enrage aura
  if (isBoss && (e.enrageTimer ?? 0) > 0) {
    const auraPulse = 0.55 + 0.45 * Math.sin(animTime * 14);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle =
      e.kind === 'boss_emp' || e.kind === 'boss_sky_dreadnought'
        ? `rgba(56, 189, 248, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`
        : e.kind === 'boss_matriarch'
          ? `rgba(236, 72, 153, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`
          : e.kind === 'boss_chrono_weaver'
            ? `rgba(168, 85, 247, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`
            : e.kind === 'boss_dread_burrower'
              ? `rgba(245, 158, 11, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`
              : `rgba(244, 63, 94, ${(0.55 + 0.35 * auraPulse).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ex, ey, er + 4 + auraPulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawEnemyOverheadBars(ctx, e, ex, ey, er);
}

let cachedPortalKey = '';
let cachedPortalList: ClassicPortalPreview[] = [];

function getCachedClassicPortalPreviews(
  map: ClassicMapConfig,
  wave: number,
  difficulty: GameState['difficulty'],
  dailyDate?: string,
  weeklyWeek?: string,
  weeklyStage?: number
): ClassicPortalPreview[] {
  const key = `${map.id}:${wave}:${difficulty}:${dailyDate ?? ''}:${weeklyWeek ?? ''}:${weeklyStage ?? ''}`;
  if (key !== cachedPortalKey) {
    cachedPortalKey = key;
    cachedPortalList = getClassicWavePortalPreviews(
      map,
      wave,
      difficulty,
      dailyDate,
      weeklyWeek,
      weeklyStage
    );
  }
  return cachedPortalList;
}

function isReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

function drawClassicRoads(
  ctx: CanvasRenderingContext2D,
  map: ClassicMapConfig,
  cell: number,
  animTime: number,
  activePathSet?: Set<number>,
  isPrepPhase = false
): void {
  const reduced = isReducedMotion();
  const strokeAllPaths = (strokeStyle: string, lineWidth: number): void => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let pi = 0; pi < map.paths.length; pi++) {
      const path = map.paths[pi];
      if (path.length < 2) continue;
      ctx.beginPath();
      for (let i = 0; i < path.length; i++) {
        const px = (path[i].c + 0.5) * cell;
        const py = (path[i].r + 0.5) * cell;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  };

  ctx.save();
  // Dark armored outer curb
  strokeAllPaths('rgba(6, 10, 15, 0.88)', Math.max(12, cell * 0.82));
  // Subtle biome-tinted asphalt rim
  strokeAllPaths(map.gridLine, Math.max(10, cell * 0.72));
  // Inner recessed tactical deck
  strokeAllPaths('#17202b', Math.max(8, cell * 0.62));

  // Animated directional guide line
  ctx.lineWidth = Math.max(1.8, cell * 0.065);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash([cell * 0.2, cell * 0.24]);
  const dashOffset = reduced ? 0 : -animTime * cell * 0.95;
  for (let pi = 0; pi < map.paths.length; pi++) {
    const path = map.paths[pi];
    if (path.length < 2) continue;
    const active = !activePathSet || activePathSet.has(pi);
    ctx.strokeStyle = active && isPrepPhase ? '#fbbf24' : map.accent;
    ctx.globalAlpha = isPrepPhase ? (active ? 0.54 : 0.14) : active ? 0.4 : 0.18;
    ctx.lineDashOffset = active ? dashOffset : 0;
    ctx.beginPath();
    for (let i = 0; i < path.length; i++) {
      const px = (path[i].c + 0.5) * cell;
      const py = (path[i].r + 0.5) * cell;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Spaced directional chevrons from portal toward exit
  const drawn = new Map<string, boolean>();
  for (let pi = 0; pi < map.paths.length; pi++) {
    const path = map.paths[pi];
    const active = !activePathSet || activePathSet.has(pi);
    for (let i = 1; i < path.length - 1; i += 2) {
      const cur = path[i];
      const next = path[i + 1];
      const key = `${cur.c},${cur.r}:${next.c},${next.r}`;
      const prevActive = drawn.get(key);
      if (prevActive === true || (prevActive === false && !active)) continue;
      drawn.set(key, active);
    }
  }
  for (const [key, active] of drawn.entries()) {
    const [a, b] = key.split(':');
    const [ac, ar] = a.split(',').map(Number);
    const [bc, br] = b.split(',').map(Number);
    const cx = (ac + 0.5) * cell;
    const cy = (ar + 0.5) * cell;
    const ang = Math.atan2(br - ar, bc - ac);
    const pulse = reduced
      ? active
        ? 0.65
        : 0.2
      : active
        ? (isPrepPhase ? 0.58 : 0.42) + 0.26 * Math.sin(animTime * 4 - (ac + ar) * 0.5)
        : 0.14;
    ctx.save();
    ctx.fillStyle = active && isPrepPhase ? '#fbbf24' : map.accent;
    ctx.globalAlpha = pulse;
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    const sz = cell * 0.14;
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz * 0.7, -sz * 0.72);
    ctx.lineTo(-sz * 0.25, 0);
    ctx.lineTo(-sz * 0.7, sz * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawClassicBuildPads(
  ctx: CanvasRenderingContext2D,
  map: ClassicMapConfig,
  state: GameState,
  cell: number
): void {
  const occupied = new Set<string>();
  for (let i = 0; i < state.towers.length; i++) {
    occupied.add(`${state.towers[i].c},${state.towers[i].r}`);
  }

  for (let i = 0; i < map.buildPads.length; i++) {
    const pad = map.buildPads[i];
    const x = pad.c * cell + 2.5;
    const y = pad.r * cell + 2.5;
    const s = cell - 5;
    const cx = (pad.c + 0.5) * cell;
    const cy = (pad.r + 0.5) * cell;
    const isFree = !occupied.has(`${pad.c},${pad.r}`);
    const effType = getClassicPadEffectiveType(pad, state.grid);
    const isOvercharge = effType === 'overcharge';
    const isHighGround = effType === 'high_ground';
    const isLowGround = effType === 'low_ground';
    const isDebris = effType === 'debris';
    const pulse = 0.58 + 0.32 * Math.sin(state.animTime * 3.8 + i * 0.9);

    ctx.save();
    if (isDebris) {
      // Blocked debris pad: dark slate plate + rubble shards + hazard corner markers + cost badge
      ctx.fillStyle = 'rgba(28, 25, 23, 0.92)';
      ctx.fillRect(x, y, s, s);

      // Subtle hint glow if clearing reveals a hidden tactical pad
      if (
        pad.revealedType === 'high_ground' ||
        pad.revealedType === 'low_ground' ||
        pad.revealedType === 'overcharge'
      ) {
        const hintColor =
          pad.revealedType === 'high_ground'
            ? `rgba(52, 211, 153, ${(0.16 * pulse).toFixed(2)})`
            : pad.revealedType === 'low_ground'
              ? `rgba(245, 158, 11, ${(0.18 * pulse).toFixed(2)})`
              : `rgba(56, 189, 248, ${(0.16 * pulse).toFixed(2)})`;
        ctx.fillStyle = hintColor;
        ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      }

      // Dashed amber hazard border
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(x + 0.7, y + 0.7, s - 1.4, s - 1.4);
      ctx.setLineDash([]);

      // Rubble chunks
      const r1 = s * 0.22;
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.moveTo(cx - r1 * 1.1, cy + r1 * 0.2);
      ctx.lineTo(cx - r1 * 0.4, cy - r1 * 0.95);
      ctx.lineTo(cx + r1 * 0.55, cy - r1 * 0.65);
      ctx.lineTo(cx + r1 * 1.15, cy + r1 * 0.15);
      ctx.lineTo(cx + r1 * 0.35, cy + r1 * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = '#44403c';
      ctx.beginPath();
      ctx.moveTo(cx - r1 * 1.35, cy - r1 * 0.15);
      ctx.lineTo(cx - r1 * 0.75, cy - r1 * 0.7);
      ctx.lineTo(cx - r1 * 0.1, cy + r1 * 0.3);
      ctx.lineTo(cx - r1 * 0.95, cy + r1 * 0.55);
      ctx.closePath();
      ctx.fill();

      // Clear cost badge at bottom of debris pad
      const cost = getClassicPadClearCost(pad);
      const fontSize = Math.max(8, Math.round(cell * 0.24));
      ctx.font = `700 ${fontSize}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(x + 2, y + s - fontSize - 3, s - 4, fontSize + 1);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`${cost}g`, cx, y + s - fontSize * 0.5 - 2);
      ctx.restore();
      continue;
    }

    // Pad plate base — pseudo-2.5D Terrain 2.0
    if (isHighGround) {
      const lift = Math.max(2, cell * 0.08);
      const wallH = Math.max(3.5, cell * 0.16);
      const topY = y - lift;
      const topH = s - wallH * 0.45;
      // Drop shadow cast to bottom-right
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
      ctx.fillRect(x + 2.5, y + 3, s, s);
      // Dark extruded lower cliff wall
      const wallGrad = ctx.createLinearGradient(x, topY + topH, x, y + s);
      wallGrad.addColorStop(0, '#0f362d');
      wallGrad.addColorStop(1, '#061a15');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(x, topY + topH, s, y + s - (topY + topH));
      // Structural cliff ribs
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(x + s * 0.18, topY + topH + 0.5, 1.5, Math.max(2, y + s - (topY + topH) - 1));
      ctx.fillRect(x + s * 0.82 - 1.5, topY + topH + 0.5, 1.5, Math.max(2, y + s - (topY + topH) - 1));
      // Angled front access ramp
      const rw = s * 0.36;
      const rx = cx - rw * 0.5;
      ctx.fillStyle = '#194d3f';
      ctx.beginPath();
      ctx.moveTo(rx + 2, topY + topH);
      ctx.lineTo(rx + rw - 2, topY + topH);
      ctx.lineTo(rx + rw + 1, y + s);
      ctx.lineTo(rx - 1, y + s);
      ctx.closePath();
      ctx.fill();
      // Raised beveled top deck
      const topGrad = ctx.createLinearGradient(x, topY, x, topY + topH);
      topGrad.addColorStop(0, '#1e6b54');
      topGrad.addColorStop(0.6, '#124637');
      topGrad.addColorStop(1, '#0c3026');
      ctx.fillStyle = topGrad;
      ctx.fillRect(x, topY, s, topH);
      // Subtle emerald glow
      const grad = ctx.createRadialGradient(cx, topY + topH * 0.5, cell * 0.05, cx, topY + topH * 0.5, cell * 0.44);
      grad.addColorStop(0, `rgba(52, 211, 153, ${(0.24 * pulse).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, topY, s, topH);
      // Light top/left bevel highlight
      ctx.fillStyle = 'rgba(167, 243, 208, 0.48)';
      ctx.fillRect(x + 1, topY + 0.8, s - 2, 1.8);
      ctx.fillStyle = 'rgba(110, 231, 183, 0.25)';
      ctx.fillRect(x + 0.8, topY + 1, 1.4, topH - 2);
      // Crisp border
      ctx.strokeStyle = `rgba(52, 211, 153, ${(0.68 + 0.22 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.5, topY + 0.5, s - 1, topH - 1);
      if (isFree) {
        const iconCy = topY + topH * 0.5;
        const r = Math.max(4.5, cell * 0.17);
        const tick = Math.max(2.2, cell * 0.08);
        ctx.strokeStyle = 'rgba(209, 250, 229, 0.94)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, iconCy, r * 0.72, 0, Math.PI * 2);
        ctx.moveTo(cx - r - tick * 0.4, iconCy);
        ctx.lineTo(cx - r * 0.45, iconCy);
        ctx.moveTo(cx + r * 0.45, iconCy);
        ctx.lineTo(cx + r + tick * 0.4, iconCy);
        ctx.moveTo(cx, iconCy - r - tick * 0.4);
        ctx.lineTo(cx, iconCy - r * 0.45);
        ctx.moveTo(cx, iconCy + r * 0.45);
        ctx.lineTo(cx, iconCy + r + tick * 0.4);
        ctx.stroke();
      }
      ctx.restore();
      continue;
    }

    if (isLowGround) {
      const pitWall = Math.max(3, cell * 0.14);
      // Muted depressed earthen basin floor
      const floorGrad = ctx.createLinearGradient(x, y, x + s, y + s);
      floorGrad.addColorStop(0, '#120f0b');
      floorGrad.addColorStop(0.55, '#1e1711');
      floorGrad.addColorStop(1, '#2a2016');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(x, y, s, s);
      // Dark inner shadow cliff walls (top & left interior edges)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + s, y);
      ctx.lineTo(x + s - pitWall, y + pitWall);
      ctx.lineTo(x + pitWall, y + pitWall);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + pitWall, y + pitWall);
      ctx.lineTo(x + pitWall, y + s - pitWall * 0.6);
      ctx.lineTo(x, y + s);
      ctx.closePath();
      ctx.fill();
      // Subtle deterministic soil/gravel speckles inside basin
      for (let k = 0; k < 5; k++) {
        const sx = x + pitWall + tileHash(pad.c, pad.r, 31 + k) * (s - pitWall * 2);
        const sy = y + pitWall + tileHash(pad.c, pad.r, 47 + k) * (s - pitWall * 1.6);
        ctx.fillStyle = k % 2 === 0 ? 'rgba(217, 119, 6, 0.18)' : 'rgba(120, 113, 108, 0.25)';
        ctx.fillRect(sx, sy, 1.8, 1.8);
      }
      // Warm amber radial basin glow
      const grad = ctx.createRadialGradient(cx, cy + pitWall * 0.15, cell * 0.05, cx, cy, cell * 0.44);
      grad.addColorStop(0, `rgba(245, 158, 11, ${(0.2 * pulse).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(180, 83, 9, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      // Warm caught-light rim along bottom & right inner lip
      ctx.fillStyle = 'rgba(251, 191, 36, 0.36)';
      ctx.fillRect(x + 2, y + s - 1.8, s - 3, 1.5);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
      ctx.fillRect(x + s - 1.8, y + 2, 1.5, s - 3);
      // Outer pit rim border
      ctx.strokeStyle = `rgba(217, 119, 6, ${(0.55 + 0.24 * pulse).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      // Concentric shockwave basin icon when free
      if (isFree) {
        const iconCy = cy + pitWall * 0.18;
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, iconCy, Math.max(3, cell * 0.11), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.65)';
        ctx.lineWidth = 1.1;
        ctx.setLineDash([2.5, 2]);
        ctx.beginPath();
        ctx.arc(cx, iconCy, Math.max(5.5, cell * 0.2), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
      continue;
    }

    if (isOvercharge) {
      ctx.fillStyle = 'rgba(18, 36, 48, 0.9)';
      ctx.fillRect(x, y, s, s);
      const grad = ctx.createRadialGradient(cx, cy, cell * 0.06, cx, cy, cell * 0.46);
      grad.addColorStop(0, `rgba(251, 191, 36, ${(0.24 * pulse).toFixed(2)})`);
      grad.addColorStop(0.65, `rgba(56, 189, 248, ${(0.2 * pulse).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, s, s);
    } else {
      ctx.fillStyle = 'rgba(20, 29, 39, 0.84)';
      ctx.fillRect(x, y, s, s);
    }

    // Main border
    ctx.strokeStyle = isOvercharge
      ? `rgba(251, 191, 36, ${(0.62 + 0.28 * pulse).toFixed(2)})`
      : 'rgba(100, 116, 139, 0.62)';
    ctx.lineWidth = isOvercharge ? 1.6 : 1.1;
    ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);

    // Tactical corner brackets
    const bLen = Math.max(4, s * 0.22);
    ctx.strokeStyle = isOvercharge ? '#38bdf8' : 'rgba(148, 163, 184, 0.8)';
    ctx.lineWidth = isOvercharge ? 1.8 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x + 1, y + bLen);
    ctx.lineTo(x + 1, y + 1);
    ctx.lineTo(x + bLen, y + 1);
    ctx.moveTo(x + s - bLen, y + 1);
    ctx.lineTo(x + s - 1, y + 1);
    ctx.lineTo(x + s - 1, y + bLen);
    ctx.moveTo(x + 1, y + s - bLen);
    ctx.lineTo(x + 1, y + s - 1);
    ctx.lineTo(x + bLen, y + s - 1);
    ctx.moveTo(x + s - bLen, y + s - 1);
    ctx.lineTo(x + s - 1, y + s - 1);
    ctx.lineTo(x + s - 1, y + s - bLen);
    ctx.stroke();

    // Free-pad center icon: Lightning (overcharge) or '+' (normal)
    if (isFree) {
      if (isOvercharge) {
        const r = Math.max(5, cell * 0.21);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
        ctx.beginPath();
        ctx.moveTo(cx + r * 0.12, cy - r);
        ctx.lineTo(cx - r * 0.55, cy + r * 0.08);
        ctx.lineTo(cx + r * 0.02, cy + r * 0.08);
        ctx.lineTo(cx - r * 0.14, cy + r);
        ctx.lineTo(cx + r * 0.56, cy - r * 0.1);
        ctx.lineTo(cx - r * 0.02, cy - r * 0.1);
        ctx.closePath();
        ctx.fill();
      } else {
        const plus = Math.max(4, cell * 0.16);
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - plus, cy);
        ctx.lineTo(cx + plus, cy);
        ctx.moveTo(cx, cy - plus);
        ctx.lineTo(cx, cy + plus);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawClassicBarricade(
  ctx: CanvasRenderingContext2D,
  b: ClassicBarricade,
  cell: number,
  animTime: number
): void {
  const x = b.c * cell;
  const y = b.r * cell;
  const cx = x + cell * 0.5;
  const cy = y + cell * 0.5;
  const sp = getSprites()?.barricades[b.tier];

  ctx.save();
  // Cast ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x + cell * 0.12, y + cell * 0.24, cell * 0.8, cell * 0.62);

  if (sp && sp.loaded) {
    const pad = b.tier === 'steel' ? cell * 0.04 : b.tier === 'energy' ? 0 : cell * 0.06;
    ctx.drawImage(sp.img, x + pad, y + pad, cell - pad * 2, cell - pad * 2);
  } else if (b.tier === 'steel') {
    // Compact steel field barrier fallback
    const bw = cell * 0.86;
    const bh = cell * 0.4;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#090d12';
    ctx.lineWidth = 1.2;
    ctx.fillRect(cx - bw / 2, cy - bh / 2, bw, bh);
    ctx.strokeRect(cx - bw / 2, cy - bh / 2, bw, bh);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(cx - bw * 0.34, cy - bh * 0.28, bw * 0.68, bh * 0.56);
    ctx.fillStyle = '#111827';
    for (let dx = -bw * 0.3; dx < bw * 0.3; dx += cell * 0.16) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + bh * 0.28);
      ctx.lineTo(cx + dx + cell * 0.06, cy + bh * 0.28);
      ctx.lineTo(cx + dx + cell * 0.12, cy - bh * 0.28);
      ctx.lineTo(cx + dx + cell * 0.06, cy - bh * 0.28);
      ctx.closePath();
      ctx.fill();
    }
  } else if (b.tier === 'energy') {
    // Generator pylons + translucent plasma wall fallback
    const pw = cell * 0.2;
    const ph = cell * 0.62;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.1;
    ctx.fillRect(x + cell * 0.06, cy - ph / 2, pw, ph);
    ctx.strokeRect(x + cell * 0.06, cy - ph / 2, pw, ph);
    ctx.fillRect(x + cell * 0.94 - pw, cy - ph / 2, pw, ph);
    ctx.strokeRect(x + cell * 0.94 - pw, cy - ph / 2, pw, ph);
  } else {
    drawHazardBarricade(ctx, b.c, b.r, cell);
  }

  // Animated pulsing neon cyan/violet force field overlay on energy barricades
  if (b.tier === 'energy') {
    const pulse = 0.58 + 0.35 * Math.sin(animTime * 7.5 + b.c * 1.3 + b.r * 0.9);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const wallGrad = ctx.createLinearGradient(x + cell * 0.22, cy - cell * 0.16, x + cell * 0.22, cy + cell * 0.16);
    wallGrad.addColorStop(0, `rgba(168, 85, 247, ${(0.28 * pulse).toFixed(2)})`);
    wallGrad.addColorStop(0.5, `rgba(56, 189, 248, ${(0.42 * pulse).toFixed(2)})`);
    wallGrad.addColorStop(1, `rgba(168, 85, 247, ${(0.28 * pulse).toFixed(2)})`);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(x + cell * 0.22, cy - cell * 0.16, cell * 0.56, cell * 0.32);
    ctx.strokeStyle = `rgba(224, 242, 254, ${(0.55 * pulse).toFixed(2)})`;
    ctx.lineWidth = 1.2;
    const jitter = Math.sin(animTime * 18 + b.c) * cell * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + cell * 0.22, cy);
    ctx.lineTo(cx - cell * 0.08, cy + jitter);
    ctx.lineTo(cx + cell * 0.08, cy - jitter);
    ctx.lineTo(x + cell * 0.78, cy);
    ctx.stroke();
    ctx.restore();
  }

  // Hit flash on enemy attack
  if ((b.hitFlash ?? 0) > 0) {
    ctx.fillStyle = `rgba(248, 113, 113, ${Math.min(0.45, (b.hitFlash ?? 0) * 3.5).toFixed(2)})`;
    ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
  }

  // Compact HP bar along bottom edge
  const hpRatio = Math.max(0, Math.min(1, b.hp / Math.max(1, b.maxHp)));
  const barW = cell - 6;
  const barH = Math.max(3, Math.round(cell * 0.095));
  const barX = x + 3;
  const barY = y + cell - barH - 2;
  ctx.fillStyle = 'rgba(9, 13, 18, 0.9)';
  ctx.fillRect(barX, barY, barW, barH);
  const def = BARRICADE_DEFS[b.tier];
  ctx.fillStyle = hpRatio > 0.55 ? def.color : hpRatio > 0.28 ? '#f59e0b' : '#ef4444';
  ctx.fillRect(barX + 0.5, barY + 0.5, Math.max(1, (barW - 1) * hpRatio), Math.max(1, barH - 1));
  ctx.restore();
}

function drawSpawnPortal(
  ctx: CanvasRenderingContext2D,
  pt: GridPoint,
  cell: number,
  animTime: number,
  fontSans: string,
  highlightMulti: boolean,
  alpha = 1
): void {
  const reduced = isReducedMotion();
  const spX = (pt.c + 0.5) * cell;
  const spY = (pt.r + 0.5) * cell;
  const spPulse = reduced ? 0.8 : 0.62 + Math.sin(animTime * 4) * 0.25;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (highlightMulti) {
    const ringGlow = ctx.createRadialGradient(spX, spY, cell * 0.1, spX, spY, cell * 0.78);
    ringGlow.addColorStop(0, `rgba(245, 158, 11, ${(0.34 * spPulse).toFixed(2)})`);
    ringGlow.addColorStop(0.55, `rgba(239, 68, 68, ${(0.28 * spPulse).toFixed(2)})`);
    ringGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = ringGlow;
    ctx.beginPath();
    ctx.arc(spX, spY, cell * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(251, 191, 36, ${(0.58 + 0.34 * spPulse).toFixed(2)})`;
    ctx.lineWidth = Math.max(1.8, cell * 0.06);
    ctx.beginPath();
    ctx.arc(spX, spY, cell * (reduced ? 0.58 : 0.54 + Math.sin(animTime * 4) * 0.05), 0, Math.PI * 2);
    ctx.stroke();
  }

  const hiveSp = getSprites()?.hiveSpawner;
  if (hiveSp && hiveSp.loaded) {
    const fi = Math.floor(animTime * 10) % hiveSp.frames;
    const sz = cell * 1.24;
    ctx.drawImage(
      hiveSp.img,
      fi * hiveSp.frameSize,
      0,
      hiveSp.frameSize,
      hiveSp.img.naturalHeight,
      spX - sz / 2,
      spY - sz / 2,
      sz,
      sz
    );
  } else {
    const spGlow = ctx.createRadialGradient(spX, spY, 2, spX, spY, cell * 0.85);
    spGlow.addColorStop(0, `rgba(220, 38, 38, ${(0.55 * spPulse).toFixed(2)})`);
    spGlow.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = spGlow;
    ctx.beginPath();
    ctx.arc(spX, spY, cell * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#140508';
    ctx.beginPath();
    ctx.arc(spX, spY, cell * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(239, 68, 68, ${spPulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fecaca';
    ctx.font = `800 ${Math.max(7, Math.round(cell * 0.19))}px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('map.spawn'), spX, spY);
  }
  ctx.restore();
}

function drawClassicPortalOverlay(
  ctx: CanvasRenderingContext2D,
  preview: ClassicPortalPreview,
  cell: number,
  w: number,
  h: number,
  animTime: number,
  fontSans: string
): void {
  if (!preview.active) return;
  const reduced = isReducedMotion();
  const spX = (preview.point.c + 0.5) * cell;
  const spY = (preview.point.r + 0.5) * cell;
  const slide = reduced ? 0.74 : 0.68 + ((animTime * 0.9) % 1) * 0.24;
  const pulse = reduced ? 0.92 : 0.72 + Math.sin(animTime * 4) * 0.25;

  // Animated directional arrow along each active starting road segment
  for (let i = 0; i < preview.startDirs.length; i++) {
    const dir = preview.startDirs[i];
    const ax = spX + dir.dc * cell * slide;
    const ay = spY + dir.dr * cell * slide;
    const ang = Math.atan2(dir.dr, dir.dc);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    ctx.globalAlpha = pulse;
    const sz = Math.max(5.5, cell * 0.2);
    ctx.fillStyle = '#090d12';
    ctx.beginPath();
    ctx.moveTo(sz * 1.15, 0);
    ctx.lineTo(-sz * 0.85, -sz * 0.92);
    ctx.lineTo(-sz * 0.35, 0);
    ctx.lineTo(-sz * 0.85, sz * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = preview.hasBoss ? '#fb7185' : '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(sz * 0.92, 0);
    ctx.lineTo(-sz * 0.68, -sz * 0.68);
    ctx.lineTo(-sz * 0.26, 0);
    ctx.lineTo(-sz * 0.68, sz * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Subtle warning beacon dot on portal top-right corner
  const bx = Math.min(w - 9, spX + cell * 0.36);
  const by = Math.max(9, spY - cell * 0.34);
  ctx.save();
  ctx.fillStyle = preview.hasBoss ? '#e11d48' : '#f59e0b';
  ctx.strokeStyle = '#090d12';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(bx, by, Math.max(5.5, cell * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0b1117';
  ctx.font = `900 ${Math.max(8, Math.round(cell * 0.22))}px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', bx, by + 0.5);
  ctx.restore();

  // Compact clamped badge pill(s): BOSS / ▲ AIR
  const badges: Array<{ label: string; bg: string; fg: string; border: string }> = [];
  if (preview.hasBoss) {
    badges.push({
      label: t('preview.boss'),
      bg: 'rgba(136, 19, 55, 0.94)',
      fg: '#ffe4e6',
      border: '#fb7185',
    });
  }
  if (preview.hasAir) {
    badges.push({
      label: `▲ ${t('preview.air')}`,
      bg: 'rgba(12, 74, 110, 0.94)',
      fg: '#e0f2fe',
      border: '#38bdf8',
    });
  }
  if (badges.length === 0) return;

  const fontSize = Math.max(8, Math.round(cell * 0.2));
  const pillH = fontSize + 6;
  const gap = 3;
  ctx.save();
  ctx.font = `800 ${fontSize}px ${fontSans}`;
  const measured = badges.map((b) => Math.max(24, ctx.measureText(b.label).width + 10));
  const totalW = measured.reduce((sum, v) => sum + v, 0) + gap * (badges.length - 1);
  let px = Math.max(4, Math.min(w - totalW - 4, spX - totalW / 2));
  const py =
    preview.point.r === 0
      ? Math.min(h - pillH - 4, spY + cell * 0.54)
      : Math.max(4, spY - cell * 0.54 - pillH);

  for (let i = 0; i < badges.length; i++) {
    const b = badges[i];
    const pw = measured[i];
    ctx.fillStyle = b.bg;
    ctx.strokeStyle = b.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, pillH, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = b.fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, px + pw / 2, py + pillH / 2 + 0.5);
    px += pw + gap;
  }
  ctx.restore();
}

function drawExitGate(
  ctx: CanvasRenderingContext2D,
  pt: GridPoint,
  cell: number,
  animTime: number,
  fontSans: string
): void {
  const exX = (pt.c + 0.5) * cell;
  const exY = (pt.r + 0.5) * cell;
  const gateSp = getSprites()?.exitGate;
  if (gateSp && gateSp.loaded) {
    const fi = Math.floor(animTime * 6) % gateSp.frames;
    const sz = cell * 1.18;
    ctx.drawImage(
      gateSp.img,
      fi * gateSp.frameSize,
      0,
      gateSp.frameSize,
      gateSp.img.naturalHeight,
      exX - sz / 2,
      exY - sz / 2,
      sz,
      sz
    );
  } else {
    const blink = Math.sin(animTime * 6) > 0;
    ctx.save();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
    ctx.beginPath();
    ctx.arc(exX, exY, cell * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d2631';
    ctx.fillRect(pt.c * cell + 2, pt.r * cell + 2, cell - 4, cell - 4);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(pt.c * cell + 2.5, pt.r * cell + 2.5, cell - 5, cell - 5);
    ctx.beginPath();
    ctx.moveTo(exX, pt.r * cell + 4);
    ctx.lineTo(exX, pt.r * cell + cell - 4);
    ctx.strokeStyle = '#090d12';
    ctx.stroke();
    ctx.fillStyle = blink ? '#fbbf24' : '#78350f';
    ctx.fillRect(pt.c * cell + 3.5, pt.r * cell + 3.5, 3, 3);
    ctx.fillRect(pt.c * cell + cell - 6.5, pt.r * cell + 3.5, 3, 3);
    ctx.fillStyle = '#fde68a';
    ctx.font = `800 ${Math.max(7, Math.round(cell * 0.19))}px ${fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(t('map.exit'), exX, exY);
    ctx.restore();
  }
}

function drawAegisShieldDome(
  ctx: CanvasRenderingContext2D,
  pt: GridPoint,
  cell: number,
  animTime: number
): void {
  const exX = (pt.c + 0.5) * cell;
  const exY = (pt.r + 0.5) * cell;
  const sPulse = 0.65 + 0.35 * Math.sin(animTime * 6);
  ctx.save();
  const sGrad = ctx.createRadialGradient(exX, exY, cell * 0.25, exX, exY, cell * 0.78);
  sGrad.addColorStop(0, 'rgba(34, 211, 238, 0.08)');
  sGrad.addColorStop(1, `rgba(34, 211, 238, ${(0.34 * sPulse).toFixed(2)})`);
  ctx.fillStyle = sGrad;
  ctx.beginPath();
  ctx.arc(exX, exY, cell * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(103, 232, 249, ${(0.65 + 0.3 * sPulse).toFixed(2)})`;
  ctx.lineWidth = Math.max(2, cell * 0.06);
  ctx.beginPath();
  ctx.arc(exX, exY, cell * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function renderCanvas(
  ctx: CanvasRenderingContext2D,
  layout: CanvasLayout,
  state: GameState,
  particlePool: Particle[],
  floatPool: FloatingText[],
  fontSans: string,
  terrainMasteryBonus = 0
): void {
  const cell = layout.cell;
  const w = layout.width;
  const h = layout.height;
  const isClassic = state.mode === 'classic';
  const classicMap = isClassic
    ? state.dailyDate
      ? getDailyClassicSpec(state.dailyDate).config
      : getClassicMapConfig(state.classicSectorId || state.sectorId)
    : null;
  const sec = classicMap ?? getSectorConfig(state.sectorId, state.dailyDate);

  ctx.fillStyle = sec.bgColor;
  ctx.fillRect(0, 0, w, h);

  let shook = false;
  if (state.screenShake && state.screenShake.timer > 0 && state.screenShake.maxTimer > 0) {
    const decay = Math.max(0, state.screenShake.timer / state.screenShake.maxTimer);
    const mag = Math.min(4.5, state.screenShake.intensity) * decay;
    if (mag > 0.05) {
      const sx = Math.sin(state.animTime * 95) * mag;
      const sy = Math.cos(state.animTime * 117) * mag;
      ctx.save();
      ctx.translate(sx, sy);
      shook = true;
    }
  }

  // 1. Cached weathered industrial deck texture
  const floor = getSectorFloorCanvas(sec, cell, w, h, layout.dpr, state.mode);
  ctx.drawImage(floor, 0, 0, w, h);

  if (isClassic && classicMap) {
    const isPrepPhase = state.phase === 'BUILD_READY';
    const portalPreviews = getCachedClassicPortalPreviews(
      classicMap,
      state.wave,
      state.difficulty,
      state.dailyDate,
      state.weeklyWeek,
      state.weeklyStage
    );
    const activePathSet = new Set<number>();
    for (let i = 0; i < portalPreviews.length; i++) {
      if (portalPreviews[i].active) {
        for (const pIdx of portalPreviews[i].pathIndices) activePathSet.add(pIdx);
      }
    }

    // 2c. Classic solid roads & directional chevrons
    drawClassicRoads(ctx, classicMap, cell, state.animTime, activePathSet, isPrepPhase);

    // 3c. Tactical build pads (+ markers & Power Node glow)
    drawClassicBuildPads(ctx, classicMap, state, cell);

    // 4c. Spawn portals (1-4) with active wave preview & dimmed inactive state
    for (let i = 0; i < portalPreviews.length; i++) {
      const preview = portalPreviews[i];
      const alpha = preview.active ? 1 : isPrepPhase ? 0.34 : 0.48;
      const highlight = preview.active && (isPrepPhase || portalPreviews.length >= 2);
      drawSpawnPortal(ctx, preview.point, cell, state.animTime, fontSans, highlight, alpha);
      if (isPrepPhase) {
        drawClassicPortalOverlay(ctx, preview, cell, w, h, state.animTime, fontSans);
      }
    }

    // 5c. Exit gate(s) & Aegis shield domes
    const exits = getUniqueClassicExits(classicMap);
    for (let i = 0; i < exits.length; i++) {
      drawExitGate(ctx, exits[i], cell, state.animTime, fontSans);
      if (state.aegisShieldCharges > 0 && state.aegisShieldTimer > 0) {
        drawAegisShieldDome(ctx, exits[i], cell, state.animTime);
      }
    }
  } else {
    // 2. Tactical BFS Route with soft glow
    if (state.currentPath && state.currentPath.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.lineWidth = Math.max(5, cell * 0.2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < state.currentPath.length; i++) {
        const pt = state.currentPath[i];
        const px = (pt.c + 0.5) * cell;
        const py = (pt.r + 0.5) * cell;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = Math.max(2, cell * 0.08);
      ctx.setLineDash([cell * 0.22, cell * 0.22]);
      ctx.lineDashOffset = -state.animTime * cell * 0.9;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Simulated Preview Route
    if (state.previewCell && state.previewCell.valid && state.previewCell.path) {
      ctx.save();
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.72)';
      ctx.lineWidth = Math.max(2.2, cell * 0.09);
      ctx.setLineDash([cell * 0.18, cell * 0.18]);
      ctx.lineDashOffset = -state.animTime * cell * 1.15;
      ctx.beginPath();
      for (let i = 0; i < state.previewCell.path.length; i++) {
        const pt = state.previewCell.path[i];
        const px = (pt.c + 0.5) * cell;
        const py = (pt.r + 0.5) * cell;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 4. Spawn: Alien Breach / Hive Crater
    drawSpawnPortal(ctx, SPAWN, cell, state.animTime, fontSans, false);

    // 5. Exit: Heavy Armored Blast Door with blinking beacons
    drawExitGate(ctx, EXIT, cell, state.animTime, fontSans);

    // 5b. Aegis Base Shield Dome around EXIT
    if (state.aegisShieldCharges > 0 && state.aegisShieldTimer > 0) {
      drawAegisShieldDome(ctx, EXIT, cell, state.animTime);
    }
  }

  // 6. Sector Obstacles & Armored Barricades
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = state.grid[r][c];
      if (v === CELL_OBSTACLE) {
        if (isClassic && classicMap && getClassicBuildPad(classicMap, c, r)) continue;
        drawSectorObstacle(ctx, c, r, cell, sec.obstacleStyle, state.animTime);
      } else if (v === CELL_WALL) {
        drawHazardBarricade(ctx, c, r, cell);
      }
    }
  }

  // 6.1 Destructible Classic Road Barricades (Classic mode only)
  if (isClassic && state.barricades.length > 0) {
    for (let i = 0; i < state.barricades.length; i++) {
      const b = state.barricades[i];
      if (b.hp > 0) {
        drawClassicBarricade(ctx, b, cell, state.animTime);
      }
    }
  }

  // 6a. Interactive Power Nodes (+20% tower fire rate) — Maze only (Classic renders them as pad frames)
  if (!isClassic) {
    const powerNodes = getPowerNodes(state.sectorId, state.dailyDate, 'maze');
    for (let i = 0; i < powerNodes.length; i++) {
      const node = powerNodes[i];
      const ncx = (node.c + 0.5) * cell;
      const ncy = (node.r + 0.5) * cell;
      const pulse = 0.55 + 0.35 * Math.sin(state.animTime * 4 + i * 1.7);
      ctx.save();
      const grad = ctx.createRadialGradient(ncx, ncy, cell * 0.08, ncx, ncy, cell * 0.48);
      grad.addColorStop(0, `rgba(56, 189, 248, ${(0.34 * pulse).toFixed(2)})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ncx, ncy, cell * 0.48, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(125, 211, 252, ${(0.55 + 0.3 * pulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.2, cell * 0.035);
      ctx.beginPath();
      ctx.arc(ncx, ncy, cell * 0.36, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(56, 189, 248, ${(0.35 + 0.25 * pulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(1, cell * 0.025);
      ctx.beginPath();
      ctx.arc(ncx, ncy, cell * 0.22, state.animTime * 1.8, state.animTime * 1.8 + Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 6b. Adjacency Synergy Links between neighboring permanent towers
  ctx.save();
  ctx.lineWidth = Math.max(1.5, cell * 0.04);
  ctx.setLineDash([Math.max(3, cell * 0.1), Math.max(3, cell * 0.08)]);
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < state.towers.length; i++) {
    const a = state.towers[i];
    if (a.isTemp) continue;
    for (let j = i + 1; j < state.towers.length; j++) {
      const b = state.towers[j];
      if (b.isTemp) continue;
      if (Math.abs(a.c - b.c) + Math.abs(a.r - b.r) !== 1) continue;
      const isCryo =
        a.type === 'cryo' ||
        a.type === 'frost_shard' ||
        b.type === 'cryo' ||
        b.type === 'frost_shard';
      const isHaste =
        a.type === 'tesla_coil' ||
        a.type === 'plasma' ||
        a.type === 'ion_beam' ||
        b.type === 'tesla_coil' ||
        b.type === 'plasma' ||
        b.type === 'ion_beam';
      if (!isCryo && !isHaste) continue;
      ctx.strokeStyle = isCryo ? '#38bdf8' : '#a78bfa';
      ctx.beginPath();
      ctx.moveTo((a.c + 0.5) * cell, (a.r + 0.5) * cell);
      ctx.lineTo((b.c + 0.5) * cell, (b.r + 0.5) * cell);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 7. Active Turrets & Pulsing Drop Pods
  for (let i = 0; i < state.towers.length; i++) {
    const t = state.towers[i];
    const cx = (t.c + 0.5) * cell;
    const cy = (t.r + 0.5) * cell;
    const isStunned = (t.stunTimer ?? 0) > 0;

    if (t.isTemp) {
      const alpha = 0.45 + Math.sin(state.animTime * 6 + i) * 0.35;
      ctx.save();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.fillRect(t.c * cell + 2, t.r * cell + 2, cell - 4, cell - 4);
      ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(t.c * cell + 2.5, t.r * cell + 2.5, cell - 5, cell - 5);
      ctx.restore();
    } else if (state.overclockTimer > 0 && !isStunned) {
      const oPulse = 0.55 + 0.45 * Math.sin(state.animTime * 10 + i * 0.7);
      ctx.save();
      const oGrad = ctx.createRadialGradient(cx, cy, cell * 0.1, cx, cy, cell * 0.52);
      oGrad.addColorStop(0, `rgba(251, 191, 36, ${(0.24 * oPulse).toFixed(2)})`);
      oGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = oGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + 0.35 * oPulse).toFixed(2)})`;
      ctx.lineWidth = Math.max(1.4, cell * 0.04);
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    drawTurret(ctx, cx, cy, cell, {
      type: t.type,
      level: t.level,
      angle: t.angle ?? -Math.PI / 2,
      recoil: t.recoil ?? 0,
      muzzleFlash: t.muzzleFlash ?? 0,
      fireAnimTimer: t.fireAnimTimer ?? 0,
      fireAnimDur: t.fireAnimDur ?? 0.36,
    });

    if (isStunned) {
      const flick = Math.sin(state.animTime * 28 + i * 3.1) > 0;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.56)';
      ctx.fillRect(t.c * cell + 2, t.r * cell + 2, cell - 4, cell - 4);
      ctx.strokeStyle = flick ? '#38bdf8' : '#f43f5e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      const sOff = cell * 0.24;
      const jitter = Math.sin(state.animTime * 42 + i) * cell * 0.08;
      ctx.moveTo(cx - sOff, cy - sOff * 0.4);
      ctx.lineTo(cx + jitter, cy - sOff * 0.05);
      ctx.lineTo(cx - jitter, cy + sOff * 0.1);
      ctx.lineTo(cx + sOff, cy + sOff * 0.45);
      ctx.stroke();

      ctx.strokeStyle = flick ? 'rgba(248, 113, 113, 0.92)' : 'rgba(125, 211, 252, 0.88)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(t.c * cell + 2.5, t.r * cell + 2.5, cell - 5, cell - 5);

      const badgeR = Math.max(5.5, cell * 0.17);
      const bx = cx + cell * 0.26;
      const by = cy - cell * 0.26;
      ctx.fillStyle = flick ? '#0c4a6e' : '#7f1d1d';
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = flick ? '#38bdf8' : '#fca5a5';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.round(badgeR * 1.35)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡', bx, by + 0.5);
      ctx.restore();
    }
    if ((t.sporeSlowTimer ?? 0) > 0) {
      const sPulse = 0.5 + 0.35 * Math.sin(state.animTime * 8 + i * 1.7);
      ctx.save();
      ctx.fillStyle = `rgba(132, 204, 22, ${(0.18 * sPulse).toFixed(2)})`;
      ctx.fillRect(t.c * cell + 2, t.r * cell + 2, cell - 4, cell - 4);
      ctx.strokeStyle = `rgba(163, 230, 53, ${(0.62 + 0.28 * sPulse).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(t.c * cell + 2.5, t.r * cell + 2.5, cell - 5, cell - 5);
      const badgeR = Math.max(5.5, cell * 0.16);
      const bx = cx - cell * 0.26;
      const by = cy - cell * 0.26;
      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#bef264';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ecfccb';
      ctx.font = `bold ${Math.round(badgeR * 1.2)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('☣', bx, by + 0.5);
      ctx.restore();
    }
  }

  // 8. Selected Tile Highlight & Range Ring
  const directiveMods = computeDirectiveModifiers(state.directives);
  if (state.selectedCell) {
    const { c, r } = state.selectedCell;
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(c * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3);
    const tw = state.towers.find((x) => x.c === c && x.r === r) || null;
    if (tw) {
      const stats = getTowerStats(tw.type, tw.level);
      const padBonus =
        isClassic && classicMap
          ? getClassicPadBonuses(classicMap, c, r, state.grid, tw.type, terrainMasteryBonus)
          : null;
      const effMul =
        tw.type === 'seismic_thumper'
          ? (padBonus?.splashMul ?? 1)
          : (padBonus?.rangeMul ?? 1);
      const effRange =
        getEffectiveTowerRange(stats.range, stats.targets, directiveMods) * effMul;
      ctx.beginPath();
      ctx.arc((c + 0.5) * cell, (r + 0.5) * cell, effRange * cell, 0, Math.PI * 2);
      ctx.fillStyle =
        tw.type === 'seismic_thumper' ? 'rgba(245, 158, 11, 0.11)' : 'rgba(245, 158, 11, 0.08)';
      ctx.fill();
      ctx.strokeStyle =
        tw.type === 'seismic_thumper' ? 'rgba(251, 146, 60, 0.65)' : 'rgba(245, 158, 11, 0.52)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
    } else if (isClassic && classicMap) {
      const pad = getClassicBuildPad(classicMap, c, r);
      if (pad && !isClassicDebrisBlocked(state.grid, pad)) {
        const previewEl = state.classicPreviewTower ?? 'gatling';
        const def = TOWER_DEFS[previewEl];
        const padBonus = getClassicPadBonuses(
          classicMap,
          c,
          r,
          state.grid,
          previewEl,
          terrainMasteryBonus
        );
        const effMul = previewEl === 'seismic_thumper' ? padBonus.splashMul : padBonus.rangeMul;
        const effRange =
          getEffectiveTowerRange(def.range, def.targets, directiveMods) * effMul;
        const cx = (c + 0.5) * cell;
        const cy = (r + 0.5) * cell;
        ctx.beginPath();
        ctx.arc(cx, cy, effRange * cell, 0, Math.PI * 2);
        ctx.fillStyle =
          previewEl === 'seismic_thumper'
            ? 'rgba(245, 158, 11, 0.12)'
            : 'rgba(56, 189, 248, 0.09)';
        ctx.fill();
        ctx.strokeStyle = def.color;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (state.classicPreviewTower) {
          ctx.globalAlpha = 0.55;
          drawTurret(ctx, cx, cy, cell, {
            type: state.classicPreviewTower,
            level: 1,
            angle: -Math.PI / 2,
            recoil: 0,
            muzzleFlash: 0,
          });
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  // 9. Drop Pod Ghost Preview (Maze only)
  if (!isClassic && state.previewCell) {
    const { c, r, valid } = state.previewCell;
    const cx = (c + 0.5) * cell;
    const cy = (r + 0.5) * cell;
    ctx.save();
    if (valid) {
      const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
      const nextLv = state.draftLevels[state.draftIndex] === 2 ? 2 : 1;
      const def = TOWER_DEFS[nextEl];
      const effRange = getEffectiveTowerRange(def.range, def.targets, directiveMods);
      ctx.beginPath();
      ctx.arc(cx, cy, effRange * cell, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.1)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.globalAlpha = 0.72;
      drawTurret(ctx, cx, cy, cell, {
        type: nextEl,
        level: nextLv,
        angle: -Math.PI / 2,
        recoil: 0,
        muzzleFlash: 0,
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3);
    } else {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.32)';
      ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3);
    }
    ctx.restore();
  }

  // 10. Invalid Tap Flash
  if (state.flashInvalid && state.flashInvalid.timer > 0) {
    const { c, r, timer } = state.flashInvalid;
    ctx.save();
    ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(0.62, timer * 1.4).toFixed(2)})`;
    ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
    ctx.restore();
  }

  // 11. Additive Visual Effects (Shockwave Rings, Tesla Lightning, Flak Vortex)
  for (let i = state.effects.length - 1; i >= 0; i--) {
    const ef = state.effects[i];
    const tNorm = 1 - ef.life / ef.maxLife;
    const alpha = Math.max(0, 1 - tNorm);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    if (ef.type === 'ring') {
      if (ef.seismic) {
        const ex = ef.x * cell;
        const ey = ef.y * cell;
        const outerR = ef.maxRadius * cell * (0.22 + 0.78 * tNorm);
        const innerR = outerR * 0.68;
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = Math.max(2, 4.4 * alpha);
        ctx.beginPath();
        ctx.arc(ex, ey, outerR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = Math.max(1.2, 2.2 * alpha);
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(ex, ey, innerR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // Subtle radial seismic ground fracture ticks
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4 + tNorm * 0.12;
          ctx.beginPath();
          ctx.moveTo(ex + Math.cos(a) * innerR * 0.85, ey + Math.sin(a) * innerR * 0.85);
          ctx.lineTo(ex + Math.cos(a) * outerR * 0.98, ey + Math.sin(a) * outerR * 0.98);
          ctx.stroke();
        }
      } else if (ef.spore) {
        const ex = ef.x * cell;
        const ey = ef.y * cell;
        const r = ef.maxRadius * cell * (0.25 + 0.75 * tNorm);
        const grad = ctx.createRadialGradient(ex, ey, r * 0.15, ex, ey, r);
        grad.addColorStop(0, 'rgba(132, 204, 22, 0.34)');
        grad.addColorStop(0.7, 'rgba(101, 163, 13, 0.2)');
        grad.addColorStop(1, 'rgba(77, 124, 15, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (ef.chrono) {
        const ex = ef.x * cell;
        const ey = ef.y * cell;
        const outerR = ef.maxRadius * cell * (0.95 - 0.55 * tNorm);
        const innerR = ef.maxRadius * cell * (0.25 + 0.65 * tNorm);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(ex, ey, outerR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(ex, ey, innerR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(ef.x * cell, ef.y * cell, ef.maxRadius * cell * (0.3 + 0.7 * tNorm), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    } else if (ef.type === 'vortex') {
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(
        ef.x * cell,
        ef.y * cell,
        ef.radius * cell * (0.48 + 0.52 * tNorm),
        tNorm * 5,
        tNorm * 5 + Math.PI * 1.35
      );
      ctx.stroke();
    } else if (ef.type === 'lightning' && ef.points.length > 1) {
      ctx.beginPath();
      ctx.moveTo(ef.points[0].x * cell, ef.points[0].y * cell);
      for (let p = 1; p < ef.points.length; p++) {
        const prev = ef.points[p - 1];
        const cur = ef.points[p];
        const midX = ((prev.x + cur.x) * 0.5 + (Math.random() - 0.5) * 0.24) * cell;
        const midY = ((prev.y + cur.y) * 0.5 + (Math.random() - 0.5) * 0.24) * cell;
        ctx.lineTo(midX, midY);
        ctx.lineTo(cur.x * cell, cur.y * cell);
      }
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#f5f3ff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else if (ef.type === 'beam') {
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ef.x1 * cell, ef.y1 * cell);
      ctx.lineTo(ef.x2 * cell, ef.y2 * cell);
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = Math.max(2, ef.width * cell * alpha);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, ef.width * cell * 0.42 * alpha);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 12. Xenos Enemies
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (!e.dead) drawXenosEnemy(ctx, e, cell, state.animTime);
  }

  // 13. Glowing Ordnance / Projectiles with tracer tails / trails
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < state.projectiles.length; i++) {
    const p = state.projectiles[i];
    const px = p.x * cell;
    const py = p.y * cell;
    const baseW = Math.max(2.6, cell * (p.stats.id === 'mortar' ? 0.14 : 0.11));

    if (p.trail && p.trail.length > 0) {
      const pts = p.trail;
      const segCount = pts.length;
      for (let k = 0; k < segCount; k++) {
        const a = pts[k];
        const b = k + 1 < segCount ? pts[k + 1] : { x: p.x, y: p.y };
        const frac = (k + 1) / segCount;
        ctx.globalAlpha = 0.12 + frac * 0.73;
        ctx.strokeStyle = p.stats.color;
        ctx.lineWidth = Math.max(1.2, baseW * (0.28 + frac * 0.72));
        ctx.beginPath();
        ctx.moveTo(a.x * cell, a.y * cell);
        ctx.lineTo(b.x * cell, b.y * cell);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      const ang = Math.atan2(p.lastY - p.y, p.lastX - p.x);
      const tailLen = Math.max(7, cell * 0.32);
      ctx.strokeStyle = p.stats.color;
      ctx.lineWidth = baseW;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - Math.cos(ang) * tailLen, py - Math.sin(ang) * tailLen);
      ctx.stroke();
    }

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2.4, cell * 0.085), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 14. Pooled Glowing Particles
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const p = particlePool[i];
    if (!p.active) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x * cell, p.y * cell, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 15. Pooled Floating Combat Numbers
  ctx.save();
  ctx.font = `800 ${Math.max(10, Math.round(cell * 0.3))}px ${fontSans}`;
  ctx.textAlign = 'center';
  for (let i = 0; i < MAX_FLOATING_TEXT; i++) {
    const f = floatPool[i];
    if (!f.active) continue;
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = '#05070a';
    ctx.fillText(f.text, f.x * cell + 1.2, f.y * cell + 1.2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * cell, f.y * cell);
  }
  ctx.restore();

  if (shook) {
    ctx.restore();
  }
}
