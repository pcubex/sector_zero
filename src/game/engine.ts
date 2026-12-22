import {
  TOWER_DEFS,
  applyFusion,
  ENEMY_BASE_STATS,
  buildWaveQueue,
  calculateStars,
  canTargetEnemy,
  EMP_BASE_DMG,
  EMP_COOLDOWN_SEC,
  EMP_FREEZE_SEC,
  POWER_NODE_RATE_MUL,
  TARGET_PRIORITIES,
  getAdjacencyBuffs,
  getTowerSellValue,
  getTowerStats,
  getWaveMutator,
  isPowerNode,
  nextTargetPriority,
  isAirWave,
} from './config.ts';
import { SECTORS, createGridForSector, getSectorConfig } from './levels.ts';
import { initLang, onLangChange, t as tr, toggleLang, towerShort } from './i18n.ts';
import { checkPlacement, computeDistanceField, getEnemyExitDistance, reconstructPath } from './pathfinding.ts';
import { createCanvasLayout, renderCanvas, resizeCanvas, screenToGrid } from './renderer.ts';
import {
  BASE_ELEMENTS,
  CAMPAIGN_KEY,
  CELL_EMPTY,
  CELL_OBSTACLE,
  CELL_TEMP,
  CELL_TOWER,
  CELL_WALL,
  COLS,
  EXIT,
  MAX_FLOATING_TEXT,
  MAX_LIVES,
  LEGACY_CAMPAIGN_KEY,
  LEGACY_MISSION_SAVE_KEY,
  MAX_PARTICLES,
  BGM_MUTE_KEY,
  MISSION_SAVE_KEY,
  MUTE_KEY,
  SFX_MUTE_KEY,
  PODS_PER_DRAFT,
  ROWS,
  SPAWN,
  WALL_REMOVE_COST,
  type BaseElement,
  type CampaignData,
  type Enemy,
  type EnemySpec,
  type FloatingText,
  type FusionId,
  type GameScreen,
  type GameState,
  type GridPoint,
  type Particle,
  type SavedMission,
  type Tower,
  type TowerId,
  type TowerStats,
} from './types.ts';
import {
  applyScreenVisibility,
  closeDrawerUI,
  getSelectedHostKey,
  openDrawerUI,
  queryGameDOM,
  renderCodexModal,
  renderMenuScreen,
  renderRecipesDrawer,
  renderSectorScreen,
  updateGameOverModalUI,
  updateHUD,
  updateSettingsUI,
  updateSoundToggleUI,
  updateVictoryModalUI,
  type CodexTab,
  type GameDOM,
} from './ui.ts';

interface TelegramHapticFeedback {
  notificationOccurred(kind: 'error' | 'success' | 'warning'): void;
  impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void;
}

interface TelegramWebApp {
  ready(): void;
  expand(): void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  HapticFeedback?: TelegramHapticFeedback;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
    webkitAudioContext?: typeof AudioContext;
    __SECTOR_ZERO__?: {
      getState: () => {
        screen: GameScreen;
        sectorId: number;
        phase: GameState['phase'];
        wave: number;
        lives: number;
        gold: number;
        draftIndex: number;
        pathLength: number;
        towerCount: number;
        enemyCount: number;
      };
    };
  }
}

type HapticKind = 'error' | 'success' | 'warning' | 'light' | 'medium' | 'heavy';

// ------------------------------------------------------------------
// Telegram Mini App Integration & Procedural Web Audio
// ------------------------------------------------------------------
function initTelegram(): TelegramWebApp | null {
  const tg = window.Telegram?.WebApp ?? null;
  try {
    if (tg) {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
      if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor('#0d1116');
      if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor('#0d1116');
    }
  } catch (_err) {
    // Safe fallback outside Telegram
  }
  return tg;
}

function createAudioController() {
  let bgmMuted = false;
  let sfxMuted = false;
  try {
    const legacy = localStorage.getItem(MUTE_KEY);
    const savedBgm = localStorage.getItem(BGM_MUTE_KEY);
    const savedSfx = localStorage.getItem(SFX_MUTE_KEY);
    bgmMuted = savedBgm !== null ? savedBgm === '1' : legacy === '1';
    sfxMuted = savedSfx !== null ? savedSfx === '1' : legacy === '1';
  } catch (_err) {
    bgmMuted = false;
    sfxMuted = false;
  }

  const bgm = new Audio('./assets/audio/sector_bgm.mp3');
  bgm.loop = true;
  bgm.volume = 0.22;

  const audioState: { ctx: AudioContext | null; bgmMuted: boolean; sfxMuted: boolean } = {
    ctx: null,
    bgmMuted,
    sfxMuted,
  };

  const syncBgm = (): void => {
    if (audioState.bgmMuted) {
      bgm.pause();
    } else if (bgm.paused) {
      bgm.play().catch(() => {});
    }
  };

  function ensureCtx(): AudioContext | null {
    try {
      if (!audioState.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioState.ctx = new Ctx();
      }
      if (audioState.ctx.state === 'suspended') {
        audioState.ctx.resume().catch(() => {});
      }
      syncBgm();
      return audioState.ctx;
    } catch (_err) {
      return null;
    }
  }

  function playTone(
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.05,
    slideFreq?: number
  ): void {
    if (audioState.sfxMuted) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideFreq), now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch (_err) {
      // Ignore
    }
  }

  function persistAudio(): void {
    try {
      localStorage.setItem(BGM_MUTE_KEY, audioState.bgmMuted ? '1' : '0');
      localStorage.setItem(SFX_MUTE_KEY, audioState.sfxMuted ? '1' : '0');
      localStorage.setItem(MUTE_KEY, audioState.bgmMuted && audioState.sfxMuted ? '1' : '0');
    } catch (_err) {
      // Ignore
    }
  }

  return {
    get bgmMuted(): boolean {
      return audioState.bgmMuted;
    },
    get sfxMuted(): boolean {
      return audioState.sfxMuted;
    },
    get muted(): boolean {
      return audioState.bgmMuted && audioState.sfxMuted;
    },
    unlock(): void {
      ensureCtx();
    },
    toggleBgm(): boolean {
      audioState.bgmMuted = !audioState.bgmMuted;
      persistAudio();
      syncBgm();
      return audioState.bgmMuted;
    },
    toggleSfx(): boolean {
      audioState.sfxMuted = !audioState.sfxMuted;
      persistAudio();
      return audioState.sfxMuted;
    },
    toggleMute(): boolean {
      const next = !(audioState.bgmMuted && audioState.sfxMuted);
      audioState.bgmMuted = next;
      audioState.sfxMuted = next;
      persistAudio();
      syncBgm();
      return next;
    },
    sfxPlace(): void {
      playTone(250, 0.08, 'square', 0.04, 165);
    },
    sfxSalvage(): void {
      playTone(190, 0.09, 'sawtooth', 0.04, 110);
      setTimeout(() => playTone(320, 0.06, 'triangle', 0.025, 220), 40);
    },
    sfxSell(): void {
      playTone(587, 0.07, 'triangle', 0.05, 784);
      setTimeout(() => playTone(880, 0.11, 'sine', 0.055, 1175), 55);
    },
    sfxEmp(): void {
      playTone(680, 0.24, 'sawtooth', 0.07, 90);
      setTimeout(() => playTone(240, 0.28, 'sine', 0.06, 55), 80);
    },
    sfxClick(): void {
      playTone(520, 0.04, 'triangle', 0.035, 620);
    },
    sfxError(): void {
      playTone(150, 0.14, 'sawtooth', 0.05, 95);
    },
    sfxKeep(): void {
      playTone(420, 0.11, 'triangle', 0.06, 660);
    },
    sfxUpgrade(): void {
      playTone(392, 0.08, 'triangle', 0.05, 523);
      setTimeout(() => playTone(587, 0.12, 'triangle', 0.055, 784), 60);
    },
    sfxFuse(): void {
      playTone(340, 0.12, 'sawtooth', 0.05, 560);
      setTimeout(() => playTone(560, 0.16, 'triangle', 0.06, 840), 75);
      setTimeout(() => playTone(880, 0.14, 'sine', 0.04, 1175), 145);
    },
    sfxWaveStart(air: boolean, boss: boolean): void {
      if (boss) {
        playTone(110, 0.42, 'sawtooth', 0.065, 82);
        setTimeout(() => playTone(138, 0.36, 'sawtooth', 0.05, 98), 180);
      } else if (air) {
        playTone(540, 0.14, 'sawtooth', 0.045, 760);
        setTimeout(() => playTone(760, 0.14, 'sawtooth', 0.045, 540), 150);
        setTimeout(() => playTone(540, 0.16, 'sawtooth', 0.045, 780), 310);
      } else {
        playTone(220, 0.14, 'triangle', 0.05, 330);
        setTimeout(() => playTone(330, 0.16, 'triangle', 0.05, 440), 90);
      }
    },
    sfxEnemyDie(heavy: boolean): void {
      const base = heavy ? 140 : 280;
      playTone(base * (0.9 + Math.random() * 0.2), heavy ? 0.12 : 0.06, 'sawtooth', 0.022, 65);
    },
    sfxLifeLost(): void {
      playTone(165, 0.18, 'sawtooth', 0.06, 82);
    },
    sfxWaveClear(): void {
      playTone(440, 0.12, 'triangle', 0.06, 587);
      setTimeout(() => playTone(587, 0.18, 'triangle', 0.06, 880), 90);
    },
    sfxVictory(): void {
      playTone(392, 0.14, 'triangle', 0.06, 440);
      setTimeout(() => playTone(523, 0.16, 'triangle', 0.065, 587), 120);
      setTimeout(() => playTone(659, 0.28, 'triangle', 0.07, 784), 250);
    },
    sfxDefeat(): void {
      playTone(260, 0.22, 'sawtooth', 0.055, 196);
      setTimeout(() => playTone(196, 0.26, 'sawtooth', 0.055, 130), 190);
      setTimeout(() => playTone(130, 0.36, 'sawtooth', 0.05, 75), 390);
    },
    sfxShot(element: TowerId): void {
      const base =
        element === 'laser' || element === 'ion_beam'
          ? 780
          : element === 'frost_shard'
          ? 920
          : element === 'sam' || element === 'sky_shield'
          ? 520
          : element === 'orbital_strike'
          ? 160
          : element === 'plasma' || element === 'napalm_siege'
          ? 280
          : element === 'gatling' || element === 'tesla_coil' || element === 'railgun'
          ? 640
          : element === 'cryo' || element === 'acid_mist'
          ? 480
          : 190;
      const jitter = 0.92 + Math.random() * 0.16;
      const waveType: OscillatorType =
        element === 'laser' || element === 'ion_beam' || element === 'frost_shard'
          ? 'sine'
          : 'sawtooth';
      playTone(base * jitter, 0.055, waveType, 0.019, base * 0.52);
    },
  };
}

