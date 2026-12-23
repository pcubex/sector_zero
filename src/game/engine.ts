import {
  TOWER_DEFS,
  applyFusion,
  ENEMY_BASE_STATS,
  buildWaveQueue,
  calculateStars,
  canAutoStartWave,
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
  nextGameSpeed,
  nextTargetPriority,
  recordTowerDamage,
  undoLastDraftPod,
  isAirWave,
} from './config.ts';
import { SECTORS, createGridForSector, getSectorConfig } from './levels.ts';
import { initLang, onLangChange, t as tr, toggleLang, towerShort } from './i18n.ts';
import { checkPlacement, computeDistanceField, getEnemyExitDistance, reconstructPath } from './pathfinding.ts';
import { createCanvasLayout, renderCanvas, resizeCanvas, screenToGrid } from './renderer.ts';
import { createAudioController } from './audio.ts';
import {
  createProgressStore,
  loadAutoWavePref,
  saveAutoWavePref,
  type CloudSyncState,
} from './storage.ts';
import { createTelegramBridge } from './telegram.ts';
import {
  AUTO_WAVE_DELAY_SEC,
  BASE_ELEMENTS,
  CELL_EMPTY,
  CELL_OBSTACLE,
  CELL_TEMP,
  CELL_TOWER,
  CELL_WALL,
  COLS,
  EXIT,
  MAX_FLOATING_TEXT,
  MAX_LIVES,
  MAX_PARTICLES,
  MAX_SIM_STEP,
  PODS_PER_DRAFT,
  ROWS,
  SPAWN,
  WALL_REMOVE_COST,
  type BaseElement,
  type Enemy,
  type EnemySpec,
  type FloatingText,
  type FusionId,
  type GameScreen,
  type GameSpeed,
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
  updateCloudSyncUI,
  updateGameOverModalUI,
  updateHUD,
  updateSettingsUI,
  updateSoundToggleUI,
  updateVictoryModalUI,
  type CodexTab,
  type GameDOM,
} from './ui.ts';

const TRAIL_TOWER_IDS = new Set<TowerId>(['railgun', 'plasma', 'sam', 'mortar']);
const MAX_TRAIL_POINTS = 7;

