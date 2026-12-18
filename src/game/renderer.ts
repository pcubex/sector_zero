import { t } from './i18n.ts';
import { TOWER_DEFS, getTowerStats } from './config.ts';
import { getSectorConfig } from './levels.ts';
import {
  CELL_OBSTACLE,
  CELL_WALL,
  COLS,
  EXIT,
  MAX_FLOATING_TEXT,
  MAX_PARTICLES,
  ROWS,
  SPAWN,
  type CanvasLayout,
  type Enemy,
  type FloatingText,
  type GameState,
  type GridPoint,
  type ObstacleStyle,
  type Particle,
  type TowerId,
} from './types.ts';

interface TurretDrawParams {
  type: TowerId;
  level: number;
  angle: number;
  recoil: number;
  muzzleFlash: number;
}

export function getTowerSvg(type: TowerId | 'wall', size?: number): string {
  const s = size || 22;
  if (type === 'wall') {
    return `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2" fill="#334155" stroke="#64748b" stroke-width="1.5"/><path d="M5 17L9 7h3l-4 10H5zm6 0L15 7h3l-4 10h-3z" fill="#eab308"/></svg>`;
  }
  const def = TOWER_DEFS[type];
  if (!def) return '';
  const c = def.color;
  const base = `<polygon points="7,2 17,2 22,7 22,17 17,22 7,22 2,17 2,7" fill="#27313d" stroke="#64748b" stroke-width="1.3"/>`;
  let inner = '';
  switch (type) {
    case 'plasma':
      inner = `<rect x="8" y="3" width="3" height="10" rx="1" fill="${c}"/><rect x="13" y="3" width="3" height="10" rx="1" fill="${c}"/><circle cx="12" cy="14" r="4.5" fill="#1e293b" stroke="${c}" stroke-width="1.8"/><circle cx="12" cy="14" r="2" fill="${c}"/>`;
      break;
    case 'cryo':
      inner = `<polygon points="12,3 19,12 12,21 5,12" fill="#1e293b" stroke="${c}" stroke-width="1.8"/><polygon points="12,7 15.5,12 12,17 8.5,12" fill="${c}"/>`;
      break;
    case 'mortar':
      inner = `<circle cx="12" cy="13" r="6" fill="#1e293b" stroke="${c}" stroke-width="2"/><circle cx="12" cy="13" r="3" fill="#0f172a" stroke="${c}" stroke-width="1.4"/><rect x="10" y="3" width="4" height="5" rx="1" fill="${c}"/>`;
      break;
    case 'gatling':
      inner = `<rect x="7" y="3" width="2.2" height="10" fill="${c}"/><rect x="10.9" y="2.5" width="2.2" height="10.5" fill="${c}"/><rect x="14.8" y="3" width="2.2" height="10" fill="${c}"/><rect x="7" y="12" width="10" height="6" rx="2" fill="#1e293b" stroke="${c}" stroke-width="1.6"/>`;
      break;
    case 'acid_mist':
      inner = `<circle cx="10" cy="13" r="4" fill="${c}" fill-opacity="0.8"/><circle cx="14.5" cy="12" r="3.5" fill="${c}"/><circle cx="12" cy="8.5" r="3" fill="${c}" fill-opacity="0.9"/>`;
      break;
    case 'napalm_siege':
      inner = `<path d="M12 3c2.5 3.5 5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 2.5-5.5 5-9z" fill="${c}"/><path d="M12 9c1.2 1.8 2.2 2.8 2.2 4.3a2.2 2.2 0 0 1-4.4 0c0-1.5 1-2.5 2.2-4.3z" fill="#fef08a"/>`;
      break;
    case 'tesla_coil':
      inner = `<path d="M13 3L7 13h4.5L10.5 21L17 11h-4.5L13 3z" fill="${c}"/>`;
      break;
    case 'railgun':
      inner = `<rect x="8.5" y="2.5" width="2" height="13" fill="${c}"/><rect x="13.5" y="2.5" width="2" height="13" fill="${c}"/><rect x="7" y="13" width="10" height="5" rx="1.5" fill="#1e293b" stroke="${c}" stroke-width="1.5"/><line x1="12" y1="3" x2="12" y2="12" stroke="#e0f2fe" stroke-width="1.5"/>`;
      break;
    case 'gravity_well':
      inner = `<circle cx="12" cy="12" r="6.5" fill="none" stroke="${c}" stroke-width="1.6" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="3.8" fill="none" stroke="${c}" stroke-width="1.5"/><circle cx="12" cy="12" r="1.8" fill="${c}"/>`;
      break;
    case 'flak_storm':
      inner = `<path d="M12 4v5M12 15v5M4 12h5M15 12h5M6.5 6.5l3.5 3.5M14 14l3.5 3.5M17.5 6.5L14 10M10 14l-3.5 3.5" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="2.2" fill="${c}"/>`;
      break;
  }
  return `<svg width="${s}" height="${s}" viewBox="0 0 24 24">${base}${inner}</svg>`;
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
  const x = c * cell + 2.5;
  const y = r * cell + 2.5;
  const s = cell - 5;

  // Heavy steel jersey barrier body
  ctx.fillStyle = '#334155';
  ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);

  // Inner recessed armor plate
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + s * 0.14, y + s * 0.14, s * 0.72, s * 0.72);

  // Yellow-black hazard stripe band across bottom/center (zero ctx.clip overhead)
  const bandX = x + 2;
  const bandY = y + s * 0.64;
  const bandW = s - 4;
  const bandH = Math.max(4, s * 0.22);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(bandX, bandY, bandW, bandH);
  ctx.fillStyle = '#eab308';
  const count = 4;
  const segW = bandW / (count * 2 - 1);
  for (let i = 0; i < count; i++) {
    ctx.fillRect(bandX + i * segW * 2, bandY + 0.5, segW, bandH - 1);
  }

  // Corner rivets
  ctx.fillStyle = '#94a3b8';
  const rOff = 3;
  ctx.fillRect(x + rOff, y + rOff, 2, 2);
  ctx.fillRect(x + s - rOff - 2, y + rOff, 2, 2);
}

