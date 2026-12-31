import {
  AEGIS_DURATION_SEC,
  AEGIS_SHIELD_CHARGES,
  OVERCLOCK_DURATION_SEC,
  absorbLifeLossWithAegis,
  canActivateAbility,
  createZeroAbilityCooldowns,
  getAbilityCooldown,
  getOverclockRateMul,
  getSupplyDropGold,
  sanitizeAbilityLoadout,
  selectAbilityInLoadout,
} from './abilities.ts';
import {
  canDoubleVictoryReward,
  canRerollDirectives,
  canUseRevive,
  computeReviveLives,
  createAdsController,
  filterEnemiesAfterRevive,
  rerollDirectiveChoices,
  type AdPlatform,
} from './ads.ts';
import {
  initAnalytics,
  trackAdOffered,
  trackLevelLose,
  trackLevelStart,
  trackLevelWin,
} from './analytics.ts';
import {
  ACID_STATUS_DURATION,
  GRAVITY_STATUS_DURATION,
  SYNERGY_FLOAT_COOLDOWN,
  applyOverheatBurnExtension,
  evaluateTowerSynergy,
} from './synergies.ts';
import {
  TOWER_DEFS,
  applyFreezeToEnemy,
  applyFusion,
  applySlowToEnemy,
  ENEMY_BASE_STATS,
  buildWaveQueue,
  buyClassicTower,
  calculateStars,
  canAutoStartWave,
  canCallWaveEarly,
  canTargetEnemy,
  computeWaveClearGold,
  EMP_BASE_DMG,
  EMP_FREEZE_SEC,
  EMP_WAVE_DMG_STEP,
  evolveClassicTower,
  TARGET_PRIORITIES,
  getAdjacencyBuffs,
  getEffectiveTotalWaves,
  getHpScale,
  getInterWaveDelaySec,
  getMissionSectorConfig,
  getMvpTower,
  getNextWavePreview,
  getSectorSpeedScale,
  getSeismicHitMods,
  getStartingMaxLives,
  getTowerSellValue,
  getTowerStats,
  getWaveMutator,
  isDifficultyId,
  isPowerNode,
  isPreFirstWave,
  nextGameSpeed,
  nextTargetPriority,
  recordTowerDamage,
  undoLastDraftPod,
  isAirWave,
  type NextWavePreview,
} from './config.ts';
import {
  BARRICADE_DEFS,
  findBlockingBarricadeForEnemy,
  getBarricadeAt,
  getBarricadeMaxHp,
  isBarricadeTier,
  isClassicRoadTile,
  placeBarricade,
  removeBarricade,
  repairBarricade,
  stepBarricadeCombat,
  upgradeBarricade,
} from './barricades.ts';
import {
  clearClassicDebris,
  createClassicSplitChildParams,
  createGridForClassicMap,
  findNearestClassicPathWaypoint,
  getClassicBuildPad,
  getClassicEnemyExitDistance,
  getClassicMapByParam,
  getClassicMapConfig,
  getClassicPadBonuses,
  getNextClassicMap,
  getUniqueClassicExits,
  getUniqueClassicPortals,
  hasHighAndLowGroundTowers,
  isClassicDebrisBlocked,
  spawnClassicEnemyInit,
  stepClassicEnemyMovement,
} from './classic.ts';
import { CODEX_TABS, isCodexTab } from './codex.ts';
import { CONTRACT_DEFS, evaluateContracts, sanitizeContracts } from './contracts.ts';
import {
  getDailyClassicSpec,
  getDailyDirectiveRng,
  getUtcDateString,
  isValidUtcDateString,
  rollDailyDraftLevels,
  rollDailyDraftQueue,
} from './daily.ts';
import {
  FIELD_REPAIR_IMMEDIATE_LIVES,
  computeDirectiveModifiers,
  getEffectiveTowerRange,
  getFortifiedWallDamageMul,
  rollDirectiveChoices,
  shouldOfferDirective,
} from './directives.ts';
import {
  BOSS_KINDS,
  MAX_DEATH_SPAWN_ENEMIES,
  MAX_SPAWNED_MINIONS,
  PHASE_STALKER_CYCLE_SEC,
  SPLITTER_CHILD_SPEED_MUL,
  applyChronoAllyHaste,
  applyShieldedDamage,
  canTowerTargetOrDamageBurrowed,
  checkDreadBurrowerExitSurface,
  evaluateBileCarrierSporeCloud,
  evaluateBossPhaseTransition,
  getAegisWalkerDamageMod,
  getBossEnrageSpeedMul,
  getBossWaveKinds,
  getEnemyChronoHasteMul,
  getPhaseStalkerDamageMod,
  getTowerSporeSlowMul,
  isBossKind,
  isEnemyBurrowed,
  isMiniBossKind,
  pickFirstUnseenThreat,
  rewindChronoWeaver,
  stepBossPeriodicAbility,
  stepEnemyShield,
  stepPhaseStalker,
} from './enemies.ts';
import { SECTORS, createGridForSector } from './levels.ts';
import {
  classicMapName,
  initLang,
  onLangChange,
  sectorName,
  t as tr,
  toggleLang,
  towerName,
  towerShort,
  type TKey,
} from './i18n.ts';
import {
  computeKillBountyGold,
  computeLabBonuses,
  getAvailableStars,
  getBossDamageMultiplier,
  getContractBonusStars,
  getEffectiveEarlyWaveBonus,
  getEffectivePowerNodeRateMul,
  getEffectiveWallRemoveCost,
  getSpentStars,
  type LabBonuses,
} from './meta.ts';
import {
  checkPlacement,
  computeDistanceField,
  findNearestWalkableMazeCell,
  getEnemyExitDistance,
  reconstructPath,
} from './pathfinding.ts';
import {
  getClassicMapLockStatus,
  getDifficultyLockStatus,
  getMazeSectorLockStatus,
  isUnlockAllEnabled,
  resolveUnlockedDifficulty,
} from './progression.ts';
import { createCanvasLayout, renderCanvas, resizeCanvas, screenToGrid } from './renderer.ts';
import { createAudioController, type MusicMode } from './audio.ts';
import {
  createProgressStore,
  getCompletedBattlesCount,
  incrementCompletedBattlesCount,
  loadAbilityLoadout,
  loadAutoWavePref,
  loadDifficultyPref,
  loadPreferredMode,
  loadSeenThreats,
  loadTutorialDone,
  markThreatSeen,
  resolveCloudStorage,
  saveAbilityLoadout,
  saveAutoWavePref,
  saveDifficultyPref,
  savePreferredMode,
  saveTutorialDone,
  type CloudSyncState,
} from './storage.ts';
import { buildShareUrl, createTelegramBridge, formatShareResultText } from './telegram.ts';
import {
  getUtcIsoWeekKey,
  getWeeklyBarricadeModifiers,
  getWeeklyStageSpec,
  isTowerAllowedInWeekly,
  isValidIsoWeekKey,
} from './weekly.ts';
import {
  SHARE_CARD_FILENAME,
  buildShareCardModel,
  canvasToPngBlob,
  loadTowerSpriteForCard,
  renderShareCardToCanvas,
  shareOrDownloadResultCard,
} from './shareCard.ts';
import {
  CELL_EMPTY,
  CELL_OBSTACLE,
  CELL_TEMP,
  CELL_TOWER,
  CELL_WALL,
  CLASSIC_BUILD_ORDER,
  COLS,
  DAILY_SECTOR_ID,
  EXIT,
  MAZE_DRAFT_ELEMENTS,
  MAX_FLOATING_TEXT,
  MAX_LIVES,
  MAX_PARTICLES,
  MAX_SIM_STEP,
  PODS_PER_DRAFT,
  ROWS,
  SPAWN,
  WEEKLY_SECTOR_ID,
  type AbilityId,
  type AbilityLoadout,
  type BarricadeTier,
  type BaseElement,
  type ContractId,
  type DifficultyId,
  type DirectiveId,
  type Enemy,
  type EnemySpec,
  type FloatingText,
  type FusionId,
  type GameMode,
  type GameScreen,
  type GameSpeed,
  type GameState,
  type GridPoint,
  type HubTab,
  type LabPerkId,
  type Particle,
  type SavedMission,
  type ThreatKind,
  type Tower,
  type TowerId,
  type TowerStats,
} from './types.ts';
import {
  applyHeroBanner,
  applyScreenVisibility,
  closeDrawerUI,
  formatLevelLockCondition,
  getSelectedHostKey,
  getTutorialStep,
  openDrawerUI,
  queryGameDOM,
  renderActiveDirectivesModal,
  renderCodexModal,
  renderContractsModal,
  renderDirectiveModal,
  renderLabModal,
  renderMenuScreen,
  renderRecipesDrawer,
  renderSectorScreen,
  syncDesktopInspectorHost,
  syncHubContentHosts,
  updateClassicPadPreviewSub,
  updateCloudSyncUI,
  updateGameOverModalUI,
  updateHUD,
  updateSettingsUI,
  updateSoundToggleUI,
  updateVictoryModalUI,
  type CodexTab,
  type GameDOM,
} from './ui.ts';

const TRAIL_TOWER_IDS = new Set<TowerId>(['railgun', 'plasma', 'sam', 'mortar', 'thermite_mortar']);
const MAX_TRAIL_POINTS = 7;

declare global {
  interface Window {
    __SECTOR_ZERO__?: {
      getState: () => {
        screen: GameScreen;
        mode: GameMode;
        sectorId: number;
        classicSectorId: number;
        dailyDate?: string;
        weeklyWeek?: string;
        weeklyStage?: number;
        difficulty: DifficultyId;
        abilities: AbilityLoadout;
        abilityCooldowns: Record<AbilityId, number>;
        overclockTimer: number;
        aegisShieldCharges: number;
        aegisShieldTimer: number;
        phase: GameState['phase'];
        wave: number;
        lives: number;
        maxLives: number;
        gold: number;
        speed: GameSpeed;
        draftIndex: number;
        draftUndoCount: number;
        pathLength: number;
        pathDelta: number;
        autoWave: boolean;
        autoWaveTimer: number;
        fusionsCount: number;
        soldTowersCount: number;
        tutorialDone: boolean;
        tutorialStep: 1 | 2 | 3 | null;
        contractsCount: number;
        totalDamageDealt: number;
        earlyCalls: number;
        canEarlyCall: boolean;
        directives: DirectiveId[];
        pendingDirectives: DirectiveId[];
        availableLabStars: number;
        spentLabStars: number;
        towerCount: number;
        enemyCount: number;
        syncStatus: CloudSyncState;
        hasCloud: boolean;
        adPlatform: AdPlatform;
        rewardedAvailable: boolean;
        reviveUsed: boolean;
        directiveRerollUsed: boolean;
        nextWavePreview: NextWavePreview | null;
        musicMode: MusicMode;
        musicTrackUrl: string;
        musicPaused: boolean;
        hubTab: HubTab;
        preferredMode: GameMode;
        contractBonusStars: number;
        abilitiesUsed: number;
        classicEvolutionsCount: number;
        synergyTriggers: number;
        barricadeCount: number;
        barricadeCooldown: number;
        unlockAll: boolean;
      };
      debugTriggerGameOver?: () => void;
      debugOpenDirectiveModal?: () => void;
    };
  }
}

function rollDraftQueue(): BaseElement[] {
  const q: BaseElement[] = [];
  for (let i = 0; i < PODS_PER_DRAFT; i++) {
    q.push(MAZE_DRAFT_ELEMENTS[Math.floor(Math.random() * MAZE_DRAFT_ELEMENTS.length)]);
  }
  return q;
}

function rollDraftLevels(bonuses: LabBonuses): number[] {
  const lv: number[] = [];
  for (let i = 0; i < PODS_PER_DRAFT; i++) {
    lv.push(bonuses.podVeteranChance > 0 && Math.random() < bonuses.podVeteranChance ? 2 : 1);
  }
  return lv;
}