// ------------------------------------------------------------------
// Persistence (Campaign Progress + Active Mission Auto-Save)
// ------------------------------------------------------------------
function loadCampaignData(): CampaignData {
  try {
    let raw = localStorage.getItem(CAMPAIGN_KEY);
    if (!raw) {
      raw = localStorage.getItem(LEGACY_CAMPAIGN_KEY);
      if (raw) {
        localStorage.setItem(CAMPAIGN_KEY, raw);
        localStorage.removeItem(LEGACY_CAMPAIGN_KEY);
      }
    }
    if (!raw) return { stars: {}, endlessBest: 1 };
    const parsed = JSON.parse(raw) as Partial<CampaignData>;
    return {
      stars: parsed.stars || {},
      endlessBest: Number.isFinite(parsed.endlessBest) ? (parsed.endlessBest as number) : 1,
    };
  } catch (_err) {
    return { stars: {}, endlessBest: 1 };
  }
}

function saveCampaignStar(sectorId: number, starsEarned: number): void {
  if (!sectorId || sectorId <= 0) return;
  try {
    const data = loadCampaignData();
    const prev = data.stars[sectorId] || 0;
    if (starsEarned > prev) {
      data.stars[sectorId] = starsEarned;
      localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(data));
    }
  } catch (_err) {
    // Ignore
  }
}

function saveEndlessBest(wave: number): void {
  try {
    const data = loadCampaignData();
    if (wave > data.endlessBest) {
      data.endlessBest = wave;
      localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(data));
    }
  } catch (_err) {
    // Ignore
  }
}