declare global {
  interface Window {
    __SECTOR_ZERO__?: {
      getState: () => {
        screen: GameScreen;
        sectorId: number;
        phase: GameState['phase'];
        wave: number;
        lives: number;
        gold: number;
        speed: GameSpeed;
        draftIndex: number;
        draftUndoCount: number;
        pathLength: number;
        pathDelta: number;
        autoWave: boolean;
        autoWaveTimer: number;
        fusionsCount: number;
        totalDamageDealt: number;
        towerCount: number;
        enemyCount: number;
        syncStatus: CloudSyncState;
        hasCloud: boolean;
      };
    };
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
  const telegram = createTelegramBridge();
  const { haptic } = telegram;
  initLang();
  const audio = createAudioController();
  const dom: GameDOM = queryGameDOM();
  const progress = createProgressStore({
    cloud: telegram.cloudStorage,
    onStatusChange: (status) => updateCloudSyncUI(dom, status, progress.hasCloud),
  });
  const layout = createCanvasLayout();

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
    draftStartPathLen: 0,
    draftStack: [],
    autoWave: loadAutoWavePref(),
    autoWaveTimer: 0,
    autoWaveCancelled: false,
    fusionsCount: 0,
    totalDamageDealt: 0,
    screenShake: null,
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

  function prefersReducedMotion(): boolean {
    try {
      return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    } catch (_err) {
      return false;
    }
  }

  function triggerScreenShake(intensity: number, duration: number): void {
    if (prefersReducedMotion()) return;
    const prev = state.screenShake;
    if (!prev || prev.timer <= 0 || intensity >= prev.intensity * (prev.timer / prev.maxTimer)) {
      state.screenShake = { intensity, timer: duration, maxTimer: duration };
    }
  }

  function cancelAutoWaveCountdown(): void {
    state.autoWaveTimer = 0;
    state.autoWaveCancelled = true;
  }

  function toggleAutoWave(): void {
    state.autoWave = !state.autoWave;
    saveAutoWavePref(state.autoWave);
    if (state.autoWave && state.phase === 'BUILD_READY') {
      state.autoWaveCancelled = false;
      state.autoWaveTimer = AUTO_WAVE_DELAY_SEC;
    } else if (!state.autoWave) {
      cancelAutoWaveCountdown();
    }
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted, state.autoWave);
    haptic('light');
    audio.sfxClick();
    updateUI();
  }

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

  function runCloudSync(): void {
    if (!progress.hasCloud) return;
    void progress.syncFromCloud().then(({ campaignChanged, missionChanged }) => {
      if (campaignChanged || missionChanged) {
        renderMenuScreen(dom, progress.loadCampaign(), progress.loadMission());
        renderSectorScreen(dom, progress.loadCampaign(), progress.loadMission());
      }
    });
  }

  function setScreen(nextScreen: GameScreen): void {
    state.screen = nextScreen;
    applyScreenVisibility(dom, nextScreen);
    if (nextScreen === 'title') {
      renderMenuScreen(dom, progress.loadCampaign(), progress.loadMission());
    } else if (nextScreen === 'sectors') {
      renderSectorScreen(dom, progress.loadCampaign(), progress.loadMission());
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
        totalDamage: Math.round(t.totalDamage ?? 0),
        kills: t.kills ?? 0,
      })),
      draftQueue: state.draftQueue,
      draftIndex: state.draftIndex,
      fusionsCount: state.fusionsCount,
      totalDamageDealt: Math.round(state.totalDamageDealt),
      draftStartPathLen: state.draftStartPathLen,
    };
    progress.saveMission(payload);
  }

  function startSector(sectorId: number): void {
    progress.clearMission();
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
    state.draftStack = [];
    state.autoWaveTimer = 0;
    state.autoWaveCancelled = false;
    state.fusionsCount = 0;
    state.totalDamageDealt = 0;
    state.screenShake = null;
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
    state.draftStartPathLen = Math.max(0, state.currentPath.length - 1);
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
    state.speed = saved.speed === 3 ? 3 : saved.speed === 2 ? 2 : 1;
    state.grid = saved.grid.map((row) => row.slice());
    state.towers = (saved.towers || []).map((t) => ({
      c: t.c,
      r: t.r,
      type: t.type,
      level: t.level || 1,
      isTemp: !!t.isTemp,
      cooldown: 0,
      totalDamage: Math.max(0, Math.round(t.totalDamage ?? 0)),
      kills: Math.max(0, Math.round(t.kills ?? 0)),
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
    state.draftStack = state.towers.filter((t) => t.isTemp).map((t) => ({ c: t.c, r: t.r }));
    state.autoWaveTimer = 0;
    state.autoWaveCancelled = true;
    state.fusionsCount = typeof saved.fusionsCount === 'number' ? Math.max(0, Math.round(saved.fusionsCount)) : 0;
    state.totalDamageDealt =
      typeof saved.totalDamageDealt === 'number' ? Math.max(0, Math.round(saved.totalDamageDealt)) : 0;
    state.screenShake = null;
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
    state.draftStartPathLen =
      typeof saved.draftStartPathLen === 'number' && Number.isFinite(saved.draftStartPathLen)
        ? Math.max(0, Math.round(saved.draftStartPathLen))
        : Math.max(0, state.currentPath.length - 1);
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
      totalDamage: 0,
      kills: 0,
      angle: -Math.PI / 2,
      targetAngle: -Math.PI / 2,
      recoil: 0,
      muzzleFlash: 0,
    });
    state.draftStack.push({ c, r });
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

  function handleUndoDraftPod(): void {
    if (state.phase !== 'BUILD_DRAFT' || state.draftStack.length === 0) return;
    const removed = undoLastDraftPod(state.grid, state.towers, state.draftStack);
    if (!removed) return;
    state.draftIndex = Math.max(0, state.draftIndex - 1);
    state.previewCell = null;
    if (state.selectedCell && state.selectedCell.c === removed.c && state.selectedCell.r === removed.r) {
      state.selectedCell = null;
    }
    refreshPath();
    spawnParticles(removed.c + 0.5, removed.r + 0.5, '#94a3b8', 8, 1.8);
    haptic('light');
    audio.sfxClick();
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
    state.draftStack = [];
    state.phase = 'BUILD_READY';
    state.autoWaveCancelled = false;
    state.autoWaveTimer = state.autoWave ? AUTO_WAVE_DELAY_SEC : 0;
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

    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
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

    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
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

    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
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
    triggerScreenShake(3.2, 0.22);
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
    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    state.fusionsCount += 1;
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
    haptic('medium');
    audio.sfxFuse();
    closeDrawer();
    saveMissionState();
    updateUI();
  }

  function startWave(): void {
    if (state.phase !== 'BUILD_READY') return;
    state.autoWaveTimer = 0;
    state.autoWaveCancelled = false;
    state.phase = 'WAVE_COMBAT';
    state.previewCell = null;
    state.spawnQueue = buildWaveQueue(state.wave, state.sectorId);
    state.spawnTimer = 0.25;
    const sec = getSectorConfig(state.sectorId);
    const isBoss = sec.id > 0 ? state.wave === sec.totalWaves : state.wave % 5 === 0;
    const isAir = isAirWave(state.wave, state.sectorId);
    haptic(isBoss ? 'warning' : 'medium');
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
    if (spec.kind === 'boss') {
      haptic('warning');
    }
    if (pendingSpawns) pendingSpawns.push(enemy);
    else state.enemies.push(enemy);
  }

  /** Single place that handles every enemy death caused by damage (direct hit or burn). */
  function killEnemy(enemy: Enemy, particleColor: string, textYOffset: number): void {
    enemy.dead = true;
    state.gold += enemy.reward;
    state.kills += 1;
    if (enemy.kind === 'boss') {
      triggerScreenShake(4.2, 0.3);
    }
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

  function damageEnemy(enemy: Enemy, dmg: number, color?: string, sourceTower?: Tower): void {
    if (enemy.dead) return;
    const prevHp = Math.max(0, enemy.hp);
    const actual = Math.max(1, Math.round(dmg - enemy.armor));
    const dealt = Math.min(prevHp, actual);
    enemy.hp -= actual;
    enemy.hitFlash = 0.08;
    const killed = enemy.hp <= 0;
    state.totalDamageDealt += dealt;
    if (sourceTower) {
      recordTowerDamage(sourceTower, dealt, killed);
    }
    spawnFloatingText(enemy.x, enemy.y - 0.22, `-${actual}`, enemy.armor > 0 ? '#94a3b8' : color || '#f8fafc');
    if (killed) killEnemy(enemy, '#84cc16', 0.45);
  }

  function applyTowerEffects(towerStats: TowerStats, target: Enemy, sourceTower?: Tower): void {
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
      if (towerStats.burn >= target.burnDps || target.burnTimer <= 0) {
        target.burnDps = towerStats.burn;
        target.burnSource = sourceTower;
      }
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
        damageEnemy(targetsInRange[i], stats.damage, stats.color, tower);
        applyTowerEffects(stats, targetsInRange[i], tower);
      }
      return;
    }

    if (stats.chains > 0) {
      const hitSet = new Set<Enemy>([primary]);
      const points = [
        { x: muzzleX, y: muzzleY },
        { x: primary.x, y: primary.y },
      ];
      damageEnemy(primary, stats.damage, stats.color, tower);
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
        damageEnemy(bestNext, dmg, stats.color, tower);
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
          damageEnemy(e, stats.damage, stats.color, tower);
          applyTowerEffects(stats, e, tower);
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
      damageEnemy(primary, stats.damage, stats.color, tower);
      applyTowerEffects(stats, primary, tower);
      spawnParticles(primary.x, primary.y, stats.color, tower.type === 'ion_beam' ? 10 : 6, 2.2);
      return;
    }

    if (tower.type === 'orbital_strike') {
      triggerScreenShake(3.8, 0.24);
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
          damageEnemy(e, stats.damage, stats.color, tower);
          applyTowerEffects(stats, e, tower);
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
      sourceTower: tower,
      trail: TRAIL_TOWER_IDS.has(tower.type) ? [{ x: muzzleX, y: muzzleY }] : undefined,
    });
  }

  function triggerVictory(): void {
    progress.clearMission();
    const sec = getSectorConfig(state.sectorId);
    const stars = calculateStars(state.lives, MAX_LIVES);
    progress.saveStar(sec.id, stars);
    updateVictoryModalUI(dom, sec, stars, state.lives, state.kills, state);
    haptic('success');
    audio.sfxVictory();
    setScreen('victory');
  }

  function triggerGameOver(): void {
    progress.clearMission();
    const sec = getSectorConfig(state.sectorId);
    if (sec.id === 0) progress.saveEndlessBest(state.wave);
    const campaign = progress.loadCampaign();
    audio.sfxDefeat();
    updateGameOverModalUI(dom, state.wave, state.kills, campaign.endlessBest, state);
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
        const prevHp = Math.max(0, e.hp);
        const burnDmg = e.burnDps * simDt;
        const dealt = Math.min(prevHp, burnDmg);
        e.burnTimer -= simDt;
        e.hp -= burnDmg;
        const killed = e.hp <= 0;
        state.totalDamageDealt += dealt;
        if (e.burnSource) {
          recordTowerDamage(e.burnSource, dealt, killed);
        }
        if (killed) {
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
      haptic('heavy');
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
          if (p.stats.id === 'mortar') {
            triggerScreenShake(2.4, 0.16);
          }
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
              damageEnemy(e, p.stats.damage, p.stats.color, p.sourceTower);
              applyTowerEffects(p.stats, e, p.sourceTower);
            }
          }
        } else if (p.target && !p.target.dead) {
          damageEnemy(p.target, p.stats.damage, p.stats.color, p.sourceTower);
          applyTowerEffects(p.stats, p.target, p.sourceTower);
        }
        spawnParticles(p.lastX, p.lastY, p.stats.color, 6, 2.0);
        state.projectiles.splice(i, 1);
      } else if (dist > 0) {
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
        if (p.trail) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > MAX_TRAIL_POINTS) p.trail.shift();
        }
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
      if (sec.id === 0) progress.saveEndlessBest(state.wave);
      state.wave += 1;
      state.phase = 'BUILD_DRAFT';
      state.draftQueue = rollDraftQueue();
      state.draftIndex = 0;
      state.draftStack = [];
      state.draftStartPathLen = Math.max(0, state.currentPath.length - 1);
      state.autoWaveTimer = 0;
      state.autoWaveCancelled = false;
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
  telegram.bindViewport(handleResize);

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
    state.speed = nextGameSpeed(state.speed);
    saveMissionState();
    haptic('light');
    updateUI();
  });

  dom.btnUndo.addEventListener('click', handleUndoDraftPod);
  dom.btnAutoWave.addEventListener('click', toggleAutoWave);
  dom.btnCancelAutoWave.addEventListener('click', () => {
    cancelAutoWaveCountdown();
    haptic('light');
    audio.sfxClick();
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
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted, state.autoWave);
    updateCloudSyncUI(dom, progress.status, progress.hasCloud);
    dom.settingsModal.classList.add('visible');
    haptic('light');
  };

  const closeSettings = (): void => {
    dom.settingsModal.classList.remove('visible');
  };

  dom.btnMenuContinue.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    const saved = progress.loadMission();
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
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted, state.autoWave);
    updateSoundToggleUI(dom, audio.muted);
    haptic('light');
  });

  dom.btnToggleSfx.addEventListener('click', () => {
    audio.toggleSfx();
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted, state.autoWave);
    updateSoundToggleUI(dom, audio.muted);
    haptic('light');
  });

  dom.btnToggleAutoWave.addEventListener('click', toggleAutoWave);

  dom.btnSettingsLang.addEventListener('click', () => {
    toggleLang();
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted, state.autoWave);
    haptic('light');
  });

  dom.btnCloudSync.addEventListener('click', () => {
    if (!progress.hasCloud) return;
    haptic('light');
    runCloudSync();
  });

  dom.btnResetProgress.addEventListener('click', () => {
    if (!resetConfirmPending) {
      resetConfirmPending = true;
      dom.btnResetProgress.textContent = tr('settings.resetConfirm');
      dom.btnResetProgress.classList.add('confirm');
      haptic('warning');
      return;
    }
    progress.resetAll();
    resetConfirmPending = false;
    dom.btnResetProgress.textContent = tr('settings.reset');
    dom.btnResetProgress.classList.remove('confirm');
    dom.resetStatus.textContent = tr('settings.resetDone');
    renderMenuScreen(dom, progress.loadCampaign(), progress.loadMission());
    renderSectorScreen(dom, progress.loadCampaign(), progress.loadMission());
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
    const saved = progress.loadMission();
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
      const saved = progress.loadMission();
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

      if (state.screenShake && state.screenShake.timer > 0) {
        state.screenShake.timer = Math.max(0, state.screenShake.timer - rawDt);
        if (state.screenShake.timer <= 0) state.screenShake = null;
      }

      if (state.autoWaveTimer > 0) {
        const modalOpen =
          dom.codexModal.classList.contains('visible') ||
          dom.settingsModal.classList.contains('visible');
        if (
          canAutoStartWave({
            autoWave: state.autoWave,
            screen: state.screen,
            phase: state.phase,
            drawerOpen: state.drawerOpen,
            modalOpen,
            autoWaveCancelled: state.autoWaveCancelled,
          })
        ) {
          const prevTenth = Math.ceil(state.autoWaveTimer * 10);
          state.autoWaveTimer = Math.max(0, state.autoWaveTimer - rawDt);
          if (state.autoWaveTimer <= 0) {
            startWave();
          } else if (Math.ceil(state.autoWaveTimer * 10) !== prevTenth) {
            updateUI();
          }
        }
      }

      if (state.phase === 'WAVE_COMBAT') {
        let remaining = simDt;
        while (remaining > 1e-6 && state.phase === 'WAVE_COMBAT' && state.screen === 'playing') {
          const stepDt = Math.min(remaining, MAX_SIM_STEP);
          stepSimulation(stepDt);
          remaining -= stepDt;
        }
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
  state.draftStartPathLen = Math.max(0, state.currentPath.length - 1);
  handleResize();
  updateSoundToggleUI(dom, audio.muted);
  renderMenuScreen(dom, progress.loadCampaign(), progress.loadMission());
  renderSectorScreen(dom, progress.loadCampaign(), progress.loadMission());
  updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted, state.autoWave);
  updateCloudSyncUI(dom, progress.status, progress.hasCloud);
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
    renderMenuScreen(dom, progress.loadCampaign(), progress.loadMission());
    renderSectorScreen(dom, progress.loadCampaign(), progress.loadMission());
    renderCodexModal(dom, activeCodexTab);
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted, state.autoWave);
    updateCloudSyncUI(dom, progress.status, progress.hasCloud);
    renderRecipesDrawer(dom, state);
    if (state.screen === 'victory') {
      const sec = getSectorConfig(state.sectorId);
      updateVictoryModalUI(
        dom,
        sec,
        calculateStars(state.lives, MAX_LIVES),
        state.lives,
        state.kills,
        state
      );
    } else if (state.screen === 'gameover') {
      const campaign = progress.loadCampaign();
      updateGameOverModalUI(dom, state.wave, state.kills, campaign.endlessBest, state);
    }
    updateUI();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void progress.flushPending();
    }
  });
  window.addEventListener('pagehide', () => {
    void progress.flushPending();
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    const secParam = parseInt(params.get('sector') || '0', 10);
    if (secParam >= 1 && secParam <= SECTORS.length) {
      startSector(secParam);
    } else {
      const saved = progress.loadMission();
      if (saved) resumeSavedMission(saved);
      else startSector(1);
    }
  } else {
    setScreen('title');
  }

  runCloudSync();

  window.__SECTOR_ZERO__ = {
    getState: () => ({
      screen: state.screen,
      sectorId: state.sectorId,
      phase: state.phase,
      wave: state.wave,
      lives: state.lives,
      gold: state.gold,
      speed: state.speed,
      draftIndex: state.draftIndex,
      draftUndoCount: state.draftStack.length,
      pathLength: state.currentPath.length,
      pathDelta: Math.max(0, state.currentPath.length - 1) - state.draftStartPathLen,
      autoWave: state.autoWave,
      autoWaveTimer: Number(state.autoWaveTimer.toFixed(2)),
      fusionsCount: state.fusionsCount,
      totalDamageDealt: Math.round(state.totalDamageDealt),
      towerCount: state.towers.length,
      enemyCount: state.enemies.length,
      syncStatus: progress.status,
      hasCloud: progress.hasCloud,
    }),
  };

  requestAnimationFrame(frame);
}