function drawSectorObstacle(
  ctx: CanvasRenderingContext2D,
  c: number,
  r: number,
  cell: number,
  style: ObstacleStyle
): void {
  const cx = (c + 0.5) * cell;
  const cy = (r + 0.5) * cell;
  const s = cell - 4;
  const x = c * cell + 2;
  const y = r * cell + 2;

  ctx.save();
  if (style === 'bulkhead') {
    ctx.fillStyle = '#2b3440';
    ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
    ctx.strokeStyle = '#141920';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 3);
    ctx.lineTo(x + s - 3, y + s - 3);
    ctx.moveTo(x + s - 3, y + 3);
    ctx.lineTo(x + 3, y + s - 3);
    ctx.stroke();
  } else if (style === 'ice') {
    ctx.fillStyle = '#1e3a5f';
    drawPolygon(ctx, cx, cy, cell * 0.42, 6, 0.2);
    ctx.fill();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    drawPolygon(ctx, cx - cell * 0.06, cy - cell * 0.06, cell * 0.18, 5, 0.6);
    ctx.fill();
  } else if (style === 'crater') {
    ctx.fillStyle = '#111912';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#365314';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'hive') {
    ctx.fillStyle = '#3b1518';
    drawPolygon(ctx, cx, cy, cell * 0.43, 7, 0.4);
    ctx.fill();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(cx, cy, cell * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Martian rock pillar
    ctx.fillStyle = '#43281d';
    drawPolygon(ctx, cx, cy, cell * 0.42, 6, 0.35);
    ctx.fill();
    ctx.strokeStyle = '#7c4a35';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#5c3728';
    drawPolygon(ctx, cx - cell * 0.05, cy - cell * 0.05, cell * 0.22, 5, 0.8);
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
  const r = cell * 0.38;

  // 1. Octagonal armored steel base plate + corner rivets
  ctx.save();
  ctx.fillStyle = '#27313d';
  ctx.strokeStyle = '#4b5b6e';
  ctx.lineWidth = 1.3;
  drawPolygon(ctx, cx, cy, r, 8, Math.PI / 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const rx = cx + Math.cos(a) * r * 0.72;
    const ry = cy + Math.sin(a) * r * 0.72;
    ctx.fillRect(rx - 1, ry - 1, 2, 2);
  }

  // Element status ring
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.54, 0, Math.PI * 2);
  ctx.stroke();

  // 2. Rotating Turret Head & Recoiling Barrels (pointing along +X in local space)
  ctx.translate(cx, cy);
  ctx.rotate(tower.angle);
  const kick = -tower.recoil * cell * 0.09;
  ctx.translate(kick, 0);

  const headR = cell * 0.21;
  ctx.fillStyle = '#161d26';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;

  if (tower.type === 'plasma') {
    // Twin plasma barrels
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, -headR * 0.65, cell * 0.35, headR * 0.42);
    ctx.fillRect(0, headR * 0.23, cell * 0.35, headR * 0.42);
    ctx.fillStyle = def.color;
    ctx.fillRect(cell * 0.16, -headR * 0.55, cell * 0.14, headR * 0.22);
    ctx.fillRect(cell * 0.16, headR * 0.33, cell * 0.14, headR * 0.22);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (tower.type === 'cryo') {
    // Parabolic frost dish + nozzle
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, -headR * 0.28, cell * 0.28, headR * 0.56);
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cell * 0.18, 0, headR * 0.85, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else if (tower.type === 'mortar') {
    // Heavy wide-bore siege cannon
    ctx.fillStyle = '#334155';
    ctx.fillRect(-headR * 0.2, -headR * 0.55, cell * 0.36, headR * 1.1);
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(-headR * 0.2, -headR * 0.55, cell * 0.36, headR * 1.1);
    ctx.fillStyle = def.color;
    ctx.fillRect(cell * 0.18, -headR * 0.55, cell * 0.08, headR * 1.1);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-headR * 0.1, 0, headR * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tower.type === 'gatling') {
    // Triple rotary AA barrels
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, -headR * 0.52, cell * 0.38, headR * 0.2);
    ctx.fillRect(0, -headR * 0.1, cell * 0.4, headR * 0.2);
    ctx.fillRect(0, headR * 0.32, cell * 0.38, headR * 0.2);
    ctx.fillStyle = def.color;
    ctx.fillRect(cell * 0.22, -headR * 0.55, 2.5, headR * 1.1);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tower.type === 'railgun') {
    // Long twin magnetic accelerator rails
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, -headR * 0.48, cell * 0.44, headR * 0.26);
    ctx.fillRect(0, headR * 0.22, cell * 0.44, headR * 0.26);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cell * 0.08, -1, cell * 0.3, 2);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (tower.type === 'tesla_coil') {
    // Capacitor prongs + glowing plasma orb
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, -headR * 0.6, cell * 0.3, headR * 0.25);
    ctx.fillRect(0, headR * 0.35, cell * 0.3, headR * 0.25);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(cell * 0.12, 0, headR * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath();
    ctx.arc(cell * 0.12, 0, headR * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tier 2 heavy chassis (Acid Mist, Napalm Siege, Gravity Well, Flak Storm)
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, -headR * 0.62, cell * 0.36, headR * 0.42);
    ctx.fillRect(0, headR * 0.2, cell * 0.36, headR * 0.42);
    ctx.fillStyle = def.color;
    drawPolygon(ctx, 0, 0, headR * 1.05, 6, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }

  // Muzzle Flash
  if (tower.muzzleFlash > 0) {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(cell * 0.35, 0);
    ctx.lineTo(cell * 0.54, -cell * 0.11);
    ctx.lineTo(cell * 0.48, 0);
    ctx.lineTo(cell * 0.54, cell * 0.11);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Mk.2 / Mk.3 level chevrons
  if (tower.level > 1) {
    ctx.save();
    ctx.fillStyle = '#fbbf24';
    const pipY = cy + cell * 0.37;
    const gap = 5;
    const startX = cx - ((tower.level - 1) * gap) / 2;
    for (let i = 0; i < tower.level; i++) {
      ctx.fillRect(startX + i * gap - 1.5, pipY - 1.5, 3, 3);
    }
    ctx.restore();
  }
}

function drawXenosEnemy(
  ctx: CanvasRenderingContext2D,
  e: Enemy,
  cell: number,
  animTime: number
): void {
  const ex = e.x * cell;
  const ey = e.y * cell;
  const er = e.radius * cell;
  const pulse = 1 + Math.sin(animTime * 8 + e.id) * 0.08;
  const legSwing = Math.sin(animTime * 16 + e.id) * 0.28;

  ctx.save();
  ctx.translate(ex, ey);
  ctx.rotate(e.heading);
  ctx.scale(pulse, 2 - pulse);

  let bodyColor = '#b91c1c';
  let carapaceColor = '#7f1d1d';
  if (e.kind === 'swarm') {
    bodyColor = '#ef4444';
    carapaceColor = '#991b1b';
  } else if (e.kind === 'fast') {
    bodyColor = '#f59e0b';
    carapaceColor = '#92400e';
  } else if (e.kind === 'tank') {
    bodyColor = '#be123c';
    carapaceColor = '#4c0519';
  } else if (e.kind === 'armored') {
    bodyColor = '#64748b';
    carapaceColor = '#1e293b';
  } else if (e.kind === 'regen') {
    bodyColor = '#16a34a';
    carapaceColor = '#14532d';
  } else if (e.kind === 'splitter') {
    bodyColor = '#a855f7';
    carapaceColor = '#581c87';
  } else if (e.kind === 'medic') {
    bodyColor = '#67e8f9';
    carapaceColor = '#0e7490';
  } else if (e.kind === 'boss') {
    bodyColor = '#9f1239';
    carapaceColor = '#3b0718';
  }

  if (e.hitFlash > 0) {
    bodyColor = '#ffffff';
    carapaceColor = '#e2e8f0';
  } else if (e.freezeTimer > 0) {
    bodyColor = '#38bdf8';
    carapaceColor = '#0284c7';
  } else if (e.slowTimer > 0) {
    bodyColor = '#60a5fa';
    carapaceColor = '#1d4ed8';
  }

  // Scuttling chitin legs
  const legPairs = e.kind === 'boss' ? 4 : 3;
  ctx.strokeStyle = carapaceColor;
  ctx.lineWidth = e.kind === 'boss' ? 2.4 : 1.5;
  for (let i = 0; i < legPairs; i++) {
    const lx = -er * 0.45 + (i * er * 0.9) / Math.max(1, legPairs - 1);
    const swing = (i % 2 === 0 ? 1 : -1) * legSwing * er;
    ctx.beginPath();
    ctx.moveTo(lx, -er * 0.4);
    ctx.lineTo(lx + swing, -er * 1.15);
    ctx.moveTo(lx, er * 0.4);
    ctx.lineTo(lx - swing, er * 1.15);
    ctx.stroke();
  }

  // Organic carapace body
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#090d11';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (e.kind === 'tank' || e.kind === 'boss' || e.kind === 'armored' || e.kind === 'splitter') {
    ctx.ellipse(0, 0, er * 0.95, er * 0.85, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, 0, er * 1.05, er * 0.68, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // Glowing weak spot / chitin ridge / mandibles
  ctx.fillStyle = e.kind === 'boss' || e.kind === 'tank' ? '#fbbf24' : '#fca5a5';
  ctx.beginPath();
  ctx.arc(-er * 0.18, 0, er * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Kind markers (placeholder visuals, to be replaced by the art pass)
  if (e.kind === 'armored') {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, er * 0.8, -Math.PI * 0.6, Math.PI * 0.6);
    ctx.stroke();
  } else if (e.kind === 'regen') {
    ctx.strokeStyle = '#bbf7d0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, er * (1.1 + Math.sin(animTime * 5 + e.id) * 0.12), 0, Math.PI * 2);
    ctx.stroke();
  } else if (e.kind === 'splitter') {
    ctx.fillStyle = '#e9d5ff';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.arc(-er * 0.55, k * er * 0.38, er * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.kind === 'medic') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-er * 0.5, -er * 0.12, er * 0.9, er * 0.24);
    ctx.fillRect(-er * 0.17, -er * 0.45, er * 0.24, er * 0.9);
  }

  // Mandibles at front (+X)
  ctx.strokeStyle = '#fca5a5';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(er * 0.75, -er * 0.25);
  ctx.lineTo(er * 1.18, -er * 0.08);
  ctx.moveTo(er * 0.75, er * 0.25);
  ctx.lineTo(er * 1.18, er * 0.08);
  ctx.stroke();

  ctx.restore();

  // Burn aura
  if (e.burnTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ex, ey, er + 2.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Overhead HP bar
  ctx.save();
  const barW = Math.max(15, er * 2.3);
  const barH = e.kind === 'boss' ? 4.5 : 3;
  const bx = ex - barW / 2;
  const by = ey - er - 8;
  ctx.fillStyle = 'rgba(9, 13, 17, 0.92)';
  ctx.fillRect(bx - 0.5, by - 0.5, barW + 1, barH + 1);
  const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));
  ctx.fillStyle = ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#eab308' : '#ef4444';
  ctx.fillRect(bx, by, barW * ratio, barH);
  ctx.restore();
}