function loadSavedMission(): SavedMission | null {
  try {
    let raw = localStorage.getItem(MISSION_SAVE_KEY);
    if (!raw) {
      raw = localStorage.getItem(LEGACY_MISSION_SAVE_KEY);
      if (raw) {
        localStorage.setItem(MISSION_SAVE_KEY, raw);
        localStorage.removeItem(LEGACY_MISSION_SAVE_KEY);
      }
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedMission;
    if (!parsed || !Array.isArray(parsed.grid) || parsed.grid.length !== ROWS) return null;
    if (parsed.lives <= 0) return null;
    return parsed;
  } catch (_err) {
    return null;
  }
}

function resetAllProgress(): void {
  try {
    localStorage.removeItem(CAMPAIGN_KEY);
    localStorage.removeItem(LEGACY_CAMPAIGN_KEY);
    localStorage.removeItem(MISSION_SAVE_KEY);
    localStorage.removeItem(LEGACY_MISSION_SAVE_KEY);
  } catch (_err) {
    // Ignore
  }
}

function clearSavedMission(): void {
  try {
    localStorage.removeItem(MISSION_SAVE_KEY);
    localStorage.removeItem(LEGACY_MISSION_SAVE_KEY);
  } catch (_err) {
    // Ignore
  }
}

function rollDraftQueue(): BaseElement[] {
  const q: BaseElement[] = [];
  for (let i = 0; i < PODS_PER_DRAFT; i++) {
    q.push(BASE_ELEMENTS[Math.floor(Math.random() * BASE_ELEMENTS.length)]);
  }
  return q;
}

// ------------------------------------------------------------------
// Game Boot & Engine Loop
// ------------------------------------------------------------------
export function bootGame(): void {
  const tg = initTelegram();
  initLang();
  const audio = createAudioController();
  const dom: GameDOM = queryGameDOM();
  const layout = createCanvasLayout();

  function haptic(kind: HapticKind): void {
    try {
      const hf = tg?.HapticFeedback;
      if (!hf) {
        // PWA / plain browser fallback (Android; iOS Safari ignores vibrate)
        if (typeof navigator.vibrate === 'function') {
          navigator.vibrate(kind === 'heavy' || kind === 'error' ? 30 : kind === 'medium' ? 18 : 8);
        }
        return;
      }
      if (kind === 'error' || kind === 'success' || kind === 'warning') {
        hf.notificationOccurred(kind);
      } else {
        hf.impactOccurred(kind || 'light');
      }
    } catch (_err) {
      // Ignore
    }
  }

  // Pooled particles & floating text
  const particlePool: Particle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particlePool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 2,
      color: '#fff',
    });
  }
  let particleCursor = 0;

  function spawnParticles(x: number, y: number, color: string, count: number, speed = 2.4): void {
    for (let i = 0; i < count; i++) {
      const p = particlePool[particleCursor];
      particleCursor = (particleCursor + 1) % MAX_PARTICLES;
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.9) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.life = 0.22 + Math.random() * 0.26;
      p.maxLife = p.life;
      p.size = 1.6 + Math.random() * 2.2;
      p.color = color;
    }
  }

  const floatPool: FloatingText[] = [];
  for (let i = 0; i < MAX_FLOATING_TEXT; i++) {
    floatPool.push({
      active: false,
      x: 0,
      y: 0,
      text: '',
      color: '#fff',
      life: 0,
      maxLife: 0.65,
    });
  }
  let floatCursor = 0;

  function spawnFloatingText(x: number, y: number, text: string, color = '#f8fafc'): void {
    const f = floatPool[floatCursor];
    floatCursor = (floatCursor + 1) % MAX_FLOATING_TEXT;
    f.active = true;
    f.x = x;
    f.y = y;
    f.text = text;
    f.color = color;
    f.life = 0.65;
    f.maxLife = 0.65;
  }

  const state: GameState = {
    screen: 'title',
    sectorId: 1,
    phase: 'BUILD_DRAFT',
    wave: 1,
    lives: MAX_LIVES,
    gold: 55,
    kills: 0,
    speed: 1,
    grid: createGridForSector(1),
    towers: [],
    distField: null,
    currentPath: [],
    draftQueue: [],
    draftIndex: 0,
    previewCell: null,
    selectedCell: null,
    flashInvalid: null,
    enemies: [],
    spawnQueue: [],
    spawnTimer: 0,
    projectiles: [],
    effects: [],
    drawerOpen: false,
    animTime: 0,
  };

  let nextEnemyId = 1;
  let pendingSpawns: Enemy[] | null = null;

  function getTowerAt(c: number, r: number): Tower | null {
    return state.towers.find((t) => t.c === c && t.r === r) || null;
  }

  function refreshPath(): void {
    state.distField = computeDistanceField(state.grid);
    state.currentPath = reconstructPath(state.distField, SPAWN.c, SPAWN.r) || [];
  }

  function updateUI(): void {
    updateHUD(dom, state);
  }

  function setScreen(nextScreen: GameScreen): void {
    state.screen = nextScreen;
    applyScreenVisibility(dom, nextScreen);
    if (nextScreen === 'title') {
      renderMenuScreen(dom, loadCampaignData(), loadSavedMission());
    } else if (nextScreen === 'sectors') {
      renderSectorScreen(dom, loadCampaignData(), loadSavedMission());
    }
  }

  function openDrawer(): void {
    state.drawerOpen = true;
    openDrawerUI(dom, state);
    haptic('light');
  }

  function closeDrawer(): void {
    state.drawerOpen = false;
    closeDrawerUI(dom);
  }

  function saveMissionState(): void {
    if (state.screen === 'gameover' || state.screen === 'victory' || state.lives <= 0) return;
    if (state.phase === 'WAVE_COMBAT') return;
    try {
      const payload: SavedMission = {
        sectorId: state.sectorId,
        phase: state.phase,
        wave: state.wave,
        lives: state.lives,
        gold: state.gold,
        kills: state.kills,
        speed: state.speed,
        grid: state.grid,
        towers: state.towers.map((t) => ({
          c: t.c,
          r: t.r,
          type: t.type,
          level: t.level,
          isTemp: !!t.isTemp,
          priority: t.priority ?? 'first',
        })),
        draftQueue: state.draftQueue,
        draftIndex: state.draftIndex,
      };
      localStorage.setItem(MISSION_SAVE_KEY, JSON.stringify(payload));
    } catch (_err) {
      // Ignore
    }
  }

  function startSector(sectorId: number): void {
    clearSavedMission();
    const sec = getSectorConfig(sectorId);
    state.sectorId = sec.id;
    state.phase = 'BUILD_DRAFT';
    state.wave = 1;
    state.lives = MAX_LIVES;
    state.gold = sec.startGold;
    state.kills = 0;
    state.grid = createGridForSector(sec.id);
    state.towers = [];
    state.draftQueue = rollDraftQueue();
    state.draftIndex = 0;
    state.previewCell = null;
    state.selectedCell = null;
    state.flashInvalid = null;
    state.enemies = [];
    pendingSpawns = null;
    state.spawnQueue = [];
    state.spawnTimer = 0;
    state.projectiles = [];
    state.effects = [];
    state.empCooldown = 0;
    closeDrawer();
    for (let i = 0; i < MAX_PARTICLES; i++) particlePool[i].active = false;
    for (let i = 0; i < MAX_FLOATING_TEXT; i++) floatPool[i].active = false;
    refreshPath();
    saveMissionState();
    setScreen('playing');
    updateUI();
  }

  function resumeSavedMission(saved: SavedMission): void {
    state.sectorId = typeof saved.sectorId === 'number' ? saved.sectorId : 1;
    state.phase = saved.phase || 'BUILD_DRAFT';
    state.wave = saved.wave || 1;
    state.lives = saved.lives || MAX_LIVES;
    state.gold = typeof saved.gold === 'number' ? saved.gold : 55;
    state.kills = saved.kills || 0;
    state.speed = saved.speed === 2 ? 2 : 1;
    state.grid = saved.grid.map((row) => row.slice());
    state.towers = (saved.towers || []).map((t) => ({
      c: t.c,
      r: t.r,
      type: t.type,
      level: t.level || 1,
      isTemp: !!t.isTemp,
      cooldown: 0,
      priority: t.priority && TARGET_PRIORITIES.includes(t.priority) ? t.priority : 'first',
      angle: -Math.PI / 2,
      targetAngle: -Math.PI / 2,
      recoil: 0,
      muzzleFlash: 0,
    }));
    state.draftQueue =
      Array.isArray(saved.draftQueue) && saved.draftQueue.length === PODS_PER_DRAFT
        ? saved.draftQueue.slice()
        : rollDraftQueue();
    state.draftIndex = typeof saved.draftIndex === 'number' ? saved.draftIndex : 0;
    state.previewCell = null;
    state.selectedCell = null;
    state.flashInvalid = null;
    state.enemies = [];
    pendingSpawns = null;
    state.spawnQueue = [];
    state.spawnTimer = 0;
    state.projectiles = [];
    state.effects = [];
    state.empCooldown = 0;
    closeDrawer();
    refreshPath();
    setScreen('playing');
    updateUI();
  }

  // ------------------------------------------------------------------
  // Gameplay Actions
  // ------------------------------------------------------------------
  function commitPreviewGem(): void {
    if (state.phase !== 'BUILD_DRAFT' || !state.previewCell || !state.previewCell.valid) return;
    const { c, r } = state.previewCell;
    const check = checkPlacement(state.grid, c, r, state.enemies);
    if (!check.valid) {
      state.flashInvalid = { c, r, timer: 0.45 };
      state.previewCell = null;
      haptic('error');
      audio.sfxError();
      updateUI();
      return;
    }

    const type: BaseElement = state.draftQueue[state.draftIndex] || 'plasma';
    state.grid[r][c] = CELL_TEMP;
    state.towers.push({
      c,
      r,
      type,
      level: 1,
      isTemp: true,
      cooldown: 0,
      angle: -Math.PI / 2,
      targetAngle: -Math.PI / 2,
      recoil: 0,
      muzzleFlash: 0,
    });
    state.previewCell = null;
    state.selectedCell = null;
    state.draftIndex++;
    refreshPath();
    spawnParticles(c + 0.5, r + 0.5, TOWER_DEFS[type].color, 12, 2.3);
    haptic('light');
    audio.sfxPlace();

    if (state.draftIndex >= PODS_PER_DRAFT) {
      state.phase = 'KEEP_SELECT';
    }
    saveMissionState();
    updateUI();
  }

  function commitKeepGem(c: number, r: number): void {
    if (state.phase !== 'KEEP_SELECT') return;
    const chosen = state.towers.find((t) => t.c === c && t.r === r && t.isTemp);
    if (!chosen) return;

    const keptList: Tower[] = [];
    for (let i = 0; i < state.towers.length; i++) {
      const t = state.towers[i];
      if (t.isTemp) {
        if (t === chosen) {
          t.isTemp = false;
          state.grid[t.r][t.c] = CELL_TOWER;
          keptList.push(t);
        } else {
          state.grid[t.r][t.c] = CELL_WALL;
        }
      } else {
        keptList.push(t);
      }
    }
    state.towers = keptList;
    state.phase = 'BUILD_READY';
    state.selectedCell = { c: chosen.c, r: chosen.r };
    refreshPath();
    spawnParticles(chosen.c + 0.5, chosen.r + 0.5, TOWER_DEFS[chosen.type].color, 16, 3.0);
    haptic('medium');
    audio.sfxKeep();
    saveMissionState();
    updateUI();
  }

  function handleUpgradeSelected(): void {
    if (!state.selectedCell) return;
    const t = getTowerAt(state.selectedCell.c, state.selectedCell.r);
    if (!t || t.isTemp) return;
    const stats = getTowerStats(t.type, t.level);
    if (stats.nextUpgradeCost === null || state.gold < stats.nextUpgradeCost) return;

    state.gold -= stats.nextUpgradeCost;
    t.level += 1;
    spawnParticles(t.c + 0.5, t.r + 0.5, '#22c55e', 14, 2.5);
    spawnFloatingText(t.c + 0.5, t.r + 0.2, tr('float.mk', { n: t.level }), '#86efac');
    haptic('medium');
    audio.sfxUpgrade();
    saveMissionState();
    updateUI();
  }

  function handleRemoveSelectedWall(): void {
    if (!state.selectedCell || state.phase === 'WAVE_COMBAT') return;
    const { c, r } = state.selectedCell;
    if (state.grid[r][c] !== CELL_WALL) return;
    if (state.gold < WALL_REMOVE_COST) return;

    state.gold -= WALL_REMOVE_COST;
    state.grid[r][c] = CELL_EMPTY;
    state.selectedCell = null;
    refreshPath();
    spawnParticles(c + 0.5, r + 0.5, '#94a3b8', 10, 2.1);
    haptic('light');
    audio.sfxSalvage();
    saveMissionState();
    updateUI();
  }

  function handleSellSelectedTower(): void {
    if (!state.selectedCell || state.phase === 'WAVE_COMBAT') return;
    const { c, r } = state.selectedCell;
    const idx = state.towers.findIndex((tw) => tw.c === c && tw.r === r);
    if (idx === -1) return;
    const tower = state.towers[idx];
    if (tower.isTemp) return;

    const refund = getTowerSellValue(tower);
    state.towers.splice(idx, 1);
    state.grid[r][c] = CELL_EMPTY;
    state.gold += refund;
    state.selectedCell = null;
    refreshPath();
    spawnParticles(c + 0.5, r + 0.5, '#fbbf24', 12, 2.2);
    spawnFloatingText(c + 0.5, r + 0.2, `+${refund}${tr('unit.gold')}`, '#fbbf24');
    haptic('light');
    audio.sfxSell();
    saveMissionState();
    updateUI();
  }

  function handleCycleTowerPriority(): void {
    if (!state.selectedCell) return;
    const t = getTowerAt(state.selectedCell.c, state.selectedCell.r);
    if (!t || t.isTemp) return;
    t.priority = nextTargetPriority(t.priority);
    haptic('light');
    audio.sfxClick();
    saveMissionState();
    updateUI();
  }

  function handleEmpPulse(): void {
    if (state.phase !== 'WAVE_COMBAT') return;
    if ((state.empCooldown ?? 0) > 0) return;
    if (!state.enemies.some((e) => !e.dead)) return;
    state.empCooldown = EMP_COOLDOWN_SEC;
    state.effects.push({
      type: 'ring',
      x: COLS / 2,
      y: ROWS / 2,
      maxRadius: Math.hypot(COLS / 2, ROWS / 2),
      color: '#38bdf8',
      life: 0.45,
      maxLife: 0.45,
    });
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead) continue;
      e.freezeTimer = Math.max(e.freezeTimer, EMP_FREEZE_SEC);
      damageEnemy(e, EMP_BASE_DMG + state.wave * 2, '#38bdf8');
      spawnParticles(e.x, e.y, '#38bdf8', 5, 2.2);
    }
    spawnFloatingText(COLS / 2, ROWS / 2, tr('emp.pulse'), '#38bdf8');
    haptic('medium');
    audio.sfxEmp();
    updateUI();
  }

  function handleFusion(recipeId: FusionId): void {
    if (state.phase === 'WAVE_COMBAT') return;
    const result = applyFusion(state.grid, state.towers, recipeId, getSelectedHostKey(state));
    if (!result) return;
    if (result.refundGold > 0) {
      state.gold += result.refundGold;
      spawnFloatingText(
        result.host.c + 0.5,
        result.host.r - 0.15,
        `+${result.refundGold}${tr('unit.gold')}`,
        '#fbbf24'
      );
    }
    state.selectedCell = { c: result.host.c, r: result.host.r };
    state.previewCell = null;
    refreshPath();
    spawnParticles(
      result.host.c + 0.5,
      result.host.r + 0.5,
      TOWER_DEFS[recipeId].color,
      24,
      3.5
    );
    spawnFloatingText(
      result.host.c + 0.5,
      result.host.r + 0.1,
      towerShort(recipeId).toUpperCase(),
      TOWER_DEFS[recipeId].color
    );
    haptic('success');
    audio.sfxFuse();
    closeDrawer();
    saveMissionState();
    updateUI();
  }

  function startWave(): void {
    if (state.phase !== 'BUILD_READY') return;
    state.phase = 'WAVE_COMBAT';
    state.previewCell = null;
    state.spawnQueue = buildWaveQueue(state.wave, state.sectorId);
    state.spawnTimer = 0.25;
    const sec = getSectorConfig(state.sectorId);
    const isBoss = sec.id > 0 ? state.wave === sec.totalWaves : state.wave % 5 === 0;
    const isAir = isAirWave(state.wave, state.sectorId);
    haptic('medium');
    audio.sfxWaveStart(isAir, isBoss);
    updateUI();
  }

  function handleGridTap(c: number, r: number): void {
    if (state.screen !== 'playing' || state.drawerOpen) return;

    const cellVal = state.grid[r][c];
    const tappedTower = getTowerAt(c, r);

    if (state.phase === 'KEEP_SELECT') {
      if (tappedTower && tappedTower.isTemp) {
        if (state.selectedCell && state.selectedCell.c === c && state.selectedCell.r === r) {
          commitKeepGem(c, r);
        } else {
          state.selectedCell = { c, r };
          haptic('light');
          updateUI();
        }
      } else if (tappedTower) {
        state.selectedCell = { c, r };
        haptic('light');
        updateUI();
      }
      return;
    }

    if (state.phase === 'BUILD_DRAFT') {
      if (cellVal !== CELL_EMPTY) {
        state.previewCell = null;
        if (tappedTower || cellVal === CELL_WALL || cellVal === CELL_OBSTACLE) {
          state.selectedCell = { c, r };
          haptic('light');
          updateUI();
        }
        return;
      }

      if (state.previewCell && state.previewCell.c === c && state.previewCell.r === r) {
        if (state.previewCell.valid) {
          commitPreviewGem();
        } else {
          state.flashInvalid = { c, r, timer: 0.45 };
          haptic('error');
          audio.sfxError();
        }
        return;
      }

      state.selectedCell = null;
      const check = checkPlacement(state.grid, c, r, state.enemies);
      state.previewCell = {
        c,
        r,
        valid: check.valid,
        reason: check.reason,
        path: check.path,
      };
      if (check.valid) {
        haptic('light');
      } else {
        state.flashInvalid = { c, r, timer: 0.45 };
        haptic('error');
        audio.sfxError();
      }
      updateUI();
      return;
    }

    if (tappedTower || cellVal === CELL_WALL || cellVal === CELL_OBSTACLE) {
      state.selectedCell = { c, r };
      haptic('light');
    } else {
      state.selectedCell = null;
    }
    updateUI();
  }

  // ------------------------------------------------------------------
  // Combat Simulation
  // ------------------------------------------------------------------
  function spawnEnemy(spec: EnemySpec, at?: { x: number; y: number; heading: number }): void {
    const enemy: Enemy = {
      id: nextEnemyId++,
      kind: spec.kind,
      x: at ? at.x : SPAWN.c + 0.5,
      y: at ? at.y : SPAWN.r + 0.5,
      heading: at ? at.heading : Math.PI / 2,
      hp: Math.round(spec.hp * getWaveMutator(state.wave).hpMul),
      maxHp: Math.round(spec.hp * getWaveMutator(state.wave).hpMul),
      speed: spec.speed * getWaveMutator(state.wave).speedMul,
      reward: Math.round(spec.reward * getWaveMutator(state.wave).rewardMul),
      lifeCost: spec.lifeCost,
      radius: spec.radius,
      flying: !!spec.flying,
      slowTimer: 0,
      slowFactor: 0,
      freezeTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      hitFlash: 0,
      dead: false,
      armor: spec.armor ?? 0,
      regen: spec.regen ?? 0,
      heal: spec.heal ?? 0,
      splits: spec.splits ?? 0,
      splitHp: spec.splitHp ?? 0,
    };
    if (pendingSpawns) pendingSpawns.push(enemy);
    else state.enemies.push(enemy);
  }

  /** Single place that handles every enemy death caused by damage (direct hit or burn). */
  function killEnemy(enemy: Enemy, particleColor: string, textYOffset: number): void {
    enemy.dead = true;
    state.gold += enemy.reward;
    state.kills += 1;
    spawnParticles(enemy.x, enemy.y, particleColor, enemy.kind === 'boss' ? 28 : 10, 2.8);
    audio.sfxEnemyDie(enemy.kind === 'boss' || enemy.kind === 'juggernaut' || enemy.kind === 'drake');
    spawnFloatingText(enemy.x, enemy.y - textYOffset, `+${enemy.reward}${tr('unit.gold')}`, '#fbbf24');
    if (enemy.splits > 0) {
      const base = ENEMY_BASE_STATS.swarm;
      for (let k = 0; k < enemy.splits; k++) {
        const jitter = (k - (enemy.splits - 1) / 2) * 0.18;
        spawnEnemy(
          {
            kind: 'swarm',
            hp: enemy.splitHp,
            speed: base.speed,
            reward: 1,
            lifeCost: base.lifeCost,
            radius: base.radius,
            interval: 0,
          },
          {
            x: enemy.x + Math.cos(enemy.heading + Math.PI / 2) * jitter,
            y: enemy.y + Math.sin(enemy.heading + Math.PI / 2) * jitter,
            heading: enemy.heading,
          }
        );
      }
      spawnFloatingText(enemy.x, enemy.y - 0.2, tr('float.split'), '#c084fc');
    }
    updateUI();
  }

  function damageEnemy(enemy: Enemy, dmg: number, color?: string): void {
    if (enemy.dead) return;
    const actual = Math.max(1, Math.round(dmg - enemy.armor));
    enemy.hp -= actual;
    enemy.hitFlash = 0.08;
    spawnFloatingText(enemy.x, enemy.y - 0.22, `-${actual}`, enemy.armor > 0 ? '#94a3b8' : color || '#f8fafc');
    if (enemy.hp <= 0) killEnemy(enemy, '#84cc16', 0.45);
  }

  function applyTowerEffects(towerStats: TowerStats, target: Enemy): void {
    if (towerStats.slow > 0) {
      if (towerStats.slow >= target.slowFactor || target.slowTimer <= 0) {
        target.slowFactor = towerStats.slow;
      }
      target.slowTimer = Math.max(target.slowTimer, towerStats.slowDur);
    }
    if (towerStats.freezeChance > 0 && Math.random() < towerStats.freezeChance) {
      target.freezeTimer = Math.max(target.freezeTimer, 0.85);
      spawnFloatingText(target.x, target.y - 0.35, tr('float.stun'), '#38bdf8');
    }
    if (towerStats.burn > 0) {
      target.burnDps = Math.max(target.burnDps, towerStats.burn);
      target.burnTimer = Math.max(target.burnTimer, 3.0);
    }
  }

  function enemyExitDist(enemy: Enemy): number {
    return getEnemyExitDistance(enemy, state.distField);
  }

  function fireTower(tower: Tower, targetsInRange: Enemy[], dmgMul = 1): void {
    const baseStats = getTowerStats(tower.type, tower.level);
    const stats: TowerStats =
      dmgMul > 1
        ? { ...baseStats, damage: Math.round(baseStats.damage * dmgMul) }
        : baseStats;
    const primary = targetsInRange[0];
    const tx = tower.c + 0.5;
    const ty = tower.r + 0.5;
    tower.targetAngle = Math.atan2(primary.y - ty, primary.x - tx);
    tower.angle = tower.targetAngle;
    tower.recoil = 1.0;
    tower.muzzleFlash = 0.09;
    tower.fireAnimDur = 0.36;
    tower.fireAnimTimer = 0.36;
    audio.sfxShot(tower.type);

    // Shell / smoke muzzle eject particles
    const muzzleX = tx + Math.cos(tower.angle) * 0.35;
    const muzzleY = ty + Math.sin(tower.angle) * 0.35;
    spawnParticles(muzzleX, muzzleY, '#94a3b8', 3, 1.4);

    if (stats.multiTarget > 1) {
      const count = Math.min(stats.multiTarget, targetsInRange.length);
      state.effects.push({
        type: 'vortex',
        x: tx,
        y: ty,
        radius: stats.range,
        color: stats.color,
        life: 0.24,
        maxLife: 0.24,
      });
      for (let i = 0; i < count; i++) {
        damageEnemy(targetsInRange[i], stats.damage, stats.color);
        applyTowerEffects(stats, targetsInRange[i]);
      }
      return;
    }

    if (stats.chains > 0) {
      const hitSet = new Set<Enemy>([primary]);
      const points = [
        { x: muzzleX, y: muzzleY },
        { x: primary.x, y: primary.y },
      ];
      damageEnemy(primary, stats.damage, stats.color);
      let cur = primary;
      let dmg = stats.damage * 0.75;

      for (let b = 1; b < stats.chains; b++) {
        let bestNext: Enemy | null = null;
        let bestDist = 2.6;
        for (let j = 0; j < state.enemies.length; j++) {
          const cand = state.enemies[j];
          if (cand.dead || hitSet.has(cand) || !canTargetEnemy(stats.targets, cand.flying)) continue;
          const d = Math.hypot(cand.x - cur.x, cand.y - cur.y);
          if (d <= bestDist) {
            bestDist = d;
            bestNext = cand;
          }
        }
        if (!bestNext) break;
        hitSet.add(bestNext);
        points.push({ x: bestNext.x, y: bestNext.y });
        damageEnemy(bestNext, dmg, stats.color);
        cur = bestNext;
        dmg *= 0.75;
      }
      state.effects.push({
        type: 'lightning',
        points,
        color: stats.color,
        life: 0.2,
        maxLife: 0.2,
      });
      return;
    }

    if (tower.type === 'gravity_well') {
      state.effects.push({
        type: 'ring',
        x: primary.x,
        y: primary.y,
        maxRadius: stats.splash,
        color: stats.color,
        life: 0.34,
        maxLife: 0.34,
      });
      for (let j = 0; j < state.enemies.length; j++) {
        const e = state.enemies[j];
        if (e.dead || !canTargetEnemy(stats.targets, e.flying)) continue;
        if (Math.hypot(e.x - primary.x, e.y - primary.y) <= stats.splash) {
          damageEnemy(e, stats.damage, stats.color);
          applyTowerEffects(stats, e);
        }
      }
      return;
    }

    if (tower.type === 'laser' || tower.type === 'ion_beam' || tower.type === 'frost_shard') {
      state.effects.push({
        type: 'beam',
        x1: muzzleX,
        y1: muzzleY,
        x2: primary.x,
        y2: primary.y,
        width: tower.type === 'ion_beam' ? 0.2 : 0.13,
        color: stats.color,
        life: tower.type === 'ion_beam' ? 0.22 : 0.16,
        maxLife: tower.type === 'ion_beam' ? 0.22 : 0.16,
      });
      damageEnemy(primary, stats.damage, stats.color);
      applyTowerEffects(stats, primary);
      spawnParticles(primary.x, primary.y, stats.color, tower.type === 'ion_beam' ? 10 : 6, 2.2);
      return;
    }

    if (tower.type === 'orbital_strike') {
      state.effects.push({
        type: 'ring',
        x: primary.x,
        y: primary.y,
        maxRadius: stats.splash,
        color: stats.color,
        life: 0.42,
        maxLife: 0.42,
      });
      state.effects.push({
        type: 'beam',
        x1: primary.x,
        y1: Math.max(0, primary.y - 6),
        x2: primary.x,
        y2: primary.y,
        width: 0.34,
        color: stats.color,
        life: 0.26,
        maxLife: 0.26,
      });
      for (let j = 0; j < state.enemies.length; j++) {
        const e = state.enemies[j];
        if (e.dead || !canTargetEnemy(stats.targets, e.flying)) continue;
        if (Math.hypot(e.x - primary.x, e.y - primary.y) <= stats.splash) {
          damageEnemy(e, stats.damage, stats.color);
          applyTowerEffects(stats, e);
        }
      }
      spawnParticles(primary.x, primary.y, '#facc15', 14, 3.0);
      return;
    }

    state.projectiles.push({
      x: muzzleX,
      y: muzzleY,
      target: primary,
      lastX: primary.x,
      lastY: primary.y,
      speed: stats.projSpeed,
      stats,
    });
  }

  function triggerVictory(): void {
    clearSavedMission();
    const sec = getSectorConfig(state.sectorId);
    const stars = calculateStars(state.lives, MAX_LIVES);
    saveCampaignStar(sec.id, stars);
    updateVictoryModalUI(dom, sec, stars, state.lives, state.kills);
    haptic('success');
    audio.sfxVictory();
    setScreen('victory');
  }

  function triggerGameOver(): void {
    clearSavedMission();
    const sec = getSectorConfig(state.sectorId);
    if (sec.id === 0) saveEndlessBest(state.wave);
    const campaign = loadCampaignData();
    audio.sfxDefeat();
    updateGameOverModalUI(dom, state.wave, state.kills, campaign.endlessBest);
    setScreen('gameover');
  }

  function stepSimulation(simDt: number): void {
    pendingSpawns = [];
    if (state.spawnQueue.length > 0) {
      state.spawnTimer -= simDt;
      if (state.spawnTimer <= 0) {
        const nextSpec = state.spawnQueue.shift()!;
        spawnEnemy(nextSpec);
        state.spawnTimer = state.spawnQueue.length > 0 ? nextSpec.interval : 0;
        updateUI();
      }
    }

    let lifeLost = false;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead) continue;

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt);

      if (e.burnTimer > 0) {
        e.burnTimer -= simDt;
        e.hp -= e.burnDps * simDt;
        if (e.hp <= 0) {
          killEnemy(e, '#f97316', 0.35);
          continue;
        }
      }

      if (e.regen > 0 && e.hp < e.maxHp) {
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * e.regen * simDt);
      }

      if (e.heal > 0) {
        for (let h = 0; h < state.enemies.length; h++) {
          const ally = state.enemies[h];
          if (ally === e || ally.dead || ally.hp >= ally.maxHp) continue;
          if (Math.hypot(ally.x - e.x, ally.y - e.y) <= 1.6) {
            ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * e.heal * simDt);
          }
        }
      }

      if (e.slowTimer > 0) {
        e.slowTimer -= simDt;
        if (e.slowTimer <= 0) e.slowFactor = 0;
      }

      if (e.freezeTimer > 0) {
        e.freezeTimer -= simDt;
        continue;
      }

      const effSpeed = e.speed * (1 - e.slowFactor);
      const curC = Math.max(0, Math.min(COLS - 1, Math.floor(e.x)));
      const curR = Math.max(0, Math.min(ROWS - 1, Math.floor(e.y)));
      const curD = state.distField ? state.distField[curR][curC] : Infinity;

      let targetX = EXIT.c + 0.5;
      let targetY = EXIT.r + 0.5;

      if (!e.flying && (curC !== EXIT.c || curR !== EXIT.r)) {
        const dirs: ReadonlyArray<[number, number]> = [
          [0, 1],
          [-1, 0],
          [1, 0],
          [0, -1],
        ];
        let nextC = curC;
        let nextR = curR;
        let bestD = curD;
        if (state.distField) {
          for (let d = 0; d < 4; d++) {
            const nc = curC + dirs[d][0];
            const nr = curR + dirs[d][1];
            if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
            if (state.distField[nr][nc] < bestD) {
              bestD = state.distField[nr][nc];
              nextC = nc;
              nextR = nr;
            }
          }
        }
        const cx = curC + 0.5;
        const cy = curR + 0.5;
        if (
          (nextC !== curC && Math.abs(cy - e.y) > 0.08) ||
          (nextR !== curR && Math.abs(cx - e.x) > 0.08)
        ) {
          targetX = cx;
          targetY = cy;
        } else {
          targetX = nextC + 0.5;
          targetY = nextR + 0.5;
        }
      }

      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.001) {
        e.heading = Math.atan2(dy, dx);
      }
      const step = effSpeed * simDt;
      if (dist <= step) {
        e.x = targetX;
        e.y = targetY;
      } else if (dist > 0) {
        e.x += (dx / dist) * step;
        e.y += (dy / dist) * step;
      }

      if (Math.hypot(e.x - (EXIT.c + 0.5), e.y - (EXIT.r + 0.5)) < 0.22) {
        e.dead = true;
        state.lives = Math.max(0, state.lives - e.lifeCost);
        lifeLost = true;
        spawnParticles(EXIT.c + 0.5, EXIT.r + 0.5, '#ef4444', 14, 3.0);
        spawnFloatingText(EXIT.c + 0.5, EXIT.r + 0.2, tr('float.life', { n: e.lifeCost }), '#f87171');
      }
    }

    if (lifeLost) {
      audio.sfxLifeLost();
      haptic('error');
      updateUI();
      if (state.lives <= 0) {
        pendingSpawns = null;
        triggerGameOver();
        return;
      }
    }

    if ((state.empCooldown ?? 0) > 0) {
      const prevEmpSec = Math.ceil(state.empCooldown ?? 0);
      state.empCooldown = Math.max(0, (state.empCooldown ?? 0) - simDt);
      if (Math.ceil(state.empCooldown) !== prevEmpSec) {
        updateUI();
      }
    }
    for (let i = 0; i < state.towers.length; i++) {
      const t = state.towers[i];
      if (t.isTemp) continue;
      if ((t.recoil ?? 0) > 0) t.recoil = Math.max(0, (t.recoil ?? 0) - simDt * 5.5);
      if ((t.muzzleFlash ?? 0) > 0) t.muzzleFlash = Math.max(0, (t.muzzleFlash ?? 0) - simDt);
      if ((t.fireAnimTimer ?? 0) > 0) t.fireAnimTimer = Math.max(0, (t.fireAnimTimer ?? 0) - simDt);
      if (t.cooldown > 0) t.cooldown -= simDt;

      const stats = getTowerStats(t.type, t.level);
      const tx = t.c + 0.5;
      const ty = t.r + 0.5;
      const inRange: Enemy[] = [];
      for (let j = 0; j < state.enemies.length; j++) {
        const e = state.enemies[j];
        if (e.dead) continue;
        if (!canTargetEnemy(stats.targets, e.flying)) continue;
        if (Math.hypot(e.x - tx, e.y - ty) <= stats.range) {
          inRange.push(e);
        }
      }

      if (inRange.length > 0) {
        const prio = t.priority ?? 'first';
        if (prio === 'strong') {
          inRange.sort((a, b) => b.hp - a.hp || enemyExitDist(a) - enemyExitDist(b));
        } else if (prio === 'close') {
          inRange.sort(
            (a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty)
          );
        } else if (prio === 'last') {
          inRange.sort((a, b) => enemyExitDist(b) - enemyExitDist(a));
        } else {
          inRange.sort((a, b) => enemyExitDist(a) - enemyExitDist(b));
        }
        const lead = inRange[0];
        t.targetAngle = Math.atan2(lead.y - ty, lead.x - tx);
        const curAngle = t.angle ?? -Math.PI / 2;
        // Smoothly rotate turret barrel toward target
        let diff = t.targetAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 14 * simDt;
        if (Math.abs(diff) <= maxTurn) t.angle = t.targetAngle;
        else t.angle = curAngle + Math.sign(diff) * maxTurn;

        if (t.cooldown <= 0) {
          const buffs = getAdjacencyBuffs(t, state.towers);
          const mut = getWaveMutator(state.wave);
          const nodeMul = isPowerNode(state.sectorId, t.c, t.r) ? POWER_NODE_RATE_MUL : 1;
          fireTower(t, inRange, buffs.dmgMul);
          t.cooldown = 1 / (stats.fireRate * buffs.rateMul * mut.towerRateMul * nodeMul);
        }
      }
    }

    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      if (p.target && !p.target.dead) {
        p.lastX = p.target.x;
        p.lastY = p.target.y;
      }
      const dx = p.lastX - p.x;
      const dy = p.lastY - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * simDt;
      if (dist <= step + 0.08) {
        if (p.stats.splash > 0) {
          state.effects.push({
            type: 'ring',
            x: p.lastX,
            y: p.lastY,
            maxRadius: p.stats.splash,
            color: p.stats.color,
            life: 0.28,
            maxLife: 0.28,
          });
          for (let j = 0; j < state.enemies.length; j++) {
            const e = state.enemies[j];
            if (e.dead || !canTargetEnemy(p.stats.targets, e.flying)) continue;
            if (Math.hypot(e.x - p.lastX, e.y - p.lastY) <= p.stats.splash) {
              damageEnemy(e, p.stats.damage, p.stats.color);
              applyTowerEffects(p.stats, e);
            }
          }
        } else if (p.target && !p.target.dead) {
          damageEnemy(p.target, p.stats.damage, p.stats.color);
          applyTowerEffects(p.stats, p.target);
        }
        spawnParticles(p.lastX, p.lastY, p.stats.color, 6, 2.0);
        state.projectiles.splice(i, 1);
      } else if (dist > 0) {
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
      }
    }

    state.enemies = state.enemies.filter((e) => !e.dead);
    if (pendingSpawns.length > 0) {
      state.enemies.push(...pendingSpawns);
    }
    pendingSpawns = null;

    if (state.spawnQueue.length === 0 && state.enemies.length === 0) {
      const sec = getSectorConfig(state.sectorId);
      if (sec.id > 0 && state.wave >= sec.totalWaves) {
        triggerVictory();
        return;
      }
      const bonus = 15 + state.wave * 3;
      state.gold += bonus;
      if (sec.id === 0) saveEndlessBest(state.wave);
      state.wave += 1;
      state.phase = 'BUILD_DRAFT';
      state.draftQueue = rollDraftQueue();
      state.draftIndex = 0;
      state.projectiles = [];
      for (let i = 0; i < state.towers.length; i++) {
        state.towers[i].fireAnimTimer = 0;
        state.towers[i].muzzleFlash = 0;
        state.towers[i].recoil = 0;
      }
      spawnFloatingText(EXIT.c + 0.5, 1.5, tr('float.clear', { n: bonus }), '#4ade80');
      haptic('success');
      audio.sfxWaveClear();
      saveMissionState();
      updateUI();
    }
  }

  // ------------------------------------------------------------------
  // Event Wiring
  // ------------------------------------------------------------------
  const handleResize = (): void => {
    resizeCanvas(dom.canvasWrap, dom.canvas, dom.ctx, layout);
    renderCanvas(dom.ctx, layout, state, particlePool, floatPool, dom.fontSans);
  };
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(handleResize);
    ro.observe(dom.canvasWrap);
  }
  window.addEventListener('resize', handleResize);

  let lastPointerDown: GridPoint | null = null;
  dom.canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    lastPointerDown = screenToGrid(dom.canvas, e.clientX, e.clientY);
  });

  dom.canvas.addEventListener('pointerup', (e) => {
    e.preventDefault();
    const cell = screenToGrid(dom.canvas, e.clientX, e.clientY);
    if (!cell) return;
    if (!lastPointerDown || (lastPointerDown.c === cell.c && lastPointerDown.r === cell.r)) {
      handleGridTap(cell.c, cell.r);
    }
    lastPointerDown = null;
  });

  dom.btnSpeed.addEventListener('click', () => {
    state.speed = state.speed === 1 ? 2 : 1;
    saveMissionState();
    haptic('light');
    updateUI();
  });

  dom.btnSound.addEventListener('click', () => {
    const muted = audio.toggleMute();
    updateSoundToggleUI(dom, muted);
    haptic('light');
  });

  dom.btnMenu.addEventListener('click', () => {
    if (state.screen === 'playing') {
      if (state.drawerOpen) closeDrawer();
      saveMissionState();
      setScreen('paused');
      haptic('light');
    }
  });

  dom.btnInspectorAction.addEventListener('click', () => {
    if (!state.selectedCell) return;
    const t = getTowerAt(state.selectedCell.c, state.selectedCell.r);
    if (t && !t.isTemp) {
      handleUpgradeSelected();
    } else if (state.grid[state.selectedCell.r][state.selectedCell.c] === CELL_WALL) {
      handleRemoveSelectedWall();
    }
  });

  dom.btnInspectorSell.addEventListener('click', handleSellSelectedTower);
  dom.btnInspectorPrio.addEventListener('click', handleCycleTowerPriority);

  dom.btnPrimaryCta.addEventListener('click', () => {
    if (state.phase === 'BUILD_DRAFT' && state.previewCell && state.previewCell.valid) {
      commitPreviewGem();
    } else if (state.phase === 'KEEP_SELECT' && state.selectedCell) {
      commitKeepGem(state.selectedCell.c, state.selectedCell.r);
    } else if (state.phase === 'BUILD_READY') {
      startWave();
    } else if (state.phase === 'WAVE_COMBAT') {
      handleEmpPulse();
    }
  });

  dom.btnRecipes.addEventListener('click', () => {
    if (state.drawerOpen) closeDrawer();
    else openDrawer();
  });

  dom.drawerBackdrop.addEventListener('click', closeDrawer);
  dom.btnCloseDrawer.addEventListener('click', closeDrawer);

  dom.recipesList.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-fuse]') : null;
    if (!btn || btn.hasAttribute('disabled')) return;
    const recipeId = btn.getAttribute('data-fuse') as FusionId | null;
    if (recipeId) handleFusion(recipeId);
  });

  // Main Menu, Codex & Settings Events
  let activeCodexTab: CodexTab = 'towers';
  let resetConfirmPending = false;

  const openCodex = (tab: CodexTab = activeCodexTab): void => {
    activeCodexTab = tab;
    dom.codexModal.querySelectorAll<HTMLElement>('[data-codex-tab]').forEach((el) => {
      el.classList.toggle('active', el.dataset.codexTab === tab);
    });
    renderCodexModal(dom, tab);
    dom.codexModal.classList.add('visible');
    haptic('light');
  };

  const closeCodex = (): void => {
    dom.codexModal.classList.remove('visible');
  };

  const openSettings = (): void => {
    resetConfirmPending = false;
    dom.btnResetProgress.textContent = tr('settings.reset');
    dom.btnResetProgress.classList.remove('confirm');
    dom.resetStatus.textContent = '';
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted);
    dom.settingsModal.classList.add('visible');
    haptic('light');
  };

  const closeSettings = (): void => {
    dom.settingsModal.classList.remove('visible');
  };

  dom.btnMenuContinue.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    const saved = loadSavedMission();
    if (saved) resumeSavedMission(saved);
    else startSector(1);
  });

  dom.btnMenuPlay.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    startSector(1);
  });

  dom.btnMenuSectors.addEventListener('click', () => {
    audio.unlock();
    haptic('light');
    setScreen('sectors');
  });

  dom.btnMenuCodex.addEventListener('click', () => {
    audio.unlock();
    openCodex(activeCodexTab);
  });

  dom.btnMenuSettings.addEventListener('click', () => {
    audio.unlock();
    openSettings();
  });

  dom.btnMenuEndless.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    startSector(0);
  });

  dom.btnMenuLang.addEventListener('click', () => {
    toggleLang();
    haptic('light');
  });

  dom.btnSectorsBack.addEventListener('click', () => {
    haptic('light');
    setScreen('title');
  });

  dom.btnCloseCodex.addEventListener('click', closeCodex);
  dom.codexModal.addEventListener('click', (e) => {
    if (e.target === dom.codexModal) closeCodex();
    const tabBtn = e.target instanceof Element ? e.target.closest('[data-codex-tab]') : null;
    if (tabBtn) {
      const tab = tabBtn.getAttribute('data-codex-tab') as CodexTab | null;
      if (tab) openCodex(tab);
    }
  });

  dom.btnCloseSettings.addEventListener('click', closeSettings);
  dom.settingsModal.addEventListener('click', (e) => {
    if (e.target === dom.settingsModal) closeSettings();
  });

  dom.btnToggleBgm.addEventListener('click', () => {
    audio.toggleBgm();
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted);
    updateSoundToggleUI(dom, audio.muted);
    haptic('light');
  });

  dom.btnToggleSfx.addEventListener('click', () => {
    audio.toggleSfx();
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted);
    updateSoundToggleUI(dom, audio.muted);
    haptic('light');
  });

  dom.btnSettingsLang.addEventListener('click', () => {
    toggleLang();
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted);
    haptic('light');
  });

  dom.btnResetProgress.addEventListener('click', () => {
    if (!resetConfirmPending) {
      resetConfirmPending = true;
      dom.btnResetProgress.textContent = tr('settings.resetConfirm');
      dom.btnResetProgress.classList.add('confirm');
      haptic('warning');
      return;
    }
    resetAllProgress();
    resetConfirmPending = false;
    dom.btnResetProgress.textContent = tr('settings.reset');
    dom.btnResetProgress.classList.remove('confirm');
    dom.resetStatus.textContent = tr('settings.resetDone');
    renderMenuScreen(dom, loadCampaignData(), loadSavedMission());
    renderSectorScreen(dom, loadCampaignData(), loadSavedMission());
    haptic('success');
  });

  dom.btnPauseMenu.addEventListener('click', () => {
    saveMissionState();
    setScreen('title');
    haptic('light');
  });

  // Sector Command Screen Events
  dom.sectorList.addEventListener('click', (e) => {
    const card = e.target instanceof Element ? e.target.closest('[data-sector]') : null;
    if (!card) return;
    const id = parseInt(card.getAttribute('data-sector') || '1', 10);
    audio.unlock();
    haptic('medium');
    startSector(id);
  });

  dom.btnResumeMission.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    const saved = loadSavedMission();
    if (saved) resumeSavedMission(saved);
    else startSector(1);
  });

  dom.btnEndlessMode.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    startSector(0);
  });

  // Pause / Victory / Defeat Events
  dom.btnPauseResume.addEventListener('click', () => {
    setScreen('playing');
    haptic('light');
  });

  dom.btnPauseRestart.addEventListener('click', () => {
    haptic('medium');
    startSector(state.sectorId);
  });

  dom.btnPauseSectors.addEventListener('click', () => {
    saveMissionState();
    setScreen('sectors');
    haptic('light');
  });

  dom.btnVictoryNext.addEventListener('click', () => {
    haptic('medium');
    if (state.sectorId > 0 && state.sectorId < SECTORS.length) {
      startSector(state.sectorId + 1);
    } else {
      startSector(0);
    }
  });

  dom.btnVictorySectors.addEventListener('click', () => {
    setScreen('sectors');
    haptic('light');
  });

  dom.btnGameOverRetry.addEventListener('click', () => {
    haptic('medium');
    startSector(state.sectorId);
  });

  dom.btnGameOverSectors.addEventListener('click', () => {
    setScreen('sectors');
    haptic('light');
  });

  window.addEventListener('keydown', (e) => {
    const codexOpen = dom.codexModal.classList.contains('visible');
    const settingsOpen = dom.settingsModal.classList.contains('visible');
    if (e.key === 'Escape') {
      if (codexOpen) {
        closeCodex();
        return;
      }
      if (settingsOpen) {
        closeSettings();
        return;
      }
      if (state.drawerOpen) {
        closeDrawer();
      } else if (state.screen === 'playing') {
        setScreen('paused');
      } else if (state.screen === 'paused') {
        setScreen('playing');
      }
      return;
    }
    if (codexOpen || settingsOpen) return;

    if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      if (document.activeElement instanceof HTMLButtonElement) return;
      e.preventDefault();
      audio.unlock();
      const saved = loadSavedMission();
      if (saved) resumeSavedMission(saved);
      else startSector(1);
      return;
    }
    if (e.key === 'p' || e.key === 'P') {
      if (state.drawerOpen) {
        closeDrawer();
      } else if (state.screen === 'playing') {
        setScreen('paused');
      } else if (state.screen === 'paused') {
        setScreen('playing');
      }
    }
  });

  // ------------------------------------------------------------------
  // Main Animation Loop
  // ------------------------------------------------------------------
  let lastTs = performance.now();

  function frame(now: number): void {
    const rawDt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;

    if (state.screen === 'playing') {
      state.animTime += rawDt;
      const simDt = rawDt * state.speed;

      if (state.flashInvalid && state.flashInvalid.timer > 0) {
        state.flashInvalid.timer = Math.max(0, state.flashInvalid.timer - rawDt);
        if (state.flashInvalid.timer <= 0) state.flashInvalid = null;
      }

      if (state.phase === 'WAVE_COMBAT') {
        stepSimulation(simDt);
      }

      for (let i = state.effects.length - 1; i >= 0; i--) {
        state.effects[i].life -= simDt;
        if (state.effects[i].life <= 0) state.effects.splice(i, 1);
      }
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particlePool[i];
        if (!p.active) continue;
        p.x += p.vx * rawDt;
        p.y += p.vy * rawDt;
        p.life -= rawDt;
        if (p.life <= 0) p.active = false;
      }
      for (let i = 0; i < MAX_FLOATING_TEXT; i++) {
        const f = floatPool[i];
        if (!f.active) continue;
        f.y -= 0.7 * rawDt;
        f.life -= rawDt;
        if (f.life <= 0) f.active = false;
      }
    } else {
      state.animTime += rawDt * 0.5;
    }

    renderCanvas(dom.ctx, layout, state, particlePool, floatPool, dom.fontSans);
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------
  // Boot Sequence
  // ------------------------------------------------------------------
  refreshPath();
  handleResize();
  updateSoundToggleUI(dom, audio.muted);
  renderMenuScreen(dom, loadCampaignData(), loadSavedMission());
  renderSectorScreen(dom, loadCampaignData(), loadSavedMission());
  updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted);
  updateUI();

  // Language switcher (sector screen)
  const btnLang = document.getElementById('btn-lang');
  const syncLangButton = (): void => {
    if (btnLang) btnLang.textContent = tr('lang.name');
  };
  syncLangButton();
  btnLang?.addEventListener('click', () => {
    toggleLang();
    haptic('light');
  });
  onLangChange(() => {
    syncLangButton();
    renderMenuScreen(dom, loadCampaignData(), loadSavedMission());
    renderSectorScreen(dom, loadCampaignData(), loadSavedMission());
    renderCodexModal(dom, activeCodexTab);
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted);
    renderRecipesDrawer(dom, state);
    updateUI();
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    const secParam = parseInt(params.get('sector') || '0', 10);
    if (secParam >= 1 && secParam <= SECTORS.length) {
      startSector(secParam);
    } else {
      const saved = loadSavedMission();
      if (saved) resumeSavedMission(saved);
      else startSector(1);
    }
  } else {
    setScreen('title');
  }

  window.__SECTOR_ZERO__ = {
    getState: () => ({
      screen: state.screen,
      sectorId: state.sectorId,
      phase: state.phase,
      wave: state.wave,
      lives: state.lives,
      gold: state.gold,
      draftIndex: state.draftIndex,
      pathLength: state.currentPath.length,
      towerCount: state.towers.length,
      enemyCount: state.enemies.length,
    }),
  };

  requestAnimationFrame(frame);
}
