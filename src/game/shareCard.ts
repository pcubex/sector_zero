import { TOWER_DEFS } from './config.ts';
import { getTowerSpriteUrl, getSprites, type SpriteAsset } from './sprites.ts';
import type { DifficultyId, GameMode, TowerId } from './types.ts';

export const SHARE_CARD_WIDTH = 960;
export const SHARE_CARD_HEIGHT = 540;
export const SHARE_CARD_VERSION = 'v1.1';
export const SHARE_CARD_FILENAME = 'sector-zero-result.png';

export interface ShareCardLabels {
  classic: string;
  maze: string;
  endless: string;
  daily: string;
  weekly: string;
  victory: string;
  defeat: string;
  endlessEnd: string;
  difficulty: string;
  mvp: string;
  noMvp: string;
  wave: string;
  kills: string;
  synergies: string;
  damage: string;
  dmgShort: string;
  killsShort: string;
}

export interface ShareCardInput {
  mode: GameMode;
  sectorId: number;
  mapCode: string;
  mapName: string;
  difficulty: DifficultyId;
  victory: boolean;
  isEndless?: boolean;
  dailyDate?: string;
  weeklyWeek?: string;
  weeklyStage?: number;
  weeklyMutatorLabel?: string;
  stars: number;
  wave: number;
  totalWaves: number;
  kills: number;
  synergies: number;
  totalDamage: number;
  mvpType: TowerId | null;
  mvpName?: string | null;
  mvpDamage?: number;
  mvpKills?: number;
  dateUtc?: string;
  version?: string;
  labels: ShareCardLabels;
}

export interface ShareCardModel {
  title: string;
  subtitle: string;
  modeBadge: string;
  outcome: 'victory' | 'endless' | 'defeat';
  stars: number;
  heroMetric: string | null;
  waveLabel: string;
  waveValue: string;
  killsLabel: string;
  killsValue: string;
  synergiesLabel: string;
  synergiesValue: string;
  damageLabel: string;
  damageValue: string;
  mvpHeader: string;
  mvpType: TowerId | null;
  mvpName: string;
  mvpStats: string;
  mvpAccent: string;
  footerLeft: string;
  footerMid: string;
  footerRight: string;
}

export function formatCompactNumber(val: number): string {
  const n = Number.isFinite(val) ? Math.max(0, Math.round(val)) : 0;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  if (n >= 1_000) return n.toLocaleString('en-US');
  return String(n);
}

export function buildShareCardModel(input: ShareCardInput): ShareCardModel {
  const isEndless = Boolean(input.isEndless || (input.mode === 'maze' && input.sectorId === 0));
  const isWeekly = Boolean(input.weeklyWeek);
  const isDaily = !isWeekly && Boolean(input.dailyDate);
  const diffUpper = input.labels.difficulty.toUpperCase();
  const safeStars = input.victory ? Math.max(0, Math.min(3, Math.floor(input.stars))) : 0;

  let modeBadge: string;
  if (isWeekly) {
    const stageNum = Math.max(1, Math.min(3, Math.floor(input.weeklyStage ?? 0) + 1));
    modeBadge = `${input.labels.weekly.toUpperCase()} ${input.weeklyWeek} · ${stageNum}/3 · ${input.mapCode}`;
  } else if (isDaily) {
    modeBadge = `${input.labels.daily.toUpperCase()} ${input.dailyDate} · ${input.mapCode}`;
  } else if (isEndless) {
    modeBadge = `${input.labels.endless.toUpperCase()} · ${input.labels.wave.toUpperCase()} ${input.wave}`;
  } else if (input.mode === 'classic') {
    modeBadge = `${input.labels.classic.toUpperCase()} ${input.mapCode} · ${diffUpper}`;
  } else {
    modeBadge = `${input.labels.maze.toUpperCase()} ${input.mapCode} · ${diffUpper}`;
  }

  const outcome: ShareCardModel['outcome'] = input.victory
    ? 'victory'
    : isEndless
      ? 'endless'
      : 'defeat';

  const title = input.victory
    ? input.labels.victory.toUpperCase()
    : isEndless
      ? input.labels.endlessEnd.toUpperCase()
      : input.labels.defeat.toUpperCase();

  const subtitle = isWeekly
    ? `${input.mapCode} · ${input.mapName}`
    : isEndless
      ? `${input.mapName}`
      : `${input.mapCode} · ${input.mapName}`;

  const waveValue = isEndless
    ? String(Math.max(1, Math.floor(input.wave)))
    : `${Math.max(1, Math.floor(input.wave))}/${Math.max(1, Math.floor(input.totalWaves))}`;

  const mvpDef = input.mvpType ? TOWER_DEFS[input.mvpType] : null;
  const mvpName = input.mvpName ?? mvpDef?.name ?? input.labels.noMvp;
  const mvpAccent = mvpDef?.color ?? '#38bdf8';
  const mvpStats = input.mvpType
    ? `${formatCompactNumber(input.mvpDamage ?? 0)} ${input.labels.dmgShort} · ${Math.max(0, Math.round(input.mvpKills ?? 0))} ${input.labels.killsShort}`
    : '—';

  const dateUtc = input.dateUtc ?? new Date().toISOString().slice(0, 10);
  const version = input.version ?? SHARE_CARD_VERSION;

  return {
    title,
    subtitle,
    modeBadge,
    outcome,
    stars: safeStars,
    heroMetric: input.victory ? null : isEndless ? `${input.labels.wave.toUpperCase()} ${input.wave}` : null,
    waveLabel: input.labels.wave.toUpperCase(),
    waveValue,
    killsLabel: input.labels.kills.toUpperCase(),
    killsValue: formatCompactNumber(input.kills),
    synergiesLabel: input.labels.synergies.toUpperCase(),
    synergiesValue: formatCompactNumber(input.synergies),
    damageLabel: input.labels.damage.toUpperCase(),
    damageValue: formatCompactNumber(input.totalDamage),
    mvpHeader: input.labels.mvp.toUpperCase(),
    mvpType: input.mvpType,
    mvpName,
    mvpStats,
    mvpAccent,
    footerLeft: `SECTOR ZERO · ${version}`,
    footerMid: input.weeklyMutatorLabel ? input.weeklyMutatorLabel.toUpperCase() : '',
    footerRight: dateUtc,
  };
}