// ------------------------------------------------------------------
// Game Boot & Engine Loop
// ------------------------------------------------------------------
export function bootGame(): void {
  const telegram = createTelegramBridge();
  const { haptic } = telegram;
  initLang();
  initAnalytics();
  const audio = createAudioController();
  let adPausedSimulation = false;
  const ads = createAdsController({
    onAdStart: () => {
      adPausedSimulation = true;
      audio.setAdMuted(true);
    },
    onAdEnd: () => {
      adPausedSimulation = false;
      audio.setAdMuted(false);
    },
  });
  const dom: GameDOM = queryGameDOM();
  const cloudStorage = resolveCloudStorage({ telegramCloud: telegram.cloudStorage });
  const progress = createProgressStore({
    cloud: cloudStorage,
    onStatusChange: (status) => updateCloudSyncUI(dom, status, progress.hasCloud),
  });
  let doubleRewardUsed = false;
  let lastVictoryStars = 0;
  let exitingResultScreen = false;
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

  const unlockAll = isUnlockAllEnabled(window.location.search);
  let selectedDifficulty: DifficultyId = resolveUnlockedDifficulty(
    loadDifficultyPref(),
    progress.loadCampaign(),
    unlockAll
  );
  let selectedAbilities: AbilityLoadout = loadAbilityLoadout();
  let activeSectorModeTab: GameMode = loadPreferredMode(
    progress.loadCampaign(),
    progress.loadMission()
  );
  let activeHubTab: HubTab = 'play';
  let unseenContractsCount = 0;
  let difficultyLockHint = '';
  let sectorLockHint = '';
  let classicSpawnCounter = 0;

  const state: GameState = {
    screen: 'title',
    mode: 'maze',
    sectorId: 1,
    classicSectorId: 1,
    classicPreviewTower: null,
    dailyDate: undefined,
    weeklyWeek: undefined,
    weeklyStage: undefined,
    difficulty: selectedDifficulty,
    abilities: [...selectedAbilities],
    abilityCooldowns: createZeroAbilityCooldowns(),
    overclockTimer: 0,
    aegisShieldCharges: 0,
    aegisShieldTimer: 0,
    phase: 'BUILD_DRAFT',
    wave: 1,
    lives: MAX_LIVES,
    maxLives: MAX_LIVES,
    gold: 55,
    kills: 0,
    speed: 1,
    grid: createGridForSector(1),
    towers: [],
    barricades: [],
    barricadeCooldown: 0,
    distField: null,
    currentPath: [],
    draftQueue: [],
    draftLevels: [],
    draftIndex: 0,
    draftStartPathLen: 0,
    draftStack: [],
    directives: [],
    pendingDirectives: [],
    earlyCalls: 0,
    soldTowersCount: 0,
    abilitiesUsed: 0,
    classicEvolutionsCount: 0,
    synergyTriggers: 0,
    barricadesBuilt: 0,
    upgradedEnergyBarricade: false,
    defeatedBosses: [],
    tutorialDone: loadTutorialDone(),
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
    reviveUsed: false,
    directiveRerollUsed: false,
    activeThreatBanner: null,
  };

  let nextEnemyId = 1;
  let pendingSpawns: Enemy[] | null = null;
  let tutorialSawStep3 = false;
  let seenThreats: Set<ThreatKind> = loadSeenThreats();
  let lastThreatKey = '';
  type ToastItem =
    | { kind: 'contract'; id: ContractId }
    | { kind: 'notice'; icon: string; accent: string; text: string };
  const contractToastQueue: ToastItem[] = [];
  let contractToastTimer: ReturnType<typeof setTimeout> | null = null;

  function refreshThreatBanner(force = false): void {
    if (
      state.screen !== 'playing' ||
      state.phase === 'WAVE_COMBAT'
    ) {
      state.activeThreatBanner = null;
      lastThreatKey = '';
      return;
    }
    const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
    const key = `${state.mode}:${effectiveId}:${state.wave}:${state.difficulty}:${state.dailyDate ?? ''}:${state.weeklyWeek ?? ''}:${state.weeklyStage ?? ''}:${seenThreats.size}`;
    if (!force && key === lastThreatKey) return;
    lastThreatKey = key;
    const q = buildWaveQueue(
      state.wave,
      effectiveId,
      state.difficulty,
      state.mode,
      state.dailyDate,
      state.weeklyWeek,
      state.weeklyStage
    );
    state.activeThreatBanner = pickFirstUnseenThreat(q, seenThreats);
  }

  function dismissActiveThreatBanner(): void {
    if (!state.activeThreatBanner) return;
    seenThreats = markThreatSeen(state.activeThreatBanner);
    state.activeThreatBanner = null;
    lastThreatKey = '';
  }

  function refreshSectorScreen(
    campaignOverride?: ReturnType<typeof progress.loadCampaign>,
    savedOverride?: ReturnType<typeof progress.loadMission>
  ): void {
    const campaign = campaignOverride ?? progress.loadCampaign();
    const saved = savedOverride !== undefined ? savedOverride : progress.loadMission();
    selectedDifficulty = resolveUnlockedDifficulty(selectedDifficulty, campaign, unlockAll);
    renderSectorScreen(
      dom,
      campaign,
      saved,
      selectedDifficulty,
      selectedAbilities,
      activeSectorModeTab,
      unlockAll,
      difficultyLockHint,
      sectorLockHint
    );
  }

  function getActiveSectorConfig() {
    const id = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
    return getMissionSectorConfig(id, state.mode, state.dailyDate, state.weeklyWeek, state.weeklyStage);
  }

  function getActiveExitPoints(): GridPoint[] {
    if (state.mode === 'classic') {
      const exits = getUniqueClassicExits(getClassicMapConfig(state.classicSectorId));
      return exits.length > 0 ? exits : [EXIT];
    }
    return [EXIT];
  }

  function getPrimaryExitPoint(): GridPoint {
    return getActiveExitPoints()[0] ?? EXIT;
  }

  function getPrimaryPortalPoint(): GridPoint {
    if (state.mode === 'classic') {
      const portals = getUniqueClassicPortals(getClassicMapConfig(state.classicSectorId));
      return portals[0] ?? SPAWN;
    }
    return SPAWN;
  }

  function syncMusicForState(): void {
    if (state.screen === 'paused') {
      audio.setMusicPaused(true);
      return;
    }
    audio.setMusicPaused(false);
    if (state.screen !== 'playing') {
      audio.setMusicMode('menu', 0);
      return;
    }
    const sec = getActiveSectorConfig();
    const totalWaves = getEffectiveTotalWaves(sec, state.difficulty);
    const isBoss = sec.id !== 0 ? state.wave === totalWaves : state.wave % 5 === 0;
    if (state.phase === 'WAVE_COMBAT' && isBoss) {
      audio.setMusicMode('boss', 0);
    } else {
      const variantId = state.mode === 'classic' ? state.classicSectorId : Math.abs(state.sectorId);
      audio.setMusicMode('combat', variantId % 2);
    }
  }

  let cachedLabBonuses: LabBonuses | null = null;
  let bountyCarry = 0;

  function invalidateLabBonuses(): void {
    cachedLabBonuses = null;
  }

  function getLabBonuses(): LabBonuses {
    if (!cachedLabBonuses) {
      cachedLabBonuses = computeLabBonuses(progress.loadCampaign().lab);
    }
    return cachedLabBonuses;
  }

  function getDirectiveMods() {
    return computeDirectiveModifiers(state.directives);
  }

  function completeTutorial(): void {
    if (state.tutorialDone) return;
    state.tutorialDone = true;
    saveTutorialDone(true);
    updateUI();
  }

  function pumpContractToast(): void {
    if (contractToastTimer !== null || contractToastQueue.length === 0) return;
    const item = contractToastQueue.shift()!;
    if (item.kind === 'contract') {
      const def = CONTRACT_DEFS[item.id];
      dom.contractToastIcon.textContent = def.icon;
      dom.contractToastIcon.style.color = def.accent;
      dom.contractToastText.textContent = tr('contracts.toast', {
        name: tr(`contracts.${item.id}.name` as TKey),
      });
      haptic('success');
    } else {
      dom.contractToastIcon.textContent = item.icon;
      dom.contractToastIcon.style.color = item.accent;
      dom.contractToastText.textContent = item.text;
    }
    dom.contractToast.setAttribute('aria-hidden', 'false');
    dom.contractToast.classList.add('visible');
    contractToastTimer = setTimeout(() => {
      dom.contractToast.classList.remove('visible');
      dom.contractToast.setAttribute('aria-hidden', 'true');
      contractToastTimer = null;
      if (contractToastQueue.length > 0) {
        setTimeout(pumpContractToast, 180);
      }
    }, 2800);
  }

  function enqueueNoticeToast(icon: string, accent: string, text: string): void {
    contractToastQueue.push({ kind: 'notice', icon, accent, text });
    pumpContractToast();
  }

  function refreshMenu(): void {
    renderMenuScreen(
      dom,
      progress.loadCampaign(),
      progress.loadMission(),
      activeSectorModeTab,
      activeHubTab,
      unseenContractsCount
    );
  }

  function isWeeklyMission(): boolean {
    return Boolean(state.weeklyWeek) || state.sectorId === WEEKLY_SECTOR_ID;
  }

  function isDailyMission(): boolean {
    return !isWeeklyMission() && (Boolean(state.dailyDate) || state.sectorId === DAILY_SECTOR_ID);
  }

  function checkContracts(event: 'wave_clear' | 'victory' | 'gameover', starsEarned = 0): void {
    const campaign = progress.loadCampaign();
    const pathLen = Math.max(0, state.currentPath.length - 1);
    const isWeekly = isWeeklyMission();
    const isDaily = isDailyMission();
    const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
    const contractSectorId = isWeekly
      ? WEEKLY_SECTOR_ID
      : isDaily
        ? DAILY_SECTOR_ID
        : effectiveId;
    const sec = getActiveSectorConfig();
    const isDualBossVictory =
      event === 'victory' &&
      getBossWaveKinds(
        contractSectorId,
        state.wave,
        state.difficulty,
        state.mode,
        sec.id !== 0 && sec.doubleBoss,
        state.dailyDate,
        state.weeklyWeek,
        state.weeklyStage
      ).length >= 2;
    const hasHighAndLow =
      state.mode === 'classic' &&
      hasHighAndLowGroundTowers(
        getClassicMapConfig(state.classicSectorId),
        state.grid,
        state.towers
      );
    const unlocked = evaluateContracts({
      event,
      mode: state.mode,
      sectorId: contractSectorId,
      isDaily,
      wave: state.wave,
      starsEarned,
      pathLen,
      fusionsCount: state.fusionsCount,
      soldTowersCount: state.soldTowersCount,
      earlyCalls: state.earlyCalls,
      difficulty: state.difficulty,
      abilitiesUsed: state.abilitiesUsed,
      directivesCount: state.directives.length,
      classicEvolutionsCount: state.classicEvolutionsCount,
      synergyTriggers: state.synergyTriggers,
      barricadesBuilt: state.barricadesBuilt,
      upgradedEnergyBarricade: state.upgradedEnergyBarricade,
      hasHighAndLowGroundTowers: hasHighAndLow,
      isDualBossVictory,
      defeatedBosses: state.defeatedBosses,
      campaign,
    });
    if (unlocked.length === 0) return;
    const added = progress.unlockContracts(unlocked);
    if (added.length > 0) {
      const viewingContracts =
        dom.contractsModal.classList.contains('visible') ||
        (state.screen === 'title' && activeHubTab === 'contracts');
      if (!viewingContracts) {
        unseenContractsCount += added.length;
      }
      contractToastQueue.push(...added.map((id) => ({ kind: 'contract' as const, id })));
      pumpContractToast();
      const fresh = progress.loadCampaign();
      const saved = progress.loadMission();
      renderMenuScreen(
        dom,
        fresh,
        saved,
        activeSectorModeTab,
        activeHubTab,
        unseenContractsCount
      );
      refreshSectorScreen(fresh, saved);
      renderLabModal(dom, fresh);
      if (viewingContracts) {
        renderContractsModal(dom, fresh);
      }
    }
  }

  function flashShareBtn(btn: HTMLButtonElement, labelKey: TKey, copiedStyle: boolean): void {
    btn.textContent = tr(labelKey);
    if (copiedStyle) btn.classList.add('copied');
    setTimeout(() => {
      btn.textContent = tr('btn.share');
      btn.classList.remove('copied');
    }, 2000);
  }

  function handleShareResult(victory: boolean): void {
    const sec = getActiveSectorConfig();
    const mvp = getMvpTower(state.towers);
    const stars = victory ? calculateStars(state.lives, state.maxLives) : 0;
    const pathLen = Math.max(0, state.currentPath.length - 1);
    const totalWaves = getEffectiveTotalWaves(sec, state.difficulty);
    const isWeekly = isWeeklyMission();
    const isDaily = isDailyMission();
    const isEndless = state.mode !== 'classic' && sec.id === 0;
    const displayWave = victory && (state.mode === 'classic' || !isEndless) ? totalWaves : state.wave;
    const mapId = state.mode === 'classic' ? state.classicSectorId : sec.id;
    const mapCfg = state.mode === 'classic' ? getClassicMapConfig(mapId) : sec;
    const mapCode = isEndless ? 'EX' : mapCfg.code;
    const mapName = isEndless
      ? tr('endless.title')
      : state.mode === 'classic'
        ? classicMapName(mapId)
        : sectorName(sec.id);
    const weeklyMutatorLabel = isWeekly
      ? tr(`weekly.mod.${getWeeklyStageSpec(state.weeklyWeek, state.weeklyStage ?? 0).mutator.id}.short` as TKey)
      : undefined;

    const text = formatShareResultText({
      mode: state.mode,
      sectorId: isWeekly
        ? WEEKLY_SECTOR_ID
        : isDaily
          ? DAILY_SECTOR_ID
          : state.mode === 'classic'
            ? state.classicSectorId
            : state.sectorId,
      dailyDate: state.dailyDate,
      victory,
      stars,
      wave: displayWave,
      totalWaves,
      pathLen,
      mvpType: mvp?.type ?? null,
    });
    const urlMode = isDaily
      ? 'daily'
      : isEndless
        ? 'endless'
        : 'campaign';
    const shareUrl = buildShareUrl(window.location.href, urlMode);
    const btn = victory ? dom.btnVictoryShare : dom.btnGameOverShare;
    haptic('light');

    const model = buildShareCardModel({
      mode: state.mode,
      sectorId: sec.id,
      mapCode,
      mapName,
      difficulty: state.difficulty,
      victory,
      isEndless,
      dailyDate: state.dailyDate,
      weeklyWeek: state.weeklyWeek,
      weeklyStage: state.weeklyStage,
      weeklyMutatorLabel,
      stars,
      wave: displayWave,
      totalWaves,
      kills: state.kills,
      synergies: state.synergyTriggers,
      totalDamage: state.totalDamageDealt,
      mvpType: mvp?.type ?? null,
      mvpName: mvp ? towerName(mvp.type) : null,
      mvpDamage: mvp?.totalDamage ?? 0,
      mvpKills: mvp?.kills ?? 0,
      labels: {
        classic: tr('share.card.classic'),
        maze: tr('share.card.maze'),
        endless: tr('share.card.endless'),
        daily: tr('share.card.daily'),
        weekly: tr('share.card.weekly'),
        victory: tr('share.card.victory'),
        defeat: tr('share.card.defeat'),
        endlessEnd: tr('share.card.endlessEnd'),
        difficulty: tr(`diff.${state.difficulty}` as TKey),
        mvp: tr('summary.mvp'),
        noMvp: tr('share.card.noMvp'),
        wave: tr('hud.wave'),
        kills: tr('stat.kills'),
        synergies: tr('summary.synergies'),
        damage: tr('summary.totalDmg'),
        dmgShort: tr('unit.dmg'),
        killsShort: tr('share.card.killsShort'),
      },
    });

    void (async () => {
      try {
        const sprite = await loadTowerSpriteForCard(mvp?.type ?? null);
        const canvas = renderShareCardToCanvas(model, sprite);
        const blob = await canvasToPngBlob(canvas);
        if (blob) {
          const outcome = await shareOrDownloadResultCard({
            blob,
            filename: SHARE_CARD_FILENAME,
            title: 'Sector Zero',
            text,
          });
          if (outcome === 'shared') {
            flashShareBtn(btn, 'share.shared', true);
            enqueueNoticeToast('↗', '#38bdf8', tr('share.sharedToast'));
            return;
          }
          if (outcome === 'downloaded') {
            flashShareBtn(btn, 'share.saved', true);
            enqueueNoticeToast('↓', '#4ade80', tr('share.savedToast'));
            return;
          }
          if (outcome === 'cancelled') {
            return;
          }
        }
      } catch {
        // Fallback to text/URL share below
      }
      const fallbackOutcome = await telegram.shareResult(text, shareUrl);
      if (fallbackOutcome === 'clipboard') {
        flashShareBtn(btn, 'share.copied', true);
      } else if (fallbackOutcome === 'failed') {
        flashShareBtn(btn, 'share.failed', false);
      }
    })();
  }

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

  function getCurrentInterWaveDelay(): number {
    const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
    return getInterWaveDelaySec({
      wave: state.wave,
      phase: state.phase,
      sectorId: effectiveId,
      difficulty: state.difficulty,
      mode: state.mode,
      dailyDate: state.dailyDate,
      weeklyWeek: state.weeklyWeek,
      weeklyStage: state.weeklyStage,
    });
  }

  function cancelAutoWaveCountdown(): void {
    state.autoWaveTimer = 0;
    state.autoWaveCancelled = true;
  }

  function toggleAutoWave(): void {
    state.autoWave = !state.autoWave;
    saveAutoWavePref(state.autoWave);
    if (state.autoWave && state.phase === 'BUILD_READY') {
      const delay = getCurrentInterWaveDelay();
      state.autoWaveCancelled = false;
      state.autoWaveTimer = delay;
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
    refreshThreatBanner();
    updateHUD(dom, state, getLabBonuses());
    if (getTutorialStep(state) === 3) {
      tutorialSawStep3 = true;
    }
  }

  function openLabModal(): void {
    syncHubContentHosts(dom, 'modal');
    renderLabModal(dom, progress.loadCampaign());
    dom.labModal.classList.add('visible');
    haptic('light');
  }

  function closeLabModal(): void {
    dom.labModal.classList.remove('visible');
    if (state.screen === 'title') {
      syncHubContentHosts(dom, 'hub');
    }
  }

  function openContractsModal(): void {
    unseenContractsCount = 0;
    syncHubContentHosts(dom, 'modal');
    renderContractsModal(dom, progress.loadCampaign());
    refreshMenu();
    dom.contractsModal.classList.add('visible');
    haptic('light');
  }

  function closeContractsModal(): void {
    dom.contractsModal.classList.remove('visible');
    if (state.screen === 'title') {
      syncHubContentHosts(dom, 'hub');
    }
  }

  function openDirectiveModal(resetReroll = false): void {
    if (state.pendingDirectives.length === 0) return;
    if (resetReroll) {
      state.directiveRerollUsed = false;
    }
    cancelAutoWaveCountdown();
    const canReroll = canRerollDirectives(
      state.directiveRerollUsed,
      ads.isRewardedAvailable(),
      state.directives,
      state.pendingDirectives
    );
    if (canReroll) {
      trackAdOffered({ placement: 'reroll_directive' });
    }
    renderDirectiveModal(dom, state.pendingDirectives, canReroll);
    dom.directiveModal.classList.add('visible');
    haptic('medium');
  }

  function closeDirectiveModal(): void {
    dom.directiveModal.classList.remove('visible');
  }

  function openDirectivesListModal(): void {
    renderActiveDirectivesModal(dom, state.directives);
    dom.directivesListModal.classList.add('visible');
    haptic('light');
  }

  function closeDirectivesListModal(): void {
    dom.directivesListModal.classList.remove('visible');
  }

  function runCloudSync(): void {
    if (!progress.hasCloud) return;
    void progress.syncFromCloud().then(({ campaignChanged, missionChanged }) => {
      if (campaignChanged || missionChanged) {
        invalidateLabBonuses();
        const campaign = progress.loadCampaign();
        const saved = progress.loadMission();
        renderMenuScreen(
          dom,
          campaign,
          saved,
          activeSectorModeTab,
          activeHubTab,
          unseenContractsCount
        );
        refreshSectorScreen(campaign, saved);
        if (dom.labModal.classList.contains('visible') || (state.screen === 'title' && activeHubTab === 'lab')) {
          renderLabModal(dom, campaign);
        }
        if (
          dom.contractsModal.classList.contains('visible') ||
          (state.screen === 'title' && activeHubTab === 'contracts')
        ) {
          renderContractsModal(dom, campaign);
        }
      }
    });
  }

  const supportsNativePopover =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
  let wavePreviewPinned = false;
  let wavePreviewHoverTimer: ReturnType<typeof setTimeout> | null = null;

  function isWavePreviewOpen(): boolean {
    if (supportsNativePopover) {
      try {
        return dom.wavePreviewPopover.matches(':popover-open');
      } catch (_err) {
        return dom.wavePreviewPopover.classList.contains('is-open');
      }
    }
    return dom.wavePreviewPopover.classList.contains('is-open');
  }

  function clearWavePreviewHoverTimer(): void {
    if (wavePreviewHoverTimer !== null) {
      clearTimeout(wavePreviewHoverTimer);
      wavePreviewHoverTimer = null;
    }
  }

  function openWavePreviewPopover(): void {
    clearWavePreviewHoverTimer();
    if (state.screen !== 'playing' || state.phase === 'WAVE_COMBAT') return;
    if (dom.btnWavePreview.style.display === 'none') return;
    if (isWavePreviewOpen()) return;
    if (supportsNativePopover) {
      try {
        dom.wavePreviewPopover.showPopover();
      } catch (_err) {
        dom.wavePreviewPopover.classList.add('is-open');
      }
    } else {
      dom.wavePreviewPopover.classList.add('is-open');
    }
    dom.btnWavePreview.setAttribute('aria-expanded', 'true');
  }

  function closeWavePreviewPopover(): void {
    clearWavePreviewHoverTimer();
    wavePreviewPinned = false;
    if (supportsNativePopover) {
      try {
        if (dom.wavePreviewPopover.matches(':popover-open')) {
          dom.wavePreviewPopover.hidePopover();
        }
      } catch (_err) {
        // Ignore
      }
    }
    dom.wavePreviewPopover.classList.remove('is-open');
    dom.btnWavePreview.setAttribute('aria-expanded', 'false');
  }

  function scheduleWavePreviewClose(): void {
    if (wavePreviewPinned) return;
    clearWavePreviewHoverTimer();
    wavePreviewHoverTimer = setTimeout(() => {
      wavePreviewHoverTimer = null;
      if (!wavePreviewPinned) closeWavePreviewPopover();
    }, 160);
  }

  function setScreen(nextScreen: GameScreen): void {
    closeWavePreviewPopover();
    state.screen = nextScreen;
    applyScreenVisibility(dom, nextScreen);
    syncMusicForState();
    if (nextScreen === 'playing') {
      ads.notifyGameplayStart();
    } else {
      ads.notifyGameplayStop();
    }
    if (nextScreen === 'title') {
      dom.labModal.classList.remove('visible');
      dom.contractsModal.classList.remove('visible');
      dom.codexModal.classList.remove('visible');
      syncHubContentHosts(dom, 'hub');
      const campaign = progress.loadCampaign();
      if (activeHubTab === 'lab') {
        renderLabModal(dom, campaign);
      } else if (activeHubTab === 'contracts') {
        unseenContractsCount = 0;
        renderContractsModal(dom, campaign);
      }
      refreshMenu();
    } else if (nextScreen === 'sectors') {
      difficultyLockHint = '';
      sectorLockHint = '';
      refreshSectorScreen();
    }
  }

  function openDrawer(): void {
    state.drawerOpen = true;
    openDrawerUI(dom, state);
    updateUI();
    haptic('light');
  }

  function closeDrawer(): void {
    state.drawerOpen = false;
    closeDrawerUI(dom);
    updateUI();
  }

  function saveMissionState(): void {
    if (state.screen === 'gameover' || state.screen === 'victory' || state.lives <= 0) return;
    if (state.phase === 'WAVE_COMBAT') return;
    const isClassic = state.mode === 'classic';
    const payload: SavedMission = {
      mode: state.mode,
      sectorId: isWeeklyMission()
        ? WEEKLY_SECTOR_ID
        : isDailyMission()
          ? DAILY_SECTOR_ID
          : isClassic
            ? state.classicSectorId
            : state.sectorId,
      classicSectorId: isClassic ? state.classicSectorId : undefined,
      dailyDate: state.dailyDate,
      weeklyWeek: state.weeklyWeek,
      weeklyStage: state.weeklyStage,
      difficulty: state.difficulty,
      abilities: [...state.abilities],
      abilityCooldowns: {
        [state.abilities[0]]: Math.max(0, Math.ceil(state.abilityCooldowns[state.abilities[0]] ?? 0)),
        [state.abilities[1]]: Math.max(0, Math.ceil(state.abilityCooldowns[state.abilities[1]] ?? 0)),
      },
      reviveUsed: state.reviveUsed || undefined,
      phase: state.phase,
      wave: state.wave,
      lives: state.lives,
      maxLives: state.maxLives,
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
      draftLevels: state.draftLevels.slice(),
      draftIndex: state.draftIndex,
      directives: state.directives.slice(),
      pendingDirectives: state.pendingDirectives.slice(),
      earlyCalls: state.earlyCalls,
      soldTowersCount: state.soldTowersCount,
      abilitiesUsed: state.abilitiesUsed,
      classicEvolutionsCount: state.classicEvolutionsCount,
      barricades:
        state.mode === 'classic' && state.barricades.length > 0
          ? state.barricades
              .filter((b) => b.hp > 0)
              .map((b) => ({ c: b.c, r: b.r, tier: b.tier, hp: Math.ceil(b.hp) }))
          : undefined,
      barricadeCooldown:
        state.mode === 'classic' && state.barricadeCooldown > 0
          ? Math.ceil(state.barricadeCooldown)
          : undefined,
      synergyTriggers: state.synergyTriggers > 0 ? state.synergyTriggers : undefined,
      barricadesBuilt:
        state.mode === 'classic' && state.barricadesBuilt > 0 ? state.barricadesBuilt : undefined,
      upgradedEnergyBarricade:
        state.mode === 'classic' && state.upgradedEnergyBarricade ? true : undefined,
      defeatedBosses:
        state.defeatedBosses.length > 0 ? state.defeatedBosses.slice() : undefined,
      fusionsCount: state.fusionsCount,
      totalDamageDealt: Math.round(state.totalDamageDealt),
      draftStartPathLen: state.draftStartPathLen,
    };
    progress.saveMission(payload);
  }

  function startDailyClassic(dateStr?: string): void {
    progress.clearMission();
    const dailyDate = isValidUtcDateString(dateStr) ? dateStr : getUtcDateString();
    const daily = getDailyClassicSpec(dailyDate);
    invalidateLabBonuses();
    bountyCarry = 0;
    const bonuses = getLabBonuses();
    state.mode = 'classic';
    state.classicSectorId = daily.mapId;
    state.sectorId = DAILY_SECTOR_ID;
    state.classicPreviewTower = null;
    activeSectorModeTab = 'classic';
    classicSpawnCounter = 0;
    state.dailyDate = dailyDate;
    state.weeklyWeek = undefined;
    state.weeklyStage = undefined;
    state.difficulty = 'normal';
    state.abilities = [...selectedAbilities];
    state.abilityCooldowns = createZeroAbilityCooldowns();
    state.overclockTimer = 0;
    state.aegisShieldCharges = 0;
    state.aegisShieldTimer = 0;
    state.reviveUsed = false;
    state.directiveRerollUsed = false;
    state.phase = 'BUILD_READY';
    state.wave = 1;
    state.maxLives = getStartingMaxLives(state.difficulty, bonuses.maxLivesBonus);
    state.lives = state.maxLives;
    state.gold = daily.config.startGold + bonuses.startingGoldBonus;
    state.kills = 0;
    state.grid = createGridForClassicMap(daily.mapId);
    state.towers = [];
    state.barricades = [];
    state.barricadeCooldown = 0;
    state.distField = null;
    state.currentPath = [];
    state.draftQueue = [];
    state.draftLevels = [];
    state.draftIndex = 0;
    state.draftStack = [];
    state.draftStartPathLen = 0;
    state.directives = [];
    state.pendingDirectives = [];
    state.earlyCalls = 0;
    state.soldTowersCount = 0;
    state.abilitiesUsed = 0;
    state.classicEvolutionsCount = 0;
    state.synergyTriggers = 0;
    state.barricadesBuilt = 0;
    state.upgradedEnergyBarricade = false;
    state.defeatedBosses = [];
    tutorialSawStep3 = false;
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
    closeDrawer();
    closeDirectiveModal();
    closeDirectivesListModal();
    closeContractsModal();
    for (let i = 0; i < MAX_PARTICLES; i++) particlePool[i].active = false;
    for (let i = 0; i < MAX_FLOATING_TEXT; i++) floatPool[i].active = false;
    saveMissionState();
    trackLevelStart({ mode: 'classic', mapId: DAILY_SECTOR_ID, difficulty: state.difficulty });
    setScreen('playing');
    updateUI();
  }

  function startWeeklyStage(stageIndex?: number, weekKeyInput?: string): void {
    progress.clearMission();
    const weekKey = isValidIsoWeekKey(weekKeyInput) ? weekKeyInput : getUtcIsoWeekKey();
    const campaign = progress.loadCampaign();
    const wp =
      campaign.weeklyProgress && campaign.weeklyProgress.weekKey === weekKey
        ? campaign.weeklyProgress
        : undefined;
    const defaultStage = wp && wp.clearedStages < 3 ? wp.clearedStages : 0;
    const stageIdx = Math.max(0, Math.min(2, Math.floor(stageIndex ?? defaultStage)));
    const stageSpec = getWeeklyStageSpec(weekKey, stageIdx);
    invalidateLabBonuses();
    bountyCarry = 0;
    const bonuses = getLabBonuses();
    state.mode = 'classic';
    state.classicSectorId = stageSpec.mapId;
    state.sectorId = WEEKLY_SECTOR_ID;
    state.classicPreviewTower = null;
    activeSectorModeTab = 'classic';
    classicSpawnCounter = 0;
    state.dailyDate = undefined;
    state.weeklyWeek = weekKey;
    state.weeklyStage = stageIdx;
    state.difficulty = 'normal';
    state.abilities = [...selectedAbilities];
    state.abilityCooldowns = createZeroAbilityCooldowns();
    state.overclockTimer = 0;
    state.aegisShieldCharges = 0;
    state.aegisShieldTimer = 0;
    state.reviveUsed = false;
    state.directiveRerollUsed = false;
    state.phase = 'BUILD_READY';
    state.wave = 1;
    state.maxLives = getStartingMaxLives(state.difficulty, bonuses.maxLivesBonus);
    state.lives = state.maxLives;
    state.gold = stageSpec.config.startGold + bonuses.startingGoldBonus;
    state.kills = 0;
    state.grid = createGridForClassicMap(stageSpec.mapId);
    state.towers = [];
    state.barricades = [];
    state.barricadeCooldown = 0;
    state.distField = null;
    state.currentPath = [];
    state.draftQueue = [];
    state.draftLevels = [];
    state.draftIndex = 0;
    state.draftStack = [];
    state.draftStartPathLen = 0;
    state.directives = [];
    state.pendingDirectives = [];
    state.earlyCalls = 0;
    state.soldTowersCount = 0;
    state.abilitiesUsed = 0;
    state.classicEvolutionsCount = 0;
    state.synergyTriggers = 0;
    state.barricadesBuilt = 0;
    state.upgradedEnergyBarricade = false;
    state.defeatedBosses = [];
    tutorialSawStep3 = false;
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
    closeDrawer();
    closeDirectiveModal();
    closeDirectivesListModal();
    closeContractsModal();
    for (let i = 0; i < MAX_PARTICLES; i++) particlePool[i].active = false;
    for (let i = 0; i < MAX_FLOATING_TEXT; i++) floatPool[i].active = false;
    saveMissionState();
    trackLevelStart({ mode: 'classic', mapId: WEEKLY_SECTOR_ID, difficulty: state.difficulty });
    setScreen('playing');
    updateUI();
  }

  function startSector(sectorId: number): void {
    if (sectorId === WEEKLY_SECTOR_ID) {
      startWeeklyStage();
      return;
    }
    if (sectorId === DAILY_SECTOR_ID) {
      startDailyClassic();
      return;
    }
    progress.clearMission();
    const dailyDate = undefined;
    const sec = getMissionSectorConfig(sectorId, 'maze', dailyDate);
    invalidateLabBonuses();
    bountyCarry = 0;
    const bonuses = getLabBonuses();
    state.mode = 'maze';
    state.classicSectorId = 1;
    state.classicPreviewTower = null;
    activeSectorModeTab = 'maze';
    classicSpawnCounter = 0;
    state.sectorId = sec.id;
    state.dailyDate = dailyDate;
    state.weeklyWeek = undefined;
    state.weeklyStage = undefined;
    state.difficulty = selectedDifficulty;
    state.abilities = [...selectedAbilities];
    state.abilityCooldowns = createZeroAbilityCooldowns();
    state.overclockTimer = 0;
    state.aegisShieldCharges = 0;
    state.aegisShieldTimer = 0;
    state.reviveUsed = false;
    state.directiveRerollUsed = false;
    state.phase = 'BUILD_DRAFT';
    state.wave = 1;
    state.maxLives = getStartingMaxLives(state.difficulty, bonuses.maxLivesBonus);
    state.lives = state.maxLives;
    state.gold = sec.startGold + bonuses.startingGoldBonus;
    state.kills = 0;
    state.grid = createGridForSector(sec.id, dailyDate);
    state.towers = [];
    state.barricades = [];
    state.barricadeCooldown = 0;
    state.draftQueue = rollDraftQueue();
    state.draftLevels = rollDraftLevels(bonuses);
    state.draftIndex = 0;
    state.draftStack = [];
    state.directives = [];
    state.pendingDirectives = [];
    state.earlyCalls = 0;
    state.soldTowersCount = 0;
    state.abilitiesUsed = 0;
    state.classicEvolutionsCount = 0;
    state.synergyTriggers = 0;
    state.barricadesBuilt = 0;
    state.upgradedEnergyBarricade = false;
    state.defeatedBosses = [];
    tutorialSawStep3 = false;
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
    closeDrawer();
    closeDirectiveModal();
    closeDirectivesListModal();
    closeContractsModal();
    for (let i = 0; i < MAX_PARTICLES; i++) particlePool[i].active = false;
    for (let i = 0; i < MAX_FLOATING_TEXT; i++) floatPool[i].active = false;
    refreshPath();
    state.draftStartPathLen = Math.max(0, state.currentPath.length - 1);
    saveMissionState();
    trackLevelStart({ mode: 'maze', mapId: sec.id, difficulty: state.difficulty });
    setScreen('playing');
    updateUI();
  }

  function startClassicMap(mapId: number): void {
    progress.clearMission();
    const map = getClassicMapConfig(mapId);
    invalidateLabBonuses();
    bountyCarry = 0;
    const bonuses = getLabBonuses();
    state.mode = 'classic';
    state.classicSectorId = map.id;
    state.sectorId = map.id;
    state.classicPreviewTower = null;
    activeSectorModeTab = 'classic';
    classicSpawnCounter = 0;
    state.dailyDate = undefined;
    state.weeklyWeek = undefined;
    state.weeklyStage = undefined;
    state.difficulty = selectedDifficulty;
    state.abilities = [...selectedAbilities];
    state.abilityCooldowns = createZeroAbilityCooldowns();
    state.overclockTimer = 0;
    state.aegisShieldCharges = 0;
    state.aegisShieldTimer = 0;
    state.reviveUsed = false;
    state.directiveRerollUsed = false;
    state.phase = 'BUILD_READY';
    state.wave = 1;
    state.maxLives = getStartingMaxLives(state.difficulty, bonuses.maxLivesBonus);
    state.lives = state.maxLives;
    state.gold = map.startGold + bonuses.startingGoldBonus;
    state.kills = 0;
    state.grid = createGridForClassicMap(map.id);
    state.towers = [];
    state.barricades = [];
    state.barricadeCooldown = 0;
    state.distField = null;
    state.currentPath = [];
    state.draftQueue = [];
    state.draftLevels = [];
    state.draftIndex = 0;
    state.draftStack = [];
    state.draftStartPathLen = 0;
    state.directives = [];
    state.pendingDirectives = [];
    state.earlyCalls = 0;
    state.soldTowersCount = 0;
    state.abilitiesUsed = 0;
    state.classicEvolutionsCount = 0;
    state.synergyTriggers = 0;
    state.barricadesBuilt = 0;
    state.upgradedEnergyBarricade = false;
    state.defeatedBosses = [];
    tutorialSawStep3 = false;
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
    closeDrawer();
    closeDirectiveModal();
    closeDirectivesListModal();
    closeContractsModal();
    for (let i = 0; i < MAX_PARTICLES; i++) particlePool[i].active = false;
    for (let i = 0; i < MAX_FLOATING_TEXT; i++) floatPool[i].active = false;
    saveMissionState();
    trackLevelStart({ mode: 'classic', mapId: map.id, difficulty: state.difficulty });
    setScreen('playing');
    updateUI();
  }

  function resumeSavedMission(saved: SavedMission): void {
    const isClassic = saved.mode === 'classic';
    const resumedWeeklyWeek =
      isClassic && saved.weeklyWeek && isValidIsoWeekKey(saved.weeklyWeek)
        ? saved.weeklyWeek
        : undefined;
    const resumedWeeklyStage = resumedWeeklyWeek
      ? Math.max(0, Math.min(2, Math.floor(saved.weeklyStage ?? 0)))
      : undefined;
    const resumedDailyDate =
      !resumedWeeklyWeek && saved.dailyDate && isValidUtcDateString(saved.dailyDate)
        ? saved.dailyDate
        : !isClassic && saved.sectorId === DAILY_SECTOR_ID
          ? getUtcDateString()
          : undefined;
    state.mode = isClassic ? 'classic' : 'maze';
    state.weeklyWeek = resumedWeeklyWeek;
    state.weeklyStage = resumedWeeklyStage;
    state.dailyDate = resumedDailyDate;
    if (isClassic && resumedWeeklyWeek) {
      state.classicSectorId = getWeeklyStageSpec(resumedWeeklyWeek, resumedWeeklyStage ?? 0).mapId;
      state.sectorId = WEEKLY_SECTOR_ID;
    } else if (isClassic && resumedDailyDate) {
      state.classicSectorId = getDailyClassicSpec(resumedDailyDate).mapId;
      state.sectorId = DAILY_SECTOR_ID;
    } else {
      state.classicSectorId = isClassic
        ? getClassicMapConfig(saved.classicSectorId ?? saved.sectorId).id
        : 1;
      state.sectorId = isClassic
        ? state.classicSectorId
        : typeof saved.sectorId === 'number'
          ? saved.sectorId
          : 1;
    }
    activeSectorModeTab = state.mode;
    state.classicPreviewTower = null;
    classicSpawnCounter = 0;
    state.difficulty = isDifficultyId(saved.difficulty) ? saved.difficulty : 'normal';
    state.abilities = sanitizeAbilityLoadout(saved.abilities);
    const restoredCds = createZeroAbilityCooldowns();
    if (saved.abilityCooldowns && typeof saved.abilityCooldowns === 'object') {
      for (const abId of state.abilities) {
        const raw = saved.abilityCooldowns[abId];
        if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
          restoredCds[abId] = Math.min(120, raw);
        }
      }
    }
    state.abilityCooldowns = restoredCds;
    state.overclockTimer = 0;
    state.aegisShieldCharges = 0;
    state.aegisShieldTimer = 0;
    state.reviveUsed = Boolean(saved.reviveUsed);
    state.directiveRerollUsed = false;
    state.phase = isClassic ? 'BUILD_READY' : saved.phase || 'BUILD_DRAFT';
    state.wave = saved.wave || 1;
    state.maxLives =
      typeof saved.maxLives === 'number' && Number.isFinite(saved.maxLives) && saved.maxLives > 0
        ? Math.round(saved.maxLives)
        : MAX_LIVES;
    state.lives = Math.min(state.maxLives, saved.lives || state.maxLives);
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
    invalidateLabBonuses();
    bountyCarry = 0;
    const restoredBarricadeHpMul = 1 + getLabBonuses().barricadeHpBonus;
    if (isClassic) {
      const classicMap = getClassicMapConfig(state.classicSectorId);
      state.barricades = Array.isArray(saved.barricades)
        ? saved.barricades
            .filter(
              (b) =>
                isClassicRoadTile(classicMap, b.c, b.r) &&
                b.tier in BARRICADE_DEFS &&
                typeof b.hp === 'number' &&
                Number.isFinite(b.hp) &&
                b.hp > 0
            )
            .map((b) => {
              const maxHp = getBarricadeMaxHp(b.tier, restoredBarricadeHpMul);
              return {
                c: b.c,
                r: b.r,
                tier: b.tier,
                hp: Math.max(1, Math.min(maxHp, b.hp)),
                maxHp,
                hitFlash: 0,
              };
            })
        : [];
      state.barricadeCooldown =
        typeof saved.barricadeCooldown === 'number' &&
        Number.isFinite(saved.barricadeCooldown) &&
        saved.barricadeCooldown > 0
          ? Math.min(60, saved.barricadeCooldown)
          : 0;
      state.draftQueue = [];
      state.draftLevels = [];
      state.draftIndex = 0;
      state.draftStack = [];
      state.distField = null;
      state.currentPath = [];
      state.draftStartPathLen = 0;
    } else {
      state.barricades = [];
      state.barricadeCooldown = 0;
      state.draftQueue =
        Array.isArray(saved.draftQueue) && saved.draftQueue.length === PODS_PER_DRAFT
          ? saved.draftQueue.slice()
          : state.sectorId === DAILY_SECTOR_ID && state.dailyDate
            ? rollDailyDraftQueue(state.dailyDate, state.wave)
            : rollDraftQueue();
      state.draftLevels =
        Array.isArray(saved.draftLevels) && saved.draftLevels.length === PODS_PER_DRAFT
          ? saved.draftLevels.map((lv) => (lv === 2 ? 2 : 1))
          : new Array<number>(PODS_PER_DRAFT).fill(1);
      state.draftIndex = typeof saved.draftIndex === 'number' ? saved.draftIndex : 0;
      state.draftStack = state.towers.filter((t) => t.isTemp).map((t) => ({ c: t.c, r: t.r }));
    }
    state.directives = Array.isArray(saved.directives) ? saved.directives.slice() : [];
    state.pendingDirectives = Array.isArray(saved.pendingDirectives)
      ? saved.pendingDirectives.slice()
      : [];
    state.earlyCalls =
      typeof saved.earlyCalls === 'number' && Number.isFinite(saved.earlyCalls)
        ? Math.max(0, Math.round(saved.earlyCalls))
        : 0;
    state.soldTowersCount =
      typeof saved.soldTowersCount === 'number' && Number.isFinite(saved.soldTowersCount)
        ? Math.max(0, Math.round(saved.soldTowersCount))
        : 0;
    state.abilitiesUsed =
      typeof saved.abilitiesUsed === 'number' && Number.isFinite(saved.abilitiesUsed)
        ? Math.max(0, Math.round(saved.abilitiesUsed))
        : 0;
    state.classicEvolutionsCount =
      typeof saved.classicEvolutionsCount === 'number' && Number.isFinite(saved.classicEvolutionsCount)
        ? Math.max(0, Math.round(saved.classicEvolutionsCount))
        : 0;
    state.synergyTriggers =
      typeof saved.synergyTriggers === 'number' && Number.isFinite(saved.synergyTriggers)
        ? Math.max(0, Math.round(saved.synergyTriggers))
        : 0;
    state.barricadesBuilt =
      isClassic &&
      typeof saved.barricadesBuilt === 'number' &&
      Number.isFinite(saved.barricadesBuilt)
        ? Math.max(0, Math.round(saved.barricadesBuilt))
        : 0;
    state.upgradedEnergyBarricade = isClassic && saved.upgradedEnergyBarricade === true;
    state.defeatedBosses = Array.isArray(saved.defeatedBosses)
      ? saved.defeatedBosses.filter((k) => BOSS_KINDS.includes(k))
      : [];
    tutorialSawStep3 = false;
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
    closeDrawer();
    closeDirectivesListModal();
    closeContractsModal();
    if (!isClassic) {
      refreshPath();
      state.draftStartPathLen =
        typeof saved.draftStartPathLen === 'number' && Number.isFinite(saved.draftStartPathLen)
          ? Math.max(0, Math.round(saved.draftStartPathLen))
          : Math.max(0, state.currentPath.length - 1);
    }
    setScreen('playing');
    if (state.pendingDirectives.length > 0) {
      openDirectiveModal();
    } else {
      closeDirectiveModal();
    }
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
    const level = state.draftLevels[state.draftIndex] === 2 ? 2 : 1;
    state.grid[r][c] = CELL_TEMP;
    state.towers.push({
      c,
      r,
      type,
      level,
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
    spawnParticles(c + 0.5, r + 0.5, level >= 2 ? '#fde047' : TOWER_DEFS[type].color, level >= 2 ? 16 : 12, 2.3);
    if (level >= 2) {
      spawnFloatingText(c + 0.5, r + 0.15, tr('tag.mk', { n: 2 }), '#fde047');
    }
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
    state.autoWaveTimer = state.autoWave ? getCurrentInterWaveDelay() : 0;
    state.selectedCell = { c: chosen.c, r: chosen.r };
    refreshPath();
    spawnParticles(chosen.c + 0.5, chosen.r + 0.5, TOWER_DEFS[chosen.type].color, 16, 3.0);
    haptic('medium');
    audio.sfxKeep();
    checkContracts('wave_clear');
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
    if (typeof t.investedGold === 'number' && Number.isFinite(t.investedGold)) {
      t.investedGold += stats.nextUpgradeCost;
    }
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
    const wallCost = getEffectiveWallRemoveCost(getLabBonuses());
    if (state.gold < wallCost) return;

    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    state.gold -= wallCost;
    state.grid[r][c] = CELL_EMPTY;
    state.selectedCell = null;
    refreshPath();
    spawnParticles(c + 0.5, r + 0.5, '#94a3b8', 10, 2.1);
    haptic('light');
    audio.sfxSalvage();
    saveMissionState();
    updateUI();
  }

  function handleBuyClassicTower(type: BaseElement): void {
    if (state.mode !== 'classic' || !state.selectedCell) return;
    if (isWeeklyMission() && !isTowerAllowedInWeekly(type, state.weeklyWeek)) {
      haptic('error');
      audio.sfxError();
      return;
    }
    const { c, r } = state.selectedCell;
    const map = getClassicMapConfig(state.classicSectorId);
    const pad = getClassicBuildPad(map, c, r);
    if (!pad || isClassicDebrisBlocked(state.grid, pad) || getTowerAt(c, r)) return;
    const res = buyClassicTower(state.grid, state.towers, c, r, type, state.gold);
    if (!res) {
      haptic('error');
      audio.sfxError();
      return;
    }
    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    state.gold = res.nextGold;
    state.classicPreviewTower = null;
    state.selectedCell = { c, r };
    spawnParticles(c + 0.5, r + 0.5, TOWER_DEFS[type].color, 12, 2.2);
    spawnFloatingText(c + 0.5, r + 0.2, `-${res.cost}${tr('unit.gold')}`, '#fde047');
    haptic('light');
    audio.sfxPlace();
    saveMissionState();
    updateUI();
  }

  function handleClearClassicDebris(): void {
    if (state.mode !== 'classic' || !state.selectedCell) return;
    const { c, r } = state.selectedCell;
    const map = getClassicMapConfig(state.classicSectorId);
    const pad = getClassicBuildPad(map, c, r);
    if (!pad || !isClassicDebrisBlocked(state.grid, pad)) return;
    const res = clearClassicDebris(state.grid, pad, state.gold);
    if (!res) {
      haptic('error');
      audio.sfxError();
      return;
    }
    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    state.gold = res.nextGold;
    state.selectedCell = { c, r };
    const color =
      res.revealedType === 'high_ground'
        ? '#34d399'
        : res.revealedType === 'low_ground'
          ? '#f59e0b'
          : res.revealedType === 'overcharge'
            ? '#38bdf8'
            : '#f59e0b';
    spawnParticles(c + 0.5, r + 0.5, color, 16, 2.5);
    spawnFloatingText(c + 0.5, r + 0.2, `-${res.cost}${tr('unit.gold')}`, '#fde047');
    haptic('light');
    audio.sfxDebrisClear();
    saveMissionState();
    updateUI();
  }

  function handlePlaceBarricade(tier: BarricadeTier): void {
    if (state.mode !== 'classic' || !state.selectedCell) return;
    const { c, r } = state.selectedCell;
    const map = getClassicMapConfig(state.classicSectorId);
    const barMods = isWeeklyMission()
      ? getWeeklyBarricadeModifiers(state.weeklyWeek)
      : { limitBonus: 0, costMul: 1 };
    const bonuses = getLabBonuses();
    const res = placeBarricade(
      map,
      state.barricades,
      c,
      r,
      tier,
      state.gold,
      state.barricadeCooldown,
      {
        maxBonus: barMods.limitBonus,
        costMul: barMods.costMul,
        hpMul: 1 + bonuses.barricadeHpBonus,
        cooldownMul: 1 - bonuses.barricadeCooldownReduction,
      }
    );
    if (!res) {
      haptic('error');
      audio.sfxError();
      return;
    }
    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    state.gold = res.nextGold;
    state.barricadeCooldown = res.nextCooldown;
    state.barricadesBuilt += 1;
    spawnParticles(c + 0.5, r + 0.5, BARRICADE_DEFS[tier].color, 14, 2.4);
    spawnFloatingText(c + 0.5, r + 0.2, `-${res.cost}${tr('unit.gold')}`, '#fde047');
    haptic('light');
    audio.sfxPlace();
    saveMissionState();
    updateUI();
  }

  function handleUpgradeBarricade(): void {
    if (state.mode !== 'classic' || !state.selectedCell) return;
    const b = getBarricadeAt(state.barricades, state.selectedCell.c, state.selectedCell.r);
    if (!b) return;
    const costMul = isWeeklyMission() ? getWeeklyBarricadeModifiers(state.weeklyWeek).costMul : 1;
    const res = upgradeBarricade(b, state.gold, costMul, 1 + getLabBonuses().barricadeHpBonus);
    if (!res) {
      haptic('error');
      audio.sfxError();
      return;
    }
    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    state.gold = res.nextGold;
    if (res.nextTier === 'energy') {
      state.upgradedEnergyBarricade = true;
    }
    spawnParticles(b.c + 0.5, b.r + 0.5, BARRICADE_DEFS[res.nextTier].color, 16, 2.6);
    spawnFloatingText(b.c + 0.5, b.r + 0.2, `-${res.cost}${tr('unit.gold')}`, '#fde047');
    haptic('medium');
    audio.sfxUpgrade();
    saveMissionState();
    updateUI();
  }

  function handleRepairBarricade(): void {
    if (state.mode !== 'classic' || !state.selectedCell) return;
    const b = getBarricadeAt(state.barricades, state.selectedCell.c, state.selectedCell.r);
    if (!b) return;
    const costMul = isWeeklyMission() ? getWeeklyBarricadeModifiers(state.weeklyWeek).costMul : 1;
    const res = repairBarricade(b, state.gold, costMul);
    if (!res) {
      haptic('error');
      audio.sfxError();
      return;
    }
    state.gold = res.nextGold;
    spawnParticles(b.c + 0.5, b.r + 0.5, '#4ade80', 12, 2.2);
    spawnFloatingText(b.c + 0.5, b.r + 0.2, `-${res.cost}${tr('unit.gold')}`, '#4ade80');
    haptic('light');
    audio.sfxUpgrade();
    saveMissionState();
    updateUI();
  }

  function handleRemoveBarricade(): void {
    if (state.mode !== 'classic' || !state.selectedCell) return;
    const { c, r } = state.selectedCell;
    const fullRefund = isPreFirstWave(state.wave, state.phase);
    const costMul = isWeeklyMission() ? getWeeklyBarricadeModifiers(state.weeklyWeek).costMul : 1;
    const res = removeBarricade(state.barricades, c, r, fullRefund, costMul);
    if (!res) return;
    state.gold += res.refund;
    spawnParticles(c + 0.5, r + 0.5, '#fbbf24', 12, 2.2);
    spawnFloatingText(c + 0.5, r + 0.2, `+${res.refund}${tr('unit.gold')}`, '#fbbf24');
    haptic('light');
    audio.sfxSell();
    saveMissionState();
    updateUI();
  }

  function handleEvolveClassicTower(targetId: FusionId): void {
    if (state.mode !== 'classic' || !state.selectedCell) return;
    const { c, r } = state.selectedCell;
    const tower = getTowerAt(c, r);
    if (!tower || tower.isTemp || TOWER_DEFS[tower.type].tier !== 1) return;
    const res = evolveClassicTower(
      tower,
      targetId,
      state.gold,
      getDirectiveMods().fusionBonusGold,
      getLabBonuses().fusionGoldBonus
    );
    if (!res) {
      haptic('error');
      audio.sfxError();
      return;
    }
    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    state.gold = res.nextGold;
    state.fusionsCount += 1;
    state.classicEvolutionsCount += 1;
    spawnParticles(c + 0.5, r + 0.5, TOWER_DEFS[targetId].color, 24, 3.5);
    spawnFloatingText(
      c + 0.5,
      r + 0.1,
      towerShort(targetId).toUpperCase(),
      TOWER_DEFS[targetId].color
    );
    const refundPlusBonus = res.upgradeRefund + res.labBonus;
    if (refundPlusBonus > 0) {
      spawnFloatingText(c + 0.5, r - 0.18, `+${refundPlusBonus}${tr('unit.gold')}`, '#fbbf24');
    }
    haptic('medium');
    audio.sfxFuse();
    checkContracts('wave_clear');
    saveMissionState();
    updateUI();
  }

  function handleSellSelectedTower(): void {
    if (!state.selectedCell) return;
    if (state.mode !== 'classic' && state.phase === 'WAVE_COMBAT') return;
    const { c, r } = state.selectedCell;
    const idx = state.towers.findIndex((tw) => tw.c === c && tw.r === r);
    if (idx === -1) return;
    const tower = state.towers[idx];
    if (tower.isTemp) return;

    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    const fullRefund = isPreFirstWave(state.wave, state.phase);
    const refund = getTowerSellValue(
      tower,
      getLabBonuses().sellRefundBonus,
      state.mode,
      fullRefund
    );
    state.towers.splice(idx, 1);
    state.grid[r][c] = CELL_EMPTY;
    state.gold += refund;
    state.soldTowersCount += 1;
    state.selectedCell = null;
    if (state.mode !== 'classic') {
      refreshPath();
    }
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
    if (!t || t.isTemp || t.type === 'seismic_thumper') return;
    t.priority = nextTargetPriority(t.priority);
    haptic('light');
    audio.sfxClick();
    saveMissionState();
    updateUI();
  }

  function handleActivateAbilitySlot(slotIdx: 0 | 1): void {
    if (
      state.screen !== 'playing' ||
      dom.codexModal.classList.contains('visible') ||
      dom.settingsModal.classList.contains('visible') ||
      dom.labModal.classList.contains('visible') ||
      dom.contractsModal.classList.contains('visible') ||
      dom.directiveModal.classList.contains('visible') ||
      dom.directivesListModal.classList.contains('visible')
    ) {
      return;
    }
    const id = state.abilities[slotIdx];
    const aliveEnemies = state.enemies.filter((e) => !e.dead).length;
    if (
      !canActivateAbility({
        id,
        phase: state.phase,
        cooldown: state.abilityCooldowns[id] ?? 0,
        aliveEnemies,
      })
    ) {
      return;
    }
    const bonuses = getLabBonuses();
    const dirMods = getDirectiveMods();
    state.abilityCooldowns[id] = getAbilityCooldown(id, bonuses);
    state.abilitiesUsed += 1;

    if (id === 'emp') {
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
      const initialCount = state.enemies.length;
      for (let i = 0; i < initialCount; i++) {
        const e = state.enemies[i];
        if (e.dead) continue;
        const froze = applyFreezeToEnemy(e, EMP_FREEZE_SEC + dirMods.empFreezeBonusSec);
        if (!froze && isBossKind(e.kind)) {
          spawnFloatingText(e.x, e.y - 0.52, tr('float.resist'), '#7dd3fc');
        }
        damageEnemy(e, EMP_BASE_DMG + state.wave * EMP_WAVE_DMG_STEP, '#38bdf8');
        spawnParticles(e.x, e.y, '#38bdf8', 5, 2.2);
      }
      spawnFloatingText(COLS / 2, ROWS / 2, tr('emp.pulse'), '#38bdf8');
      haptic('medium');
      audio.sfxEmp();
    } else if (id === 'overclock') {
      state.overclockTimer = OVERCLOCK_DURATION_SEC;
      for (let i = 0; i < state.towers.length; i++) {
        const t = state.towers[i];
        if (!t.isTemp) {
          spawnParticles(t.c + 0.5, t.r + 0.5, '#facc15', 5, 1.8);
        }
      }
      spawnFloatingText(COLS / 2, ROWS / 2, tr('float.overclock'), '#facc15');
      haptic('medium');
      audio.sfxOverclock();
    } else if (id === 'supply_drop') {
      const dropGold = getSupplyDropGold(state.phase);
      state.gold += dropGold;
      spawnParticles(COLS / 2, ROWS / 2, '#fbbf24', 14, 2.8);
      spawnFloatingText(COLS / 2, ROWS / 2 - 0.4, tr('float.supplyDrop', { n: dropGold }), '#fbbf24');
      haptic('medium');
      audio.sfxSupplyDrop();
    } else if (id === 'aegis_pulse') {
      state.aegisShieldCharges = AEGIS_SHIELD_CHARGES;
      state.aegisShieldTimer = AEGIS_DURATION_SEC;
      const exits =
        state.mode === 'classic'
          ? getUniqueClassicExits(getClassicMapConfig(state.classicSectorId))
          : [EXIT];
      for (const ex of exits) {
        state.effects.push({
          type: 'ring',
          x: ex.c + 0.5,
          y: ex.r + 0.5,
          maxRadius: 2.6,
          color: '#22d3ee',
          life: 0.45,
          maxLife: 0.45,
        });
      }
      const primaryExit = exits[0] ?? EXIT;
      spawnFloatingText(
        primaryExit.c + 0.5,
        primaryExit.r - 0.3,
        tr('float.aegis', { n: AEGIS_SHIELD_CHARGES }),
        '#22d3ee'
      );
      haptic('medium');
      audio.sfxAegis();
    }
    if (state.phase !== 'WAVE_COMBAT') {
      saveMissionState();
    }
    checkContracts('wave_clear');
    updateUI();
  }

  function handleFusion(recipeId: FusionId): void {
    if (state.mode === 'classic' || state.phase === 'WAVE_COMBAT') return;
    const result = applyFusion(state.grid, state.towers, recipeId, getSelectedHostKey(state));
    if (!result) return;
    if (state.phase === 'BUILD_READY') cancelAutoWaveCountdown();
    state.fusionsCount += 1;
    const totalRefund =
      result.refundGold + getLabBonuses().fusionGoldBonus + getDirectiveMods().fusionBonusGold;
    if (totalRefund > 0) {
      state.gold += totalRefund;
      spawnFloatingText(
        result.host.c + 0.5,
        result.host.r - 0.15,
        `+${totalRefund}${tr('unit.gold')}`,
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
    if (state.sectorId === 1 && !state.tutorialDone) {
      completeTutorial();
    }
    checkContracts('wave_clear');
    saveMissionState();
    updateUI();
  }

  function handleSelectDirective(id: DirectiveId): void {
    if (!state.pendingDirectives.includes(id) || state.directives.includes(id)) return;
    state.directives.push(id);
    state.pendingDirectives = [];
    closeDirectiveModal();
    if (id === 'emp_surge') {
      state.abilityCooldowns.emp = 0;
      spawnFloatingText(COLS / 2, ROWS / 2, tr('emp.ready'), '#7dd3fc');
    } else if (id === 'field_repair') {
      const healed = Math.min(state.maxLives - state.lives, FIELD_REPAIR_IMMEDIATE_LIVES);
      state.lives = Math.min(state.maxLives, state.lives + FIELD_REPAIR_IMMEDIATE_LIVES);
      if (healed > 0) {
        const primaryExit = getPrimaryExitPoint();
        spawnFloatingText(primaryExit.c + 0.5, primaryExit.r - 0.1, `+${healed} ❤`, '#4ade80');
      }
    }
    if (state.mode === 'classic' && state.phase === 'BUILD_READY' && state.autoWave) {
      state.autoWaveCancelled = false;
      state.autoWaveTimer = getCurrentInterWaveDelay();
    }
    haptic('medium');
    audio.sfxUpgrade();
    saveMissionState();
    updateUI();
  }

  function handleEarlyWaveCall(): void {
    const sec = getActiveSectorConfig();
    const isDaily = isDailyMission();
    const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
    const aliveEnemies = state.enemies.filter((e) => !e.dead).length;
    const totalWaves = getEffectiveTotalWaves(sec, state.difficulty);
    if (
      !canCallWaveEarly({
        phase: state.phase,
        spawnQueueLength: state.spawnQueue.length,
        aliveEnemies,
        wave: state.wave,
        sectorId: isWeeklyMission() ? WEEKLY_SECTOR_ID : isDaily ? DAILY_SECTOR_ID : effectiveId,
        totalWaves,
        pendingDirectivesCount: state.pendingDirectives.length,
        takenDirectives: state.directives,
      })
    ) {
      return;
    }
    const bonus = getEffectiveEarlyWaveBonus(aliveEnemies, getLabBonuses());
    state.gold += bonus;
    state.earlyCalls += 1;
    if (state.mode !== 'classic' && sec.id === 0) saveEndlessProgress(state.wave);
    dismissActiveThreatBanner();
    state.wave += 1;
    state.spawnQueue.push(
      ...buildWaveQueue(
        state.wave,
        effectiveId,
        state.difficulty,
        state.mode,
        state.dailyDate,
        state.weeklyWeek,
        state.weeklyStage
      )
    );
    if (state.spawnTimer <= 0) state.spawnTimer = 0.25;
    const isBoss = sec.id !== 0 ? state.wave === totalWaves : state.wave % 5 === 0;
    const isAir = isAirWave(
      state.wave,
      effectiveId,
      state.mode,
      state.difficulty,
      state.dailyDate,
      state.weeklyWeek,
      state.weeklyStage
    );
    const portal = getPrimaryPortalPoint();
    spawnFloatingText(portal.c + 0.5, portal.r + 0.6, tr('float.earlyWave', { n: bonus }), '#fbbf24');
    haptic(isBoss ? 'warning' : 'medium');
    audio.sfxWaveStart(isAir, isBoss);
    syncMusicForState();
    checkContracts('wave_clear');
    updateUI();
  }

  function startWave(): void {
    if (state.phase !== 'BUILD_READY') return;
    closeWavePreviewPopover();
    if (state.mode !== 'classic' && state.sectorId === 1 && !state.tutorialDone && tutorialSawStep3) {
      completeTutorial();
    }
    dismissActiveThreatBanner();
    const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
    state.autoWaveTimer = 0;
    state.autoWaveCancelled = false;
    state.phase = 'WAVE_COMBAT';
    state.previewCell = null;
    state.classicPreviewTower = null;
    classicSpawnCounter = 0;
    state.spawnQueue = buildWaveQueue(
      state.wave,
      effectiveId,
      state.difficulty,
      state.mode,
      state.dailyDate,
      state.weeklyWeek,
      state.weeklyStage
    );
    state.spawnTimer = 0.25;
    const sec = getActiveSectorConfig();
    const totalWaves = getEffectiveTotalWaves(sec, state.difficulty);
    const isBoss = sec.id !== 0 ? state.wave === totalWaves : state.wave % 5 === 0;
    const isAir = isAirWave(
      state.wave,
      effectiveId,
      state.mode,
      state.difficulty,
      state.dailyDate,
      state.weeklyWeek,
      state.weeklyStage
    );
    haptic(isBoss ? 'warning' : 'medium');
    audio.sfxWaveStart(isAir, isBoss);
    syncMusicForState();
    updateUI();
  }

  function handleGridTap(c: number, r: number): void {
    if (
      state.screen !== 'playing' ||
      state.drawerOpen ||
      state.pendingDirectives.length > 0 ||
      dom.labModal.classList.contains('visible') ||
      dom.contractsModal.classList.contains('visible') ||
      dom.directiveModal.classList.contains('visible') ||
      dom.directivesListModal.classList.contains('visible')
    ) {
      return;
    }

    const cellVal = state.grid[r][c];
    const tappedTower = getTowerAt(c, r);

    if (state.mode === 'classic') {
      state.classicPreviewTower = null;
      const map = getClassicMapConfig(state.classicSectorId);
      const pad = getClassicBuildPad(map, c, r);
      if (tappedTower || pad || cellVal === CELL_OBSTACLE || isClassicRoadTile(map, c, r)) {
        state.selectedCell = { c, r };
        haptic('light');
      } else {
        state.selectedCell = null;
      }
      updateUI();
      return;
    }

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
  function spawnEnemy(
    spec: EnemySpec,
    at?: { x: number; y: number; heading: number; pathIndex?: number; waypointIndex?: number }
  ): void {
    const isClassic = state.mode === 'classic';
    let initX = SPAWN.c + 0.5;
    let initY = SPAWN.r + 0.5;
    let initHeading = Math.PI / 2;
    let pathIndex: number | undefined;
    let waypointIndex: number | undefined;

    if (isClassic) {
      if (at) {
        initX = at.x;
        initY = at.y;
        initHeading = at.heading;
        pathIndex = at.pathIndex ?? 0;
        waypointIndex = at.waypointIndex ?? 1;
      } else {
        const init = spawnClassicEnemyInit(
          getClassicMapConfig(state.classicSectorId),
          classicSpawnCounter++,
          !!spec.flying,
          spec.classicPathIndex
        );
        initX = init.x;
        initY = init.y;
        initHeading = init.heading;
        pathIndex = init.pathIndex;
        waypointIndex = init.waypointIndex;
      }
    } else if (at) {
      initX = at.x;
      initY = at.y;
      initHeading = at.heading;
    }

    const enemy: Enemy = {
      id: nextEnemyId++,
      kind: spec.kind,
      x: initX,
      y: initY,
      heading: initHeading,
      pathIndex,
      waypointIndex,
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
      armorPct: spec.armorPct ?? 0,
      regen: spec.regen ?? 0,
      heal: spec.heal ?? 0,
      splits: spec.splits ?? 0,
      splitHp: spec.splitHp ?? 0,
      armorHp: spec.armorHp ? Math.round(spec.armorHp * getWaveMutator(state.wave).hpMul) : 0,
      maxArmorHp: spec.armorHp ? Math.round(spec.armorHp * getWaveMutator(state.wave).hpMul) : 0,
      strippedSpeedMul: spec.strippedSpeedMul,
      armorLayer: spec.armorLayers,
      shield: spec.shield ? Math.round(spec.shield * getWaveMutator(state.wave).hpMul) : 0,
      maxShield: spec.shield ? Math.round(spec.shield * getWaveMutator(state.wave).hpMul) : 0,
      shieldDelayTimer: 0,
      shieldRegenDelay: spec.shieldRegenDelay ?? 0,
      shieldRegenRate: spec.shieldRegenRate ?? 0,
      dropCount: spec.dropCount ?? 0,
      dropHp: spec.dropHp ?? 0,
      visualVariant: spec.visualVariant,
      phase2Triggered: false,
      phase3Triggered: false,
      enrageTimer: 0,
      phaseActive: false,
      phaseTimer: spec.kind === 'phase_stalker' ? PHASE_STALKER_CYCLE_SEC : undefined,
      sporeThresholdsTriggered: 0,
      burrowed: false,
      burrowTriggered: false,
      burrowSurfaced: false,
      chronoRewindCount: 0,
      chronoHasteTimer: 0,
    };
    if (isBossKind(spec.kind)) {
      haptic('warning');
    }
    if (pendingSpawns) pendingSpawns.push(enemy);
    else state.enemies.push(enemy);
  }

  function spawnCarapaceShards(x: number, y: number, color = '#cbd5e1'): void {
    state.effects.push({
      type: 'ring',
      x,
      y,
      maxRadius: 0.9,
      color,
      life: 0.32,
      maxLife: 0.32,
    });
    spawnParticles(x, y, color, 14, 3.2);
  }

  function spawnGroundTroopers(
    origin: Enemy,
    count: number,
    hp: number,
    reward: number,
    speedMul = 1.0,
    asDropling = false
  ): void {
    const aliveNow = state.enemies.filter((e) => !e.dead).length + (pendingSpawns?.length ?? 0);
    const allowed = Math.max(0, Math.min(count, MAX_DEATH_SPAWN_ENEMIES - aliveNow));
    if (allowed <= 0) return;

    const base = ENEMY_BASE_STATS.fast;
    const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
    const speedScale = getSectorSpeedScale(effectiveId, state.difficulty, state.mode, state.dailyDate, state.weeklyWeek, state.weeklyStage);
    const classicMap = state.mode === 'classic' ? getClassicMapConfig(state.classicSectorId) : null;

    for (let k = 0; k < allowed; k++) {
      const jitter = (k - (allowed - 1) / 2) * 0.2;
      let at: { x: number; y: number; heading: number; pathIndex?: number; waypointIndex?: number };
      if (classicMap) {
        const snap = findNearestClassicPathWaypoint(origin.x, origin.y, classicMap, origin.pathIndex);
        at = {
          x: Math.max(0.3, Math.min(COLS - 0.3, snap.x + Math.cos(snap.heading + Math.PI / 2) * jitter)),
          y: Math.max(0.3, Math.min(ROWS - 0.3, snap.y + Math.sin(snap.heading + Math.PI / 2) * jitter)),
          heading: snap.heading,
          pathIndex: snap.pathIndex,
          waypointIndex: snap.waypointIndex,
        };
      } else {
        const cellPt = findNearestWalkableMazeCell(origin.x, origin.y, state.distField);
        at = {
          x: Math.max(0.3, Math.min(COLS - 0.3, cellPt.c + 0.5 + Math.cos(origin.heading + Math.PI / 2) * jitter)),
          y: Math.max(0.3, Math.min(ROWS - 0.3, cellPt.r + 0.5 + Math.sin(origin.heading + Math.PI / 2) * jitter)),
          heading: origin.heading,
        };
      }
      spawnEnemy(
        {
          kind: 'swarm',
          hp: Math.max(10, Math.round(hp)),
          speed: +(base.speed * speedScale * speedMul).toFixed(2),
          reward,
          lifeCost: 1,
          radius: 0.22,
          interval: 0,
          visualVariant: asDropling ? 'dropling' : undefined,
        },
        at
      );
    }
  }

  function renderEmpPulseEffect(enemy: Enemy, stunned: Tower[], radius: number): void {
    state.effects.push({
      type: 'ring',
      x: enemy.x,
      y: enemy.y,
      maxRadius: radius,
      color: '#38bdf8',
      life: 0.45,
      maxLife: 0.45,
    });
    for (const tw of stunned) {
      state.effects.push({
        type: 'lightning',
        points: [
          { x: enemy.x, y: enemy.y },
          { x: tw.c + 0.5, y: tw.r + 0.5 },
        ],
        color: '#38bdf8',
        life: 0.35,
        maxLife: 0.35,
      });
      spawnFloatingText(tw.c + 0.5, tw.r + 0.1, tr('float.offline'), '#f87171');
      spawnParticles(tw.c + 0.5, tw.r + 0.5, '#38bdf8', 8, 2.2);
    }
    spawnFloatingText(enemy.x, enemy.y - 0.6, tr('float.empPulse'), '#38bdf8');
  }

  function checkBileCarrierThresholds(enemy: Enemy): void {
    const res = evaluateBileCarrierSporeCloud(enemy, state.towers);
    if (!res) return;
    state.effects.push({
      type: 'ring',
      x: enemy.x,
      y: enemy.y,
      maxRadius: res.radius,
      color: '#84cc16',
      life: 0.65,
      maxLife: 0.65,
      spore: true,
    });
    spawnParticles(enemy.x, enemy.y, '#84cc16', 16, 2.6);
    audio.sfxBileCloud();
    spawnFloatingText(enemy.x, enemy.y - 0.52, tr('float.sporeCloud'), '#a3e635');
    for (const tw of res.affectedTowers) {
      spawnParticles(tw.c + 0.5, tw.r + 0.5, '#84cc16', 6, 1.8);
      spawnFloatingText(tw.c + 0.5, tw.r + 0.12, tr('float.sporeSlow'), '#a3e635');
    }
  }

  function checkBossPhase2(enemy: Enemy): void {
    const action = evaluateBossPhaseTransition(enemy, state.towers);
    if (!action) return;

    if (action.burrowedChanged === 'burrow') {
      state.effects.push({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        maxRadius: 1.9,
        color: '#f59e0b',
        life: 0.48,
        maxLife: 0.48,
        seismic: true,
      });
      spawnParticles(enemy.x, enemy.y, '#b45309', 18, 3.0);
      triggerScreenShake(3.2, 0.22);
      haptic('warning');
      audio.sfxBurrow();
      spawnFloatingText(enemy.x, enemy.y - 0.55, tr('float.burrowed'), '#f59e0b');
      return;
    }

    if (action.burrowedChanged === 'surface') {
      state.effects.push({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        maxRadius: 2.3,
        color: '#f97316',
        life: 0.52,
        maxLife: 0.52,
        seismic: true,
      });
      spawnParticles(enemy.x, enemy.y, '#d97706', 24, 3.6);
      triggerScreenShake(4.6, 0.3);
      haptic('warning');
      audio.sfxBurrow();
      spawnFloatingText(enemy.x, enemy.y - 0.55, tr('float.surfaced'), '#fbbf24');
      return;
    }

    if (action.chronoRewind) {
      const rw = rewindChronoWeaver(
        enemy,
        state.mode === 'classic'
          ? { mode: 'classic', classicMap: getClassicMapConfig(state.classicSectorId) }
          : { mode: 'maze', distField: state.distField, currentPath: state.currentPath }
      );
      const hastened = applyChronoAllyHaste(enemy, state.enemies);
      state.effects.push({
        type: 'ring',
        x: rw.fromX,
        y: rw.fromY,
        maxRadius: 1.85,
        color: '#a855f7',
        life: 0.55,
        maxLife: 0.55,
        chrono: true,
      });
      state.effects.push({
        type: 'ring',
        x: rw.toX,
        y: rw.toY,
        maxRadius: 2.1,
        color: '#fbbf24',
        life: 0.55,
        maxLife: 0.55,
        chrono: true,
      });
      if (rw.movedDist > 0.15) {
        state.effects.push({
          type: 'beam',
          x1: rw.fromX,
          y1: rw.fromY,
          x2: rw.toX,
          y2: rw.toY,
          width: 0.18,
          color: '#fbbf24',
          life: 0.36,
          maxLife: 0.36,
        });
      }
      spawnParticles(rw.fromX, rw.fromY, '#a855f7', 14, 2.8);
      spawnParticles(rw.toX, rw.toY, '#fbbf24', 18, 3.0);
      for (const ally of hastened) {
        spawnFloatingText(ally.x, ally.y - 0.32, tr('float.chronoHaste'), '#fde047');
      }
      triggerScreenShake(3.6, 0.24);
      haptic('warning');
      audio.sfxChronoRewind();
      spawnFloatingText(enemy.x, enemy.y - 0.55, tr('float.chronoRewind'), '#c084fc');
      return;
    }

    if (action.armorShattered) {
      spawnCarapaceShards(enemy.x, enemy.y, '#f59e0b');
      audio.sfxArmorBreak();
      spawnFloatingText(enemy.x, enemy.y - 0.42, tr('float.armorBreak'), '#fde68a');
    }
    if (action.shieldGranted > 0) {
      state.effects.push({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        maxRadius: 1.5,
        color: '#38bdf8',
        life: 0.4,
        maxLife: 0.4,
      });
    }
    if (action.empRadius > 0) {
      renderEmpPulseEffect(enemy, action.stunnedTowers, action.empRadius);
    } else {
      state.effects.push({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        maxRadius: 2.6,
        color: '#ef4444',
        life: 0.45,
        maxLife: 0.45,
      });
    }

    const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
    const hpScale = getHpScale(state.wave, effectiveId, state.difficulty, state.mode, state.dailyDate, state.weeklyWeek, state.weeklyStage);
    const speedScale = getSectorSpeedScale(effectiveId, state.difficulty, state.mode, state.dailyDate, state.weeklyWeek, state.weeklyStage);

    if (action.spawnAirDrones > 0) {
      const aliveNow = state.enemies.filter((e) => !e.dead).length + (pendingSpawns?.length ?? 0);
      const count = Math.max(0, Math.min(action.spawnAirDrones, MAX_SPAWNED_MINIONS - aliveNow));
      const baseWasp = ENEMY_BASE_STATS.wasp;
      for (let k = 0; k < count; k++) {
        const jitter = (k - (count - 1) / 2) * 0.28;
        spawnEnemy(
          {
            kind: 'wasp',
            hp: Math.max(12, Math.round(baseWasp.hp * hpScale * 0.85)),
            speed: +(baseWasp.speed * speedScale * 1.05).toFixed(2),
            reward: 2,
            lifeCost: 1,
            radius: baseWasp.radius,
            interval: 0,
            flying: true,
          },
          {
            x: Math.max(0.3, Math.min(COLS - 0.3, enemy.x + jitter)),
            y: Math.max(0.3, Math.min(ROWS - 0.3, enemy.y)),
            heading: enemy.heading,
            pathIndex: enemy.pathIndex,
            waypointIndex: enemy.waypointIndex,
          }
        );
      }
      if (count > 0) {
        spawnFloatingText(enemy.x, enemy.y - 0.68, tr('float.drones', { n: count }), '#38bdf8');
      }
    }

    if (action.dropTroopers > 0) {
      const baseFast = ENEMY_BASE_STATS.fast;
      spawnGroundTroopers(enemy, action.dropTroopers, baseFast.hp * hpScale * 0.9, 2, 0.95, true);
      audio.sfxDropPod();
      spawnFloatingText(
        enemy.x,
        enemy.y - 0.68,
        tr('float.troopsDropped', { n: action.dropTroopers }),
        '#fbbf24'
      );
    }

    triggerScreenShake(action.stage === 3 ? 4.8 : 3.8, 0.28);
    haptic('warning');
    audio.sfxBossPhase2();
    spawnFloatingText(enemy.x, enemy.y - 0.55, tr('float.bossPhase2'), '#ef4444');
  }

  /** Single place that handles every enemy death caused by damage (direct hit or burn). */
  function killEnemy(enemy: Enemy, particleColor: string, textYOffset: number): void {
    const dirMods = getDirectiveMods();
    const isBoss = isBossKind(enemy.kind);
    enemy.dead = true;
    const bounty = computeKillBountyGold(enemy.reward, getLabBonuses(), bountyCarry);
    bountyCarry = bounty.nextCarry;
    const earnedGold = bounty.gold;
    state.gold += earnedGold;
    state.kills += 1;
    if (dirMods.bountyKillInterval > 0 && state.kills % dirMods.bountyKillInterval === 0) {
      state.gold += dirMods.bountyKillGold;
      spawnFloatingText(
        enemy.x,
        enemy.y - textYOffset - 0.18,
        `+${dirMods.bountyKillGold}${tr('unit.gold')}`,
        '#fde047'
      );
    }
    if (isBossKind(enemy.kind)) {
      if (!state.defeatedBosses.includes(enemy.kind)) {
        state.defeatedBosses.push(enemy.kind);
      }
    }
    if (isBoss) {
      triggerScreenShake(4.2, 0.3);
      ads.notifyHappyTime();
      if (dirMods.bossHealLives > 0 && state.lives < state.maxLives) {
        state.lives = Math.min(state.maxLives, state.lives + dirMods.bossHealLives);
        const primaryExit = getPrimaryExitPoint();
        spawnFloatingText(
          primaryExit.c + 0.5,
          primaryExit.r - 0.1,
          `+${dirMods.bossHealLives} ❤`,
          '#4ade80'
        );
      }
    }
    spawnParticles(enemy.x, enemy.y, particleColor, isBoss ? 28 : 10, 2.8);
    audio.sfxEnemyDie(
      isBoss ||
        isMiniBossKind(enemy.kind) ||
        enemy.kind === 'juggernaut' ||
        enemy.kind === 'drake' ||
        enemy.kind === 'drop_carrier'
    );
    spawnFloatingText(enemy.x, enemy.y - textYOffset, `+${earnedGold}${tr('unit.gold')}`, '#fbbf24');

    if (enemy.dropCount > 0) {
      state.effects.push({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        maxRadius: 1.15,
        color: '#fbbf24',
        life: 0.36,
        maxLife: 0.36,
      });
      spawnGroundTroopers(enemy, enemy.dropCount, enemy.dropHp, 2, 0.92, true);
      audio.sfxDropPod();
      spawnFloatingText(enemy.x, enemy.y - 0.22, tr('float.troopsDropped', { n: enemy.dropCount }), '#fde047');
    }

    if (enemy.splits > 0) {
      const aliveNow = state.enemies.filter((e) => !e.dead).length + (pendingSpawns?.length ?? 0);
      const count = Math.max(0, Math.min(enemy.splits, MAX_DEATH_SPAWN_ENEMIES - aliveNow));
      const baseFast = ENEMY_BASE_STATS.fast;
      const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
      const speedScale = getSectorSpeedScale(effectiveId, state.difficulty, state.mode, state.dailyDate, state.weeklyWeek, state.weeklyStage);
      for (let k = 0; k < count; k++) {
        const at =
          state.mode === 'classic'
            ? createClassicSplitChildParams(enemy, k, count)
            : {
                x:
                  enemy.x +
                  Math.cos(enemy.heading + Math.PI / 2) *
                    ((k - (count - 1) / 2) * 0.18),
                y:
                  enemy.y +
                  Math.sin(enemy.heading + Math.PI / 2) *
                    ((k - (count - 1) / 2) * 0.18),
                heading: enemy.heading,
              };
        spawnEnemy(
          {
            kind: 'swarm',
            hp: enemy.splitHp,
            speed: +(baseFast.speed * SPLITTER_CHILD_SPEED_MUL * speedScale).toFixed(2),
            reward: 1,
            lifeCost: 1,
            radius: ENEMY_BASE_STATS.swarm.radius,
            interval: 0,
          },
          at
        );
      }
      if (count > 0) {
        spawnFloatingText(enemy.x, enemy.y - 0.2, tr('float.split'), '#c084fc');
      }
    }
    updateUI();
  }

  function damageEnemy(
    enemy: Enemy,
    dmg: number,
    color?: string,
    sourceTower?: Tower,
    opts?: { isSplash?: boolean; skipSynergy?: boolean }
  ): void {
    if (enemy.dead) return;
    if (isEnemyBurrowed(enemy) && !canTowerTargetOrDamageBurrowed(sourceTower?.type, opts?.isSplash)) {
      return;
    }
    const phaseMod = getPhaseStalkerDamageMod(enemy, sourceTower?.type);
    if (phaseMod.immune) {
      if ((enemy.synergyFloatCd ?? 0) <= 0) {
        spawnFloatingText(enemy.x, enemy.y - 0.42, tr('float.immune'), '#67e8f9');
        enemy.synergyFloatCd = SYNERGY_FLOAT_COOLDOWN;
      }
      return;
    }
    const dirMods = getDirectiveMods();
    const labBonuses = getLabBonuses();
    let effDmg = dmg * phaseMod.damageMul;
    const bossMul = getBossDamageMultiplier(enemy.kind, labBonuses);
    if (bossMul > 1) {
      effDmg *= bossMul;
    }
    const aegisMod = getAegisWalkerDamageMod(enemy, sourceTower?.type, opts?.isSplash);
    if (aegisMod.damageMul !== 1) {
      effDmg *= aegisMod.damageMul;
    }
    if ((enemy.slowTimer > 0 || enemy.freezeTimer > 0) && dirMods.cryoShatterMul > 1) {
      effDmg *= dirMods.cryoShatterMul;
    }
    if (enemy.flying && dirMods.airDamageMul > 1) {
      effDmg *= dirMods.airDamageMul;
    }
    const synergy =
      !opts?.skipSynergy && sourceTower
        ? evaluateTowerSynergy(
            sourceTower.type,
            enemy,
            opts?.isSplash,
            labBonuses.synergyDamageBonus
          )
        : null;
    let armorIgnorePct = 0;
    if (synergy) {
      if (synergy.damageMul !== 1) {
        effDmg *= synergy.damageMul;
      }
      armorIgnorePct = synergy.armorIgnorePct;
      if (synergy.burnExtendSec > 0 && enemy.burnTimer > 0) {
        enemy.burnTimer = applyOverheatBurnExtension(
          enemy.burnTimer,
          synergy.burnExtendSec,
          synergy.maxBurnTimer
        );
      }
      state.synergyTriggers += 1;
      if ((enemy.synergyFloatCd ?? 0) <= 0) {
        spawnFloatingText(enemy.x, enemy.y - 0.56, tr(synergy.floatKey), synergy.color);
        enemy.synergyFloatCd = SYNERGY_FLOAT_COOLDOWN;
      }
    }
    const seismicMods = getSeismicHitMods(sourceTower?.type, enemy.kind);
    if (seismicMods.damageMul !== 1) {
      effDmg *= seismicMods.damageMul;
    }
    if (seismicMods.armorIgnorePct > 0) {
      armorIgnorePct = Math.max(armorIgnorePct, seismicMods.armorIgnorePct);
    }
    const res = applyShieldedDamage(enemy, effDmg, false, armorIgnorePct);
    enemy.hitFlash = 0.08;
    state.totalDamageDealt += res.totalDealt;
    if (sourceTower) {
      recordTowerDamage(sourceTower, res.totalDealt, res.killed);
    }
    if (res.shieldBroken) {
      spawnCarapaceShards(enemy.x, enemy.y, '#38bdf8');
      audio.sfxShieldBreak();
      spawnFloatingText(enemy.x, enemy.y - 0.44, tr('float.shieldBreak'), '#7dd3fc');
    }
    if (res.armorShattered) {
      spawnCarapaceShards(enemy.x, enemy.y, '#cbd5e1');
      triggerScreenShake(2.1, 0.14);
      audio.sfxArmorBreak();
      spawnFloatingText(enemy.x, enemy.y - 0.44, tr('float.armorBreak'), '#fde68a');
    }
    const shownColor = res.shieldDealt > 0 && res.hpDealt === 0
      ? '#38bdf8'
      : res.armorDealt > 0 || enemy.armor > 0 || enemy.armorPct > 0
        ? '#94a3b8'
        : color || '#f8fafc';
    spawnFloatingText(enemy.x, enemy.y - 0.22, `-${Math.round(res.totalDealt)}`, shownColor);
    if (res.killed) killEnemy(enemy, '#84cc16', 0.45);
    else {
      checkBileCarrierThresholds(enemy);
      checkBossPhase2(enemy);
    }

    if (synergy && synergy.aoeRadius > 0 && synergy.aoeDamageMul > 0) {
      const blastColor = synergy.aoeColor ?? synergy.color;
      const blastDmg = Math.max(1, Math.round(dmg * synergy.aoeDamageMul));
      state.effects.push({
        type: 'ring',
        x: enemy.x,
        y: enemy.y,
        maxRadius: synergy.aoeRadius,
        color: blastColor,
        life: 0.3,
        maxLife: 0.3,
      });
      spawnParticles(enemy.x, enemy.y, blastColor, 10, 2.6);
      for (let j = 0; j < state.enemies.length; j++) {
        const other = state.enemies[j];
        if (other === enemy || other.dead) continue;
        if (Math.hypot(other.x - enemy.x, other.y - enemy.y) <= synergy.aoeRadius) {
          damageEnemy(other, blastDmg, blastColor, sourceTower, {
            isSplash: true,
            skipSynergy: true,
          });
        }
      }
    }
  }

  function applyTowerEffects(towerStats: TowerStats, target: Enemy, sourceTower?: Tower): void {
    if (isEnemyBurrowed(target) && !canTowerTargetOrDamageBurrowed(sourceTower?.type, towerStats.splash > 0)) {
      return;
    }
    if (getPhaseStalkerDamageMod(target, sourceTower?.type).immune) {
      return;
    }
    const dirMods = getDirectiveMods();
    if (towerStats.slow > 0) {
      applySlowToEnemy(target, towerStats.slow, towerStats.slowDur);
    }
    if (towerStats.freezeChance > 0 && Math.random() < towerStats.freezeChance) {
      const froze = applyFreezeToEnemy(target, 0.85);
      if (froze) {
        spawnFloatingText(target.x, target.y - 0.35, tr('float.stun'), '#38bdf8');
      } else if (isBossKind(target.kind)) {
        spawnFloatingText(target.x, target.y - 0.45, tr('float.resist'), '#7dd3fc');
      }
    }
    if (towerStats.burn > 0) {
      const burnDps = towerStats.burn * dirMods.burnDpsMul;
      const burnDur = 3.0 * dirMods.burnDurMul;
      if (burnDps >= target.burnDps || target.burnTimer <= 0) {
        target.burnDps = burnDps;
        target.burnSource = sourceTower;
      }
      target.burnTimer = Math.max(target.burnTimer, burnDur);
    }
    if (towerStats.id === 'acid_mist' || sourceTower?.type === 'acid_mist') {
      target.acidTimer = Math.max(target.acidTimer ?? 0, ACID_STATUS_DURATION);
    }
    if (towerStats.id === 'gravity_well' || sourceTower?.type === 'gravity_well') {
      target.gravityTimer = Math.max(target.gravityTimer ?? 0, GRAVITY_STATUS_DURATION);
    }
  }

  function enemyExitDist(enemy: Enemy): number {
    if (state.mode === 'classic') {
      return getClassicEnemyExitDistance(enemy, getClassicMapConfig(state.classicSectorId));
    }
    return getEnemyExitDistance(enemy, state.distField);
  }

  function fireTower(tower: Tower, targetsInRange: Enemy[], dmgMul = 1, splashMul = 1): void {
    const baseStats = getTowerStats(tower.type, tower.level);
    const effSplash = baseStats.splash > 0 ? +(baseStats.splash * splashMul).toFixed(3) : 0;
    const stats: TowerStats =
      dmgMul > 1 || splashMul !== 1
        ? {
            ...baseStats,
            damage: dmgMul > 1 ? Math.round(baseStats.damage * dmgMul) : baseStats.damage,
            splash: effSplash,
          }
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
    const soundTower: TowerId =
      tower.type === 'seismic_thumper'
        ? 'gravity_well'
        : tower.type === 'thermite_mortar'
          ? 'napalm_siege'
          : tower.type;
    audio.sfxShot(soundTower);

    // Shell / smoke muzzle eject particles
    const muzzleX = tx + Math.cos(tower.angle) * 0.35;
    const muzzleY = ty + Math.sin(tower.angle) * 0.35;
    spawnParticles(muzzleX, muzzleY, '#94a3b8', 3, 1.4);

    if (tower.type === 'seismic_thumper') {
      const shockRadius =
        getEffectiveTowerRange(stats.range, stats.targets, getDirectiveMods(), false) * splashMul;
      triggerScreenShake(1.8, 0.14);
      state.effects.push({
        type: 'ring',
        x: tx,
        y: ty,
        maxRadius: shockRadius,
        color: stats.color,
        life: 0.36,
        maxLife: 0.36,
        seismic: true,
      });
      spawnParticles(tx, ty, '#fbbf24', 10, 2.4);
      for (let j = 0; j < state.enemies.length; j++) {
        const e = state.enemies[j];
        if (e.dead || !canTargetEnemy(stats.targets, e.flying)) continue;
        if (Math.hypot(e.x - tx, e.y - ty) <= shockRadius) {
          damageEnemy(e, stats.damage, stats.color, tower, { isSplash: true });
          applyTowerEffects(stats, e, tower);
        }
      }
      return;
    }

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
      let maxChains = stats.chains;
      let chainBonusApplied = false;
      const primarySynergy = evaluateTowerSynergy(tower.type, primary, false);
      if (primarySynergy && primarySynergy.extraChains > 0) {
        maxChains += primarySynergy.extraChains;
        chainBonusApplied = true;
      }
      damageEnemy(primary, stats.damage, stats.color, tower);
      let cur = primary;
      let dmg = stats.damage * 0.75;

      for (let b = 1; b < maxChains; b++) {
        let bestNext: Enemy | null = null;
        let bestDist = 2.6;
        for (let j = 0; j < state.enemies.length; j++) {
          const cand = state.enemies[j];
          if (cand.dead || hitSet.has(cand) || !canTargetEnemy(stats.targets, cand.flying)) continue;
          if (isEnemyBurrowed(cand) && !canTowerTargetOrDamageBurrowed(tower.type)) continue;
          const d = Math.hypot(cand.x - cur.x, cand.y - cur.y);
          if (d <= bestDist) {
            bestDist = d;
            bestNext = cand;
          }
        }
        if (!bestNext) break;
        hitSet.add(bestNext);
        points.push({ x: bestNext.x, y: bestNext.y });
        if (!chainBonusApplied) {
          const nextSynergy = evaluateTowerSynergy(tower.type, bestNext, false);
          if (nextSynergy && nextSynergy.extraChains > 0) {
            maxChains += nextSynergy.extraChains;
            chainBonusApplied = true;
          }
        }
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
          damageEnemy(e, stats.damage, stats.color, tower, { isSplash: true });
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
          damageEnemy(e, stats.damage, stats.color, tower, { isSplash: true });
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

  function saveEndlessProgress(wave: number): void {
    const prevBest = progress.loadCampaign().endlessBest;
    progress.saveEndlessBest(wave);
    if (wave > prevBest) {
      ads.notifyHappyTime();
    }
  }

  function triggerVictory(): void {
    progress.clearMission();
    const sec = getActiveSectorConfig();
    const stars = calculateStars(state.lives, state.maxLives);
    const pathLen = Math.max(0, state.currentPath.length - 1);
    if (isWeeklyMission()) {
      const weekKey = state.weeklyWeek ?? getUtcIsoWeekKey();
      const stageIdx = state.weeklyStage ?? 0;
      const weeklyRes = progress.saveWeeklyStageClear(weekKey, stageIdx);
      if (weeklyRes.newlyClaimedReward) {
        enqueueNoticeToast('★', '#fbbf24', tr('weekly.rewardToast'));
      }
    } else if (isDailyMission()) {
      progress.saveDailyBest({
        date: state.dailyDate ?? getUtcDateString(),
        wave: state.wave,
        stars,
        pathLen,
      });
    } else if (state.mode === 'classic') {
      progress.saveClassicStar(sec.id, stars, state.difficulty);
      if (state.difficulty !== 'normal') {
        progress.saveClassicHardClear(sec.id, state.difficulty);
      }
    } else if (sec.id > 0) {
      progress.saveStar(sec.id, stars, state.difficulty);
      if (state.difficulty !== 'normal') {
        progress.saveDifficultyClear(sec.id, state.difficulty);
      }
    }
    checkContracts('victory', stars);
    incrementCompletedBattlesCount();
    lastVictoryStars = stars;
    doubleRewardUsed = false;
    const canDouble = canDoubleVictoryReward(doubleRewardUsed, ads.isRewardedAvailable(), stars);
    trackLevelWin({
      mode: state.mode,
      mapId: isWeeklyMission() ? WEEKLY_SECTOR_ID : isDailyMission() ? DAILY_SECTOR_ID : sec.id,
      difficulty: state.difficulty,
      stars,
      wave: state.wave,
    });
    if (canDouble) {
      trackAdOffered({ placement: 'x2_reward' });
    }
    updateVictoryModalUI(
      dom,
      sec,
      stars,
      state.lives,
      state.kills,
      state,
      canDouble,
      doubleRewardUsed
    );
    haptic('success');
    audio.sfxVictory();
    ads.notifyHappyTime();
    setScreen('victory');
  }

  function triggerGameOver(): void {
    progress.clearMission();
    incrementCompletedBattlesCount();
    const sec = getActiveSectorConfig();
    const pathLen = Math.max(0, state.currentPath.length - 1);
    if (isDailyMission()) {
      progress.saveDailyBest({
        date: state.dailyDate ?? getUtcDateString(),
        wave: state.wave,
        stars: 0,
        pathLen,
      });
    } else if (state.mode !== 'classic' && sec.id === 0) {
      saveEndlessProgress(state.wave);
    }
    checkContracts('gameover', 0);
    const campaign = progress.loadCampaign();
    audio.sfxDefeat();
    const canRevive = canUseRevive(state.reviveUsed, ads.isRewardedAvailable());
    trackLevelLose({
      mode: state.mode,
      mapId: sec.id,
      difficulty: state.difficulty,
      wave: state.wave,
    });
    if (canRevive) {
      trackAdOffered({ placement: 'revive' });
    }
    updateGameOverModalUI(
      dom,
      state.wave,
      state.kills,
      campaign.endlessBest,
      state,
      canRevive
    );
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

    const dirMods = getDirectiveMods();
    let lifeLost = false;
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead) continue;

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - simDt);

      if (e.burnTimer > 0) {
        let burnDmg = e.burnDps * simDt;
        const bossMul = getBossDamageMultiplier(e.kind, getLabBonuses());
        if (bossMul > 1) {
          burnDmg *= bossMul;
        }
        if ((e.slowTimer > 0 || e.freezeTimer > 0) && dirMods.cryoShatterMul > 1) {
          burnDmg *= dirMods.cryoShatterMul;
        }
        if (e.flying && dirMods.airDamageMul > 1) {
          burnDmg *= dirMods.airDamageMul;
        }
        e.burnTimer -= simDt;
        if (!isEnemyBurrowed(e) || canTowerTargetOrDamageBurrowed(e.burnSource?.type, false)) {
          const res = applyShieldedDamage(e, burnDmg, true);
          state.totalDamageDealt += res.totalDealt;
          if (e.burnSource) {
            recordTowerDamage(e.burnSource, res.totalDealt, res.killed);
          }
          if (res.shieldBroken) {
            spawnCarapaceShards(e.x, e.y, '#38bdf8');
            audio.sfxShieldBreak();
            spawnFloatingText(e.x, e.y - 0.44, tr('float.shieldBreak'), '#7dd3fc');
          }
          if (res.killed) {
            killEnemy(e, '#f97316', 0.35);
            continue;
          }
          checkBileCarrierThresholds(e);
          checkBossPhase2(e);
        }
      }

      stepEnemyShield(e, simDt);

      const phaseEvt = stepPhaseStalker(e, simDt);
      if (phaseEvt.enteredPhase) {
        state.effects.push({
          type: 'ring',
          x: e.x,
          y: e.y,
          maxRadius: 1.05,
          color: '#22d3ee',
          life: 0.35,
          maxLife: 0.35,
        });
        spawnParticles(e.x, e.y, '#a855f7', 10, 2.2);
        audio.sfxPhaseShift();
        spawnFloatingText(e.x, e.y - 0.5, tr('float.phase'), '#67e8f9');
      }

      const periodic = stepBossPeriodicAbility(e, simDt, state.towers);
      if (periodic) {
        if (periodic.spawnSwarmlings > 0) {
          const aliveNow = state.enemies.filter((x) => !x.dead).length + (pendingSpawns?.length ?? 0);
          const count = Math.max(0, Math.min(periodic.spawnSwarmlings, MAX_SPAWNED_MINIONS - aliveNow));
          if (count > 0) {
            const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
            const hpScale = getHpScale(state.wave, effectiveId, state.difficulty, state.mode, state.dailyDate, state.weeklyWeek, state.weeklyStage);
            spawnGroundTroopers(e, count, ENEMY_BASE_STATS.swarm.hp * hpScale, 1, 0.9, false);
          }
        }
        if ((periodic.dropTroopers ?? 0) > 0) {
          const aliveNow = state.enemies.filter((x) => !x.dead).length + (pendingSpawns?.length ?? 0);
          const count = Math.max(0, Math.min(periodic.dropTroopers ?? 0, MAX_SPAWNED_MINIONS - aliveNow));
          if (count > 0) {
            const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
            const hpScale = getHpScale(state.wave, effectiveId, state.difficulty, state.mode, state.dailyDate, state.weeklyWeek, state.weeklyStage);
            state.effects.push({
              type: 'ring',
              x: e.x,
              y: e.y,
              maxRadius: 1.25,
              color: '#38bdf8',
              life: 0.38,
              maxLife: 0.38,
            });
            spawnGroundTroopers(e, count, ENEMY_BASE_STATS.fast.hp * hpScale * 0.85, 2, 0.95, true);
            audio.sfxDropPod();
            spawnFloatingText(e.x, e.y - 0.56, tr('float.troopsDropped', { n: count }), '#fbbf24');
          }
        }
        if (periodic.empRadius > 0) {
          renderEmpPulseEffect(e, periodic.stunnedTowers, periodic.empRadius);
          if (periodic.stunnedTowers.length > 0) {
            triggerScreenShake(2.6, 0.18);
            haptic('warning');
          }
        }
      }

      if ((e.enrageTimer ?? 0) > 0) {
        e.enrageTimer = Math.max(0, (e.enrageTimer ?? 0) - simDt);
      }

      if ((e.chronoHasteTimer ?? 0) > 0) {
        e.chronoHasteTimer = Math.max(0, (e.chronoHasteTimer ?? 0) - simDt);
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

      if ((e.acidTimer ?? 0) > 0) {
        e.acidTimer = Math.max(0, (e.acidTimer ?? 0) - simDt);
      }

      if ((e.gravityTimer ?? 0) > 0) {
        e.gravityTimer = Math.max(0, (e.gravityTimer ?? 0) - simDt);
      }

      if ((e.synergyFloatCd ?? 0) > 0) {
        e.synergyFloatCd = Math.max(0, (e.synergyFloatCd ?? 0) - simDt);
      }

      if (e.freezeTimer > 0) {
        e.freezeTimer -= simDt;
        continue;
      }

      const enrageMul = getBossEnrageSpeedMul(e);
      const effSpeed = e.speed * (1 - e.slowFactor) * enrageMul * getEnemyChronoHasteMul(e);
      let reachedExit = false;
      let exitX = EXIT.c + 0.5;
      let exitY = EXIT.r + 0.5;

      if (state.mode === 'classic') {
        const classicMap = getClassicMapConfig(state.classicSectorId);
        const blocking = findBlockingBarricadeForEnemy(e, classicMap, state.barricades);
        if (blocking) {
          const bx = blocking.c + 0.5;
          const by = blocking.r + 0.5;
          const bdx = bx - e.x;
          const bdy = by - e.y;
          if (Math.hypot(bdx, bdy) > 0.001) {
            e.heading = Math.atan2(bdy, bdx);
          }
          const hit = stepBarricadeCombat(e, blocking, simDt);
          if (hit.thornsDmg > 0) {
            const tRes = applyShieldedDamage(e, hit.thornsDmg, true);
            state.totalDamageDealt += tRes.totalDealt;
            if (tRes.shieldBroken) {
              spawnCarapaceShards(e.x, e.y, '#38bdf8');
              audio.sfxShieldBreak();
              spawnFloatingText(e.x, e.y - 0.44, tr('float.shieldBreak'), '#7dd3fc');
            }
            if (tRes.killed) {
              killEnemy(e, '#38bdf8', 0.4);
            } else {
              checkBileCarrierThresholds(e);
              checkBossPhase2(e);
            }
          }
          if (hit.destroyed) {
            const idx = state.barricades.indexOf(blocking);
            if (idx >= 0) state.barricades.splice(idx, 1);
            spawnParticles(bx, by, BARRICADE_DEFS[blocking.tier].color, 18, 2.8);
            triggerScreenShake(2.2, 0.16);
            spawnFloatingText(bx, by - 0.35, tr('barricade.destroyed'), '#f87171');
            saveMissionState();
            updateUI();
          }
          if (e.dead) continue;
        } else {
          const res = stepClassicEnemyMovement(e, classicMap, effSpeed, simDt);
          reachedExit = res.reachedExit;
          exitX = res.exitX;
          exitY = res.exitY;
        }
      } else {
        const curC = Math.max(0, Math.min(COLS - 1, Math.floor(e.x)));
        const curR = Math.max(0, Math.min(ROWS - 1, Math.floor(e.y)));
        const curD = state.distField ? state.distField[curR][curC] : Infinity;

        let targetX = exitX;
        let targetY = exitY;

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
        reachedExit = Math.hypot(e.x - exitX, e.y - exitY) < 0.22;
      }

      if (!reachedExit && isEnemyBurrowed(e)) {
        if (Math.random() < simDt * 12) {
          spawnParticles(e.x, e.y, '#b45309', 1, 1.0);
        }
        if (checkDreadBurrowerExitSurface(e, enemyExitDist(e))) {
          state.effects.push({
            type: 'ring',
            x: e.x,
            y: e.y,
            maxRadius: 2.3,
            color: '#f97316',
            life: 0.52,
            maxLife: 0.52,
            seismic: true,
          });
          spawnParticles(e.x, e.y, '#d97706', 24, 3.6);
          triggerScreenShake(4.6, 0.3);
          haptic('warning');
          audio.sfxBurrow();
          spawnFloatingText(e.x, e.y - 0.55, tr('float.surfaced'), '#fbbf24');
        }
      }

      if (reachedExit) {
        e.dead = true;
        const shieldRes = absorbLifeLossWithAegis(
          e.lifeCost,
          state.aegisShieldCharges,
          state.aegisShieldTimer
        );
        if (shieldRes.absorbed > 0) {
          state.aegisShieldCharges = shieldRes.nextShieldCharges;
          spawnParticles(exitX, exitY, '#22d3ee', 12, 2.6);
          spawnFloatingText(
            exitX,
            exitY - 0.65,
            tr('float.shieldAbsorb', { n: shieldRes.absorbed }),
            '#22d3ee'
          );
          updateUI();
        }
        if (shieldRes.remainingLifeLoss > 0) {
          state.lives = Math.max(0, state.lives - shieldRes.remainingLifeLoss);
          lifeLost = true;
          spawnParticles(exitX, exitY, '#ef4444', 14, 3.0);
          spawnFloatingText(
            exitX,
            exitY - 0.3,
            tr('float.life', { n: shieldRes.remainingLifeLoss }),
            '#f87171'
          );
        }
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

    let hudTimerChanged = false;
    const abKeys: AbilityId[] = ['emp', 'overclock', 'supply_drop', 'aegis_pulse'];
    for (let i = 0; i < abKeys.length; i++) {
      const k = abKeys[i];
      if (state.abilityCooldowns[k] > 0) {
        const prevSec = Math.ceil(state.abilityCooldowns[k]);
        state.abilityCooldowns[k] = Math.max(0, state.abilityCooldowns[k] - simDt);
        if (Math.ceil(state.abilityCooldowns[k]) !== prevSec) hudTimerChanged = true;
      }
    }
    if (state.overclockTimer > 0) {
      const prevSec = Math.ceil(state.overclockTimer);
      state.overclockTimer = Math.max(0, state.overclockTimer - simDt);
      if (Math.ceil(state.overclockTimer) !== prevSec) hudTimerChanged = true;
    }
    if (state.aegisShieldTimer > 0) {
      const prevSec = Math.ceil(state.aegisShieldTimer);
      state.aegisShieldTimer = Math.max(0, state.aegisShieldTimer - simDt);
      if (state.aegisShieldTimer <= 0) {
        state.aegisShieldCharges = 0;
        hudTimerChanged = true;
      } else if (Math.ceil(state.aegisShieldTimer) !== prevSec) {
        hudTimerChanged = true;
      }
    }
    if (hudTimerChanged) {
      updateUI();
    }

    const overclockMul = getOverclockRateMul(state.overclockTimer);
    for (let i = 0; i < state.towers.length; i++) {
      const t = state.towers[i];
      if (t.isTemp) continue;
      if ((t.recoil ?? 0) > 0) t.recoil = Math.max(0, (t.recoil ?? 0) - simDt * 5.5);
      if ((t.muzzleFlash ?? 0) > 0) t.muzzleFlash = Math.max(0, (t.muzzleFlash ?? 0) - simDt);
      if ((t.fireAnimTimer ?? 0) > 0) t.fireAnimTimer = Math.max(0, (t.fireAnimTimer ?? 0) - simDt);
      if ((t.sporeSlowTimer ?? 0) > 0) t.sporeSlowTimer = Math.max(0, (t.sporeSlowTimer ?? 0) - simDt);
      if (t.cooldown > 0) t.cooldown -= simDt;
      if ((t.stunTimer ?? 0) > 0) {
        t.stunTimer = Math.max(0, (t.stunTimer ?? 0) - simDt);
        continue;
      }

      const stats = getTowerStats(t.type, t.level);
      const labBonuses = getLabBonuses();
      const tx = t.c + 0.5;
      const ty = t.r + 0.5;
      const classicPadBonuses =
        state.mode === 'classic'
          ? getClassicPadBonuses(
              getClassicMapConfig(state.classicSectorId),
              t.c,
              t.r,
              state.grid,
              t.type,
              labBonuses.terrainMasteryBonus
            )
          : null;
      const padRangeMul = classicPadBonuses?.rangeMul ?? 1;
      const padSplashMul = classicPadBonuses?.splashMul ?? 1;
      const inRange: Enemy[] = [];
      for (let j = 0; j < state.enemies.length; j++) {
        const e = state.enemies[j];
        if (e.dead) continue;
        if (!canTargetEnemy(stats.targets, e.flying)) continue;
        if (isEnemyBurrowed(e) && !canTowerTargetOrDamageBurrowed(t.type)) continue;
        const detectMul = t.type === 'seismic_thumper' ? padSplashMul : padRangeMul;
        const effRange =
          getEffectiveTowerRange(stats.range, stats.targets, dirMods, e.flying) * detectMul;
        if (Math.hypot(e.x - tx, e.y - ty) <= effRange) {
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
          const wallMul = getFortifiedWallDamageMul(state.grid, t.c, t.r, dirMods);
          const mut = getWaveMutator(state.wave);
          const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
          const nodeMul =
            state.mode === 'classic'
              ? (classicPadBonuses?.fireRateMul ?? 1)
              : isPowerNode(effectiveId, t.c, t.r, state.dailyDate, state.mode)
                ? getEffectivePowerNodeRateMul(labBonuses)
                : 1;
          fireTower(t, inRange, buffs.dmgMul * wallMul, padSplashMul);
          t.cooldown =
            1 /
            (stats.fireRate *
              buffs.rateMul *
              mut.towerRateMul *
              nodeMul *
              dirMods.fireRateMul *
              overclockMul *
              getTowerSporeSlowMul(t));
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
          } else if (p.stats.id === 'thermite_mortar') {
            triggerScreenShake(2.8, 0.18);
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
              damageEnemy(e, p.stats.damage, p.stats.color, p.sourceTower, { isSplash: true });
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
      const sec = getActiveSectorConfig();
      const isClassic = state.mode === 'classic';
      const totalWaves = getEffectiveTotalWaves(sec, state.difficulty);
      if ((isClassic || sec.id !== 0) && state.wave >= totalWaves) {
        triggerVictory();
        return;
      }
      const clearedWave = state.wave;
      const bonus = computeWaveClearGold(clearedWave, state.difficulty);
      state.gold += bonus;
      if (!isClassic && sec.id === 0) saveEndlessProgress(clearedWave);
      state.wave += 1;
      if (isClassic) {
        state.phase = 'BUILD_READY';
        state.draftQueue = [];
        state.draftLevels = [];
        state.draftIndex = 0;
        state.draftStack = [];
        state.draftStartPathLen = 0;
        state.autoWaveCancelled = false;
        state.autoWaveTimer = state.autoWave ? getCurrentInterWaveDelay() : 0;
      } else {
        state.phase = 'BUILD_DRAFT';
        const isDaily = sec.id === DAILY_SECTOR_ID;
        const dailyDate = state.dailyDate ?? getUtcDateString();
        state.draftQueue = isDaily
          ? rollDailyDraftQueue(dailyDate, state.wave)
          : rollDraftQueue();
        state.draftLevels = isDaily
          ? rollDailyDraftLevels(dailyDate, state.wave, getLabBonuses().podVeteranChance)
          : rollDraftLevels(getLabBonuses());
        state.draftIndex = 0;
        state.draftStack = [];
        state.draftStartPathLen = Math.max(0, state.currentPath.length - 1);
        state.autoWaveTimer = 0;
        state.autoWaveCancelled = false;
      }
      state.overclockTimer = 0;
      state.aegisShieldTimer = 0;
      state.aegisShieldCharges = 0;
      state.projectiles = [];
      for (let i = 0; i < state.towers.length; i++) {
        state.towers[i].fireAnimTimer = 0;
        state.towers[i].muzzleFlash = 0;
        state.towers[i].recoil = 0;
        state.towers[i].stunTimer = 0;
        state.towers[i].sporeSlowTimer = 0;
      }
      if (
        shouldOfferDirective(
          clearedWave,
          isWeeklyMission() ? WEEKLY_SECTOR_ID : isDailyMission() ? DAILY_SECTOR_ID : sec.id,
          totalWaves,
          state.directives
        )
      ) {
        const isDaily = isDailyMission();
        const dailyDate = state.dailyDate ?? getUtcDateString();
        const dirRng = isDaily ? getDailyDirectiveRng(dailyDate, clearedWave) : undefined;
        state.pendingDirectives = rollDirectiveChoices(state.directives, 3, dirRng);
        openDirectiveModal(true);
      }
      syncMusicForState();
      checkContracts('wave_clear');
      const primaryExit = getPrimaryExitPoint();
      spawnFloatingText(primaryExit.c + 0.5, 1.5, tr('float.clear', { n: bonus }), '#4ade80');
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
    renderCanvas(
      dom.ctx,
      layout,
      state,
      particlePool,
      floatPool,
      dom.fontSans,
      getLabBonuses().terrainMasteryBonus
    );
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
  dom.btnEarlyWave.addEventListener('click', handleEarlyWaveCall);
  dom.btnDirectivesHud.addEventListener('click', openDirectivesListModal);
  dom.btnCloseDirectivesList.addEventListener('click', closeDirectivesListModal);
  dom.directivesListModal.addEventListener('click', (e) => {
    if (e.target === dom.directivesListModal) closeDirectivesListModal();
  });
  dom.directiveChoices.addEventListener('click', (e) => {
    const card = e.target instanceof Element ? e.target.closest('[data-directive]') : null;
    const id = card?.getAttribute('data-directive') as DirectiveId | null;
    if (id) handleSelectDirective(id);
  });

  dom.btnCloseLab.addEventListener('click', closeLabModal);
  dom.labModal.addEventListener('click', (e) => {
    if (e.target === dom.labModal) closeLabModal();
  });
  dom.labPerksList.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-lab-upgrade]') : null;
    if (!btn || btn.hasAttribute('disabled')) return;
    const perkId = btn.getAttribute('data-lab-upgrade') as LabPerkId | null;
    if (!perkId) return;
    const updated = progress.upgradeLabPerk(perkId);
    if (!updated) return;
    invalidateLabBonuses();
    const saved = progress.loadMission();
    renderLabModal(dom, updated);
    refreshMenu();
    refreshSectorScreen(updated, saved);
    haptic('medium');
    audio.sfxUpgrade();
    updateUI();
  });
  dom.btnLabRespec.addEventListener('click', () => {
    const updated = progress.respecLab();
    invalidateLabBonuses();
    const saved = progress.loadMission();
    renderLabModal(dom, updated);
    refreshMenu();
    refreshSectorScreen(updated, saved);
    haptic('light');
    audio.sfxClick();
    updateUI();
  });

  dom.btnCloseContracts.addEventListener('click', closeContractsModal);
  dom.contractsModal.addEventListener('click', (e) => {
    if (e.target === dom.contractsModal) closeContractsModal();
  });
  dom.btnTutorialSkip.addEventListener('click', () => {
    haptic('light');
    audio.sfxClick();
    completeTutorial();
  });
  dom.btnThreatDismiss.addEventListener('click', () => {
    haptic('light');
    audio.sfxClick();
    dismissActiveThreatBanner();
    updateUI();
  });
  dom.btnVictoryShare.addEventListener('click', () => {
    handleShareResult(true);
  });
  dom.btnGameOverShare.addEventListener('click', () => {
    handleShareResult(false);
  });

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
    } else if (state.mode === 'classic') {
      const map = getClassicMapConfig(state.classicSectorId);
      const pad = getClassicBuildPad(map, state.selectedCell.c, state.selectedCell.r);
      if (pad && isClassicDebrisBlocked(state.grid, pad)) {
        handleClearClassicDebris();
      }
    } else if (state.grid[state.selectedCell.r][state.selectedCell.c] === CELL_WALL) {
      handleRemoveSelectedWall();
    }
  });

  dom.btnInspectorSell.addEventListener('click', handleSellSelectedTower);
  dom.btnInspectorPrio.addEventListener('click', handleCycleTowerPriority);
  dom.btnInspectorClose.addEventListener('click', () => {
    state.selectedCell = null;
    state.previewCell = null;
    state.classicPreviewTower = null;
    state.flashInvalid = null;
    haptic('light');
    audio.sfxClick();
    updateUI();
  });

  dom.inspectorClassicBuy.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-classic-buy]') : null;
    if (!btn || btn.hasAttribute('disabled')) return;
    const type = btn.getAttribute('data-classic-buy') as BaseElement | null;
    if (type && CLASSIC_BUILD_ORDER.includes(type)) {
      handleBuyClassicTower(type);
    }
  });
  dom.inspectorClassicBuy.addEventListener('pointerover', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-classic-buy]') : null;
    const type = btn?.getAttribute('data-classic-buy') as BaseElement | null;
    if (type && CLASSIC_BUILD_ORDER.includes(type)) {
      state.classicPreviewTower = type;
      updateClassicPadPreviewSub(dom, state, getLabBonuses().terrainMasteryBonus);
    }
  });
  dom.inspectorClassicBuy.addEventListener('focusin', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-classic-buy]') : null;
    const type = btn?.getAttribute('data-classic-buy') as BaseElement | null;
    if (type && CLASSIC_BUILD_ORDER.includes(type)) {
      state.classicPreviewTower = type;
      updateClassicPadPreviewSub(dom, state, getLabBonuses().terrainMasteryBonus);
    }
  });
  dom.inspectorClassicBuy.addEventListener('pointerleave', () => {
    state.classicPreviewTower = null;
    updateClassicPadPreviewSub(dom, state, getLabBonuses().terrainMasteryBonus);
  });
  dom.inspectorClassicBuy.addEventListener('focusout', (e) => {
    const next = e.relatedTarget;
    if (!(next instanceof Node) || !dom.inspectorClassicBuy.contains(next)) {
      state.classicPreviewTower = null;
      updateClassicPadPreviewSub(dom, state, getLabBonuses().terrainMasteryBonus);
    }
  });

  dom.inspectorClassicEvolve.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-classic-evolve]') : null;
    if (!btn || btn.hasAttribute('disabled')) return;
    const targetId = btn.getAttribute('data-classic-evolve') as FusionId | null;
    if (targetId) {
      handleEvolveClassicTower(targetId);
    }
  });

  dom.inspectorClassicBarricade.addEventListener('click', (e) => {
    const buildBtn =
      e.target instanceof Element ? e.target.closest('[data-barricade-build]') : null;
    if (buildBtn && !buildBtn.hasAttribute('disabled')) {
      const tier = buildBtn.getAttribute('data-barricade-build');
      if (isBarricadeTier(tier)) {
        handlePlaceBarricade(tier);
      }
      return;
    }
    const actionBtn =
      e.target instanceof Element ? e.target.closest('[data-barricade-action]') : null;
    if (!actionBtn || actionBtn.hasAttribute('disabled')) return;
    const action = actionBtn.getAttribute('data-barricade-action');
    if (action === 'upgrade') {
      handleUpgradeBarricade();
    } else if (action === 'repair') {
      handleRepairBarricade();
    } else if (action === 'remove') {
      handleRemoveBarricade();
    }
  });

  dom.btnGameOverRevive.addEventListener('click', () => {
    if (!canUseRevive(state.reviveUsed, ads.isRewardedAvailable())) return;
    const reviveLives = computeReviveLives(state.maxLives);
    dom.btnGameOverRevive.disabled = true;
    dom.btnGameOverRevive.textContent = tr('ads.reviveLoading');
    void ads.showRewardedAd('revive').then((res) => {
      if (!res.rewarded) {
        dom.btnGameOverRevive.disabled = false;
        dom.btnGameOverRevive.textContent = tr('ads.revive', { n: reviveLives });
        return;
      }
      state.reviveUsed = true;
      state.lives = Math.min(state.maxLives, reviveLives);
      const exits = getActiveExitPoints();
      const { kept, cleared } = filterEnemiesAfterRevive(state.enemies, exits);
      for (let i = 0; i < cleared.length; i++) {
        spawnParticles(cleared[i].x, cleared[i].y, '#4ade80', 10, 2.4);
      }
      for (let i = 0; i < exits.length; i++) {
        state.effects.push({
          type: 'ring',
          x: exits[i].c + 0.5,
          y: exits[i].r + 0.5,
          maxRadius: 4.5,
          color: '#4ade80',
          life: 0.48,
          maxLife: 0.48,
        });
      }
      state.enemies = kept;
      pendingSpawns = null;
      state.overclockTimer = 0;
      state.aegisShieldTimer = 0;
      state.aegisShieldCharges = 0;
      state.selectedCell = null;
      state.previewCell = null;
      state.classicPreviewTower = null;
      state.flashInvalid = null;
      for (let i = 0; i < state.towers.length; i++) {
        state.towers[i].stunTimer = 0;
        state.towers[i].sporeSlowTimer = 0;
      }
      state.phase =
        state.enemies.length > 0 || state.spawnQueue.length > 0 ? 'WAVE_COMBAT' : 'BUILD_READY';
      state.autoWaveTimer = 0;
      state.autoWaveCancelled = true;
      setScreen('playing');
      saveMissionState();
      const primaryExit = getPrimaryExitPoint();
      spawnFloatingText(
        primaryExit.c + 0.5,
        primaryExit.r - 0.2,
        tr('float.revive', { n: state.lives }),
        '#4ade80'
      );
      haptic('success');
      audio.sfxUpgrade();
      updateUI();
    });
  });

  dom.btnVictoryDouble.addEventListener('click', () => {
    if (!canDoubleVictoryReward(doubleRewardUsed, ads.isRewardedAvailable(), lastVictoryStars)) {
      return;
    }
    const bonusStars = lastVictoryStars;
    dom.btnVictoryDouble.disabled = true;
    dom.btnVictoryDouble.textContent = tr('ads.doubleRewardLoading');
    void ads.showRewardedAd('double_reward').then((res) => {
      if (!res.rewarded) {
        dom.btnVictoryDouble.disabled = false;
        dom.btnVictoryDouble.textContent = tr('ads.doubleReward', { n: bonusStars });
        return;
      }
      doubleRewardUsed = true;
      progress.addAdBonusStars(bonusStars);
      dom.btnVictoryDouble.disabled = true;
      dom.btnVictoryDouble.textContent = tr('ads.doubleRewardClaimed', { n: bonusStars });
      haptic('success');
      audio.sfxUpgrade();
    });
  });

  dom.btnDirectiveReroll.addEventListener('click', () => {
    if (
      !canRerollDirectives(
        state.directiveRerollUsed,
        ads.isRewardedAvailable(),
        state.directives,
        state.pendingDirectives
      )
    ) {
      return;
    }
    dom.btnDirectiveReroll.disabled = true;
    dom.btnDirectiveReroll.textContent = tr('ads.rerollLoading');
    void ads.showRewardedAd('directive_reroll').then((res) => {
      if (!res.rewarded) {
        dom.btnDirectiveReroll.disabled = false;
        dom.btnDirectiveReroll.textContent = tr('ads.reroll');
        return;
      }
      state.directiveRerollUsed = true;
      const rerollRng = isDailyMission()
        ? getDailyDirectiveRng(state.dailyDate ?? getUtcDateString(), state.wave * 100 + 7)
        : undefined;
      state.pendingDirectives = rerollDirectiveChoices(
        state.directives,
        state.pendingDirectives,
        3,
        rerollRng
      );
      renderDirectiveModal(dom, state.pendingDirectives, false);
      saveMissionState();
      haptic('medium');
      audio.sfxClick();
    });
  });

  dom.btnPrimaryCta.addEventListener('click', () => {
    if (state.phase === 'BUILD_DRAFT' && state.previewCell && state.previewCell.valid) {
      commitPreviewGem();
    } else if (state.phase === 'KEEP_SELECT' && state.selectedCell) {
      commitKeepGem(state.selectedCell.c, state.selectedCell.r);
    } else if (state.phase === 'BUILD_READY') {
      startWave();
    }
  });

  const canHoverPreview = (): boolean => {
    try {
      return Boolean(window.matchMedia?.('(hover: hover)').matches);
    } catch (_err) {
      return false;
    }
  };
  const togglePinnedWavePreview = (e: Event): void => {
    e.stopPropagation();
    if (isWavePreviewOpen() && wavePreviewPinned) {
      closeWavePreviewPopover();
    } else {
      wavePreviewPinned = true;
      openWavePreviewPopover();
    }
  };
  dom.btnWavePreview.addEventListener('click', togglePinnedWavePreview);
  dom.wavePreviewPills.addEventListener('click', togglePinnedWavePreview);
  dom.wavePreviewPopover.addEventListener('toggle', () => {
    const open = isWavePreviewOpen();
    dom.btnWavePreview.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open) wavePreviewPinned = false;
  });
  const onWavePreviewEnter = (): void => {
    if (!canHoverPreview() || state.phase === 'WAVE_COMBAT') return;
    openWavePreviewPopover();
  };
  const onWavePreviewLeave = (): void => {
    if (!canHoverPreview()) return;
    scheduleWavePreviewClose();
  };
  dom.btnWavePreview.addEventListener('pointerenter', onWavePreviewEnter);
  dom.btnWavePreview.addEventListener('pointerleave', onWavePreviewLeave);
  dom.btnPrimaryCta.addEventListener('pointerenter', onWavePreviewEnter);
  dom.btnPrimaryCta.addEventListener('pointerleave', onWavePreviewLeave);
  dom.wavePreviewPopover.addEventListener('pointerenter', clearWavePreviewHoverTimer);
  dom.wavePreviewPopover.addEventListener('pointerleave', onWavePreviewLeave);
  if (!supportsNativePopover) {
    document.addEventListener('click', (e) => {
      if (!isWavePreviewOpen()) return;
      const target = e.target;
      if (
        target instanceof Node &&
        (dom.wavePreviewPopover.contains(target) ||
          dom.btnWavePreview.contains(target) ||
          dom.wavePreviewPills.contains(target))
      ) {
        return;
      }
      closeWavePreviewPopover();
    });
  }

  dom.btnAbility0.addEventListener('click', () => handleActivateAbilitySlot(0));
  dom.btnAbility1.addEventListener('click', () => handleActivateAbilitySlot(1));

  dom.difficultySelector.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-diff]') : null;
    const raw = btn?.getAttribute('data-diff');
    if (!isDifficultyId(raw)) return;
    const campaign = progress.loadCampaign();
    const lock = getDifficultyLockStatus(raw, campaign, unlockAll);
    if (!lock.unlocked) {
      difficultyLockHint = tr('lock.diffNeed', {
        diff: tr(`diff.${raw}` as TKey),
        req: lock.requiredStars,
        miss: lock.missingStars,
      });
      sectorLockHint = '';
      refreshSectorScreen(campaign);
      audio.sfxError();
      haptic('error');
      return;
    }
    if (raw === selectedDifficulty && !difficultyLockHint) return;
    difficultyLockHint = '';
    selectedDifficulty = raw;
    saveDifficultyPref(selectedDifficulty);
    refreshSectorScreen(campaign);
    haptic('light');
    audio.sfxClick();
  });

  dom.abilitySelector.addEventListener('click', (e) => {
    const chip = e.target instanceof Element ? e.target.closest('[data-ability]') : null;
    const raw = chip?.getAttribute('data-ability');
    if (raw !== 'emp' && raw !== 'overclock' && raw !== 'supply_drop' && raw !== 'aegis_pulse') {
      return;
    }
    selectedAbilities = selectAbilityInLoadout(selectedAbilities, raw);
    saveAbilityLoadout(selectedAbilities);
    refreshSectorScreen();
    haptic('light');
    audio.sfxClick();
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

  dom.sidebarFusionsList.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-fuse]') : null;
    if (!btn || btn.hasAttribute('disabled')) return;
    const recipeId = btn.getAttribute('data-fuse') as FusionId | null;
    if (recipeId) handleFusion(recipeId);
  });

  const desktopMql =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(min-width: 960px)')
      : null;
  const syncDesktopLayout = (): void => {
    const isDesktop = !!desktopMql?.matches;
    syncDesktopInspectorHost(dom, isDesktop);
    if (isDesktop && state.drawerOpen) {
      closeDrawer();
    }
    handleResize();
  };
  if (desktopMql) {
    if (typeof desktopMql.addEventListener === 'function') {
      desktopMql.addEventListener('change', syncDesktopLayout);
    }
    syncDesktopInspectorHost(dom, desktopMql.matches);
  }

  // Main Menu, Codex & Settings Events
  let activeCodexTab: CodexTab = 'towers';
  let resetConfirmPending = false;
  const HUB_TAB_ORDER: readonly HubTab[] = ['play', 'lab', 'contracts', 'codex'];

  const syncCodexTabButtons = (tab: CodexTab, focusTab = false): void => {
    dom.codexContent.querySelectorAll<HTMLButtonElement>('[data-codex-tab]').forEach((el) => {
      const isActive = el.dataset.codexTab === tab;
      el.classList.toggle('active', isActive);
      el.setAttribute('aria-selected', isActive ? 'true' : 'false');
      el.tabIndex = isActive ? 0 : -1;
      if (isActive) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        if (focusTab) el.focus();
      }
    });
    renderCodexModal(dom, tab);
  };

  const openCodex = (tab: CodexTab = activeCodexTab): void => {
    activeCodexTab = tab;
    syncHubContentHosts(dom, 'modal');
    syncCodexTabButtons(tab);
    dom.codexModal.classList.add('visible');
    haptic('light');
  };

  const closeCodex = (): void => {
    dom.codexModal.classList.remove('visible');
    if (state.screen === 'title') {
      syncHubContentHosts(dom, 'hub');
    }
  };

  const setHubTab = (tab: HubTab, focusTab = false): void => {
    const changed = activeHubTab !== tab;
    activeHubTab = tab;
    if (tab === 'contracts') {
      unseenContractsCount = 0;
    }
    syncHubContentHosts(dom, 'hub');
    const campaign = progress.loadCampaign();
    if (tab === 'lab') {
      renderLabModal(dom, campaign);
    } else if (tab === 'contracts') {
      renderContractsModal(dom, campaign);
    } else if (tab === 'codex') {
      syncCodexTabButtons(activeCodexTab);
    }
    refreshMenu();
    dom.hubViewport.scrollTop = 0;
    if (changed) {
      haptic('light');
      audio.sfxClick();
    }
    if (focusTab) {
      dom.hubNav.querySelector<HTMLButtonElement>(`[data-hub-tab="${tab}"]`)?.focus();
    }
  };

  const setPreferredGameMode = (mode: GameMode, focusCard = false): void => {
    const changed = activeSectorModeTab !== mode;
    activeSectorModeTab = mode;
    difficultyLockHint = '';
    sectorLockHint = '';
    savePreferredMode(mode);
    refreshMenu();
    refreshSectorScreen();
    if (changed) {
      haptic('light');
      audio.sfxClick();
    }
    if (focusCard) {
      (mode === 'classic' ? dom.btnModeClassic : dom.btnModeMaze).focus();
    }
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
    else setScreen('sectors');
  });

  dom.btnMenuPlay.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    setScreen('sectors');
  });

  dom.btnMenuDaily.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    startDailyClassic();
  });

  dom.btnMenuWeekly.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    startWeeklyStage();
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

  dom.hubNav.addEventListener('click', (e) => {
    const tabBtn = e.target instanceof Element ? e.target.closest('[data-hub-tab]') : null;
    const raw = tabBtn?.getAttribute('data-hub-tab') as HubTab | null;
    if (raw && HUB_TAB_ORDER.includes(raw)) {
      audio.unlock();
      setHubTab(raw);
    }
  });

  dom.hubNav.addEventListener('keydown', (e) => {
    const idx = HUB_TAB_ORDER.indexOf(activeHubTab);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHubTab(HUB_TAB_ORDER[(idx + 1) % HUB_TAB_ORDER.length], true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHubTab(HUB_TAB_ORDER[(idx - 1 + HUB_TAB_ORDER.length) % HUB_TAB_ORDER.length], true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHubTab(HUB_TAB_ORDER[0], true);
    } else if (e.key === 'End') {
      e.preventDefault();
      setHubTab(HUB_TAB_ORDER[HUB_TAB_ORDER.length - 1], true);
    }
  });

  dom.hubModeGrid.addEventListener('click', (e) => {
    const card = e.target instanceof Element ? e.target.closest('[data-hub-mode]') : null;
    const raw = card?.getAttribute('data-hub-mode');
    if (raw === 'classic' || raw === 'maze') {
      audio.unlock();
      setPreferredGameMode(raw);
    }
  });

  dom.hubModeGrid.addEventListener('keydown', (e) => {
    if (
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight' ||
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown'
    ) {
      e.preventDefault();
      setPreferredGameMode(activeSectorModeTab === 'classic' ? 'maze' : 'classic', true);
    }
  });

  dom.btnSectorsBack.addEventListener('click', () => {
    haptic('light');
    setScreen('title');
  });

  dom.btnCloseCodex.addEventListener('click', closeCodex);
  dom.codexModal.addEventListener('click', (e) => {
    if (e.target === dom.codexModal) closeCodex();
  });
  let codexJumpTimer = 0;
  dom.codexContent.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    const tabBtn = target.closest('[data-codex-tab]');
    if (tabBtn) {
      const tab = tabBtn.getAttribute('data-codex-tab');
      if (isCodexTab(tab)) {
        activeCodexTab = tab;
        syncCodexTabButtons(tab);
        haptic('light');
      }
      return;
    }
    const jumpBtn = target.closest<HTMLElement>('[data-codex-jump]');
    if (jumpBtn) {
      const jumpId = jumpBtn.dataset.codexJump;
      if (!jumpId) return;
      const card = dom.codexBody.querySelector<HTMLElement>(`#codex-tower-${jumpId}`);
      if (card) {
        const reduced =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        card.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
        dom.codexBody
          .querySelectorAll('.codex-jump-highlight')
          .forEach((el) => el.classList.remove('codex-jump-highlight'));
        card.classList.add('codex-jump-highlight');
        window.clearTimeout(codexJumpTimer);
        codexJumpTimer = window.setTimeout(() => {
          card.classList.remove('codex-jump-highlight');
        }, 1200);
        haptic('light');
      }
    }
  });

  const codexTabsEl = dom.codexContent.querySelector<HTMLElement>('.codex-tabs');
  if (codexTabsEl) {
    codexTabsEl.addEventListener('keydown', (e) => {
      const currentIdx = CODEX_TABS.indexOf(activeCodexTab);
      if (currentIdx === -1) return;
      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % CODEX_TABS.length;
      else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + CODEX_TABS.length) % CODEX_TABS.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = CODEX_TABS.length - 1;
      if (nextIdx === -1) return;
      e.preventDefault();
      activeCodexTab = CODEX_TABS[nextIdx];
      syncCodexTabButtons(activeCodexTab, true);
      haptic('light');
    });

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'scroll()');
    if (!supportsScrollTimeline && typeof IntersectionObserver !== 'undefined') {
      const tabEls = Array.from(codexTabsEl.querySelectorAll<HTMLElement>('[data-codex-tab]'));
      const firstTab = tabEls[0];
      const lastTab = tabEls[tabEls.length - 1];
      if (firstTab && lastTab) {
        const edgeObs = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.target === firstTab) {
                codexTabsEl.classList.toggle('more-start', !entry.isIntersecting);
              } else if (entry.target === lastTab) {
                codexTabsEl.classList.toggle('more-end', !entry.isIntersecting);
              }
            }
          },
          { root: codexTabsEl, threshold: 0.99 }
        );
        edgeObs.observe(firstTab);
        edgeObs.observe(lastTab);
      }
    }
  }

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
    seenThreats = new Set();
    lastThreatKey = '';
    state.activeThreatBanner = null;
    state.tutorialDone = false;
    tutorialSawStep3 = false;
    unseenContractsCount = 0;
    const cleanCampaign = progress.loadCampaign();
    invalidateLabBonuses();
    const cleanSaved = progress.loadMission();
    activeSectorModeTab = loadPreferredMode(cleanCampaign, cleanSaved);
    difficultyLockHint = '';
    sectorLockHint = '';
    resetConfirmPending = false;
    dom.btnResetProgress.textContent = tr('settings.reset');
    dom.btnResetProgress.classList.remove('confirm');
    dom.resetStatus.textContent = tr('settings.resetDone');
    renderLabModal(dom, cleanCampaign);
    renderContractsModal(dom, cleanCampaign);
    refreshMenu();
    refreshSectorScreen(cleanCampaign, cleanSaved);
    updateUI();
    haptic('success');
  });

  dom.btnPauseMenu.addEventListener('click', () => {
    saveMissionState();
    setScreen('title');
    haptic('light');
  });

  // Sector Command Screen Events
  dom.sectorList.addEventListener('click', (e) => {
    const campaign = progress.loadCampaign();
    const classicCard =
      e.target instanceof Element ? e.target.closest('[data-classic-map]') : null;
    if (classicCard) {
      const mapId = parseInt(classicCard.getAttribute('data-classic-map') || '1', 10);
      const lock = getClassicMapLockStatus(mapId, campaign, unlockAll, selectedDifficulty);
      if (!lock.unlocked) {
        sectorLockHint = tr('lock.cardHint', { cond: formatLevelLockCondition(lock) });
        difficultyLockHint = '';
        refreshSectorScreen(campaign);
        audio.sfxError();
        haptic('error');
        return;
      }
      sectorLockHint = '';
      audio.unlock();
      haptic('medium');
      startClassicMap(mapId);
      return;
    }
    const card = e.target instanceof Element ? e.target.closest('[data-sector]') : null;
    if (!card) return;
    const id = parseInt(card.getAttribute('data-sector') || '1', 10);
    const lock = getMazeSectorLockStatus(id, campaign, unlockAll, selectedDifficulty);
    if (!lock.unlocked) {
      sectorLockHint = tr('lock.cardHint', { cond: formatLevelLockCondition(lock) });
      difficultyLockHint = '';
      refreshSectorScreen(campaign);
      audio.sfxError();
      haptic('error');
      return;
    }
    sectorLockHint = '';
    audio.unlock();
    haptic('medium');
    startSector(id);
  });

  dom.btnResumeMission.addEventListener('click', () => {
    audio.unlock();
    haptic('medium');
    const saved = progress.loadMission();
    if (saved) resumeSavedMission(saved);
    else setScreen('sectors');
  });

  // Pause / Victory / Defeat Events
  dom.btnPauseResume.addEventListener('click', () => {
    setScreen('playing');
    haptic('light');
  });

  dom.btnPauseRestart.addEventListener('click', () => {
    haptic('medium');
    if (isDailyMission()) startDailyClassic();
    else if (state.mode === 'classic') startClassicMap(state.classicSectorId);
    else startSector(state.sectorId);
  });

  dom.btnPauseSectors.addEventListener('click', () => {
    saveMissionState();
    setScreen('sectors');
    haptic('light');
  });

  function exitResultsWithMidgameAd(action: () => void): void {
    if (exitingResultScreen) return;
    exitingResultScreen = true;
    const completedBattles = getCompletedBattlesCount();
    void ads
      .showMidgameAd(completedBattles)
      .catch(() => {})
      .finally(() => {
        exitingResultScreen = false;
        action();
      });
  }

  dom.btnVictoryNext.addEventListener('click', () => {
    haptic('medium');
    exitResultsWithMidgameAd(() => {
      if (isWeeklyMission()) {
        const curStage = Math.max(0, Math.min(2, Math.floor(state.weeklyStage ?? 0)));
        if (curStage < 2) {
          startWeeklyStage(curStage + 1, state.weeklyWeek);
        } else {
          activeHubTab = 'play';
          setScreen('title');
        }
      } else if (isDailyMission()) {
        startDailyClassic();
      } else if (state.mode === 'classic') {
        const nextMap = getNextClassicMap(state.classicSectorId);
        if (nextMap) {
          startClassicMap(nextMap.id);
        } else {
          activeSectorModeTab = 'classic';
          setScreen('sectors');
        }
      } else if (state.sectorId > 0 && state.sectorId < SECTORS.length) {
        startSector(state.sectorId + 1);
      } else {
        startSector(0);
      }
    });
  });

  dom.btnVictorySectors.addEventListener('click', () => {
    haptic('light');
    exitResultsWithMidgameAd(() => {
      setScreen('sectors');
    });
  });

  dom.btnGameOverRetry.addEventListener('click', () => {
    haptic('medium');
    exitResultsWithMidgameAd(() => {
      if (isWeeklyMission()) startWeeklyStage(state.weeklyStage ?? 0, state.weeklyWeek);
      else if (isDailyMission()) startDailyClassic();
      else if (state.mode === 'classic') startClassicMap(state.classicSectorId);
      else startSector(state.sectorId);
    });
  });

  dom.btnGameOverSectors.addEventListener('click', () => {
    haptic('light');
    exitResultsWithMidgameAd(() => {
      setScreen('sectors');
    });
  });

  window.addEventListener('keydown', (e) => {
    const target = e.target;
    const isEditable =
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable);
    if (isEditable) return;

    const codexOpen = dom.codexModal.classList.contains('visible');
    const settingsOpen = dom.settingsModal.classList.contains('visible');
    const labOpen = dom.labModal.classList.contains('visible');
    const contractsOpen = dom.contractsModal.classList.contains('visible');
    const directiveOpen = dom.directiveModal.classList.contains('visible');
    const directivesListOpen = dom.directivesListModal.classList.contains('visible');
    if (e.key === 'Escape') {
      if (isWavePreviewOpen()) {
        closeWavePreviewPopover();
        return;
      }
      if (directiveOpen) return;
      if (contractsOpen) {
        closeContractsModal();
        return;
      }
      if (labOpen) {
        closeLabModal();
        return;
      }
      if (directivesListOpen) {
        closeDirectivesListModal();
        return;
      }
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
      } else if (state.screen === 'title' && activeHubTab !== 'play') {
        setHubTab('play');
      } else if (state.screen === 'playing') {
        saveMissionState();
        setScreen('paused');
        haptic('light');
      } else if (state.screen === 'paused') {
        setScreen('playing');
        haptic('light');
      }
      return;
    }
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      codexOpen ||
      settingsOpen ||
      labOpen ||
      contractsOpen ||
      directiveOpen ||
      directivesListOpen
    ) {
      return;
    }

    const isSpace = e.key === ' ' || e.code === 'Space';
    if (state.screen === 'title' && activeHubTab === 'play' && (e.key === 'Enter' || isSpace)) {
      if (document.activeElement instanceof HTMLButtonElement) return;
      e.preventDefault();
      audio.unlock();
      const saved = progress.loadMission();
      if (saved) resumeSavedMission(saved);
      else setScreen('sectors');
      return;
    }

    if (state.screen === 'paused' && isSpace && state.phase === 'WAVE_COMBAT') {
      e.preventDefault();
      setScreen('playing');
      haptic('light');
      return;
    }

    if (e.key === 'p' || e.key === 'P' || e.code === 'KeyP') {
      if (state.drawerOpen) {
        closeDrawer();
      } else if (state.screen === 'playing') {
        saveMissionState();
        setScreen('paused');
        haptic('light');
      } else if (state.screen === 'paused') {
        setScreen('playing');
        haptic('light');
      }
      return;
    }

    if (state.screen !== 'playing' || state.drawerOpen) return;

    if (isSpace) {
      if (state.phase === 'BUILD_READY') {
        e.preventDefault();
        startWave();
      } else if (state.phase === 'WAVE_COMBAT') {
        e.preventDefault();
        saveMissionState();
        setScreen('paused');
        haptic('light');
      }
      return;
    }

    if (state.mode === 'classic' && state.selectedCell) {
      const { c, r } = state.selectedCell;
      const map = getClassicMapConfig(state.classicSectorId);
      const pad = getClassicBuildPad(map, c, r);
      if (pad && !isClassicDebrisBlocked(state.grid, pad) && !getTowerAt(c, r)) {
        const numMatch = /^Digit([1-7])$/.exec(e.code) ?? /^([1-7])$/.exec(e.key);
        if (numMatch) {
          const idx = parseInt(numMatch[1], 10) - 1;
          const towerType = CLASSIC_BUILD_ORDER[idx];
          if (towerType) {
            e.preventDefault();
            handleBuyClassicTower(towerType);
            return;
          }
        }
      }
    }

    let targetSpeed: GameSpeed | null = null;
    if (e.key === '1' || e.code === 'Digit1') targetSpeed = 1;
    else if (e.key === '2' || e.code === 'Digit2') targetSpeed = 2;
    else if (e.key === '3' || e.code === 'Digit3') targetSpeed = 3;
    if (targetSpeed !== null) {
      if (state.speed !== targetSpeed) {
        state.speed = targetSpeed;
        saveMissionState();
        haptic('light');
        audio.sfxClick();
        updateUI();
      }
      return;
    }

    if (e.key === 'z' || e.key === 'Z' || e.code === 'KeyZ') {
      if (state.mode !== 'classic' && state.phase === 'BUILD_DRAFT') {
        e.preventDefault();
        handleUndoDraftPod();
      }
      return;
    }

    if (e.key === 'q' || e.key === 'Q' || e.code === 'KeyQ') {
      e.preventDefault();
      handleActivateAbilitySlot(0);
      return;
    }

    if (e.key === 'e' || e.key === 'E' || e.code === 'KeyE') {
      e.preventDefault();
      handleActivateAbilitySlot(1);
    }
  });

  // ------------------------------------------------------------------
  // Main Animation Loop
  // ------------------------------------------------------------------
  let lastTs = performance.now();

  function frame(now: number): void {
    const rawDt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;

    if (state.screen === 'playing' && !adPausedSimulation) {
      state.animTime += rawDt;
      const simDt = rawDt * state.speed;

      if (state.flashInvalid && state.flashInvalid.timer > 0) {
        state.flashInvalid.timer = Math.max(0, state.flashInvalid.timer - rawDt);
        if (state.flashInvalid.timer <= 0) {
          state.flashInvalid = null;
          updateUI();
        }
      }

      if (state.screenShake && state.screenShake.timer > 0) {
        state.screenShake.timer = Math.max(0, state.screenShake.timer - rawDt);
        if (state.screenShake.timer <= 0) state.screenShake = null;
      }

      if (state.mode === 'classic') {
        if (state.barricadeCooldown > 0) {
          const prevSec = Math.ceil(state.barricadeCooldown);
          const cdDt = state.phase === 'WAVE_COMBAT' ? simDt : rawDt;
          state.barricadeCooldown = Math.max(0, state.barricadeCooldown - cdDt);
          if (Math.ceil(state.barricadeCooldown) !== prevSec) {
            updateUI();
          }
        }
        for (let i = 0; i < state.barricades.length; i++) {
          const b = state.barricades[i];
          if ((b.hitFlash ?? 0) > 0) {
            b.hitFlash = Math.max(0, (b.hitFlash ?? 0) - rawDt);
          }
        }
      }

      if (state.autoWaveTimer > 0) {
        const modalOpen =
          dom.codexModal.classList.contains('visible') ||
          dom.settingsModal.classList.contains('visible') ||
          dom.labModal.classList.contains('visible') ||
          dom.contractsModal.classList.contains('visible') ||
          dom.directiveModal.classList.contains('visible') ||
          dom.directivesListModal.classList.contains('visible') ||
          state.pendingDirectives.length > 0;
        if (
          canAutoStartWave({
            autoWave: state.autoWave,
            screen: state.screen,
            phase: state.phase,
            drawerOpen: state.drawerOpen,
            modalOpen,
            autoWaveCancelled: state.autoWaveCancelled,
            wave: state.wave,
          })
        ) {
          const prevSec = Math.ceil(state.autoWaveTimer);
          state.autoWaveTimer = Math.max(0, state.autoWaveTimer - rawDt);
          if (state.autoWaveTimer <= 0) {
            startWave();
          } else if (Math.ceil(state.autoWaveTimer) !== prevSec) {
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

    renderCanvas(
      dom.ctx,
      layout,
      state,
      particlePool,
      floatPool,
      dom.fontSans,
      getLabBonuses().terrainMasteryBonus
    );
    requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------
  // Boot Sequence
  // ------------------------------------------------------------------
  refreshPath();
  state.draftStartPathLen = Math.max(0, state.currentPath.length - 1);
  applyHeroBanner(dom);
  syncHubContentHosts(dom, 'hub');
  handleResize();
  updateSoundToggleUI(dom, audio.muted);
  const initialCampaign = progress.loadCampaign();
  const initialSaved = progress.loadMission();
  renderLabModal(dom, initialCampaign);
  renderContractsModal(dom, initialCampaign);
  syncCodexTabButtons(activeCodexTab);
  refreshMenu();
  refreshSectorScreen(initialCampaign, initialSaved);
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
    const campaign = progress.loadCampaign();
    const saved = progress.loadMission();
    difficultyLockHint = '';
    sectorLockHint = '';
    refreshMenu();
    refreshSectorScreen(campaign, saved);
    syncCodexTabButtons(activeCodexTab);
    renderLabModal(dom, campaign);
    renderContractsModal(dom, campaign);
    if (state.pendingDirectives.length > 0) {
      renderDirectiveModal(
        dom,
        state.pendingDirectives,
        canRerollDirectives(
          state.directiveRerollUsed,
          ads.isRewardedAvailable(),
          state.directives,
          state.pendingDirectives
        )
      );
    }
    renderActiveDirectivesModal(dom, state.directives);
    updateSettingsUI(dom, audio.bgmMuted, audio.sfxMuted, state.autoWave);
    updateCloudSyncUI(dom, progress.status, progress.hasCloud);
    renderRecipesDrawer(dom, state);
    if (state.screen === 'victory') {
      const sec = getActiveSectorConfig();
      const vicStars = lastVictoryStars || calculateStars(state.lives, state.maxLives);
      updateVictoryModalUI(
        dom,
        sec,
        vicStars,
        state.lives,
        state.kills,
        state,
        canDoubleVictoryReward(doubleRewardUsed, ads.isRewardedAvailable(), vicStars),
        doubleRewardUsed
      );
    } else if (state.screen === 'gameover') {
      updateGameOverModalUI(
        dom,
        state.wave,
        state.kills,
        campaign.endlessBest,
        state,
        canUseRevive(state.reviveUsed, ads.isRewardedAvailable())
      );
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
  const classicRequested = params.get('mode') === 'classic';
  const dailyRequested =
    params.get('mode') === 'daily' ||
    params.get('sector') === String(DAILY_SECTOR_ID) ||
    telegram.launchMode === 'daily';
  if (params.get('autostart') === '1') {
    const rawSector = params.get('sector');
    const secParam = parseInt(rawSector || '0', 10);
    if (classicRequested) {
      startClassicMap(getClassicMapByParam(rawSector)?.id ?? 1);
    } else if (dailyRequested) {
      startDailyClassic();
    } else if (secParam >= 1 && secParam <= SECTORS.length) {
      startSector(secParam);
    } else {
      const saved = progress.loadMission();
      if (saved) resumeSavedMission(saved);
      else startSector(1);
    }
  } else if (classicRequested) {
    activeSectorModeTab = 'classic';
    setScreen('sectors');
  } else if (telegram.launchMode === 'daily') {
    activeHubTab = 'play';
    setScreen('title');
    dom.btnMenuDaily.classList.add('daily-highlight');
    setTimeout(() => dom.btnMenuDaily.classList.remove('daily-highlight'), 4000);
  } else {
    setScreen('title');
  }
  syncMusicForState();

  runCloudSync();

  window.__SECTOR_ZERO__ = {
    getState: () => {
      const sec = getActiveSectorConfig();
      const effectiveId = state.mode === 'classic' ? state.classicSectorId : state.sectorId;
      const campaign = progress.loadCampaign();
      const aliveEnemies = state.enemies.filter((e) => !e.dead).length;
      return {
        screen: state.screen,
        mode: state.mode,
        sectorId: state.sectorId,
        classicSectorId: state.classicSectorId,
        dailyDate: state.dailyDate,
        weeklyWeek: state.weeklyWeek,
        weeklyStage: state.weeklyStage,
        difficulty: state.difficulty,
        abilities: [...state.abilities],
        abilityCooldowns: { ...state.abilityCooldowns },
        overclockTimer: Number(state.overclockTimer.toFixed(2)),
        aegisShieldCharges: state.aegisShieldCharges,
        aegisShieldTimer: Number(state.aegisShieldTimer.toFixed(2)),
        phase: state.phase,
        wave: state.wave,
        lives: state.lives,
        maxLives: state.maxLives,
        gold: state.gold,
        speed: state.speed,
        draftIndex: state.draftIndex,
        draftUndoCount: state.draftStack.length,
        pathLength: state.currentPath.length,
        pathDelta: Math.max(0, state.currentPath.length - 1) - state.draftStartPathLen,
        autoWave: state.autoWave,
        autoWaveTimer: Number(state.autoWaveTimer.toFixed(2)),
        fusionsCount: state.fusionsCount,
        soldTowersCount: state.soldTowersCount,
        tutorialDone: state.tutorialDone,
        tutorialStep: getTutorialStep(state),
        contractsCount: sanitizeContracts(campaign.contracts).length,
        totalDamageDealt: Math.round(state.totalDamageDealt),
        earlyCalls: state.earlyCalls,
        canEarlyCall: canCallWaveEarly({
          phase: state.phase,
          spawnQueueLength: state.spawnQueue.length,
          aliveEnemies,
          wave: state.wave,
          sectorId: isWeeklyMission() ? WEEKLY_SECTOR_ID : isDailyMission() ? DAILY_SECTOR_ID : effectiveId,
          totalWaves: getEffectiveTotalWaves(sec, state.difficulty),
          pendingDirectivesCount: state.pendingDirectives.length,
          takenDirectives: state.directives,
        }),
        directives: state.directives.slice(),
        pendingDirectives: state.pendingDirectives.slice(),
        availableLabStars: getAvailableStars(campaign),
        spentLabStars: getSpentStars(campaign.lab),
        towerCount: state.towers.length,
        enemyCount: state.enemies.length,
        syncStatus: progress.status,
        hasCloud: progress.hasCloud,
        adPlatform: ads.platform,
        rewardedAvailable: ads.isRewardedAvailable(),
        reviveUsed: state.reviveUsed,
        directiveRerollUsed: state.directiveRerollUsed,
        nextWavePreview: getNextWavePreview(state),
        musicMode: audio.musicMode,
        musicTrackUrl: audio.currentTrackUrl,
        musicPaused: audio.musicPaused,
        hubTab: activeHubTab,
        preferredMode: activeSectorModeTab,
        contractBonusStars: getContractBonusStars(campaign.contracts),
        abilitiesUsed: state.abilitiesUsed,
        classicEvolutionsCount: state.classicEvolutionsCount,
        synergyTriggers: state.synergyTriggers,
        barricadeCount: state.barricades.filter((b) => b.hp > 0).length,
        barricadeCooldown: Number(state.barricadeCooldown.toFixed(1)),
        unlockAll,
      };
    },
    ...(ads.platform === 'debug'
      ? {
          debugTriggerGameOver: () => {
            state.lives = 0;
            triggerGameOver();
          },
          debugOpenDirectiveModal: () => {
            state.pendingDirectives = rollDirectiveChoices(state.directives, 3);
            openDirectiveModal(true);
          },
        }
      : {}),
  };

  requestAnimationFrame(frame);
}