export function renderCanvas(
  ctx: CanvasRenderingContext2D,
  layout: CanvasLayout,
  state: GameState,
  particlePool: Particle[],
  floatPool: FloatingText[],
  fontSans: string
): void {
  const cell = layout.cell;
  const w = layout.width;
  const h = layout.height;
  const sec = getSectorConfig(state.sectorId);

  // Biome background plating
  ctx.fillStyle = sec.bgColor;
  ctx.fillRect(0, 0, w, h);

  // Checkerboard steel/terrain plating subtle texture
  ctx.fillStyle = sec.plateColor;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if ((r + c) % 2 === 0) {
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  }

  // Grid lines
  ctx.strokeStyle = sec.gridLine;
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

  // Tactical BFS Route
  if (state.currentPath && state.currentPath.length > 1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.36)';
    ctx.lineWidth = Math.max(2, cell * 0.08);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([cell * 0.22, cell * 0.22]);
    ctx.lineDashOffset = -state.animTime * cell * 0.85;
    ctx.beginPath();
    for (let i = 0; i < state.currentPath.length; i++) {
      const pt = state.currentPath[i];
      const px = (pt.c + 0.5) * cell;
      const py = (pt.r + 0.5) * cell;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Simulated Preview Route
  if (state.previewCell && state.previewCell.valid && state.previewCell.path) {
    ctx.save();
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.65)';
    ctx.lineWidth = Math.max(2, cell * 0.09);
    ctx.setLineDash([cell * 0.18, cell * 0.18]);
    ctx.lineDashOffset = -state.animTime * cell * 1.1;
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

  // Spawn: Alien Breach / Hive Nest (top center)
  const spX = (SPAWN.c + 0.5) * cell;
  const spY = (SPAWN.r + 0.5) * cell;
  ctx.save();
  ctx.fillStyle = '#1f0b10';
  ctx.beginPath();
  ctx.arc(spX, spY, cell * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(239, 68, 68, ${(0.55 + Math.sin(state.animTime * 4) * 0.25).toFixed(2)})`;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fca5a5';
  ctx.font = `700 ${Math.max(7, Math.round(cell * 0.19))}px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t('map.spawn'), spX, spY);
  ctx.restore();

  // Exit: Outpost Blast Door / Reactor Core (bottom center)
  const exX = (EXIT.c + 0.5) * cell;
  const exY = (EXIT.r + 0.5) * cell;
  ctx.save();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(EXIT.c * cell + 2, EXIT.r * cell + 2, cell - 4, cell - 4);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(EXIT.c * cell + 2.5, EXIT.r * cell + 2.5, cell - 5, cell - 5);
  // Blast door seam + beacon lights
  ctx.beginPath();
  ctx.moveTo(exX, EXIT.r * cell + 4);
  ctx.lineTo(exX, EXIT.r * cell + cell - 4);
  ctx.strokeStyle = '#475569';
  ctx.stroke();
  ctx.fillStyle = '#fbbf24';
  ctx.font = `700 ${Math.max(7, Math.round(cell * 0.19))}px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t('map.exit'), exX, exY);
  ctx.restore();

  // Sector Pre-Placed Obstacles & Armored Barricades
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = state.grid[r][c];
      if (v === CELL_OBSTACLE) {
        drawSectorObstacle(ctx, c, r, cell, sec.obstacleStyle);
      } else if (v === CELL_WALL) {
        drawHazardBarricade(ctx, c, r, cell);
      }
    }
  }

  // Active Turrets & Drop Pods
  for (let i = 0; i < state.towers.length; i++) {
    const t = state.towers[i];
    const cx = (t.c + 0.5) * cell;
    const cy = (t.r + 0.5) * cell;

    if (t.isTemp) {
      const alpha = 0.45 + Math.sin(state.animTime * 6 + i) * 0.35;
      ctx.save();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.fillRect(t.c * cell + 2, t.r * cell + 2, cell - 4, cell - 4);
      ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(t.c * cell + 2.5, t.r * cell + 2.5, cell - 5, cell - 5);
      ctx.restore();
    }

    drawTurret(ctx, cx, cy, cell, {
      type: t.type,
      level: t.level,
      angle: t.angle ?? -Math.PI / 2,
      recoil: t.recoil ?? 0,
      muzzleFlash: t.muzzleFlash ?? 0,
    });
  }

  // Selected Tile Highlight & Range Ring
  if (state.selectedCell) {
    const { c, r } = state.selectedCell;
    ctx.save();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(c * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3);
    const t = state.towers.find((tw) => tw.c === c && tw.r === r) || null;
    if (t) {
      const stats = getTowerStats(t.type, t.level);
      ctx.beginPath();
      ctx.arc((c + 0.5) * cell, (r + 0.5) * cell, stats.range * cell, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.48)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Drop Pod Ghost Preview
  if (state.previewCell) {
    const { c, r, valid } = state.previewCell;
    const cx = (c + 0.5) * cell;
    const cy = (r + 0.5) * cell;
    ctx.save();
    if (valid) {
      const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
      const def = TOWER_DEFS[nextEl];
      ctx.beginPath();
      ctx.arc(cx, cy, def.range * cell, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(34, 197, 94, 0.09)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.globalAlpha = 0.68;
      drawTurret(ctx, cx, cy, cell, {
        type: nextEl,
        level: 1,
        angle: -Math.PI / 2,
        recoil: 0,
        muzzleFlash: 0,
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3);
    } else {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
      ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(c * cell + 1.5, r * cell + 1.5, cell - 3, cell - 3);
    }
    ctx.restore();
  }

  // Invalid Tap Flash
  if (state.flashInvalid && state.flashInvalid.timer > 0) {
    const { c, r, timer } = state.flashInvalid;
    ctx.save();
    ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(0.6, timer * 1.4).toFixed(2)})`;
    ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
    ctx.restore();
  }

  // Effects (Splash Rings, Tesla Arcs, Flak Vortex)
  for (let i = state.effects.length - 1; i >= 0; i--) {
    const ef = state.effects[i];
    const tNorm = 1 - ef.life / ef.maxLife;
    const alpha = Math.max(0, 1 - tNorm);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (ef.type === 'ring') {
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ef.x * cell, ef.y * cell, ef.maxRadius * cell * (0.35 + 0.65 * tNorm), 0, Math.PI * 2);
      ctx.stroke();
    } else if (ef.type === 'vortex') {
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        ef.x * cell,
        ef.y * cell,
        ef.radius * cell * (0.5 + 0.5 * tNorm),
        tNorm * 5,
        tNorm * 5 + Math.PI * 1.3
      );
      ctx.stroke();
    } else if (ef.type === 'lightning' && ef.points.length > 1) {
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2.4;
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
      ctx.stroke();
    }
    ctx.restore();
  }

  // Xenos Enemies
  for (let i = 0; i < state.enemies.length; i++) {
    const e = state.enemies[i];
    if (!e.dead) drawXenosEnemy(ctx, e, cell, state.animTime);
  }

  // Ordnance / Projectiles
  for (let i = 0; i < state.projectiles.length; i++) {
    const p = state.projectiles[i];
    ctx.save();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(p.x * cell, p.y * cell, Math.max(2.6, cell * 0.1), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.stats.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Pooled Particles
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const p = particlePool[i];
    if (!p.active) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x * cell, p.y * cell, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pooled Floating Numbers
  ctx.save();
  ctx.font = `700 ${Math.max(10, Math.round(cell * 0.29))}px ${fontSans}`;
  ctx.textAlign = 'center';
  for (let i = 0; i < MAX_FLOATING_TEXT; i++) {
    const f = floatPool[i];
    if (!f.active) continue;
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = '#090d11';
    ctx.fillText(f.text, f.x * cell + 1, f.y * cell + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x * cell, f.y * cell);
  }
  ctx.restore();
}