export async function loadTowerSpriteForCard(
  mvpType: TowerId | null,
  timeoutMs = 800
): Promise<SpriteAsset | null> {
  if (!mvpType || typeof Image === 'undefined') return null;
  const cached = getSprites()?.towers[mvpType];
  if (cached && cached.loaded && cached.img.naturalWidth > 0) {
    return cached;
  }
  return new Promise<SpriteAsset | null>((resolve) => {
    let settled = false;
    const finish = (val: SpriteAsset | null): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const frames = img.naturalWidth > img.naturalHeight * 2 ? 16 : 1;
          finish({
            img,
            loaded: true,
            frames,
            frameSize: frames > 1 ? img.naturalWidth / frames : img.naturalWidth,
          });
        } else {
          finish(null);
        }
      };
      img.onerror = () => finish(null);
      img.src = getTowerSpriteUrl(mvpType);
    } catch {
      finish(null);
    }
  });
}

function traceChamferRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function drawVectorTurretFallback(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  accent: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  // Hex armored base
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#172334';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Inner core ring
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
  ctx.fillStyle = '#0e1726';
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Twin barrel silhouette
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-radius * 0.22, -radius * 0.92, radius * 0.16, radius * 0.72);
  ctx.fillRect(radius * 0.06, -radius * 0.92, radius * 0.16, radius * 0.72);

  // Glowing reactor dot
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.restore();
}

function drawStarGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  filled: boolean
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (filled) {
    const g = ctx.createLinearGradient(cx, cy - outerR, cx, cy + outerR);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.55, '#fbbf24');
    g.addColorStop(1, '#d97706');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 2 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export function renderShareCardToCanvas(
  model: ShareCardModel,
  sprite?: SpriteAsset | null
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_CARD_WIDTH;
  canvas.height = SHARE_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const W = SHARE_CARD_WIDTH;
  const H = SHARE_CARD_HEIGHT;
  const mono = '"JetBrains Mono", "SFMono-Regular", ui-monospace, monospace';
  const sans = '"Inter", system-ui, -apple-system, sans-serif';

  // 1. Dark steel backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#070b12');
  bgGrad.addColorStop(0.5, '#0f1724');
  bgGrad.addColorStop(1, '#08101a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle tactical grid
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();

  // Radial glow corners (amber top-left, cyan bottom-right)
  const glowA = ctx.createRadialGradient(140, 80, 10, 140, 80, 360);
  glowA.addColorStop(
    0,
    model.outcome === 'victory'
      ? 'rgba(245, 158, 11, 0.22)'
      : model.outcome === 'endless'
        ? 'rgba(239, 68, 68, 0.2)'
        : 'rgba(249, 115, 22, 0.16)'
  );
  glowA.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, W, H);

  const glowB = ctx.createRadialGradient(W - 140, H - 80, 10, W - 140, H - 80, 360);
  glowB.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
  glowB.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, W, H);

  // 2. Beveled outer amber-cyan armored frame
  const pad = 26;
  const frameGrad = ctx.createLinearGradient(pad, pad, W - pad, H - pad);
  frameGrad.addColorStop(0, model.outcome === 'endless' ? '#f87171' : '#fbbf24');
  frameGrad.addColorStop(0.5, '#64748b');
  frameGrad.addColorStop(1, '#38bdf8');

  ctx.save();
  traceChamferRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 22);
  ctx.fillStyle = 'rgba(11, 18, 30, 0.86)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = frameGrad;
  ctx.stroke();

  traceChamferRect(ctx, pad + 8, pad + 8, W - (pad + 8) * 2, H - (pad + 8) * 2, 16);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.stroke();
  ctx.restore();

  // Corner hazard ticks
  ctx.fillStyle = model.outcome === 'endless' ? '#ef4444' : '#f59e0b';
  ctx.fillRect(pad + 24, pad - 1, 76, 4);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(W - pad - 100, H - pad - 3, 76, 4);

  // 3. Header row: Brand logo + Mode Badge
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = `900 28px ${mono}`;
  ctx.fillText('SECTOR', 62, 78);
  const sectorW = ctx.measureText('SECTOR ').width;
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('ZERO', 62 + sectorW, 78);

  ctx.font = `800 15px ${mono}`;
  const badgeText = fitText(ctx, model.modeBadge, 440);
  const badgeW = Math.max(180, ctx.measureText(badgeText).width + 32);
  const badgeX = W - 62 - badgeW;
  const badgeY = 59;
  traceChamferRect(ctx, badgeX, badgeY, badgeW, 38, 8);
  ctx.fillStyle = 'rgba(14, 165, 233, 0.14)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.stroke();
  ctx.fillStyle = '#bae6fd';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + 20);
  ctx.textAlign = 'left';

  // Divider line
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.fillRect(62, 112, W - 124, 1.5);

  // 4. Hero row: Outcome title + Stars (or Endless wave badge)
  ctx.fillStyle =
    model.outcome === 'victory'
      ? '#fde68a'
      : model.outcome === 'endless'
        ? '#fca5a5'
        : '#fdba74';
  ctx.font = `900 42px ${mono}`;
  ctx.fillText(fitText(ctx, model.title, 560), 62, 158);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = `700 20px ${sans}`;
  ctx.fillText(fitText(ctx, model.subtitle, 560), 62, 196);

  if (model.outcome === 'victory') {
    const startX = W - 196;
    const starY = 166;
    for (let i = 0; i < 3; i++) {
      drawStarGlyph(ctx, startX + i * 58, starY, 24, 10, i < model.stars);
    }
  } else if (model.heroMetric) {
    const pillW = 210;
    const pillX = W - 62 - pillW;
    traceChamferRect(ctx, pillX, 138, pillW, 56, 10);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fecaca';
    ctx.font = `900 26px ${mono}`;
    ctx.fillText(fitText(ctx, model.heroMetric, pillW - 18), pillX + pillW / 2, 167);
    ctx.textAlign = 'left';
  }

  // 5. Main content panels
  const panelY = 232;
  const panelH = 224;

  // Left: MVP Turret panel
  const mvpX = 62;
  const mvpW = 350;
  traceChamferRect(ctx, mvpX, panelY, mvpW, panelH, 14);
  ctx.fillStyle = 'rgba(15, 25, 39, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#f59e0b';
  ctx.font = `800 13px ${mono}`;
  ctx.fillText(model.mvpHeader, mvpX + 20, panelY + 26);

  // Turret pedestal + real .webp sprite (with vector fallback)
  const iconCx = mvpX + mvpW / 2;
  const iconCy = panelY + 100;
  ctx.beginPath();
  ctx.arc(iconCx, iconCy, 50, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(7, 13, 22, 0.88)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `${model.mvpAccent}99`;
  ctx.stroke();

  let drewSprite = false;
  if (sprite && sprite.loaded && sprite.img.naturalWidth > 0 && sprite.img.naturalHeight > 0) {
    try {
      const fw = sprite.frameSize > 0 ? sprite.frameSize : sprite.img.naturalHeight;
      ctx.drawImage(sprite.img, 0, 0, fw, sprite.img.naturalHeight, iconCx - 42, iconCy - 42, 84, 84);
      drewSprite = true;
    } catch {
      drewSprite = false;
    }
  }
  if (!drewSprite) {
    drawVectorTurretFallback(ctx, iconCx, iconCy, 34, model.mvpAccent);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 22px ${sans}`;
  ctx.fillText(fitText(ctx, model.mvpName, mvpW - 32), iconCx, panelY + 174);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `700 15px ${mono}`;
  ctx.fillText(fitText(ctx, model.mvpStats, mvpW - 32), iconCx, panelY + 200);
  ctx.textAlign = 'left';

  // Right: 2x2 Metric Grid
  const gridX = 434;
  const gap = 16;
  const cardW = (W - 62 - gridX - gap) / 2;
  const cardH = (panelH - gap) / 2;
  const metrics = [
    { label: model.waveLabel, value: model.waveValue, accent: '#38bdf8' },
    { label: model.killsLabel, value: model.killsValue, accent: '#fb923c' },
    { label: model.synergiesLabel, value: model.synergiesValue, accent: '#a855f7' },
    { label: model.damageLabel, value: model.damageValue, accent: '#22c55e' },
  ];

  metrics.forEach((m, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = gridX + col * (cardW + gap);
    const cy = panelY + row * (cardH + gap);

    traceChamferRect(ctx, cx, cy, cardW, cardH, 12);
    ctx.fillStyle = 'rgba(15, 25, 39, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Accent strip
    ctx.fillStyle = m.accent;
    ctx.fillRect(cx + 16, cy + 16, 4, cardH - 32);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `800 12px ${mono}`;
    ctx.fillText(fitText(ctx, m.label, cardW - 44), cx + 32, cy + 32);

    ctx.fillStyle = '#f8fafc';
    ctx.font = `900 34px ${mono}`;
    ctx.fillText(fitText(ctx, m.value, cardW - 44), cx + 32, cy + 72);
  });

  // 6. Footer bar
  ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.fillRect(62, 474, W - 124, 1);

  ctx.font = `700 13px ${mono}`;
  ctx.fillStyle = '#64748b';
  ctx.fillText(model.footerLeft, 62, 496);

  if (model.footerMid) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(fitText(ctx, model.footerMid, 360), W / 2, 496);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(model.footerRight, W - 62, 496);
  ctx.textAlign = 'left';

  return canvas;
}

export async function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  try {
    if (typeof canvas.toBlob === 'function') {
      return await new Promise<Blob | null>((resolve) => {
        try {
          canvas.toBlob((blob) => resolve(blob), 'image/png');
        } catch {
          resolve(null);
        }
      });
    }
  } catch {
    return null;
  }
  return null;
}

export interface ShareCardEnv {
  navigatorLike?: {
    share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
    canShare?: (data: { files?: File[] }) => boolean;
  };
  documentLike?: {
    createElement: (tag: string) => {
      href: string;
      download: string;
      rel?: string;
      style?: { display: string };
      click: () => void;
      remove?: () => void;
    };
    body?: { appendChild: (node: unknown) => void };
  };
  urlLike?: {
    createObjectURL?: (blob: Blob) => string;
    revokeObjectURL?: (url: string) => void;
  };
}

export async function shareOrDownloadResultCard(
  opts: {
    blob: Blob;
    filename?: string;
    title: string;
    text: string;
  } & ShareCardEnv
): Promise<'shared' | 'downloaded' | 'cancelled' | 'failed'> {
  const filename = opts.filename ?? SHARE_CARD_FILENAME;
  const nav =
    opts.navigatorLike ?? (typeof navigator !== 'undefined' ? (navigator as ShareCardEnv['navigatorLike']) : undefined);
  const doc =
    opts.documentLike ?? (typeof document !== 'undefined' ? (document as unknown as ShareCardEnv['documentLike']) : undefined);
  const urlApi = opts.urlLike ?? (typeof URL !== 'undefined' ? URL : undefined);

  // 1. Try Web Share API with PNG File when supported
  if (nav && typeof nav.share === 'function' && typeof File !== 'undefined') {
    try {
      const file = new File([opts.blob], filename, { type: 'image/png' });
      const canShareFiles =
        typeof nav.canShare === 'function' ? nav.canShare({ files: [file] }) : false;
      if (canShareFiles) {
        await nav.share({
          files: [file],
          title: opts.title,
          text: opts.text,
        });
        return 'shared';
      }
    } catch (err) {
      const errName = err instanceof Error ? err.name : (err as { name?: string })?.name;
      if (errName === 'AbortError') {
        return 'cancelled';
      }
      // Fall through silently to PNG download fallback
    }
  }

  // 2. Fallback: download PNG file cleanly without throwing in restricted iframes
  if (doc && urlApi && typeof urlApi.createObjectURL === 'function') {
    let objectUrl = '';
    try {
      objectUrl = urlApi.createObjectURL(opts.blob);
      const a = doc.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      if ('rel' in a) a.rel = 'noopener';
      if (a.style) a.style.display = 'none';
      doc.body?.appendChild(a);
      a.click();
      a.remove?.();
      setTimeout(() => {
        try {
          urlApi.revokeObjectURL?.(objectUrl);
        } catch {
          // Ignore
        }
      }, 1500);
      return 'downloaded';
    } catch {
      if (objectUrl) {
        try {
          urlApi.revokeObjectURL?.(objectUrl);
        } catch {
          // Ignore
        }
      }
    }
  }

  return 'failed';
}
