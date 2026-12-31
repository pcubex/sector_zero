import {
  ABILITY_DEFS,
  ABILITY_IDS,
  DEFAULT_ABILITY_LOADOUT,
  canActivateAbility,
  getAbilityCooldown,
} from './abilities.ts';
import {
  BARRICADE_DEFS,
  BARRICADE_TIERS,
  getBarricadeAt,
  getBarricadeBuildCost,
  getBarricadeMaxHp,
  getBarricadeRepairCost,
  getBarricadeSalvageValue,
  getBarricadeUpgradeCost,
  getMaxBarricadesForClassicMap,
  isClassicRoadTile,
} from './barricades.ts';
import {
  FUSION_RECIPES,
  TOWER_DEFS,
  canCallWaveEarly,
  findFusionPair,
  getAdjacencyBuffs,
  getAvailableFusions,
  getClassicEvolutionCost,
  getClassicEvolutions,
  getClassicTowerCost,
  getEffectiveTotalWaves,
  getEffectiveWavesBeforeBoss,
  getMissionSectorConfig,
  getMvpTower,
  getNextWaveComposition,
  getNextWavePreview,
  getTowerSellValue,
  getTowerStats,
  getTowerUpgradeRefund,
  isAirWave,
  isMixedAirWave,
  isPowerNode,
  isPreFirstWave,
  type NextWaveDetail,
  type WaveThreatTag,
} from './config.ts';
import {
  buildCodexAbilityEntries,
  buildCodexBossEntries,
  buildCodexDirectiveEntries,
  buildCodexEnemyEntries,
  buildCodexSynergyEntries,
  buildCodexTowerEntries,
  getCodexBossResist,
  getCodexDirectiveSchedule,
  getCodexMechanicsData,
  type CodexDamageTrait,
  type CodexTab,
} from './codex.ts';
import { getBossWaveKinds } from './enemies.ts';
import {
  ENEMY_SPRITE_FRAMES,
  getBarricadeIconUrl,
  getEnemySpriteUrl,
  getTowerIconUrl,
} from './sprites.ts';
import {
  CLASSIC_MAPS,
  getClassicBuildPad,
  getClassicMapConfig,
  getClassicPadBonuses,
  getClassicPadClearCost,
  getClassicPadEffectiveType,
  getNextClassicMap,
  getUniqueClassicPortals,
} from './classic.ts';
import { computeReviveLives } from './ads.ts';
import {
  CONTRACT_CATEGORIES,
  CONTRACT_DEFS,
  CONTRACT_IDS,
  sanitizeContracts,
} from './contracts.ts';
import { getDailyClassicSpec, getUtcDateString } from './daily.ts';
import {
  WEEKLY_REWARD_STARS,
  getUtcIsoWeekKey,
  getWeeklyBarricadeModifiers,
  getWeeklyOdysseySpec,
  isTowerAllowedInWeekly,
} from './weekly.ts';
import {
  DIRECTIVE_DEFS,
  computeDirectiveModifiers,
  getEffectiveTowerRange,
  getFortifiedWallDamageMul,
} from './directives.ts';
import { SECTORS, getSectorConfig } from './levels.ts';
import {
  CONTRACTS_PER_BONUS_STAR,
  LAB_BRANCHES,
  LAB_BRANCH_IDS,
  LAB_MAX_LEVEL,
  LAB_PERKS,
  MAX_CONTRACT_BONUS_STARS,
  SELL_REFUND_BONUSES,
  canUpgradeLabPerk,
  computeLabBonuses,
  getAdBonusStars,
  getAvailableStars,
  getClassicStarsTotal,
  getContractBonusStars,
  getEffectiveEarlyWaveBonus,
  getEffectivePowerNodeRateMul,
  getEffectiveWallRemoveCost,
  getLabBranchLevels,
  getMapStars,
  getMazeStarsTotal,
  getModeStarsTotalForDifficulty,
  getPerkLevel,
  getPerkNextCost,
  getSpentStars,
  getWeeklyBonusStars,
  type LabBonuses,
} from './meta.ts';
import {
  getClassicMapLockStatus,
  getDifficultyLockStatus,
  getMazeSectorLockStatus,
  type LevelLockStatus,
} from './progression.ts';
import {
  LANGS,
  LOCALE_META,
  classicMapName,
  classicMapSub,
  enemyDesc,
  enemyName,
  getLang,
  onLangChange,
  sectorName,
  sectorSub,
  setLang,
  t,
  targetModeLabel,
  tn,
  towerName,
  towerRole,
  towerShort,
  translateReason,
  type Lang,
  type TKey,
} from './i18n.ts';
import { getBarricadeSvg, getTowerSvg } from './renderer.ts';
import type { CloudSyncState } from './storage.ts';
import {
  CELL_EMPTY,
  CELL_OBSTACLE,
  CELL_WALL,
  CLASSIC_BUILD_ORDER,
  DAILY_SECTOR_ID,
  PODS_PER_DRAFT,
  WALL_REMOVE_COST,
  WEEKLY_SECTOR_ID,
  type AbilityLoadout,
  type BarricadeTier,
  type BaseElement,
  type CampaignData,
  type ContractId,
  type DifficultyId,
  type DirectiveId,
  type GameMode,
  type GameScreen,
  type GameState,
  type HubTab,
  type LabPerkId,
  type SavedMission,
  type SectorConfig,
  type TargetMode,
  type Tower,
  type TowerId,
} from './types.ts';

declare const __HAS_HERO_BANNER__: boolean | undefined;

export type { CodexTab };

export interface GameDOM {
  appShell: HTMLElement;
  hudWave: HTMLElement;
  hudLives: HTMLElement;
  hudShield: HTMLElement;
  hudGold: HTMLElement;
  btnSpeed: HTMLButtonElement;
  btnSound: HTMLButtonElement;
  iconSoundOn: HTMLElement;
  iconSoundOff: HTMLElement;
  btnMenu: HTMLButtonElement;

  phaseText: HTMLElement;
  wavePreviewPills: HTMLElement;
  btnDirectivesHud: HTMLButtonElement;
  pathLenBadge: HTMLElement;
  phaseSub: HTMLElement;
  btnAutoWave: HTMLButtonElement;

  canvasWrap: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  fontSans: string;

  tutorialBanner: HTMLElement;
  tutorialStepPill: HTMLElement;
  tutorialText: HTMLElement;
  btnTutorialSkip: HTMLButtonElement;

  threatBanner: HTMLElement;
  threatSprite: HTMLElement;
  threatTitle: HTMLElement;
  threatDesc: HTMLElement;
  btnThreatDismiss: HTMLButtonElement;

  inspectorSlotMobile: HTMLElement;
  inspectorSlotDesktop: HTMLElement;
  inspectorRow: HTMLElement;
  inspectorIcon: HTMLElement;
  inspectorTitle: HTMLElement;
  inspectorSub: HTMLElement;
  inspectorTelemetry: HTMLElement;
  inspectorActions: HTMLElement;
  inspectorClassicBuy: HTMLElement;
  inspectorClassicEvolve: HTMLElement;
  inspectorClassicBarricade: HTMLElement;
  btnInspectorClose: HTMLButtonElement;
  btnInspectorAction: HTMLButtonElement;
  btnInspectorPrio: HTMLButtonElement;
  btnInspectorSell: HTMLButtonElement;

  btnAbility0: HTMLButtonElement;
  btnAbility1: HTMLButtonElement;

  desktopSidebar: HTMLElement;
  sidebarFuseReady: HTMLElement;
  sidebarFusionsList: HTMLElement;
  sidebarDirectivesList: HTMLElement;
  sidebarHotkeys: HTMLElement;

  btnRecipes: HTMLButtonElement;
  fuseBadge: HTMLElement;
  btnUndo: HTMLButtonElement;
  btnEarlyWave: HTMLButtonElement;
  btnPrimaryCta: HTMLButtonElement;
  btnWavePreview: HTMLButtonElement;
  wavePreviewPopover: HTMLElement;
  btnCancelAutoWave: HTMLButtonElement;

  drawerBackdrop: HTMLElement;
  recipesDrawer: HTMLElement;
  recipesList: HTMLElement;
  drawerReadyPill: HTMLElement;
  btnCloseDrawer: HTMLButtonElement;

  menuScreen: HTMLElement;
  menuStarsLabel: HTMLElement;
  btnMenuLang: HTMLButtonElement;
  btnMenuSettings: HTMLButtonElement;
  hubViewport: HTMLElement;
  hubPanelPlay: HTMLElement;
  hubPanelLab: HTMLElement;
  hubPanelContracts: HTMLElement;
  hubPanelCodex: HTMLElement;
  labHubSlot: HTMLElement;
  contractsHubSlot: HTMLElement;
  codexHubSlot: HTMLElement;
  menuHero: HTMLElement;
  hubModeGrid: HTMLElement;
  btnModeClassic: HTMLButtonElement;
  btnModeMaze: HTMLButtonElement;
  modeClassicStars: HTMLElement;
  modeMazeStars: HTMLElement;
  btnMenuContinue: HTMLButtonElement;
  menuContinueLabel: HTMLElement;
  btnMenuPlay: HTMLButtonElement;
  btnMenuDaily: HTMLButtonElement;
  menuDailyStatus: HTMLElement;
  btnMenuWeekly: HTMLButtonElement;
  menuWeeklyWeek: HTMLElement;
  menuWeeklyReward: HTMLElement;
  menuWeeklyMod: HTMLElement;
  menuWeeklyStages: HTMLElement;
  menuWeeklyCta: HTMLElement;
  btnMenuEndless: HTMLButtonElement;
  menuEndlessBest: HTMLElement;
  menuFooter: HTMLElement;
  menuFooterText: HTMLElement;
  hubNav: HTMLElement;
  hubLabBadge: HTMLElement;
  hubContractsBadge: HTMLElement;

  sectorScreen: HTMLElement;
  btnSectorsBack: HTMLButtonElement;
  sectorModeTitle: HTMLElement;
  sectorModeSub: HTMLElement;
  sectorDevPill: HTMLElement;
  totalStarsLabel: HTMLElement;
  difficultySelector: HTMLElement;
  difficultyDesc: HTMLElement;
  difficultyLockHint: HTMLElement;
  abilitySelector: HTMLElement;
  sectorResumeWrap: HTMLElement;
  btnResumeMission: HTMLButtonElement;
  resumeLabel: HTMLElement;
  sectorLockHint: HTMLElement;
  sectorList: HTMLElement;

  codexModal: HTMLElement;
  btnCloseCodex: HTMLButtonElement;
  codexModalSlot: HTMLElement;
  codexContent: HTMLElement;
  codexBody: HTMLElement;

  settingsModal: HTMLElement;
  btnCloseSettings: HTMLButtonElement;
  btnToggleBgm: HTMLButtonElement;
  btnToggleSfx: HTMLButtonElement;
  btnToggleAutoWave: HTMLButtonElement;
  btnSettingsLang: HTMLButtonElement;
  settingsCloudSub: HTMLElement;
  btnCloudSync: HTMLButtonElement;
  btnResetProgress: HTMLButtonElement;
  resetStatus: HTMLElement;

  pauseModal: HTMLElement;
  btnPauseResume: HTMLButtonElement;
  btnPauseRestart: HTMLButtonElement;
  btnPauseSectors: HTMLButtonElement;
  btnPauseMenu: HTMLButtonElement;

  victoryModal: HTMLElement;
  victoryStars: HTMLElement;
  victorySub: HTMLElement;
  vicLives: HTMLElement;
  vicKills: HTMLElement;
  vicWaves: HTMLElement;
  vicMvpIcon: HTMLElement;
  vicMvpName: HTMLElement;
  vicMvpStats: HTMLElement;
  vicMaze: HTMLElement;
  vicSynergies: HTMLElement;
  vicFusions: HTMLElement;
  vicEarly: HTMLElement;
  vicDamage: HTMLElement;
  btnVictoryDouble: HTMLButtonElement;
  btnVictoryNext: HTMLButtonElement;
  btnVictoryShare: HTMLButtonElement;
  btnVictorySectors: HTMLButtonElement;

  gameOverModal: HTMLElement;
  goWave: HTMLElement;
  goKills: HTMLElement;
  goBest: HTMLElement;
  goMvpIcon: HTMLElement;
  goMvpName: HTMLElement;
  goMvpStats: HTMLElement;
  goMaze: HTMLElement;
  goSynergies: HTMLElement;
  goFusions: HTMLElement;
  goEarly: HTMLElement;
  goDamage: HTMLElement;
  btnGameOverRevive: HTMLButtonElement;
  btnGameOverRetry: HTMLButtonElement;
  btnGameOverShare: HTMLButtonElement;
  btnGameOverSectors: HTMLButtonElement;

  labModal: HTMLElement;
  btnCloseLab: HTMLButtonElement;
  labModalSlot: HTMLElement;
  labContent: HTMLElement;
  labStarsFree: HTMLElement;
  labStarsSpent: HTMLElement;
  labStarsBonus: HTMLElement;
  btnLabRespec: HTMLButtonElement;
  labPerksList: HTMLElement;

  directiveModal: HTMLElement;
  directiveChoices: HTMLElement;
  btnDirectiveReroll: HTMLButtonElement;

  directivesListModal: HTMLElement;
  btnCloseDirectivesList: HTMLButtonElement;
  directivesActiveList: HTMLElement;

  contractsModal: HTMLElement;
  btnCloseContracts: HTMLButtonElement;
  contractsModalSlot: HTMLElement;
  contractsContent: HTMLElement;
  contractsProgressLabel: HTMLElement;
  contractsBonusNote: HTMLElement;
  contractsProgressFill: HTMLElement;
  contractsList: HTMLElement;

  contractToast: HTMLElement;
  contractToastIcon: HTMLElement;
  contractToastText: HTMLElement;
}

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required DOM element: #${id}`);
  }
  return el as T;
}

const lastRenderedHtml = new WeakMap<HTMLElement, string>();

function setHtmlIfChanged(el: HTMLElement, html: string): void {
  if (lastRenderedHtml.get(el) === html) return;
  lastRenderedHtml.set(el, html);
  el.innerHTML = html;
}

function setInspectorIcon(el: HTMLElement, html: string): void {
  if (!html) {
    setHtmlIfChanged(el, '');
    el.style.display = 'none';
    return;
  }
  setHtmlIfChanged(el, html);
  el.style.display = 'flex';
}

let spriteFallbackBound = false;

function bindSpriteIconFallback(): void {
  if (spriteFallbackBound || typeof document === 'undefined') return;
  spriteFallbackBound = true;
  document.addEventListener(
    'error',
    (ev) => {
      const target = ev.target;
      if (
        typeof HTMLImageElement !== 'undefined' &&
        target instanceof HTMLImageElement &&
        target.classList.contains('tower-sprite-icon')
      ) {
        target.closest('.tower-icon-slot')?.classList.add('is-fallback');
      }
    },
    true
  );
}

export function renderTowerIconHtml(type: TowerId | 'wall', size = 32): string {
  const svgSize = Math.max(16, Math.round(size - 6));
  const url = getTowerIconUrl(type);
  if (type === 'wall' || !url) {
    return `<span class="tower-icon-slot is-fallback" data-tower-icon="${type}" style="--icon-size:${size}px;--icon-accent:#64748b;" aria-hidden="true"><span class="tower-icon-fallback">${getTowerSvg(type, svgSize)}</span></span>`;
  }
  const accent = TOWER_DEFS[type].color;
  return `<span class="tower-icon-slot" data-tower-icon="${type}" style="--icon-size:${size}px;--icon-accent:${accent};" aria-hidden="true"><img class="tower-sprite-icon is-sheet" src="${url}" alt="" draggable="false" decoding="async" /><span class="tower-icon-fallback">${getTowerSvg(type, svgSize)}</span></span>`;
}

export function renderBarricadeIconHtml(tier: BarricadeTier, size = 32): string {
  const accent = BARRICADE_DEFS[tier].color;
  const url = getBarricadeIconUrl(tier);
  const svgSize = Math.max(16, Math.round(size - 6));
  return `<span class="tower-icon-slot is-barricade" data-barricade-icon="${tier}" style="--icon-size:${size}px;--icon-accent:${accent};" aria-hidden="true"><img class="tower-sprite-icon" src="${url}" alt="" draggable="false" decoding="async" /><span class="tower-icon-fallback">${getBarricadeSvg(tier, svgSize)}</span></span>`;
}

export function queryGameDOM(): GameDOM {
  bindSpriteIconFallback();
  const canvas = byId<HTMLCanvasElement>('game-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D rendering context');
  }

  const dom: GameDOM = {
    appShell: byId('app-shell'),
    hudWave: byId('hud-wave'),
    hudLives: byId('hud-lives'),
    hudShield: byId('hud-shield'),
    hudGold: byId('hud-gold'),
    btnSpeed: byId<HTMLButtonElement>('btn-speed'),
    btnSound: byId<HTMLButtonElement>('btn-sound'),
    iconSoundOn: byId('icon-sound-on'),
    iconSoundOff: byId('icon-sound-off'),
    btnMenu: byId<HTMLButtonElement>('btn-menu'),

    phaseText: byId('phase-text'),
    wavePreviewPills: byId('wave-preview-pills'),
    btnDirectivesHud: byId<HTMLButtonElement>('btn-directives-hud'),
    pathLenBadge: byId('path-len-badge'),
    phaseSub: byId('phase-sub'),
    btnAutoWave: byId<HTMLButtonElement>('btn-autowave'),

    canvasWrap: byId('canvas-wrap'),
    canvas,
    ctx,
    fontSans: getComputedStyle(document.body).fontFamily || 'sans-serif',

    tutorialBanner: byId('tutorial-banner'),
    tutorialStepPill: byId('tutorial-step-pill'),
    tutorialText: byId('tutorial-text'),
    btnTutorialSkip: byId<HTMLButtonElement>('btn-tutorial-skip'),

    threatBanner: byId('threat-banner'),
    threatSprite: byId('threat-sprite'),
    threatTitle: byId('threat-title'),
    threatDesc: byId('threat-desc'),
    btnThreatDismiss: byId<HTMLButtonElement>('btn-threat-dismiss'),

    inspectorSlotMobile: byId('inspector-slot-mobile'),
    inspectorSlotDesktop: byId('inspector-slot-desktop'),
    inspectorRow: byId('inspector-row'),
    inspectorIcon: byId('inspector-icon'),
    inspectorTitle: byId('inspector-title'),
    inspectorSub: byId('inspector-sub'),
    inspectorTelemetry: byId('inspector-telemetry'),
    inspectorActions: byId('inspector-actions'),
    inspectorClassicBuy: byId('inspector-classic-buy'),
    inspectorClassicEvolve: byId('inspector-classic-evolve'),
    inspectorClassicBarricade: byId('inspector-classic-barricade'),
    btnInspectorClose: byId<HTMLButtonElement>('btn-inspector-close'),
    btnInspectorAction: byId<HTMLButtonElement>('btn-inspector-action'),
    btnInspectorPrio: byId<HTMLButtonElement>('btn-inspector-prio'),
    btnInspectorSell: byId<HTMLButtonElement>('btn-inspector-sell'),

    btnAbility0: byId<HTMLButtonElement>('btn-ability-0'),
    btnAbility1: byId<HTMLButtonElement>('btn-ability-1'),

    desktopSidebar: byId('desktop-sidebar'),
    sidebarFuseReady: byId('sidebar-fuse-ready'),
    sidebarFusionsList: byId('sidebar-fusions-list'),
    sidebarDirectivesList: byId('sidebar-directives-list'),
    sidebarHotkeys: document.querySelector<HTMLElement>('.sidebar-hotkeys') ?? byId('desktop-sidebar'),

    btnRecipes: byId<HTMLButtonElement>('btn-recipes'),
    fuseBadge: byId('fuse-count-badge'),
    btnUndo: byId<HTMLButtonElement>('btn-undo'),
    btnEarlyWave: byId<HTMLButtonElement>('btn-early-wave'),
    btnPrimaryCta: byId<HTMLButtonElement>('btn-primary-cta'),
    btnWavePreview: byId<HTMLButtonElement>('btn-wave-preview'),
    wavePreviewPopover: byId('wave-preview-popover'),
    btnCancelAutoWave: byId<HTMLButtonElement>('btn-cancel-autowave'),

    drawerBackdrop: byId('drawer-backdrop'),
    recipesDrawer: byId('recipes-drawer'),
    recipesList: byId('recipes-list'),
    drawerReadyPill: byId('drawer-ready-pill'),
    btnCloseDrawer: byId<HTMLButtonElement>('btn-close-drawer'),

    menuScreen: byId('menu-screen'),
    menuStarsLabel: byId('menu-stars-label'),
    btnMenuLang: byId<HTMLButtonElement>('btn-menu-lang'),
    btnMenuSettings: byId<HTMLButtonElement>('btn-menu-settings'),
    hubViewport: byId('hub-viewport'),
    hubPanelPlay: byId('hub-panel-play'),
    hubPanelLab: byId('hub-panel-lab'),
    hubPanelContracts: byId('hub-panel-contracts'),
    hubPanelCodex: byId('hub-panel-codex'),
    labHubSlot: byId('lab-hub-slot'),
    contractsHubSlot: byId('contracts-hub-slot'),
    codexHubSlot: byId('codex-hub-slot'),
    menuHero: byId('menu-hero'),
    hubModeGrid: byId('hub-mode-grid'),
    btnModeClassic: byId<HTMLButtonElement>('btn-mode-classic'),
    btnModeMaze: byId<HTMLButtonElement>('btn-mode-maze'),
    modeClassicStars: byId('mode-classic-stars'),
    modeMazeStars: byId('mode-maze-stars'),
    btnMenuContinue: byId<HTMLButtonElement>('btn-menu-continue'),
    menuContinueLabel: byId('menu-continue-label'),
    btnMenuPlay: byId<HTMLButtonElement>('btn-menu-play'),
    btnMenuDaily: byId<HTMLButtonElement>('btn-menu-daily'),
    menuDailyStatus: byId('menu-daily-status'),
    btnMenuWeekly: byId<HTMLButtonElement>('btn-menu-weekly'),
    menuWeeklyWeek: byId('menu-weekly-week'),
    menuWeeklyReward: byId('menu-weekly-reward'),
    menuWeeklyMod: byId('menu-weekly-mod'),
    menuWeeklyStages: byId('menu-weekly-stages'),
    menuWeeklyCta: byId('menu-weekly-cta'),
    btnMenuEndless: byId<HTMLButtonElement>('btn-menu-endless'),
    menuEndlessBest: byId('menu-endless-best'),
    menuFooter: byId('menu-footer'),
    menuFooterText: document.getElementById('menu-footer-text') ?? byId('menu-footer'),
    hubNav: byId('hub-nav'),
    hubLabBadge: byId('hub-lab-badge'),
    hubContractsBadge: byId('hub-contracts-badge'),

    sectorScreen: byId('sector-screen'),
    btnSectorsBack: byId<HTMLButtonElement>('btn-sectors-back'),
    sectorModeTitle: byId('sector-mode-title'),
    sectorModeSub: byId('sector-mode-sub'),
    sectorDevPill: byId('sector-dev-pill'),
    totalStarsLabel: byId('total-stars-label'),
    difficultySelector: byId('difficulty-selector'),
    difficultyDesc: byId('difficulty-desc'),
    difficultyLockHint: byId('difficulty-lock-hint'),
    abilitySelector: byId('ability-selector'),
    sectorResumeWrap: byId('sector-resume-wrap'),
    btnResumeMission: byId<HTMLButtonElement>('btn-resume-mission'),
    resumeLabel: byId('resume-label'),
    sectorLockHint: byId('sector-lock-hint'),
    sectorList: byId('sector-list'),

    codexModal: byId('codex-modal'),
    btnCloseCodex: byId<HTMLButtonElement>('btn-close-codex'),
    codexModalSlot: byId('codex-modal-slot'),
    codexContent: byId('codex-content'),
    codexBody: byId('codex-body'),

    settingsModal: byId('settings-modal'),
    btnCloseSettings: byId<HTMLButtonElement>('btn-close-settings'),
    btnToggleBgm: byId<HTMLButtonElement>('btn-toggle-bgm'),
    btnToggleSfx: byId<HTMLButtonElement>('btn-toggle-sfx'),
    btnToggleAutoWave: byId<HTMLButtonElement>('btn-toggle-autowave'),
    btnSettingsLang: byId<HTMLButtonElement>('btn-settings-lang'),
    settingsCloudSub: byId('settings-cloud-sub'),
    btnCloudSync: byId<HTMLButtonElement>('btn-cloud-sync'),
    btnResetProgress: byId<HTMLButtonElement>('btn-reset-progress'),
    resetStatus: byId('reset-status'),

    pauseModal: byId('pause-modal'),
    btnPauseResume: byId<HTMLButtonElement>('btn-pause-resume'),
    btnPauseRestart: byId<HTMLButtonElement>('btn-pause-restart'),
    btnPauseSectors: byId<HTMLButtonElement>('btn-pause-sectors'),
    btnPauseMenu: byId<HTMLButtonElement>('btn-pause-menu'),

    victoryModal: byId('victory-modal'),
    victoryStars: byId('victory-stars'),
    victorySub: byId('victory-sub'),
    vicLives: byId('vic-lives'),
    vicKills: byId('vic-kills'),
    vicWaves: byId('vic-waves'),
    vicMvpIcon: byId('vic-mvp-icon'),
    vicMvpName: byId('vic-mvp-name'),
    vicMvpStats: byId('vic-mvp-stats'),
    vicMaze: byId('vic-maze'),
    vicSynergies: byId('vic-synergies'),
    vicFusions: byId('vic-fusions'),
    vicEarly: byId('vic-early'),
    vicDamage: byId('vic-damage'),
    btnVictoryDouble: byId<HTMLButtonElement>('btn-victory-double'),
    btnVictoryNext: byId<HTMLButtonElement>('btn-victory-next'),
    btnVictoryShare: byId<HTMLButtonElement>('btn-victory-share'),
    btnVictorySectors: byId<HTMLButtonElement>('btn-victory-sectors'),

    gameOverModal: byId('gameover-modal'),
    goWave: byId('go-wave'),
    goKills: byId('go-kills'),
    goBest: byId('go-best'),
    goMvpIcon: byId('go-mvp-icon'),
    goMvpName: byId('go-mvp-name'),
    goMvpStats: byId('go-mvp-stats'),
    goMaze: byId('go-maze'),
    goSynergies: byId('go-synergies'),
    goFusions: byId('go-fusions'),
    goEarly: byId('go-early'),
    goDamage: byId('go-damage'),
    btnGameOverRevive: byId<HTMLButtonElement>('btn-gameover-revive'),
    btnGameOverRetry: byId<HTMLButtonElement>('btn-gameover-retry'),
    btnGameOverShare: byId<HTMLButtonElement>('btn-gameover-share'),
    btnGameOverSectors: byId<HTMLButtonElement>('btn-gameover-sectors'),

    labModal: byId('lab-modal'),
    btnCloseLab: byId<HTMLButtonElement>('btn-close-lab'),
    labModalSlot: byId('lab-modal-slot'),
    labContent: byId('lab-content'),
    labStarsFree: byId('lab-stars-free'),
    labStarsSpent: byId('lab-stars-spent'),
    labStarsBonus: byId('lab-stars-bonus'),
    btnLabRespec: byId<HTMLButtonElement>('btn-lab-respec'),
    labPerksList: byId('lab-perks-list'),

    directiveModal: byId('directive-modal'),
    directiveChoices: byId('directive-choices'),
    btnDirectiveReroll: byId<HTMLButtonElement>('btn-directive-reroll'),

    directivesListModal: byId('directives-list-modal'),
    btnCloseDirectivesList: byId<HTMLButtonElement>('btn-close-directives-list'),
    directivesActiveList: byId('directives-active-list'),

    contractsModal: byId('contracts-modal'),
    btnCloseContracts: byId<HTMLButtonElement>('btn-close-contracts'),
    contractsModalSlot: byId('contracts-modal-slot'),
    contractsContent: byId('contracts-content'),
    contractsProgressLabel: byId('contracts-progress-label'),
    contractsBonusNote: byId('contracts-bonus-note'),
    contractsProgressFill: byId('contracts-progress-fill'),
    contractsList: byId('contracts-list'),

    contractToast: byId('contract-toast'),
    contractToastIcon: byId('contract-toast-icon'),
    contractToastText: byId('contract-toast-text'),
  };
  initLangPicker(dom);
  return dom;
}

let langPickerReady = false;

function initLangPicker(dom: GameDOM): void {
  if (langPickerReady || typeof document === 'undefined') return;
  langPickerReady = true;

  const overlay = document.createElement('div');
  overlay.id = 'lang-picker-overlay';
  overlay.className = 'lang-picker-overlay';
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', t('lang.tip'));

  const card = document.createElement('div');
  card.className = 'lang-picker-card';

  const head = document.createElement('div');
  head.className = 'lang-picker-head';

  const title = document.createElement('span');
  title.className = 'lang-picker-title';
  title.textContent = t('settings.lang');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'drawer-close-btn lang-picker-close';
  closeBtn.textContent = '✕';
  closeBtn.setAttribute('aria-label', t('settings.close'));

  head.append(title, closeBtn);

  const list = document.createElement('div');
  list.className = 'lang-picker-grid';
  list.setAttribute('role', 'listbox');

  const optionBtns = new Map<Lang, HTMLButtonElement>();
  for (const code of LANGS) {
    const meta = LOCALE_META[code];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lang-picker-option';
    btn.dataset.langCode = code;
    btn.setAttribute('role', 'option');

    const badge = document.createElement('span');
    badge.className = 'lang-picker-badge';
    badge.textContent = meta.short;

    const label = document.createElement('span');
    label.className = 'lang-picker-label';
    label.textContent = meta.label;

    const check = document.createElement('span');
    check.className = 'lang-picker-check';
    check.setAttribute('aria-hidden', 'true');
    check.textContent = '✓';

    btn.append(badge, label, check);
    btn.addEventListener('click', () => {
      setLang(code);
      closePicker();
    });
    optionBtns.set(code, btn);
    list.appendChild(btn);
  }

  card.append(head, list);
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  let lastTrigger: HTMLElement | null = null;

  const syncPickerState = (): void => {
    const active = getLang();
    title.textContent = t('settings.lang');
    overlay.setAttribute('aria-label', t('lang.tip'));
    for (const [code, btn] of optionBtns) {
      const isSelected = code === active;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    }
    const labelShort = t('lang.name');
    dom.btnMenuLang.textContent = labelShort;
    dom.btnSettingsLang.textContent = labelShort;
    const hudBtn = document.getElementById('btn-lang');
    if (hudBtn) hudBtn.textContent = labelShort;
  };

  const openPicker = (trigger: HTMLElement | null): void => {
    lastTrigger = trigger;
    syncPickerState();
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add('open'));
    const activeBtn = optionBtns.get(getLang());
    activeBtn?.focus();
  };

  const closePicker = (): void => {
    if (overlay.hidden) return;
    overlay.classList.remove('open');
    overlay.hidden = true;
    lastTrigger?.focus();
    lastTrigger = null;
  };

  closeBtn.addEventListener('click', closePicker);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closePicker();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.hidden) {
      e.preventDefault();
      closePicker();
    }
  });

  // Intercept the 3 existing lang buttons before engine.ts's bubble toggleLang() runs.
  const triggerIds = ['btn-menu-lang', 'btn-lang', 'btn-settings-lang'];
  document.addEventListener(
    'click',
    (e) => {
      if (!(e.target instanceof Element)) return;
      const btn = e.target.closest<HTMLElement>(triggerIds.map((id) => `#${id}`).join(','));
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (overlay.hidden) openPicker(btn);
      else closePicker();
    },
    true
  );

  onLangChange(syncPickerState);
  syncPickerState();
}

export function syncDesktopInspectorHost(dom: GameDOM, isDesktop: boolean): void {
  const target = isDesktop ? dom.inspectorSlotDesktop : dom.inspectorSlotMobile;
  if (dom.inspectorRow.parentElement !== target) {
    target.appendChild(dom.inspectorRow);
  }
}

function getTowerAt(state: GameState, c: number, r: number): Tower | null {
  return state.towers.find((t) => t.c === c && t.r === r) || null;
}

export function getSelectedHostKey(state: GameState): string | null {
  if (!state.selectedCell) return null;
  return `${state.selectedCell.c},${state.selectedCell.r}`;
}

function targetBadgeHtml(mode: TargetMode): string {
  return `<span class="target-badge ${mode}">${targetModeLabel(mode)}</span>`;
}

export function applyHeroBanner(dom: GameDOM): void {
  const hasBanner = typeof __HAS_HERO_BANNER__ !== 'undefined' && __HAS_HERO_BANNER__ === true;
  dom.menuHero.classList.toggle('has-hero-banner', hasBanner);
  if (hasBanner) {
    const bannerUrl = new URL('./assets/images/hero_banner.webp', document.baseURI).href;
    dom.menuHero.style.setProperty('--hero-banner-url', `url("${bannerUrl}")`);
  } else {
    dom.menuHero.style.removeProperty('--hero-banner-url');
  }
}

export function syncHubContentHosts(dom: GameDOM, host: 'hub' | 'modal'): void {
  const labTarget = host === 'hub' ? dom.labHubSlot : dom.labModalSlot;
  if (dom.labContent.parentElement !== labTarget) {
    labTarget.appendChild(dom.labContent);
  }
  const contractsTarget = host === 'hub' ? dom.contractsHubSlot : dom.contractsModalSlot;
  if (dom.contractsContent.parentElement !== contractsTarget) {
    contractsTarget.appendChild(dom.contractsContent);
  }
  const codexTarget = host === 'hub' ? dom.codexHubSlot : dom.codexModalSlot;
  if (dom.codexContent.parentElement !== codexTarget) {
    codexTarget.appendChild(dom.codexContent);
  }
}

export function formatContinueLabel(saved: SavedMission): string {
  if (saved.weeklyWeek || saved.sectorId === WEEKLY_SECTOR_ID) {
    const stage = Math.max(1, Math.min(3, Math.floor(saved.weeklyStage ?? 0) + 1));
    return t('weekly.continue', { stage, n: saved.wave });
  }
  if (saved.dailyDate || saved.sectorId === DAILY_SECTOR_ID) {
    return t('hub.continue.daily', { n: saved.wave });
  }
  if (saved.mode === 'classic') {
    const cfg = getClassicMapConfig(saved.classicSectorId ?? saved.sectorId);
    return t('hub.continue.classic', { code: cfg.code, n: saved.wave });
  }
  if (saved.sectorId === 0) {
    return t('hub.continue.endless', { n: saved.wave });
  }
  const cfg = getSectorConfig(saved.sectorId, saved.dailyDate);
  return t('hub.continue.maze', { code: cfg.code, n: saved.wave });
}

function updateLabBadges(dom: GameDOM, campaign: CampaignData): void {
  const free = getAvailableStars(campaign);
  const show = free > 0;
  dom.hubLabBadge.style.display = show ? 'inline-flex' : 'none';
  dom.hubLabBadge.textContent = String(free);
}

const LOCK_ICON_SVG =
  '<svg class="lock-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

export function formatLevelLockCondition(status: LevelLockStatus): string {
  if (status.requiredDifficulty && status.mapCode) {
    return t('lock.clearDiff', {
      code: status.mapCode,
      diff: t(`diff.${status.requiredDifficulty}` as TKey),
    });
  }
  if (status.prevCode && status.requiredModeStars !== null && status.requiredModeStars > 0) {
    return t('lock.clearOrStars', { prev: status.prevCode, stars: status.requiredModeStars });
  }
  if (status.prevCode) {
    return t('lock.clearPrev', { prev: status.prevCode });
  }
  return '';
}

function updateContractsBadge(
  dom: GameDOM,
  campaign: CampaignData,
  unseenContractsCount?: number
): void {
  const unlockedCount = sanitizeContracts(campaign.contracts).length;
  dom.hubContractsBadge.textContent = `${unlockedCount}/${CONTRACT_IDS.length}`;
  if (typeof unseenContractsCount === 'number') {
    dom.hubContractsBadge.classList.toggle('has-new', unseenContractsCount > 0);
  }
}

export function renderMenuScreen(
  dom: GameDOM,
  campaign: CampaignData,
  saved: SavedMission | null,
  activeMode: GameMode = 'classic',
  activeHubTab: HubTab = 'play',
  unseenContractsCount = 0
): void {
  const mazeStars = getMazeStarsTotal(campaign.stars);
  const classicStars = getClassicStarsTotal(campaign.classicStars);
  const earnedTotal = mazeStars + classicStars;
  const maxMazeStars = SECTORS.length * 3;
  const maxClassicStars = CLASSIC_MAPS.length * 3;
  const maxStars = maxMazeStars + maxClassicStars;

  dom.menuStarsLabel.textContent = `★ ${earnedTotal}/${maxStars}`;
  const starsFill = document.getElementById('menu-stars-fill');
  if (starsFill) {
    const pct = maxStars > 0 ? Math.max(0, Math.min(100, (earnedTotal / maxStars) * 100)) : 0;
    starsFill.style.width = `${pct.toFixed(1)}%`;
  }
  dom.modeClassicStars.textContent = `★ ${classicStars}/${maxClassicStars}`;
  dom.modeMazeStars.textContent = `★ ${mazeStars}/${maxMazeStars}`;
  dom.menuEndlessBest.textContent = t('endless.best', { n: campaign.endlessBest });
  dom.btnMenuLang.textContent = t('lang.name');
  updateLabBadges(dom, campaign);
  updateContractsBadge(dom, campaign, unseenContractsCount);

  const isClassic = activeMode === 'classic';
  dom.btnModeClassic.setAttribute('aria-checked', isClassic ? 'true' : 'false');
  dom.btnModeClassic.setAttribute('tabindex', isClassic ? '0' : '-1');
  dom.btnModeMaze.setAttribute('aria-checked', !isClassic ? 'true' : 'false');
  dom.btnModeMaze.setAttribute('tabindex', !isClassic ? '0' : '-1');

  const playLabel = document.getElementById('menu-play-label');
  const playText = t(isClassic ? 'hub.play.classic' : 'hub.play.maze');
  if (playLabel) {
    playLabel.textContent = playText;
  } else {
    dom.btnMenuPlay.textContent = playText;
  }
  dom.btnMenuPlay.dataset.activeMode = activeMode;

  const today = getUtcDateString();
  const dailySpec = getDailyClassicSpec(today);
  const todayBest =
    campaign.dailyBest && campaign.dailyBest.date === today ? campaign.dailyBest : null;
  if (todayBest && todayBest.stars > 0) {
    dom.menuDailyStatus.textContent = `${dailySpec.mapCode} · ${t('hub.daily.stars', {
      stars: '★'.repeat(todayBest.stars) + '☆'.repeat(3 - todayBest.stars),
    })}`;
  } else if (todayBest) {
    dom.menuDailyStatus.textContent = `${dailySpec.mapCode} · ${t('hub.daily.wave', { n: todayBest.wave })}`;
  } else {
    dom.menuDailyStatus.textContent = `${dailySpec.mapCode} · ${t(`daily.mod.${dailySpec.modifier.id}.short` as TKey)}`;
  }
  dom.btnMenuDaily.title = `${dailySpec.mapCode} ${classicMapName(dailySpec.mapId)} · ${t(`daily.mod.${dailySpec.modifier.id}.desc` as TKey)}`;

  const weekKey = getUtcIsoWeekKey();
  const weeklySpec = getWeeklyOdysseySpec(weekKey);
  const wp =
    campaign.weeklyProgress && campaign.weeklyProgress.weekKey === weekKey
      ? campaign.weeklyProgress
      : { weekKey, clearedStages: 0, rewardClaimed: false };
  const weeklyDone = wp.clearedStages >= 3;
  dom.menuWeeklyWeek.textContent = weekKey;
  dom.menuWeeklyMod.textContent = t(`weekly.mod.${weeklySpec.mutator.id}.short` as TKey);
  dom.menuWeeklyReward.textContent = wp.rewardClaimed
    ? t('weekly.rewardClaimed', { n: WEEKLY_REWARD_STARS })
    : t('weekly.rewardBadge', { n: WEEKLY_REWARD_STARS });
  dom.btnMenuWeekly.classList.toggle('is-complete', weeklyDone);
  dom.menuWeeklyStages.innerHTML = weeklySpec.stages
    .map((st, idx) => {
      const cleared = idx < wp.clearedStages;
      return `<span class="hub-weekly-pip${cleared ? ' is-done' : ''}">${cleared ? '✓' : st.mapCode}</span>`;
    })
    .join('');
  dom.menuWeeklyCta.textContent = weeklyDone
    ? t('weekly.ctaDone', { n: wp.clearedStages })
    : t('weekly.ctaProgress', { n: wp.clearedStages });
  dom.btnMenuWeekly.title = `${t('weekly.title')} (${weekKey}) · ${t(`weekly.mod.${weeklySpec.mutator.id}.desc` as TKey)}`;

  dom.hubNav.querySelectorAll<HTMLButtonElement>('[data-hub-tab]').forEach((btn) => {
    const selected = btn.dataset.hubTab === activeHubTab;
    btn.setAttribute('aria-selected', selected ? 'true' : 'false');
    btn.setAttribute('tabindex', selected ? '0' : '-1');
  });
  dom.hubPanelPlay.hidden = activeHubTab !== 'play';
  dom.hubPanelLab.hidden = activeHubTab !== 'lab';
  dom.hubPanelContracts.hidden = activeHubTab !== 'contracts';
  dom.hubPanelCodex.hidden = activeHubTab !== 'codex';

  if (saved) {
    dom.btnMenuContinue.style.display = 'flex';
    dom.menuContinueLabel.textContent = formatContinueLabel(saved);
  } else {
    dom.btnMenuContinue.style.display = 'none';
  }
}

export function renderSectorScreen(
  dom: GameDOM,
  campaign: CampaignData,
  saved: SavedMission | null,
  selectedDifficulty: DifficultyId = 'normal',
  selectedAbilities: AbilityLoadout = DEFAULT_ABILITY_LOADOUT,
  activeMode: GameMode = 'classic',
  unlockAll = false,
  difficultyLockHintText = '',
  sectorLockHintText = ''
): void {
  const isClassic = activeMode === 'classic';
  const modeEarned = getModeStarsTotalForDifficulty(campaign, activeMode, selectedDifficulty);
  const modeMax = (isClassic ? CLASSIC_MAPS.length : SECTORS.length) * 3;

  dom.sectorModeTitle.textContent = t(isClassic ? 'prep.classic.title' : 'prep.maze.title');
  dom.sectorModeSub.textContent = t(isClassic ? 'prep.classic.sub' : 'prep.maze.sub');
  dom.sectorDevPill.style.display = unlockAll ? 'inline-flex' : 'none';
  dom.totalStarsLabel.textContent = `★ ${modeEarned}/${modeMax}`;
  dom.totalStarsLabel.dataset.diff = selectedDifficulty;

  dom.difficultySelector.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((btn) => {
    const diff = btn.dataset.diff as DifficultyId | undefined;
    if (!diff) return;
    const lock = getDifficultyLockStatus(diff, campaign, unlockAll);
    const active = lock.unlocked && diff === selectedDifficulty;
    btn.classList.toggle('active', active);
    btn.classList.toggle('locked', !lock.unlocked);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (!lock.unlocked) {
      btn.setAttribute('aria-disabled', 'true');
      btn.innerHTML = `${LOCK_ICON_SVG}<span>${t(`diff.${diff}` as TKey)}</span><span class="diff-req-stars tabular-nums">★${lock.requiredStars}</span>`;
    } else {
      btn.removeAttribute('aria-disabled');
      btn.textContent = t(`diff.${diff}` as TKey);
    }
  });
  dom.difficultyDesc.textContent = t(`diff.${selectedDifficulty}.desc` as TKey);
  dom.difficultyLockHint.textContent = difficultyLockHintText;
  dom.difficultyLockHint.classList.toggle('visible', difficultyLockHintText.length > 0);
  dom.sectorLockHint.textContent = sectorLockHintText;
  dom.sectorLockHint.classList.toggle('visible', sectorLockHintText.length > 0);

  const labBonuses = computeLabBonuses(campaign.lab);
  let abilityHtml = '';
  for (const id of ABILITY_IDS) {
    const def = ABILITY_DEFS[id];
    const slotIdx = selectedAbilities[0] === id ? 0 : selectedAbilities[1] === id ? 1 : -1;
    const equipped = slotIdx >= 0;
    const cd = getAbilityCooldown(id, labBonuses);
    const slotTag = slotIdx === 0 ? 'Q' : slotIdx === 1 ? 'E' : '';
    abilityHtml += `
      <button
        type="button"
        class="ability-chip${equipped ? ' equipped' : ''}"
        data-ability="${id}"
        aria-pressed="${equipped ? 'true' : 'false'}"
        title="${t(`ability.${id}.desc` as TKey)}"
        style="--chip-accent: ${def.accent};"
      >
        <span class="ability-chip-left">
          <span class="ability-chip-icon" style="color: ${def.accent};" aria-hidden="true">${def.icon}</span>
          <span class="ability-chip-name">${t(`ability.${id}.short` as TKey)}</span>
        </span>
        ${equipped ? `<span class="ability-slot-badge">${slotTag}</span>` : `<span class="ability-chip-cd tabular-nums">${cd}${t('unit.sec')}</span>`}
      </button>
    `;
  }
  dom.abilitySelector.innerHTML = abilityHtml;

  let html = '';
  if (isClassic) {
    for (let i = 0; i < CLASSIC_MAPS.length; i++) {
      const m = CLASSIC_MAPS[i];
      const st = getMapStars(campaign, 'classic', m.id, selectedDifficulty);
      const lock = getClassicMapLockStatus(m.id, campaign, unlockAll, selectedDifficulty);
      const locked = !lock.unlocked;
      const lockCond = locked ? formatLevelLockCondition(lock) : '';
      const diffClear = campaign.classicHardClears?.[m.id];
      const diffBadge =
        diffClear === 'insane' || diffClear === 'hard'
          ? `<span class="diff-clear-badge ${diffClear}">${t(`diff.${diffClear}` as TKey)}</span>`
          : '';
      const portalCount = getUniqueClassicPortals(m).length;
      const portalTag = `<span class="classic-card-portals">${tn('classic.portals', portalCount)}</span>`;
      const wavesBeforeBoss = getEffectiveWavesBeforeBoss(m, selectedDifficulty);
      let starHtml = '';
      for (let k = 1; k <= 3; k++) {
        starHtml += `<span class="${k <= st ? 'earned' : ''}">★</span>`;
      }
      const isActive =
        !locked &&
        saved &&
        saved.mode === 'classic' &&
        !saved.dailyDate &&
        !saved.weeklyWeek &&
        (saved.classicSectorId ?? saved.sectorId) === m.id
          ? ' active-mission'
          : '';
      html += `
        <button
          type="button"
          role="listitem"
          class="sector-card classic-map-card${isActive}${locked ? ' is-locked' : ''}"
          data-classic-map="${m.id}"
          ${locked ? 'aria-disabled="true" data-locked="true"' : ''}
        >
          <div class="sector-left">
            <div class="sector-swatch" style="background-color: ${m.bgColor}; color: ${m.accent}; border-color: ${m.accent}88;">
              ${locked ? LOCK_ICON_SVG : m.code}
            </div>
            <div class="sector-meta">
              <div class="sector-name-row">
                <div class="sector-name">${classicMapName(m.id)}</div>
                ${portalTag}
                ${diffBadge}
              </div>
              <div class="sector-detail">${locked ? `<span class="sector-lock-cond">${lockCond}</span>` : `${tn('sector.waves', wavesBeforeBoss)} + ${m.doubleBoss ? t('sector.dualBoss') : t('sector.boss')} · ${classicMapSub(m.id)}`}</div>
            </div>
          </div>
          <div class="sector-right">
            ${locked ? `<span class="sector-deploy-tag locked-tag">${t('lock.tag')}</span>` : `<div class="sector-stars" data-diff="${selectedDifficulty}" aria-label="${t('sector.stars.aria', { n: st })}">${starHtml}</div><span class="sector-deploy-tag">${t('deploy.tag')}</span>`}
          </div>
        </button>
      `;
    }
  } else {
    for (let i = 0; i < SECTORS.length; i++) {
      const s = SECTORS[i];
      const st = getMapStars(campaign, 'maze', s.id, selectedDifficulty);
      const lock = getMazeSectorLockStatus(s.id, campaign, unlockAll, selectedDifficulty);
      const locked = !lock.unlocked;
      const lockCond = locked ? formatLevelLockCondition(lock) : '';
      const diffClear = campaign.difficultyClears?.[s.id];
      const diffBadge =
        diffClear === 'insane' || diffClear === 'hard'
          ? `<span class="diff-clear-badge ${diffClear}">${t(`diff.${diffClear}` as TKey)}</span>`
          : '';
      const wavesBeforeBoss = getEffectiveWavesBeforeBoss(s, selectedDifficulty);
      let starHtml = '';
      for (let k = 1; k <= 3; k++) {
        starHtml += `<span class="${k <= st ? 'earned' : ''}">★</span>`;
      }
      const isActive =
        !locked && saved && saved.mode !== 'classic' && saved.sectorId === s.id
          ? ' active-mission'
          : '';
      html += `
        <button
          type="button"
          role="listitem"
          class="sector-card${isActive}${locked ? ' is-locked' : ''}"
          data-sector="${s.id}"
          ${locked ? 'aria-disabled="true" data-locked="true"' : ''}
        >
          <div class="sector-left">
            <div class="sector-swatch" style="background-color: ${s.bgColor}; color: ${s.accent}; border-color: ${s.accent}66;">
              ${locked ? LOCK_ICON_SVG : s.code}
            </div>
            <div class="sector-meta">
              <div class="sector-name-row">
                <div class="sector-name">${sectorName(s.id)}</div>
                ${diffBadge}
              </div>
              <div class="sector-detail">${locked ? `<span class="sector-lock-cond">${lockCond}</span>` : `${tn('sector.waves', wavesBeforeBoss)} + ${s.doubleBoss ? t('sector.dualBoss') : t('sector.boss')} · ${sectorSub(s.id)}`}</div>
            </div>
          </div>
          <div class="sector-right">
            ${locked ? `<span class="sector-deploy-tag locked-tag">${t('lock.tag')}</span>` : `<div class="sector-stars" data-diff="${selectedDifficulty}" aria-label="${t('sector.stars.aria', { n: st })}">${starHtml}</div><span class="sector-deploy-tag">${t('deploy.tag')}</span>`}
          </div>
        </button>
      `;
    }
  }

  dom.sectorList.innerHTML = html;
  updateLabBadges(dom, campaign);
  updateContractsBadge(dom, campaign);

  const savedMatchesMode =
    saved &&
    (isClassic
      ? saved.mode === 'classic' && !saved.dailyDate && !saved.weeklyWeek
      : saved.mode !== 'classic' && saved.sectorId >= 1 && saved.sectorId <= SECTORS.length);
  if (saved && savedMatchesMode) {
    dom.sectorResumeWrap.classList.add('visible');
    dom.resumeLabel.textContent = formatContinueLabel(saved);
  } else {
    dom.sectorResumeWrap.classList.remove('visible');
  }
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function codexSpriteHtml(url: string, frames: number, label: string, sizeClass = ''): string {
  const cls = sizeClass ? ` ${sizeClass}` : '';
  const safeUrl = escapeAttr(url);
  const safeLabel = escapeAttr(label);
  return `<div class="codex-sprite-frame${cls}" role="img" aria-label="${safeLabel}"><div class="codex-sprite-img" style="background-image:url(&quot;${safeUrl}&quot;);background-size:${frames * 100}% 100%;"></div></div>`;
}

function formatDamageTraitPill(trait: CodexDamageTrait): string {
  switch (trait.kind) {
    case 'beam':
      return `<span class="codex-pill is-beam">${t('codex.dmg.beam')}</span>`;
    case 'kinetic':
      return `<span class="codex-pill is-kinetic">${t('codex.dmg.kinetic')}</span>`;
    case 'aoe':
      return `<span class="codex-pill is-aoe">${t('codex.dmg.aoe', { r: trait.splash })}</span>`;
    case 'slow':
      return `<span class="codex-pill is-slow">${t('codex.dmg.slow', { pct: trait.pct, dur: trait.dur })}</span>`;
    case 'burn':
      return `<span class="codex-pill is-burn">${t('codex.dmg.burn', { dps: trait.dps })}</span>`;
    case 'chain':
      return `<span class="codex-pill is-chain">${t('codex.dmg.chain', { n: trait.count })}</span>`;
    case 'stun':
      return `<span class="codex-pill is-stun">${t('codex.dmg.stun', { pct: trait.pct })}</span>`;
    case 'multi':
      return `<span class="codex-pill is-multi">${t('codex.dmg.multi', { n: trait.count })}</span>`;
  }
}

export function renderCodexModal(dom: GameDOM, tab: CodexTab): void {
  dom.codexBody.setAttribute('aria-labelledby', `codex-tab-${tab}`);
  dom.codexBody.scrollTop = 0;
  const g = t('unit.gold');
  const secUnit = t('unit.sec');
  let html = '';

  if (tab === 'towers') {
    const { base, fusions } = buildCodexTowerEntries();
    html += `<div class="codex-section-head"><span>${t('codex.sec.baseTowers')}</span><span class="codex-section-count">${base.length}</span></div>`;
    for (const tw of base) {
      const name = towerName(tw.id);
      const traitPills = tw.damageTraits.map(formatDamageTraitPill).join('');
      const evoChips = tw.evolutions
        .map(
          (evo) => `
          <button type="button" class="codex-evo-chip" data-codex-jump="${evo.id}" style="--evo-accent:${evo.color};">
            ${codexSpriteHtml(evo.spriteUrl, evo.spriteFrames, towerName(evo.id), 'is-mini')}
            <span class="codex-evo-chip-text">
              <span class="codex-evo-partner">+${towerShort(evo.partnerId)}</span>
              <span class="codex-evo-name">${towerName(evo.id)}</span>
            </span>
          </button>`
        )
        .join('');
      html += `
        <article class="codex-card codex-tower-card" style="--card-accent:${tw.color};">
          <div class="codex-card-top">
            ${codexSpriteHtml(tw.spriteUrl, tw.spriteFrames, name)}
            <div class="codex-item-meta">
              <div class="codex-item-title">${name} ${targetBadgeHtml(tw.targets)}</div>
              <div class="codex-stats-row">
                <span class="codex-stat">${tw.damage} ${t('unit.dmg')}</span>
                <span class="codex-stat">${tw.fireRate}/${secUnit}</span>
                <span class="codex-stat">${t('unit.rng')} ${tw.range}</span>
              </div>
              <div class="codex-costs-row">
                <span>${t('codex.tower.classicCost', { n: tw.classicCost, g })}</span>
                <span>·</span>
                <span>${t('codex.tower.upgrades', { a: tw.upgradeCosts[0], b: tw.upgradeCosts[1], g })}</span>
              </div>
            </div>
          </div>
          <div class="codex-pill-row">${traitPills}</div>
          <div class="codex-item-desc">${towerRole(tw.id)}</div>
          <div class="codex-evo-section">
            <div class="codex-evo-label">${t('codex.evoBranches')}</div>
            <div class="codex-evo-row">${evoChips}</div>
          </div>
        </article>
      `;
    }

    html += `<div class="codex-section-head"><span>${t('codex.sec.fusions')}</span><span class="codex-section-count">${fusions.length}</span></div>`;
    const sampleEvoCost = fusions[0]?.classicEvolutionCost ?? 0;
    html += `<div class="codex-intro-banner">${t('codex.fusions.note', { cost: sampleEvoCost, g })}</div>`;
    for (const f of fusions) {
      const name = towerName(f.id);
      const [a, b] = f.recipe;
      const traitPills = f.damageTraits.map(formatDamageTraitPill).join('');
      html += `
        <article id="codex-tower-${f.id}" class="codex-card codex-fusion-card" style="--card-accent:${f.color};">
          <div class="codex-card-top">
            ${codexSpriteHtml(f.spriteUrl, f.spriteFrames, name)}
            <div class="codex-item-meta">
              <div class="codex-item-title">${name} ${targetBadgeHtml(f.targets)}</div>
              <div class="codex-recipe-line">${towerShort(a)} + ${towerShort(b)}</div>
              <div class="codex-stats-row">
                <span class="codex-stat">${f.damage} ${t('unit.dmg')}</span>
                <span class="codex-stat">${f.fireRate}/${secUnit}</span>
                <span class="codex-stat">${t('unit.rng')} ${f.range}</span>
              </div>
              <div class="codex-costs-row">
                <span>${t('codex.tower.evolveCost', { n: f.classicEvolutionCost, g })}</span>
                <span>·</span>
                <span>${t('codex.tower.upgrades', { a: f.upgradeCosts[0], b: f.upgradeCosts[1], g })}</span>
              </div>
            </div>
          </div>
          <div class="codex-pill-row">${traitPills}</div>
          <div class="codex-item-desc">${towerRole(f.id)}</div>
        </article>
      `;
    }
  } else if (tab === 'enemies') {
    const enemies = buildCodexEnemyEntries();
    html += `<div class="codex-section-head"><span>${t('codex.sec.xenosUnits')}</span><span class="codex-section-count">${enemies.length}</span></div>`;
    for (const en of enemies) {
      const name = enemyName(en.kind);
      const miniBossBadge = en.isMiniBoss
        ? ` <span class="target-badge miniboss">${t('codex.miniboss.badge')}</span>`
        : '';
      const modeBadge = `<span class="target-badge ${en.flying ? 'air' : 'ground'}">${en.flying ? t('codex.flying') : t('codex.ground')}</span>`;
      const traitPills: string[] = [];
      if (en.traits.armorHpPct > 0) {
        traitPills.push(`<span class="codex-pill is-shell">${t('codex.xeno.shell', { pct: en.traits.armorHpPct })}</span>`);
      }
      if (en.traits.strippedSpeedPct > 0) {
        traitPills.push(`<span class="codex-pill is-aoe">${t('codex.xeno.breakSpd', { pct: en.traits.strippedSpeedPct })}</span>`);
      }
      if (en.traits.shieldPct > 0) {
        traitPills.push(`<span class="codex-pill is-shield">${t('codex.xeno.shield', { pct: en.traits.shieldPct })}</span>`);
      }
      if (en.traits.shieldRegenDelaySec > 0) {
        traitPills.push(`<span class="codex-pill is-shield">${t('codex.xeno.shieldRegen', { sec: en.traits.shieldRegenDelaySec })}</span>`);
      }
      if (en.traits.dropMax > 0) {
        traitPills.push(`<span class="codex-pill is-drop">${t('codex.xeno.drops', { min: en.traits.dropMin, max: en.traits.dropMax })}</span>`);
      }
      if (en.traits.phaseDurSec > 0) {
        traitPills.push(`<span class="codex-pill is-phase">${t('codex.xeno.phaseShift', { dur: en.traits.phaseDurSec, bonus: en.traits.phaseEnergyBonusPct })}</span>`);
      }
      if (en.traits.sporeSlowPct > 0) {
        traitPills.push(`<span class="codex-pill is-spore">${t('codex.xeno.sporeCloud', { pct: en.traits.sporeSlowPct, dur: en.traits.sporeDurSec })}</span>`);
      }
      if (en.traits.frontalBlockPct > 0) {
        traitPills.push(`<span class="codex-pill is-shield">${t('codex.xeno.frontalShield', { pct: en.traits.frontalBlockPct })}</span>`);
      }
      if (en.traits.armorPct > 0) {
        traitPills.push(`<span class="codex-pill is-armor">${t('codex.xeno.armorPct', { pct: en.traits.armorPct })}</span>`);
      }
      if (en.traits.flatArmorBase > 0) {
        traitPills.push(`<span class="codex-pill is-armor">${t('codex.xeno.armorFlat', { n: en.traits.flatArmorBase })}</span>`);
      }
      if (en.traits.regenPct > 0) {
        traitPills.push(`<span class="codex-pill is-regen">${t('codex.xeno.regen', { pct: en.traits.regenPct })}</span>`);
      }
      if (en.traits.healPct > 0) {
        traitPills.push(`<span class="codex-pill is-heal">${t('codex.xeno.heal', { pct: en.traits.healPct })}</span>`);
      }
      if (en.traits.splits > 0) {
        traitPills.push(`<span class="codex-pill is-split">${t('codex.xeno.split', { n: en.traits.splits })}</span>`);
      }
      if (en.introBand) {
        traitPills.push(`<span class="codex-pill is-band">${en.introBand}</span>`);
      } else if (en.unlockWave) {
        traitPills.push(`<span class="codex-pill is-wave">${t('codex.unlock', { n: en.unlockWave })}</span>`);
      }

      html += `
        <article class="codex-card codex-enemy-card${en.flying ? ' is-flying' : ''}">
          <div class="codex-card-top">
            ${codexSpriteHtml(en.spriteUrl, en.spriteFrames, name)}
            <div class="codex-item-meta">
              <div class="codex-item-title">${name}${miniBossBadge} ${modeBadge}</div>
              <div class="codex-stats-row">
                <span class="codex-stat">HP ${en.hp}</span>
                <span class="codex-stat">${t('unit.spd')} ${en.speed}</span>
                <span class="codex-stat">+${en.reward}${g}</span>
                <span class="codex-stat is-danger">${t('codex.xeno.lifeCost', { n: en.lifeCost })}</span>
              </div>
            </div>
          </div>
          ${traitPills.length ? `<div class="codex-pill-row">${traitPills.join('')}</div>` : ''}
          <div class="codex-item-desc">${enemyDesc(en.kind)}</div>
        </article>
      `;
    }

    const resist = getCodexBossResist();
    const bosses = buildCodexBossEntries();
    html += `<div class="codex-section-head"><span>${t('codex.sec.bossIntel')}</span><span class="codex-section-count">${bosses.length}</span></div>`;
    html += `
      <div class="codex-intro-banner">
        <strong>${t('codex.boss.resistTitle')}:</strong> ${t('codex.boss.resistBody', { slow: resist.slowResistPct, fSlow: resist.freezeSlowPct, fDur: resist.freezeDurPct })}
      </div>
    `;
    for (const boss of bosses) {
      const bossName = enemyName(boss.kind);
      const bossPills: string[] = [];
      if (boss.armorPct > 0) {
        bossPills.push(`<span class="codex-pill is-armor">${t('codex.xeno.armorPct', { pct: boss.armorPct })}</span>`);
      }
      if (boss.armorLayers > 0) {
        bossPills.push(`<span class="codex-pill is-shell">${t('codex.boss.layers', { n: boss.armorLayers })}</span>`);
      }
      if (boss.initialShieldPct > 0) {
        bossPills.push(`<span class="codex-pill is-shield">${t('codex.boss.initShield', { pct: boss.initialShieldPct })}</span>`);
      }
      const airBadge = boss.flying
        ? ` <span class="target-badge air">${t('codex.flying')}</span>`
        : '';
      const bullets: string[] = [];
      if (boss.kind === 'boss_titan') {
        bullets.push(
          t('codex.boss.titanP2', {
            hp: boss.phase2HpPct,
            shield: boss.phase2ShieldPct,
            dur: boss.phase2ShieldDurSec,
            spd: boss.phase2SpeedPermPct,
          })
        );
      } else if (boss.kind === 'boss_matriarch') {
        bullets.push(
          t('codex.boss.matriarchPeriodic', {
            sec: boss.periodicIntervalSec,
            count: boss.periodicSpawnCount,
          })
        );
        bullets.push(
          t('codex.boss.matriarchP2', {
            hp: boss.phase2HpPct,
            count: boss.phase2AirDrones,
          })
        );
      } else if (boss.kind === 'boss_emp') {
        bullets.push(
          t('codex.boss.empPeriodic', {
            sec: boss.periodicIntervalSec,
            count: boss.empCount,
            r: boss.empRadius,
            stun: boss.empStunSec,
          })
        );
        bullets.push(
          t('codex.boss.empP2', {
            hp: boss.phase2HpPct,
            r: boss.phase2EmpRadius,
            count: boss.phase2EmpCount,
            stun: boss.phase2EmpStunSec,
            sec: boss.phase2EmpIntervalSec,
          })
        );
      } else if (boss.kind === 'boss_leviathan') {
        bullets.push(
          t('codex.boss.levP2', {
            hp: boss.phase2HpPct,
            arm: Math.round(boss.armorPct * 0.5),
            drop: boss.phase2DropTroopers,
            spd: boss.phase2SurgePct,
          })
        );
        bullets.push(
          t('codex.boss.levP3', {
            hp: boss.phase3HpPct ?? 33,
            drop: boss.phase3DropTroopers,
            perm: boss.phase3SpeedPermPct,
          })
        );
      } else if (boss.kind === 'boss_dread_burrower') {
        bullets.push(
          t('codex.boss.dreadBurrow', {
            hp: boss.burrowHpPct,
            exit: boss.exitSurfaceDist,
          })
        );
        bullets.push(
          t('codex.boss.dreadSurface', {
            hp: boss.surfaceHpPct,
            spd: boss.phase3SpeedPermPct,
          })
        );
      } else if (boss.kind === 'boss_sky_dreadnought') {
        bullets.push(
          t('codex.boss.skyPeriodic', {
            sec: boss.periodicIntervalSec,
            count: boss.periodicSpawnCount,
          })
        );
        bullets.push(
          t('codex.boss.skyP2', {
            hp: boss.phase2HpPct,
            drones: boss.phase2AirDrones,
            drop: boss.phase2DropTroopers,
          })
        );
      } else if (boss.kind === 'boss_chrono_weaver') {
        bullets.push(
          t('codex.boss.chronoRewind', {
            hp: `${boss.phase2HpPct}% / ${boss.phase3HpPct ?? 30}%`,
            tiles: boss.chronoRewindTiles,
            heal: boss.chronoHealPct,
          })
        );
        bullets.push(
          t('codex.boss.chronoHaste', {
            r: boss.chronoHasteRadius,
            pct: boss.chronoHastePct,
            sec: boss.chronoHasteSec,
          })
        );
      }

      html += `
        <article class="codex-card codex-boss-card" style="--card-accent:${boss.accent};">
          <div class="codex-card-top">
            ${codexSpriteHtml(boss.spriteUrl, boss.spriteFrames, bossName, 'is-boss')}
            <div class="codex-item-meta">
              <div class="codex-item-title">
                ${bossName}
                <span class="target-badge boss">${t('codex.boss.badge')}</span>${airBadge}
                <span class="codex-boss-zone">${t('codex.boss.rangeLabel', { classic: boss.classicRangeLabel, maze: boss.mazeRangeLabel })}</span>
              </div>
              <div class="codex-stats-row">
                <span class="codex-stat">HP ${boss.hp}</span>
                <span class="codex-stat">${t('unit.spd')} ${boss.speed}</span>
                <span class="codex-stat">+${boss.reward}${g}</span>
                <span class="codex-stat is-danger">${t('codex.xeno.lifeCost', { n: boss.lifeCost })}</span>
              </div>
            </div>
          </div>
          ${bossPills.length ? `<div class="codex-pill-row">${bossPills.join('')}</div>` : ''}
          <div class="codex-item-desc">${enemyDesc(boss.kind)}</div>
          <div class="codex-boss-section is-phase2">
            <ul class="codex-boss-list">
              ${bullets.map((b) => `<li>${b}</li>`).join('')}
            </ul>
          </div>
        </article>
      `;
    }
    html += `<div class="codex-boss-dual">${t('codex.boss.dualNote')} ${t('codex.boss.insaneDualNote')} ${t('codex.boss.dailyEndlessNote')}</div>`;
  } else if (tab === 'abilities') {
    const abilities = buildCodexAbilityEntries();
    html += `<div class="codex-intro-banner">${t('codex.abilities.intro')}</div>`;
    for (const ab of abilities) {
      const phaseLabel = ab.usableInBuild
        ? t('codex.abilities.anyPhase')
        : t('codex.abilities.combatOnly');
      let detail = '';
      if (ab.id === 'emp') {
        detail = t('codex.ability.emp.detail', {
          dur: ab.empFreezeSec,
          dmg: ab.empBaseDmg,
          step: ab.empWaveDmgStep,
        });
      } else if (ab.id === 'overclock') {
        detail = t('codex.ability.overclock.detail', {
          pct: ab.overclockPct,
          dur: ab.overclockDurSec,
        });
      } else if (ab.id === 'supply_drop') {
        detail = t('codex.ability.supply_drop.detail', {
          build: ab.supplyBuildGold,
          combat: ab.supplyCombatGold,
          g,
        });
      } else {
        detail = t('codex.ability.aegis_pulse.detail', {
          dur: ab.aegisDurSec,
          charges: ab.aegisCharges,
        });
      }
      html += `
        <article class="codex-card codex-ability-card" style="--card-accent:${ab.accent};">
          <div class="codex-card-top">
            <div class="codex-icon-frame" style="color:${ab.accent};border-color:${ab.accent};" aria-hidden="true">${ab.icon}</div>
            <div class="codex-item-meta">
              <div class="codex-item-title">${t(`ability.${ab.id}.name` as TKey)}</div>
              <div class="codex-pill-row">
                <span class="codex-pill is-cd">${t('codex.abilities.cd', { n: ab.cooldownSec })}</span>
                <span class="codex-pill ${ab.usableInBuild ? 'is-phase-any' : 'is-phase-combat'}">${phaseLabel}</span>
              </div>
            </div>
          </div>
          <div class="codex-item-desc">${detail}</div>
        </article>
      `;
    }
  } else if (tab === 'directives') {
    const schedule = getCodexDirectiveSchedule();
    const directives = buildCodexDirectiveEntries();
    html += `<div class="codex-intro-banner">${t('codex.directives.intro', {
      campaign: schedule.campaignWaves.join('/'),
      daily: schedule.dailyWaves.join('/'),
      endless: schedule.endlessInterval,
    })}</div>`;
    for (const d of directives) {
      let detail = '';
      switch (d.id) {
        case 'cryo_shatter':
          detail = t('codex.dir.cryo_shatter.detail', { pct: d.cryoShatterPct });
          break;
        case 'fortified_fire':
          detail = t('codex.dir.fortified_fire.detail', { per: d.fortifiedPerWallPct, max: d.fortifiedMaxPct });
          break;
        case 'kinetic_overdrive':
          detail = t('codex.dir.kinetic_overdrive.detail', { pct: d.fireRatePct });
          break;
        case 'sky_watch':
          detail = t('codex.dir.sky_watch.detail', { rng: d.airRangePct, dmg: d.airDamagePct });
          break;
        case 'fusion_rebate':
          detail = t('codex.dir.fusion_rebate.detail', { gold: d.fusionBonusGold, g });
          break;
        case 'bounty_hunter':
          detail = t('codex.dir.bounty_hunter.detail', { gold: d.bountyKillGold, every: d.bountyKillInterval, g });
          break;
        case 'thermal_burn':
          detail = t('codex.dir.thermal_burn.detail', { dur: d.burnDurPct, dps: d.burnDpsPct });
          break;
        case 'emp_surge':
          detail = t('codex.dir.emp_surge.detail', { sec: d.empFreezeBonusSec });
          break;
        case 'field_repair':
          detail = t('codex.dir.field_repair.detail', { now: d.fieldRepairImmediateLives, boss: d.bossHealLives });
          break;
        case 'range_optics':
          detail = t('codex.dir.range_optics.detail', { pct: d.rangePct });
          break;
      }
      html += `
        <article class="codex-card codex-directive-card" style="--card-accent:${d.accent};">
          <div class="codex-card-top">
            <div class="codex-icon-frame is-compact" style="color:${d.accent};border-color:${d.accent};" aria-hidden="true">${d.icon}</div>
            <div class="codex-item-meta">
              <div class="codex-item-title">
                <span>${t(`dir.${d.id}.name` as TKey)}</span>
                <span class="codex-pill is-cat-${d.category}">${t(`codex.dir.cat.${d.category}` as TKey)}</span>
              </div>
              <div class="codex-item-desc">${detail}</div>
            </div>
          </div>
        </article>
      `;
    }
  } else {
    const mech = getCodexMechanicsData();
    const synergies = buildCodexSynergyEntries();
    const synergyRows = synergies
      .map((syn) => {
        const statusLabel = t(`synergy.status.${syn.status}` as TKey);
        const statusAppliers = syn.statusTowers.map((id) => towerShort(id)).join(', ');
        const detonators = syn.detonators.map((id) => towerShort(id)).join(', ');
        let effect = '';
        switch (syn.id) {
          case 'conductive':
            effect = t('synergy.conductive.effect', { dmg: syn.damageBonusPct, chains: syn.extraChains });
            break;
          case 'brittle':
            effect = t('synergy.brittle.effect', { dmg: syn.damageBonusPct });
            break;
          case 'thermal_reaction':
            effect = t('synergy.thermal_reaction.effect', { r: syn.aoeRadius, dmg: syn.aoeDamagePct });
            break;
          case 'overheat':
            effect = t('synergy.overheat.effect', {
              dmg: syn.damageBonusPct,
              sec: syn.burnExtendSec,
              cap: syn.maxBurnTimer,
            });
            break;
          case 'corrosion':
            effect = t('synergy.corrosion.effect', {
              armor: syn.armorIgnorePct,
              dmg: syn.damageBonusPct,
            });
            break;
          case 'singularity':
            effect = t('synergy.singularity.effect', { dmg: syn.damageBonusPct });
            break;
        }
        return `
          <div class="codex-synergy-row" style="--syn-accent:${syn.color};">
            <div class="codex-synergy-head">
              <span class="codex-synergy-icon" aria-hidden="true">${syn.icon}</span>
              <span class="codex-synergy-name">${t(`synergy.${syn.id}.name` as TKey)}</span>
            </div>
            <div class="codex-synergy-meta">
              <span class="codex-synergy-tag is-status">${t('codex.synergies.status')}: ${statusLabel} (${statusAppliers})</span>
              <span class="codex-synergy-arrow" aria-hidden="true">+</span>
              <span class="codex-synergy-tag">${t('codex.synergies.detonators')}: ${detonators}</span>
            </div>
            <div class="codex-synergy-effect">${effect}</div>
          </div>
        `;
      })
      .join('');
    html += `
      <article class="codex-card codex-mech-card" style="--card-accent:#f59e0b;">
        <div class="codex-mech-title">${t('codex.mech.modes.title')}</div>
        <div class="codex-item-desc">${t('codex.mech.modes.classic', {
          maps: mech.classicMapCount,
          stars: mech.classicMaxStars,
          evo: mech.classicEvolutionCost,
          g,
        })}</div>
        <div class="codex-item-desc codex-mech-sep">${t('codex.mech.modes.maze', {
          sectors: mech.mazeSectorCount,
          stars: mech.mazeMaxStars,
          pods: mech.podsPerDraft,
        })}</div>
      </article>
      <article class="codex-card codex-mech-card codex-synergy-card" style="--card-accent:#fb923c;">
        <div class="codex-mech-title">${t('codex.synergies.title')}</div>
        <div class="codex-item-desc">${t('codex.synergies.intro')}</div>
        <div class="codex-synergy-list">${synergyRows}</div>
      </article>
      <article class="codex-card codex-mech-card" style="--card-accent:#34d399;">
        <div class="codex-mech-title">${t('codex.mech.pads.title')}</div>
        <div class="codex-item-desc">${t('codex.mech.pads.body', {
          range: mech.highGroundRangePct,
          rate: mech.overchargeRatePct,
          min: mech.debrisMinCost,
          max: mech.debrisMaxCost,
          g,
        })}</div>
        <div class="codex-item-desc codex-mech-sep">${t('codex.mech.terrain2.body', {
          hgRange: mech.highGroundRangePct,
          hgSplash: mech.highGroundSplashPenaltyPct,
          lgSplash: mech.lowGroundSplashPct,
          lgRange: mech.lowGroundRangePenaltyPct,
        })}</div>
      </article>
      <article class="codex-card codex-mech-card" style="--card-accent:#38bdf8;">
        <div class="codex-mech-title">${t('codex.mech.barricades.title')}</div>
        <div class="codex-item-desc">${t('codex.mech.barricades.body', {
          early: mech.barricadeMaxEarly,
          late: mech.barricadeMaxLate,
          cd: mech.barricadeCooldownSec,
        })}</div>
        <div class="codex-barricade-grid">
          ${mech.barricadeTiers
            .map((bt) => {
              const thornsTag =
                bt.thornsPct > 0
                  ? ` · ${t('barricade.thorns', { pct: bt.thornsPct })}`
                  : '';
              return `
                <div class="codex-barricade-row">
                  <img class="codex-barricade-img" src="${bt.spriteUrl}" alt="${t(`barricade.${bt.tier}.name` as TKey)}" loading="lazy" />
                  <div class="codex-barricade-meta">
                    <span class="codex-barricade-name">${t(`barricade.${bt.tier}.name` as TKey)}</span>
                    <span class="codex-barricade-stats">${bt.maxHp} HP · ${bt.buildCost}${g}${thornsTag}</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </article>
      <article class="codex-card codex-mech-card" style="--card-accent:#22c55e;">
        <div class="codex-mech-title">${t('codex.mech.early.title')}</div>
        <div class="codex-item-desc">${t('codex.mech.early.body', {
          base: mech.earlyBaseGold,
          per: mech.earlyPerEnemyGold,
          min: mech.earlyMinGold,
          max: mech.earlyMaxGold,
          g,
        })}</div>
      </article>
      <article class="codex-card codex-mech-card" style="--card-accent:#a855f7;">
        <div class="codex-mech-title">${t('codex.mech.lab.title')}</div>
        <div class="codex-item-desc">${t('codex.mech.lab.body', {
          total: mech.totalMaxStars,
          bonus: mech.maxContractBonusStars,
          per: mech.contractsPerBonusStar,
          perks: mech.labPerkCount,
          levels: mech.labMaxLevel,
          costs: `${mech.labLevelCosts.join('/')}★`,
          hard: mech.hardUnlockStars,
          insane: mech.insaneUnlockStars,
          node: mech.powerNodePct,
        })}</div>
      </article>
      <article class="codex-card codex-mech-card" style="--card-accent:#38bdf8;">
        <div class="codex-mech-title">${t('codex.mech.daily.title')}</div>
        <div class="codex-item-desc">${t('codex.mech.daily.body', { waves: mech.dailyTotalWaves })}</div>
      </article>
      <article class="codex-card codex-mech-card" style="--card-accent:#f43f5e;">
        <div class="codex-mech-title">${t('codex.mech.endless.title')}</div>
        <div class="codex-item-desc">${t('codex.mech.endless.body', {
          boss: mech.endlessBossInterval,
          dir: mech.endlessDirectiveInterval,
        })}</div>
      </article>
    `;
  }

  dom.codexBody.innerHTML = html;
}

export function updateSettingsUI(
  dom: GameDOM,
  bgmMuted: boolean,
  sfxMuted: boolean,
  autoWave: boolean
): void {
  dom.btnToggleBgm.textContent = bgmMuted ? t('settings.off') : t('settings.on');
  dom.btnToggleBgm.classList.toggle('on', !bgmMuted);
  dom.btnToggleSfx.textContent = sfxMuted ? t('settings.off') : t('settings.on');
  dom.btnToggleSfx.classList.toggle('on', !sfxMuted);
  dom.btnToggleAutoWave.textContent = autoWave ? t('settings.on') : t('settings.off');
  dom.btnToggleAutoWave.classList.toggle('on', autoWave);
  dom.btnSettingsLang.textContent = t('lang.name');
}

export function updateCloudSyncUI(
  dom: GameDOM,
  status: CloudSyncState,
  hasCloud: boolean
): void {
  dom.menuFooter.classList.remove('sync-syncing', 'sync-offline');
  dom.btnCloudSync.classList.remove('on', 'syncing');

  if (!hasCloud || status === 'local') {
    dom.menuFooterText.textContent = t('menu.footer');
    dom.settingsCloudSub.textContent = t('settings.cloudLocalSub');
    dom.btnCloudSync.textContent = t('settings.cloudLocalBtn');
    dom.btnCloudSync.disabled = true;
    return;
  }

  dom.btnCloudSync.disabled = status === 'syncing';
  if (status === 'syncing') {
    dom.menuFooter.classList.add('sync-syncing');
    dom.menuFooterText.textContent = t('cloud.footer.syncing');
    dom.settingsCloudSub.textContent = t('settings.cloudSyncingSub');
    dom.btnCloudSync.classList.add('syncing');
    dom.btnCloudSync.textContent = t('settings.cloudSyncingBtn');
  } else if (status === 'synced') {
    dom.menuFooterText.textContent = t('cloud.footer.synced');
    dom.settingsCloudSub.textContent = t('settings.cloudSyncedSub');
    dom.btnCloudSync.classList.add('on');
    dom.btnCloudSync.textContent = t('settings.cloudSyncedBtn');
  } else {
    dom.menuFooter.classList.add('sync-offline');
    dom.menuFooterText.textContent = t('cloud.footer.offline');
    dom.settingsCloudSub.textContent = t('settings.cloudOfflineSub');
    dom.btnCloudSync.textContent = t('settings.cloudRetryBtn');
  }
}

export function applyScreenVisibility(
  dom: GameDOM,
  nextScreen: GameScreen
): void {
  document.body.dataset.state = nextScreen;
  dom.menuScreen.classList.toggle('visible', nextScreen === 'title');
  dom.sectorScreen.classList.toggle('visible', nextScreen === 'sectors');
  dom.pauseModal.classList.toggle('visible', nextScreen === 'paused');
  dom.victoryModal.classList.toggle('visible', nextScreen === 'victory');
  dom.gameOverModal.classList.toggle('visible', nextScreen === 'gameover');
  if (nextScreen === 'playing' && document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

function updateIdlePrimaryCta(dom: GameDOM, state: GameState): void {
  if (state.phase === 'WAVE_COMBAT') {
    dom.btnPrimaryCta.style.display = 'none';
    dom.btnPrimaryCta.disabled = true;
    return;
  }
  dom.btnPrimaryCta.style.display = '';
  if (state.phase === 'BUILD_DRAFT') {
    dom.btnPrimaryCta.disabled = true;
    dom.btnPrimaryCta.textContent = t('cta.tapPreview');
  } else if (state.phase === 'KEEP_SELECT') {
    dom.btnPrimaryCta.disabled = true;
    dom.btnPrimaryCta.textContent = t('cta.pick', { n: PODS_PER_DRAFT });
  } else {
    dom.btnPrimaryCta.disabled = false;
    dom.btnPrimaryCta.classList.add('cta-wave');
    if (state.autoWaveTimer > 0 && !state.autoWaveCancelled) {
      dom.btnPrimaryCta.classList.add('cta-auto');
      dom.btnPrimaryCta.textContent = t('cta.sendAuto', {
        n: state.wave,
        s: String(Math.ceil(state.autoWaveTimer)),
      });
    } else {
      dom.btnPrimaryCta.textContent = t('cta.send', { n: state.wave });
    }
  }
}

function renderFusionsHtml(
  state: GameState,
  sortReadyFirst: boolean,
  allowFuseNow: boolean
): { html: string; readyCount: number } {
  const hostKey = getSelectedHostKey(state);
  const items: Array<{ ready: boolean; html: string }> = [];
  let readyCount = 0;

  for (let i = 0; i < FUSION_RECIPES.length; i++) {
    const id = FUSION_RECIPES[i];
    const def = TOWER_DEFS[id];
    if (state.mode !== 'classic' && def.classicOnly) continue;
    const [elA, elB] = def.recipe!;
    const pair = findFusionPair(state.towers, id, hostKey);
    const isReady = Boolean(pair);
    if (isReady) readyCount += 1;
    const hasA = state.towers.some((tw) => !tw.isTemp && tw.type === elA);
    const hasB = state.towers.some((tw) => !tw.isTemp && tw.type === elB);
    const nameA = towerShort(elA);
    const nameB = towerShort(elB);
    const statusA = hasA ? `✓ ${nameA}` : nameA;
    const statusB = hasB ? `✓ ${nameB}` : nameB;
    const refund = pair
      ? getTowerUpgradeRefund(pair.host) + getTowerUpgradeRefund(pair.partner)
      : 0;
    const refundTag = refund > 0 ? ` · +${refund}${t('unit.gold')}` : '';
    const canClick = isReady && allowFuseNow;

    items.push({
      ready: isReady,
      html: `
        <div class="recipe-row ${isReady ? 'craftable' : ''}">
          <div class="recipe-left">
            ${renderTowerIconHtml(id, 34)}
            <div class="recipe-meta">
              <div class="recipe-name-line">${towerName(id)} ${targetBadgeHtml(def.targets)}</div>
              <div class="recipe-formula">${statusA} + ${statusB}${refundTag}</div>
              <div class="recipe-desc">${def.damage} ${t('unit.dmg')} · ${towerRole(id)}</div>
            </div>
          </div>
          <button
            type="button"
            class="btn-fuse ${canClick ? 'ready' : ''}"
            data-fuse="${id}"
            ${canClick ? '' : 'disabled'}
          >
            ${t('fuse.btn')}
          </button>
        </div>
      `,
    });
  }

  if (sortReadyFirst) {
    items.sort((a, b) => Number(b.ready) - Number(a.ready));
  }
  return { html: items.map((x) => x.html).join(''), readyCount };
}

export function renderRecipesDrawer(dom: GameDOM, state: GameState): void {
  const allowFuse = state.phase !== 'WAVE_COMBAT';
  const { html, readyCount } = renderFusionsHtml(state, false, allowFuse);
  setHtmlIfChanged(dom.recipesList, html);
  if (readyCount > 0) {
    dom.drawerReadyPill.style.display = 'inline-flex';
    dom.drawerReadyPill.textContent = t('drawer.ready', { n: readyCount });
  } else {
    dom.drawerReadyPill.style.display = 'none';
  }
}

function updateAbilityButton(
  btn: HTMLButtonElement,
  state: GameState,
  slotIdx: 0 | 1,
  aliveEnemies: number
): void {
  const id = state.abilities[slotIdx];
  const def = ABILITY_DEFS[id];
  const cd = Math.ceil(state.abilityCooldowns[id] ?? 0);
  const canUse = canActivateAbility({
    id,
    phase: state.phase,
    cooldown: state.abilityCooldowns[id] ?? 0,
    aliveEnemies,
  });
  const activeSec =
    id === 'overclock'
      ? Math.ceil(state.overclockTimer)
      : id === 'aegis_pulse'
        ? Math.ceil(state.aegisShieldTimer)
        : 0;
  const isActive = activeSec > 0 && (id !== 'aegis_pulse' || state.aegisShieldCharges > 0);
  const shortName = t(`ability.${id}.short` as TKey);
  const hotkey = slotIdx === 0 ? 'Q' : 'E';

  let label = shortName;
  if (isActive) {
    label = t('ability.active', { name: shortName, n: activeSec });
  } else if (cd > 0) {
    label = t('ability.cd', { name: shortName, n: cd });
  }

  btn.style.setProperty('--ability-accent', def.accent);
  btn.classList.toggle('is-active', isActive);
  btn.classList.toggle('is-ready', canUse && !isActive);
  btn.disabled = !canUse;
  btn.setAttribute('aria-label', `${t('ability.hud.aria', { name: t(`ability.${id}.name` as TKey) })} (${hotkey})`);
  btn.title = `${t(`ability.${id}.name` as TKey)} [${hotkey}] — ${t(`ability.${id}.desc` as TKey)}`;
  btn.innerHTML = `<span class="ability-btn-main"><span class="ability-btn-icon" style="color: ${def.accent};" aria-hidden="true">${def.icon}</span><span class="ability-btn-label">${label}</span></span><kbd class="hotkey-hint">${hotkey}</kbd>`;
}

function renderSidebarPanels(dom: GameDOM, state: GameState): void {
  const allowFuse = state.phase !== 'WAVE_COMBAT';
  const { html, readyCount } = renderFusionsHtml(state, true, allowFuse);
  setHtmlIfChanged(dom.sidebarFusionsList, html);
  if (readyCount > 0) {
    dom.sidebarFuseReady.style.display = 'inline-flex';
    dom.sidebarFuseReady.textContent = t('drawer.ready', { n: readyCount });
  } else {
    dom.sidebarFuseReady.style.display = 'none';
  }

  if (state.directives.length === 0) {
    dom.sidebarDirectivesList.innerHTML = `<span class="sidebar-dir-empty">${t('dir.empty')}</span>`;
  } else {
    dom.sidebarDirectivesList.innerHTML = state.directives
      .map((id) => {
        const def = DIRECTIVE_DEFS[id];
        return `<span class="sidebar-dir-pill" style="border-left-color: ${def.accent};" title="${t(`dir.${id}.desc` as TKey)}"><span style="color: ${def.accent};" aria-hidden="true">${def.icon}</span>${t(`dir.${id}.name` as TKey)}</span>`;
      })
      .join('');
  }
}

export function openDrawerUI(dom: GameDOM, state: GameState): void {
  renderRecipesDrawer(dom, state);
  dom.drawerBackdrop.classList.add('open');
  dom.recipesDrawer.classList.add('open');
  dom.recipesDrawer.setAttribute('aria-hidden', 'false');
  dom.btnRecipes.setAttribute('aria-expanded', 'true');
}

export function closeDrawerUI(dom: GameDOM): void {
  dom.drawerBackdrop.classList.remove('open');
  dom.recipesDrawer.classList.remove('open');
  dom.recipesDrawer.setAttribute('aria-hidden', 'true');
  dom.btnRecipes.setAttribute('aria-expanded', 'false');
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

export function updateSoundToggleUI(dom: GameDOM, allMuted: boolean): void {
  dom.iconSoundOn.style.display = allMuted ? 'none' : 'block';
  dom.iconSoundOff.style.display = allMuted ? 'block' : 'none';
}

function formatLabPerkValue(perkId: LabPerkId, level: number): string {
  const lv = Math.max(0, Math.min(LAB_MAX_LEVEL, Math.floor(level)));
  const goldUnit = t('unit.gold');
  if (perkId === 'salvage_ops') {
    if (lv === 0) return `0${goldUnit} / +0%`;
    const disc = LAB_PERKS.salvage_ops.values[lv - 1];
    const sellPct = Math.round(SELL_REFUND_BONUSES[lv - 1] * 100);
    const wallTxt = disc >= WALL_REMOVE_COST ? t('lab.freeCost') : `-${disc}${goldUnit}`;
    return `${wallTxt} / +${sellPct}%`;
  }
  if (perkId === 'terrain_mastery') {
    const classicPct = lv > 0 ? Math.round(LAB_PERKS.terrain_mastery.values[lv - 1] * 100) : 0;
    const nodePct =
      lv > 0 ? Math.round((LAB_PERKS.terrain_mastery.secondaryValues?.[lv - 1] ?? 0) * 100) : 0;
    return `+${classicPct}% / +${nodePct}%`;
  }
  if (perkId === 'barricade_engineering') {
    const hpPct = lv > 0 ? Math.round(LAB_PERKS.barricade_engineering.values[lv - 1] * 100) : 0;
    const cdPct =
      lv > 0 ? Math.round((LAB_PERKS.barricade_engineering.secondaryValues?.[lv - 1] ?? 0) * 100) : 0;
    return `+${hpPct}% HP / -${cdPct}%`;
  }
  const val = lv > 0 ? LAB_PERKS[perkId].values[lv - 1] : 0;
  if (perkId === 'starting_gold' || perkId === 'fusion_yield') {
    return `+${val}${goldUnit}`;
  }
  if (perkId === 'outpost_armor') {
    return `+${val}`;
  }
  if (perkId === 'emp_overclock') {
    return `-${Math.round(val * 100)}%`;
  }
  if (
    perkId === 'bounty_protocol' ||
    perkId === 'synergy_amp' ||
    perkId === 'boss_breaker' ||
    perkId === 'early_wave_bonus'
  ) {
    return `+${Math.round(val * 100)}%`;
  }
  return `${Math.round(val * 100)}%`;
}

export function renderLabModal(dom: GameDOM, campaign: CampaignData): void {
  const free = getAvailableStars(campaign);
  const spent = getSpentStars(campaign.lab);
  const bonusTotal =
    getContractBonusStars(campaign.contracts) +
    getAdBonusStars(campaign.adBonusStars) +
    getWeeklyBonusStars(campaign.weeklyBonusStars);
  dom.labStarsFree.textContent = t('lab.free', { n: free });
  dom.labStarsSpent.textContent = t('lab.spent', { n: spent });
  if (bonusTotal > 0) {
    dom.labStarsBonus.style.display = 'inline-flex';
    dom.labStarsBonus.textContent = t('lab.contractBonus', { n: bonusTotal });
  } else {
    dom.labStarsBonus.style.display = 'none';
  }
  dom.btnLabRespec.disabled = spent <= 0;
  updateLabBadges(dom, campaign);

  let html = '';
  for (const branchId of LAB_BRANCH_IDS) {
    const branch = LAB_BRANCHES[branchId];
    const branchLv = getLabBranchLevels(campaign.lab, branchId);
    let cardsHtml = '';
    for (const id of branch.perks) {
      const def = LAB_PERKS[id];
      const lv = getPerkLevel(campaign.lab, id);
      const nextCost = getPerkNextCost(lv);
      const canBuy = canUpgradeLabPerk(campaign, id);
      const isMax = nextCost === null;
      let pips = '';
      for (let i = 1; i <= LAB_MAX_LEVEL; i++) {
        pips += `<span class="lab-pip${i <= lv ? ' filled' : ''}"></span>`;
      }
      const currVal = formatLabPerkValue(id, lv);
      const bonusText = !isMax
        ? `${t('lab.bonusCurr', { v: currVal })} → ${t('lab.bonusNext', { v: formatLabPerkValue(id, lv + 1) })}`
        : `${t('lab.bonusCurr', { v: currVal })} · ${t('lab.max')}`;
      const btnLabel = isMax ? t('lab.max') : `★ ${nextCost}`;
      const btnCls = isMax ? 'lab-upgrade-btn is-max' : 'lab-upgrade-btn';
      const cardCls = isMax
        ? 'lab-perk-card is-max'
        : canBuy
          ? 'lab-perk-card can-buy'
          : 'lab-perk-card';
      cardsHtml += `
        <div class="${cardCls}" data-lab-perk="${id}" style="--perk-accent: ${def.accent};">
          <div class="lab-perk-icon" style="color: ${def.accent}; border-color: ${def.accent}66;" aria-hidden="true">${def.icon}</div>
          <div class="lab-perk-meta">
            <div class="lab-perk-head">
              <span class="lab-perk-name">${t(`lab.perk.${id}.name` as TKey)}</span>
              <span class="lab-pips" role="progressbar" aria-valuemin="0" aria-valuemax="${LAB_MAX_LEVEL}" aria-valuenow="${lv}" aria-label="${t('lab.lv', { n: lv })}">${pips}</span>
            </div>
            <div class="lab-perk-desc">${t(`lab.perk.${id}.desc` as TKey)}</div>
            <div class="lab-perk-bonus tabular-nums">${bonusText}</div>
          </div>
          <button
            type="button"
            class="${btnCls} tabular-nums"
            data-lab-upgrade="${id}"
            ${canBuy ? '' : 'disabled'}
          >
            ${btnLabel}
          </button>
        </div>
      `;
    }
    html += `
      <section class="lab-branch" data-lab-branch="${branchId}" style="--branch-accent: ${branch.accent};">
        <header class="lab-branch-head">
          <div class="lab-branch-title-wrap">
            <span class="lab-branch-icon" style="color: ${branch.accent}; border-color: ${branch.accent}55;" aria-hidden="true">${branch.icon}</span>
            <div class="lab-branch-titles">
              <h3 class="lab-branch-title">${t(`lab.branch.${branchId}.name` as TKey)}</h3>
              <p class="lab-branch-sub">${t(`lab.branch.${branchId}.sub` as TKey)}</p>
            </div>
          </div>
          <span class="lab-branch-progress tabular-nums">${branchLv.current}/${branchLv.max}</span>
        </header>
        <div class="lab-branch-grid">
          ${cardsHtml}
        </div>
      </section>
    `;
  }
  dom.labPerksList.innerHTML = html;
}

export function renderDirectiveModal(
  dom: GameDOM,
  choices: readonly DirectiveId[],
  canReroll = false
): void {
  let html = '';
  for (const id of choices) {
    const def = DIRECTIVE_DEFS[id];
    html += `
      <button type="button" class="directive-card" data-directive="${id}" style="border-left-color: ${def.accent};">
        <span class="directive-icon" style="color: ${def.accent};" aria-hidden="true">${def.icon}</span>
        <span class="directive-meta">
          <span class="directive-name">${t(`dir.${id}.name` as TKey)}</span>
          <span class="directive-desc">${t(`dir.${id}.desc` as TKey)}</span>
        </span>
      </button>
    `;
  }
  dom.directiveChoices.innerHTML = html;
  dom.btnDirectiveReroll.style.display = canReroll ? 'inline-flex' : 'none';
  dom.btnDirectiveReroll.disabled = !canReroll;
  dom.btnDirectiveReroll.textContent = t('ads.reroll');
}

export function renderActiveDirectivesModal(dom: GameDOM, active: readonly DirectiveId[]): void {
  if (active.length === 0) {
    dom.directivesActiveList.innerHTML = `<div class="directive-empty">${t('dir.empty')}</div>`;
    return;
  }
  let html = '';
  for (const id of active) {
    const def = DIRECTIVE_DEFS[id];
    html += `
      <div class="directive-card readonly" style="border-left-color: ${def.accent};">
        <span class="directive-icon" style="color: ${def.accent};" aria-hidden="true">${def.icon}</span>
        <span class="directive-meta">
          <span class="directive-name">${t(`dir.${id}.name` as TKey)}</span>
          <span class="directive-desc">${t(`dir.${id}.desc` as TKey)}</span>
        </span>
      </div>
    `;
  }
  dom.directivesActiveList.innerHTML = html;
}

function formatDamage(val: number): string {
  const n = Math.max(0, Math.round(val));
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function renderRunSummary(
  iconEl: HTMLElement,
  nameEl: HTMLElement,
  statsEl: HTMLElement,
  mazeEl: HTMLElement,
  synergiesEl: HTMLElement,
  fusionsEl: HTMLElement,
  earlyEl: HTMLElement,
  damageEl: HTMLElement,
  state: GameState
): void {
  const mvp = getMvpTower(state.towers);
  if (mvp) {
    iconEl.classList.add('has-sprite');
    setHtmlIfChanged(iconEl, renderTowerIconHtml(mvp.type, 40));
    nameEl.textContent = `${towerName(mvp.type)} (${t('tag.mk', { n: mvp.level })})`;
    statsEl.textContent = t('summary.mvpStats', {
      dmg: formatDamage(mvp.totalDamage),
      kills: mvp.kills,
    });
  } else {
    iconEl.classList.remove('has-sprite');
    lastRenderedHtml.delete(iconEl);
    iconEl.textContent = '—';
    nameEl.textContent = t('summary.mvpNone');
    statsEl.textContent = t('summary.mvpStats', { dmg: '0', kills: 0 });
  }
  const mazeCell = mazeEl.parentElement;
  if (state.mode === 'classic') {
    if (mazeCell) mazeCell.style.display = 'none';
    mazeEl.textContent = '—';
  } else {
    if (mazeCell) mazeCell.style.display = '';
    const mazeLen = Math.max(0, state.currentPath.length - 1);
    mazeEl.textContent = String(mazeLen);
  }
  synergiesEl.textContent = String(state.synergyTriggers);
  fusionsEl.textContent = String(state.fusionsCount);
  earlyEl.textContent = String(state.earlyCalls);
  damageEl.textContent = formatDamage(state.totalDamageDealt);
}

export function getTutorialStep(state: GameState): 1 | 2 | 3 | null {
  if (
    state.mode === 'classic' ||
    state.screen !== 'playing' ||
    state.sectorId !== 1 ||
    state.tutorialDone
  ) {
    return null;
  }
  if (state.phase === 'BUILD_DRAFT') {
    const hasFusion = getAvailableFusions(state.towers, getSelectedHostKey(state)).length > 0;
    return hasFusion ? 3 : 1;
  }
  if (state.phase === 'KEEP_SELECT') {
    return 2;
  }
  if (state.phase === 'BUILD_READY') {
    return 3;
  }
  return null;
}

export function renderContractsModal(dom: GameDOM, campaign: CampaignData): void {
  const unlocked = new Set<ContractId>(sanitizeContracts(campaign.contracts));
  const doneCount = unlocked.size;
  const total = CONTRACT_IDS.length;
  const bonusStars = getContractBonusStars(campaign.contracts);
  dom.contractsProgressLabel.textContent = t('contracts.progress', { n: doneCount, total });
  dom.contractsBonusNote.textContent = t('contracts.bonusNote', {
    n: bonusStars,
    max: MAX_CONTRACT_BONUS_STARS,
    per: CONTRACTS_PER_BONUS_STAR,
  });
  dom.contractsProgressFill.style.width = `${Math.round((doneCount / total) * 100)}%`;

  let html = '';
  for (const cat of CONTRACT_CATEGORIES) {
    const ids = CONTRACT_IDS.filter((id) => CONTRACT_DEFS[id].category === cat);
    const doneInCat = ids.filter((id) => unlocked.has(id)).length;
    html += `<div class="contracts-cat-group" data-contract-cat="${cat}">`;
    html += `<div class="contracts-cat-head"><span>${t(`contracts.cat.${cat}` as TKey)}</span><span class="contracts-cat-count tabular-nums">${doneInCat}/${ids.length}</span></div>`;
    for (const id of ids) {
      const def = CONTRACT_DEFS[id];
      const isDone = unlocked.has(id);
      html += `
        <div class="contract-card${isDone ? ' unlocked' : ''}">
          <div class="contract-icon" style="color: ${isDone ? def.accent : '#64748b'}; border-color: ${isDone ? `${def.accent}77` : ''};" aria-hidden="true">${def.icon}</div>
          <div class="contract-meta">
            <div class="contract-name">${t(`contracts.${id}.name` as TKey)}</div>
            <div class="contract-desc">${t(`contracts.${id}.desc` as TKey)}</div>
          </div>
          <span class="contract-status">${isDone ? t('contracts.unlocked') : t('contracts.locked')}</span>
        </div>
      `;
    }
    html += '</div>';
  }
  dom.contractsList.innerHTML = html;
}

export function updateVictoryModalUI(
  dom: GameDOM,
  sec: SectorConfig,
  stars: number,
  lives: number,
  kills: number,
  state: GameState,
  canDoubleReward = false,
  doubleRewardClaimed = false
): void {
  let starStr = '';
  for (let i = 1; i <= 3; i++) {
    starStr += `<span class="${i <= stars ? 'earned' : ''}">★</span>`;
  }
  dom.victoryStars.innerHTML = starStr;
  dom.victoryStars.dataset.diff = state.difficulty;
  const isWeekly = Boolean(state.weeklyWeek) || sec.id === WEEKLY_SECTOR_ID;
  const weeklyStageIdx = Math.max(0, Math.min(2, Math.floor(state.weeklyStage ?? 0)));
  const displayName = isWeekly
    ? `${t('weekly.title')} ${weeklyStageIdx + 1}/3 · ${classicMapName(state.classicSectorId || sec.id)}`
    : state.mode === 'classic'
      ? classicMapName(sec.id)
      : sectorName(sec.id);
  dom.victorySub.textContent = t('victory.cleared', { name: displayName });
  dom.vicLives.textContent = String(lives);
  dom.vicKills.textContent = String(kills);
  dom.vicWaves.textContent = String(getEffectiveTotalWaves(sec, state.difficulty));
  dom.btnVictoryShare.textContent = t('btn.share');
  dom.btnVictoryShare.classList.remove('copied');
  const showDoubleBtn = canDoubleReward || doubleRewardClaimed;
  dom.btnVictoryDouble.style.display = showDoubleBtn ? 'inline-flex' : 'none';
  dom.btnVictoryDouble.disabled = !canDoubleReward || doubleRewardClaimed;
  dom.btnVictoryDouble.textContent = doubleRewardClaimed
    ? t('ads.doubleRewardClaimed', { n: stars })
    : t('ads.doubleReward', { n: stars });
  renderRunSummary(
    dom.vicMvpIcon,
    dom.vicMvpName,
    dom.vicMvpStats,
    dom.vicMaze,
    dom.vicSynergies,
    dom.vicFusions,
    dom.vicEarly,
    dom.vicDamage,
    state
  );

  if (isWeekly) {
    dom.btnVictoryNext.textContent =
      weeklyStageIdx < 2
        ? t('weekly.nextStage', { n: weeklyStageIdx + 2 })
        : t('weekly.completeBtn');
  } else if (state.dailyDate || sec.id === DAILY_SECTOR_ID) {
    dom.btnVictoryNext.textContent = t('daily.replay');
  } else if (state.mode === 'classic') {
    const nextMap = getNextClassicMap(sec.id);
    if (nextMap) {
      dom.btnVictoryNext.textContent = t('victory.nextClassic', { code: nextMap.code });
    } else {
      dom.btnVictoryNext.textContent = t('btn.sectors');
    }
  } else if (sec.id > 0 && sec.id < SECTORS.length) {
    const nextSec = getSectorConfig(sec.id + 1);
    dom.btnVictoryNext.textContent = t('victory.nextSector', { code: nextSec.code });
  } else {
    dom.btnVictoryNext.textContent = t('endless.title');
  }
}

export function updateGameOverModalUI(
  dom: GameDOM,
  wave: number,
  kills: number,
  endlessBest: number,
  state: GameState,
  canRevive = false
): void {
  dom.goWave.textContent = String(wave);
  dom.goKills.textContent = String(kills);
  dom.goBest.textContent = String(endlessBest);
  dom.btnGameOverShare.textContent = t('btn.share');
  dom.btnGameOverShare.classList.remove('copied');
  dom.btnGameOverRevive.style.display = canRevive ? 'inline-flex' : 'none';
  dom.btnGameOverRevive.disabled = !canRevive;
  dom.btnGameOverRevive.textContent = t('ads.revive', { n: computeReviveLives(state.maxLives) });
  renderRunSummary(
    dom.goMvpIcon,
    dom.goMvpName,
    dom.goMvpStats,
    dom.goMaze,
    dom.goSynergies,
    dom.goFusions,
    dom.goEarly,
    dom.goDamage,
    state
  );
}

function renderWavePreviewTagPill(tag: WaveThreatTag): string {
  return `<span class="wave-preview-tag is-${tag}">${t(`wavePreview.tag.${tag}` as TKey)}</span>`;
}

function renderWavePreviewPopoverHtml(detail: NextWaveDetail): string {
  const mutBadge =
    detail.mutator !== 'none'
      ? `<span class="wave-pill mutator">${t(`mut.${detail.mutator}.short` as TKey)}</span>`
      : '';
  const headerTags =
    detail.tags.length > 0
      ? `<div class="wave-preview-tags">${detail.tags.map(renderWavePreviewTagPill).join('')}</div>`
      : '';
  const rows = detail.entries
    .map((entry) => {
      const spUrl = getEnemySpriteUrl(entry.kind);
      const inlineTags = entry.tags.map(renderWavePreviewTagPill).join('');
      return `
        <div class="wave-preview-row">
          <span class="wave-preview-sprite" style="background-image: url('${spUrl}'); background-size: ${ENEMY_SPRITE_FRAMES * 100}% 100%;" aria-hidden="true"></span>
          <span class="wave-preview-enemy">${enemyName(entry.kind)}</span>
          ${inlineTags ? `<span class="wave-preview-row-tags">${inlineTags}</span>` : ''}
          <span class="wave-preview-count tabular-nums">×${entry.count}</span>
        </div>
      `;
    })
    .join('');

  return `
    <div class="wave-preview-head">
      <span class="wave-preview-title">${t('wavePreview.title', { n: detail.wave })}</span>
      <span class="wave-preview-head-right">${mutBadge}<span class="wave-preview-total tabular-nums">${t('wavePreview.total', { n: detail.totalCount })}</span></span>
    </div>
    ${headerTags}
    <div class="wave-preview-list">${rows}</div>
  `;
}

export function updateHUD(dom: GameDOM, state: GameState, labBonuses?: LabBonuses): void {
  const bonuses = labBonuses ?? computeLabBonuses(undefined);
  const dirMods = computeDirectiveModifiers(state.directives);
  const isClassic = state.mode === 'classic';
  const effectiveId = isClassic ? state.classicSectorId || state.sectorId : state.sectorId;
  const classicMap = isClassic ? getClassicMapConfig(effectiveId) : null;
  const sec = getMissionSectorConfig(
    effectiveId,
    state.mode,
    state.dailyDate,
    state.weeklyWeek,
    state.weeklyStage
  );
  const totalWaves = getEffectiveTotalWaves(sec, state.difficulty);

  dom.appShell.classList.toggle('classic-mode', isClassic);
  dom.sidebarHotkeys.textContent = t(isClassic ? 'classic.sidebar.hotkeys' : 'sidebar.hotkeys');

  dom.hudWave.textContent = sec.id !== 0 ? `${state.wave}/${totalWaves}` : String(state.wave);
  dom.hudLives.textContent = String(Math.max(0, state.lives));
  dom.hudLives.classList.toggle('lives-low', state.lives <= 5);
  const shieldActive = state.aegisShieldCharges > 0 && state.aegisShieldTimer > 0;
  if (shieldActive) {
    dom.hudShield.style.display = 'inline-flex';
    dom.hudShield.textContent = `⛨${state.aegisShieldCharges}`;
  } else {
    dom.hudShield.style.display = 'none';
  }
  dom.hudGold.textContent = String(state.gold);
  dom.btnSpeed.textContent = `${state.speed}x`;
  dom.btnSpeed.classList.toggle('active-speed', state.speed >= 2);
  dom.btnSpeed.classList.toggle('speed-3x', state.speed === 3);

  dom.btnAutoWave.classList.toggle('on', state.autoWave);
  dom.btnAutoWave.setAttribute('aria-pressed', state.autoWave ? 'true' : 'false');

  const tutStep = getTutorialStep(state);
  if (tutStep !== null) {
    dom.tutorialBanner.style.display = 'flex';
    dom.tutorialStepPill.textContent = t('tut.step', { i: tutStep });
    dom.tutorialText.textContent = t(`tut.${tutStep}` as TKey);
  } else {
    dom.tutorialBanner.style.display = 'none';
  }

  const showThreat = tutStep === null && state.activeThreatBanner !== null && state.screen === 'playing';
  if (showThreat && state.activeThreatBanner) {
    const tk = state.activeThreatBanner;
    const spUrl = getEnemySpriteUrl(tk);
    dom.threatBanner.style.display = 'flex';
    dom.threatSprite.style.backgroundImage = `url("${spUrl}")`;
    dom.threatSprite.style.backgroundSize = `${ENEMY_SPRITE_FRAMES * 100}% 100%`;
    dom.threatTitle.textContent = `${t('threat.badge')}: ${enemyName(tk)}`;
    dom.threatDesc.textContent = enemyDesc(tk);
  } else {
    dom.threatBanner.style.display = 'none';
  }

  if (state.directives.length > 0) {
    dom.btnDirectivesHud.style.display = 'inline-flex';
    dom.btnDirectivesHud.textContent = `◈ ${state.directives.length}`;
  } else {
    dom.btnDirectivesHud.style.display = 'none';
  }

  const pathLen = Math.max(0, state.currentPath.length - 1);
  const pathDelta = pathLen - state.draftStartPathLen;
  if (
    !isClassic &&
    (state.phase === 'BUILD_DRAFT' || state.phase === 'KEEP_SELECT' || state.phase === 'BUILD_READY')
  ) {
    dom.pathLenBadge.style.display = 'inline-flex';
    const showDelta =
      (state.phase === 'BUILD_DRAFT' || state.phase === 'KEEP_SELECT') && pathDelta !== 0;
    if (showDelta) {
      const sign = pathDelta > 0 ? '+' : '';
      const cls = pathDelta > 0 ? 'path-gain' : 'path-loss';
      dom.pathLenBadge.innerHTML = `${t('hud.path', { n: pathLen })} <span class="${cls}">(${sign}${pathDelta})</span>`;
    } else {
      dom.pathLenBadge.textContent = t('hud.path', { n: pathLen });
    }
  } else {
    dom.pathLenBadge.style.display = 'none';
  }

  const aliveEnemies = state.enemies.filter((e) => !e.dead).length;
  updateAbilityButton(dom.btnAbility0, state, 0, aliveEnemies);
  updateAbilityButton(dom.btnAbility1, state, 1, aliveEnemies);

  const isClassicWeekly = isClassic && Boolean(state.weeklyWeek);
  const weeklySpec = isClassicWeekly ? getWeeklyOdysseySpec(state.weeklyWeek) : null;
  const weeklyStageIdx = Math.max(0, Math.min(2, Math.floor(state.weeklyStage ?? 0)));
  const weeklyStageSpec = weeklySpec ? weeklySpec.stages[weeklyStageIdx] : null;
  const isClassicDaily = !isClassicWeekly && isClassic && Boolean(state.dailyDate);
  const dailySpec = isClassicDaily ? getDailyClassicSpec(state.dailyDate) : null;
  const earlyAvailable = canCallWaveEarly({
    phase: state.phase,
    spawnQueueLength: state.spawnQueue.length,
    aliveEnemies,
    wave: state.wave,
    sectorId: isClassicWeekly ? WEEKLY_SECTOR_ID : isClassicDaily ? DAILY_SECTOR_ID : effectiveId,
    totalWaves,
    pendingDirectivesCount: state.pendingDirectives.length,
    takenDirectives: state.directives,
  });
  if (earlyAvailable) {
    dom.btnEarlyWave.style.display = 'inline-flex';
    dom.btnEarlyWave.textContent = t('btn.earlyWave', {
      n: getEffectiveEarlyWaveBonus(aliveEnemies, bonuses),
    });
  } else {
    dom.btnEarlyWave.style.display = 'none';
  }

  dom.phaseSub.classList.remove('phase-air-warn');
  dom.phaseSub.style.display = '';
  const nextIsAir = isAirWave(
    state.wave,
    effectiveId,
    state.mode,
    state.difficulty,
    state.dailyDate,
    state.weeklyWeek,
    state.weeklyStage
  );
  const nextIsMixedAir =
    !nextIsAir &&
    isMixedAirWave(
      state.wave,
      effectiveId,
      state.mode,
      state.difficulty,
      state.dailyDate,
      state.weeklyWeek,
      state.weeklyStage
    );
  const preview = state.phase === 'WAVE_COMBAT' ? null : getNextWavePreview(state);
  const detailPreview =
    state.screen === 'playing' && state.phase !== 'WAVE_COMBAT'
      ? getNextWaveComposition(state)
      : null;

  if (detailPreview) {
    dom.btnWavePreview.style.display = 'inline-flex';
    const previewKey = `${getLang()}:${state.mode}:${effectiveId}:${state.difficulty}:${state.dailyDate ?? ''}:${state.weeklyWeek ?? ''}:${state.weeklyStage ?? ''}:${detailPreview.wave}:${detailPreview.totalCount}:${detailPreview.mutator}`;
    if (dom.wavePreviewPopover.dataset.renderKey !== previewKey) {
      dom.wavePreviewPopover.dataset.renderKey = previewKey;
      dom.wavePreviewPopover.innerHTML = renderWavePreviewPopoverHtml(detailPreview);
    }
  } else {
    dom.btnWavePreview.style.display = 'none';
    dom.btnWavePreview.setAttribute('aria-expanded', 'false');
    dom.wavePreviewPopover.classList.remove('is-open');
    try {
      if (dom.wavePreviewPopover.matches(':popover-open')) {
        dom.wavePreviewPopover.hidePopover();
      }
    } catch (_err) {
      // Ignore environments without popover API
    }
  }

  const previewPills: string[] = [];
  if (preview) {
    if (weeklySpec) {
      previewPills.push(
        `<span class="wave-pill weekly-mod" title="${escapeAttr(t(`weekly.mod.${weeklySpec.mutator.id}.desc` as TKey))}">${t(`weekly.mod.${weeklySpec.mutator.id}.short` as TKey)}</span>`
      );
    } else if (dailySpec) {
      previewPills.push(
        `<span class="wave-pill daily-mod" title="${escapeAttr(t(`daily.mod.${dailySpec.modifier.id}.desc` as TKey))}">${t(`daily.mod.${dailySpec.modifier.id}.short` as TKey)}</span>`
      );
    }
    if (preview.isBoss) {
      const bossTip =
        preview.bossKinds && preview.bossKinds.length >= 2 && preview.bossKinds[0] !== preview.bossKinds[1]
          ? `${enemyName(preview.bossKinds[0])} + ${enemyName(preview.bossKinds[1])}`
          : preview.bossKind
            ? enemyName(preview.bossKind)
            : t('preview.bossTip');
      previewPills.push(
        `<span class="wave-pill boss" title="${bossTip}">${t(preview.doubleBoss ? 'preview.doubleBoss' : 'preview.boss')}</span>`
      );
    }
    if (preview.hasAir) {
      const tip = preview.isPureAir ? t('preview.airTip') : t('preview.mixedAirTip');
      previewPills.push(`<span class="wave-pill air" title="${tip}">▲ ${t('preview.air')}</span>`);
    }
    if (preview.hasElite && preview.eliteKind) {
      previewPills.push(
        `<span class="wave-pill elite" title="${t('preview.eliteTip', { name: enemyName(preview.eliteKind) })}">${t('preview.elite')}</span>`
      );
    }
    if (preview.mutator !== 'none') {
      previewPills.push(
        `<span class="wave-pill mutator" title="${t(`mut.${preview.mutator}` as TKey)}">${t(`mut.${preview.mutator}.short` as TKey)}</span>`
      );
    }
  }
  if (previewPills.length > 0) {
    dom.wavePreviewPills.style.display = 'inline-flex';
    dom.wavePreviewPills.innerHTML = previewPills.join('');
  } else {
    dom.wavePreviewPills.style.display = 'none';
    dom.wavePreviewPills.innerHTML = '';
  }

  dom.phaseSub.title = '';
  if (state.phase === 'BUILD_DRAFT') {
    dom.phaseText.textContent = t('phase.drop', { i: state.draftIndex + 1, n: PODS_PER_DRAFT });
    dom.phaseSub.textContent = '';
    dom.phaseSub.style.display = 'none';
  } else if (state.phase === 'KEEP_SELECT') {
    dom.phaseText.textContent = t('phase.select');
    dom.phaseSub.textContent = '';
    dom.phaseSub.style.display = 'none';
  } else if (state.phase === 'BUILD_READY') {
    dom.phaseText.textContent = weeklyStageSpec
      ? t('weekly.phase.ready', {
          stage: weeklyStageIdx + 1,
          code: weeklyStageSpec.mapCode,
          n: state.wave,
        })
      : dailySpec
        ? t('daily.phase.ready', { code: dailySpec.mapCode, n: state.wave })
        : isClassic
          ? t('classic.phase.ready', { code: sec.code, n: state.wave })
          : t('phase.ready', { code: sec.code, n: state.wave });
    dom.phaseSub.textContent = '';
    dom.phaseSub.style.display = 'none';
  } else if (state.phase === 'WAVE_COMBAT') {
    const alive = aliveEnemies + state.spawnQueue.length;
    const isBoss = sec.id !== 0 ? state.wave === totalWaves : state.wave % 5 === 0;
    const waveBossKinds = isBoss
      ? getBossWaveKinds(
          isClassicWeekly ? WEEKLY_SECTOR_ID : isClassicDaily ? DAILY_SECTOR_ID : effectiveId,
          state.wave,
          state.difficulty,
          state.mode,
          sec.id !== 0 && sec.doubleBoss,
          state.dailyDate,
          state.weeklyWeek,
          state.weeklyStage
        )
      : [];
    const bossLabel = isBoss
      ? waveBossKinds.length >= 2 && waveBossKinds[0] !== waveBossKinds[1]
        ? `${enemyName(waveBossKinds[0])} + ${enemyName(waveBossKinds[1])}`.toUpperCase()
        : enemyName(waveBossKinds[0]).toUpperCase()
      : '';
    const badge = isBoss ? ` · ${bossLabel}` : nextIsAir ? ` · ${t('phase.airWave')}` : nextIsMixedAir ? ` · ${t('phase.mixedAirWarn')}` : '';
    dom.phaseText.textContent = `${t('phase.wave', { n: state.wave })}${badge}`;
    dom.phaseSub.textContent = t('phase.left', { n: alive });
    if (nextIsAir || nextIsMixedAir) dom.phaseSub.classList.add('phase-air-warn');
  }

  const hostKey = getSelectedHostKey(state);
  const availableFusions = isClassic ? [] : getAvailableFusions(state.towers, hostKey);
  const fuseCount = availableFusions.length;
  if (!isClassic && fuseCount > 0) {
    dom.fuseBadge.style.display = 'inline-flex';
    dom.fuseBadge.textContent = String(fuseCount);
    dom.btnRecipes.classList.add('has-fusions');
  } else {
    dom.fuseBadge.style.display = 'none';
    dom.btnRecipes.classList.remove('has-fusions');
  }

  const canUndo = !isClassic && state.phase === 'BUILD_DRAFT' && state.draftStack.length > 0;
  dom.btnUndo.style.display = canUndo ? 'inline-flex' : 'none';
  dom.btnUndo.disabled = !canUndo;

  const autoCountdownActive =
    state.phase === 'BUILD_READY' && state.autoWaveTimer > 0 && !state.autoWaveCancelled;
  dom.btnCancelAutoWave.style.display = autoCountdownActive ? 'inline-flex' : 'none';

  dom.inspectorActions.style.display = 'none';
  dom.inspectorClassicBuy.style.display = 'none';
  dom.inspectorClassicEvolve.style.display = 'none';
  dom.inspectorClassicBarricade.style.display = 'none';
  dom.btnInspectorAction.style.display = 'none';
  dom.btnInspectorAction.className = 'inspector-action-btn';
  dom.btnInspectorPrio.style.display = 'none';
  dom.btnInspectorPrio.disabled = false;
  dom.btnInspectorPrio.removeAttribute('title');
  dom.btnInspectorSell.style.display = 'none';
  dom.btnInspectorSell.classList.remove('is-full-refund');
  dom.btnInspectorSell.removeAttribute('title');
  dom.inspectorTelemetry.style.display = 'none';
  dom.inspectorTelemetry.textContent = '';
  dom.inspectorSub.classList.remove('error-text', 'has-buffs');
  dom.inspectorIcon.style.display = 'none';
  dom.btnPrimaryCta.className = 'btn-primary-cta';
  dom.btnPrimaryCta.style.display = '';

  const selTower = state.selectedCell
    ? getTowerAt(state, state.selectedCell.c, state.selectedCell.r)
    : null;
  const selCellVal = state.selectedCell
    ? state.grid[state.selectedCell.r][state.selectedCell.c]
    : CELL_EMPTY;
  const selClassicPad =
    isClassic && classicMap && state.selectedCell && !selTower
      ? getClassicBuildPad(classicMap, state.selectedCell.c, state.selectedCell.r)
      : null;
  const selClassicRoad =
    isClassic &&
    classicMap &&
    state.selectedCell &&
    !selTower &&
    !selClassicPad &&
    isClassicRoadTile(classicMap, state.selectedCell.c, state.selectedCell.r)
      ? state.selectedCell
      : null;

  if (!isClassic && state.phase === 'BUILD_DRAFT' && state.previewCell) {
    const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
    const nextLv = state.draftLevels[state.draftIndex] === 2 ? 2 : 1;
    const def = TOWER_DEFS[nextEl];
    const pStats = getTowerStats(nextEl, nextLv);
    const effRange = Number(getEffectiveTowerRange(pStats.range, def.targets, dirMods).toFixed(1));
    const vetTag = nextLv === 2 ? `<span class="veteran-pod-tag">${t('tag.veteranPod')}</span>` : '';
    setInspectorIcon(dom.inspectorIcon, renderTowerIconHtml(nextEl, 38));
    if (state.previewCell.valid && state.previewCell.path) {
      const newSteps = Math.max(0, state.previewCell.path.length - 1);
      dom.inspectorTitle.innerHTML = `${t('insp.dropPreview', { name: towerName(nextEl) })} ${targetBadgeHtml(def.targets)}${vetTag}`;
      dom.inspectorSub.textContent = t('insp.previewStats', { dmg: pStats.damage, rng: effRange, route: tn('phase.route', newSteps) });
      dom.btnPrimaryCta.disabled = false;
      dom.btnPrimaryCta.textContent = t('cta.drop', { name: towerShort(nextEl).toUpperCase() });
    } else {
      dom.inspectorTitle.textContent = t('insp.blocked');
      dom.inspectorSub.textContent = translateReason(state.previewCell.reason);
      dom.inspectorSub.classList.add('error-text');
      dom.btnPrimaryCta.disabled = true;
      dom.btnPrimaryCta.textContent = t('cta.routeBlocked');
    }
  } else if (selTower) {
    const stats = getTowerStats(selTower.type, selTower.level);
    setInspectorIcon(dom.inspectorIcon, renderTowerIconHtml(selTower.type, 38));
    const tag = selTower.isTemp
      ? selTower.level >= 2
        ? `${t('tag.pod')} ${t('tag.mk', { n: selTower.level })}`
        : t('tag.pod')
      : t('tag.mk', { n: stats.level });
    dom.inspectorTitle.innerHTML = `${towerName(selTower.type)} (${tag}) ${targetBadgeHtml(stats.targets)}`;
    dom.inspectorSub.textContent = t('insp.towerStats', { dmg: stats.damage, rate: stats.fireRate, role: towerRole(selTower.type) });

    if (state.phase === 'KEEP_SELECT' && selTower.isTemp) {
      dom.btnPrimaryCta.disabled = false;
      dom.btnPrimaryCta.classList.add('cta-keep');
      dom.btnPrimaryCta.textContent = t('cta.deploy', { name: towerShort(selTower.type).toUpperCase() });
    } else if (!selTower.isTemp) {
      dom.inspectorTelemetry.style.display = 'block';
      dom.inspectorTelemetry.textContent = t('insp.telemetry', {
        dmg: formatDamage(selTower.totalDamage),
        kills: selTower.kills,
      });
      dom.inspectorActions.style.display = 'flex';
      if (stats.nextUpgradeCost !== null) {
        dom.btnInspectorAction.style.display = 'inline-flex';
        dom.btnInspectorAction.textContent = t('btn.upgrade', { n: stats.nextUpgradeCost });
        dom.btnInspectorAction.disabled = state.gold < stats.nextUpgradeCost;
        if (state.gold >= stats.nextUpgradeCost) {
          dom.btnInspectorAction.classList.add('upgrade-ready');
        }
      } else {
        dom.btnInspectorAction.style.display = 'inline-flex';
        dom.btnInspectorAction.textContent = t('btn.maxMk');
        dom.btnInspectorAction.disabled = true;
      }
      if (isClassic || state.phase !== 'WAVE_COMBAT') {
        const fullRefund = isPreFirstWave(state.wave, state.phase);
        const sellVal = getTowerSellValue(
          selTower,
          bonuses.sellRefundBonus,
          state.mode,
          fullRefund
        );
        dom.btnInspectorSell.style.display = 'inline-flex';
        dom.btnInspectorSell.classList.toggle('is-full-refund', fullRefund);
        if (fullRefund) {
          dom.btnInspectorSell.innerHTML = `${t('btn.sell', { n: sellVal })}<span class="refund-full-badge">100%</span>`;
          dom.btnInspectorSell.title = t('insp.fullRefundHint');
        } else {
          dom.btnInspectorSell.textContent = t('btn.sell', { n: sellVal });
        }
      }
      dom.btnInspectorPrio.style.display = 'inline-flex';
      if (selTower.type === 'seismic_thumper') {
        dom.btnInspectorPrio.textContent = t('prio.omni360');
        dom.btnInspectorPrio.disabled = true;
        dom.btnInspectorPrio.title = t('prio.omni360Hint');
      } else {
        dom.btnInspectorPrio.textContent = t(`prio.${selTower.priority ?? 'first'}` as TKey);
      }
      const adj = getAdjacencyBuffs(selTower, state.towers);
      const wallMul = getFortifiedWallDamageMul(state.grid, selTower.c, selTower.r, dirMods);
      const buffPills: string[] = [];
      if ((selTower.stunTimer ?? 0) > 0) {
        buffPills.push(`<span class="buff-pill stunned">⚡ ${t('insp.stunned', { s: (selTower.stunTimer ?? 0).toFixed(1) })}</span>`);
      }
      if (adj.dmgMul > 1) {
        buffPills.push(`<span class="buff-pill">+${Math.round((adj.dmgMul - 1) * 100)}% ${t('unit.dmg')}</span>`);
      }
      if (wallMul > 1) {
        buffPills.push(`<span class="buff-pill fortified">⛨ +${Math.round((wallMul - 1) * 100)}% ${t('unit.dmg')}</span>`);
      }
      if (adj.rateMul > 1) {
        buffPills.push(`<span class="buff-pill">+${Math.round((adj.rateMul - 1) * 100)}% ${t('unit.spd')}</span>`);
      }
      if (isClassic && classicMap) {
        const padBonus = getClassicPadBonuses(
          classicMap,
          selTower.c,
          selTower.r,
          state.grid,
          selTower.type,
          bonuses.terrainMasteryBonus
        );
        buffPills.push(...buildTerrainModPills(padBonus));
      } else if (isPowerNode(effectiveId, selTower.c, selTower.r, state.dailyDate, state.mode)) {
        const nodePct = Math.round((getEffectivePowerNodeRateMul(bonuses) - 1) * 100);
        buffPills.push(`<span class="buff-pill power-node">⚡ +${nodePct}% ${t('unit.spd')}</span>`);
      }
      if (buffPills.length > 0) {
        dom.inspectorSub.classList.add('has-buffs');
        dom.inspectorSub.innerHTML = `<span class="inspector-stats-core">${stats.damage} ${t('unit.dmg')} · ${stats.fireRate}/${t('unit.sec')}</span>${buffPills.join('')}<span class="inspector-role">· ${towerRole(selTower.type)}</span>`;
      }

      if (isClassic && stats.tier === 1) {
        const evolutions = getClassicEvolutions(selTower.type as BaseElement);
        if (evolutions.length > 0) {
          const evoCost = getClassicEvolutionCost(dirMods.fusionBonusGold);
          const canAfford = state.gold >= evoCost;
          const evoKey = `${getLang()}:${selTower.c},${selTower.r}:${selTower.type}:${evoCost}:${canAfford ? 1 : 0}:${dirMods.fusionBonusGold}`;
          dom.inspectorClassicEvolve.style.display = 'flex';
          if (dom.inspectorClassicEvolve.dataset.renderKey !== evoKey) {
            dom.inspectorClassicEvolve.dataset.renderKey = evoKey;
            const rebateHtml =
              dirMods.fusionBonusGold > 0
                ? `<span class="classic-rebate-tag">${t('classic.evolve.rebate', { n: dirMods.fusionBonusGold })}</span>`
                : '';
            const btns = evolutions
              .map((evoId) => {
                const evoDef = TOWER_DEFS[evoId];
                return `
                  <button
                    type="button"
                    class="classic-evolve-btn"
                    data-classic-evolve="${evoId}"
                    title="${towerName(evoId)} — ${towerRole(evoId)}"
                    ${canAfford ? '' : 'disabled'}
                  >
                    ${renderTowerIconHtml(evoId, 32)}
                    <span class="classic-evolve-meta">
                      <span class="classic-evolve-name">${towerShort(evoId)}</span>
                      <span class="classic-evolve-cost">${evoCost}${t('unit.gold')} · ${targetModeLabel(evoDef.targets)}</span>
                    </span>
                  </button>
                `;
              })
              .join('');
            dom.inspectorClassicEvolve.innerHTML = `<div class="classic-panel-head"><span>${t('classic.evolve.heading')}</span>${rebateHtml}</div><div class="classic-evolve-grid">${btns}</div>`;
          }
        }
      }
      updateIdlePrimaryCta(dom, state);
    } else {
      updateIdlePrimaryCta(dom, state);
    }
  } else if (selClassicPad) {
    setInspectorIcon(dom.inspectorIcon, '');
    const effPadType = getClassicPadEffectiveType(selClassicPad, state.grid);
    if (effPadType === 'debris') {
      const clearCost = getClassicPadClearCost(selClassicPad);
      dom.inspectorTitle.textContent = t('classic.pad.debrisTitle');
      dom.inspectorSub.textContent =
        selClassicPad.revealedType === 'high_ground'
          ? t('classic.pad.debrisSubHighGround')
          : selClassicPad.revealedType === 'low_ground'
            ? t('classic.pad.debrisSubLowGround')
            : selClassicPad.revealedType === 'overcharge'
              ? t('classic.pad.debrisSubOvercharge')
              : t('classic.pad.debrisSub');
      dom.inspectorActions.style.display = 'flex';
      dom.btnInspectorAction.style.display = 'inline-flex';
      dom.btnInspectorAction.textContent = t('classic.pad.clearBtn', {
        n: clearCost,
        g: t('unit.gold'),
      });
      dom.btnInspectorAction.disabled = state.gold < clearCost;
      dom.btnInspectorAction.classList.add('remove-wall');
      if (state.gold >= clearCost) {
        dom.btnInspectorAction.classList.add('upgrade-ready');
      }
    } else {
      dom.inspectorTitle.textContent =
        effPadType === 'high_ground'
          ? t('classic.pad.highGroundTitle')
          : effPadType === 'low_ground'
            ? t('classic.pad.lowGroundTitle')
            : effPadType === 'overcharge'
              ? t('classic.pad.overchargeTitle')
              : t('classic.pad.title');
      updateClassicPadPreviewSub(dom, state, bonuses.terrainMasteryBonus);
      const affordMask = CLASSIC_BUILD_ORDER.map((id) =>
        state.gold >= getClassicTowerCost(id) ? '1' : '0'
      ).join('');
      const buyKey = `${getLang()}:${selClassicPad.c},${selClassicPad.r}:${effPadType}:${affordMask}:${bonuses.terrainMasteryBonus}:${state.weeklyWeek ?? ''}`;
      dom.inspectorClassicBuy.style.display = 'flex';
      if (dom.inspectorClassicBuy.dataset.renderKey !== buyKey) {
        dom.inspectorClassicBuy.dataset.renderKey = buyKey;
        const weeklyRestricted = Boolean(weeklySpec?.mutator.allowedBaseTowers);
        const btns = CLASSIC_BUILD_ORDER.map((id, idx) => {
          const def = TOWER_DEFS[id];
          const cost = getClassicTowerCost(id);
          const weeklyAllowed = !isClassicWeekly || isTowerAllowedInWeekly(id, state.weeklyWeek);
          const canBuy = weeklyAllowed && state.gold >= cost;
          const mods = classicMap
            ? getClassicPadBonuses(
                classicMap,
                selClassicPad.c,
                selClassicPad.r,
                state.grid,
                id,
                bonuses.terrainMasteryBonus
              )
            : { rangeMul: 1, fireRateMul: 1, splashMul: 1 };
          let terrainTag = '';
          if (mods.splashMul > 1) {
            terrainTag = `<span class="classic-buy-terrain is-buff">+${Math.round((mods.splashMul - 1) * 100)}% ${t('unit.aoe')}</span>`;
          } else if (mods.splashMul < 1) {
            terrainTag = `<span class="classic-buy-terrain is-debuff">-${Math.round((1 - mods.splashMul) * 100)}% ${t('unit.aoe')}</span>`;
          } else if (mods.rangeMul > 1) {
            terrainTag = `<span class="classic-buy-terrain is-buff">+${Math.round((mods.rangeMul - 1) * 100)}% ${t('unit.rng')}</span>`;
          } else if (mods.rangeMul < 1) {
            terrainTag = `<span class="classic-buy-terrain is-debuff">-${Math.round((1 - mods.rangeMul) * 100)}% ${t('unit.rng')}</span>`;
          } else if (mods.fireRateMul > 1) {
            terrainTag = `<span class="classic-buy-terrain is-buff">+${Math.round((mods.fireRateMul - 1) * 100)}% ${t('unit.spd')}</span>`;
          }
          const btnTitle = weeklyAllowed
            ? `${towerName(id)} — ${towerRole(id)} [${idx + 1}]`
            : `${towerName(id)} — ${t('weekly.splashOnlyNote')}`;
          return `
            <button
              type="button"
              class="classic-buy-btn${weeklyAllowed ? '' : ' is-weekly-locked'}"
              data-classic-buy="${id}"
              title="${escapeAttr(btnTitle)}"
              ${canBuy ? '' : 'disabled'}
            >
              <span class="classic-buy-hotkey">${idx + 1}</span>
              <span class="classic-buy-top">
                ${renderTowerIconHtml(id, 30)}
                ${targetBadgeHtml(def.targets)}
              </span>
              <span class="classic-buy-name">${towerShort(id)}</span>
              <span class="classic-buy-meta">${weeklyAllowed ? `${cost}${t('unit.gold')}` : t('weekly.lockedTag')}</span>
              ${terrainTag}
            </button>
          `;
        }).join('');
        const mutatorNote = weeklyRestricted
          ? `<div class="weekly-mutator-note">${t('weekly.splashOnlyNote')}</div>`
          : '';
        dom.inspectorClassicBuy.innerHTML = `<div class="classic-panel-head"><span>${t('classic.buy.heading')}</span></div>${mutatorNote}<div class="classic-buy-grid">${btns}</div>`;
      }
    }
    updateIdlePrimaryCta(dom, state);
  } else if (selClassicRoad && classicMap) {
    const existing = getBarricadeAt(state.barricades, selClassicRoad.c, selClassicRoad.r);
    const weeklyBarMods = isClassicWeekly
      ? getWeeklyBarricadeModifiers(state.weeklyWeek)
      : { limitBonus: 0, costMul: 1 };
    const maxBars = getMaxBarricadesForClassicMap(classicMap.id, weeklyBarMods.limitBonus);
    const activeBars = state.barricades.filter((b) => b.hp > 0).length;
    const cdSec = Math.ceil(Math.max(0, state.barricadeCooldown));
    const atLimit = activeBars >= maxBars;
    const g = t('unit.gold');
    dom.inspectorClassicBarricade.style.display = 'flex';

    if (existing) {
      const def = BARRICADE_DEFS[existing.tier];
      const upgCost = getBarricadeUpgradeCost(existing.tier, weeklyBarMods.costMul);
      const repairCost = getBarricadeRepairCost(existing, weeklyBarMods.costMul);
      const fullRefund = isPreFirstWave(state.wave, state.phase);
      const salvage = getBarricadeSalvageValue(existing, fullRefund, weeklyBarMods.costMul);
      const canRepair = repairCost > 0 && state.gold >= repairCost;
      const canUpgrade = def.upgradeTo !== null && upgCost !== null && state.gold >= upgCost;
      const thornsSuffix =
        def.thornsPct > 0 ? ` · ${t('barricade.thorns', { pct: Math.round(def.thornsPct * 100) })}` : '';
      setInspectorIcon(dom.inspectorIcon, renderBarricadeIconHtml(existing.tier, 38));
      dom.inspectorTitle.textContent = t(`barricade.${existing.tier}.name` as TKey);
      dom.inspectorSub.textContent = `${t('barricade.hp', { cur: Math.ceil(existing.hp), max: existing.maxHp })}${thornsSuffix}`;
      const barKey = `${getLang()}:bar-e:${existing.c},${existing.r}:${existing.tier}:${Math.ceil(existing.hp)}:${activeBars}/${maxBars}:${cdSec}:${canRepair ? 1 : 0}:${canUpgrade ? 1 : 0}:${fullRefund ? 1 : 0}:${state.weeklyWeek ?? ''}`;
      if (dom.inspectorClassicBarricade.dataset.renderKey !== barKey) {
        dom.inspectorClassicBarricade.dataset.renderKey = barKey;
        const cdBadge =
          cdSec > 0
            ? `<span class="barricade-status is-cd">${t('barricade.cooldown', { s: cdSec })}</span>`
            : `<span class="barricade-status is-ready">${t('barricade.ready')}</span>`;
        const upgBtn =
          def.upgradeTo && upgCost !== null
            ? `<button type="button" class="inspector-action-btn barricade-upgrade-btn${canUpgrade ? ' upgrade-ready' : ''}" data-barricade-action="upgrade" ${canUpgrade ? '' : 'disabled'}>${renderBarricadeIconHtml(def.upgradeTo, 20)}<span class="barricade-upgrade-label">${t('barricade.upgrade', { name: t(`barricade.${def.upgradeTo}.short` as TKey), n: upgCost, g })}</span></button>`
            : `<button type="button" class="inspector-action-btn" disabled>${t('barricade.maxTier')}</button>`;
        const repBtn =
          repairCost > 0
            ? `<button type="button" class="inspector-action-btn" data-barricade-action="repair" ${canRepair ? '' : 'disabled'}>${t('barricade.repair', { n: repairCost, g })}</button>`
            : `<button type="button" class="inspector-action-btn" disabled>${t('barricade.fullHp')}</button>`;
        const remBadge = fullRefund ? `<span class="refund-full-badge">100%</span>` : '';
        const remTitle = fullRefund ? ` title="${t('insp.fullRefundHint')}"` : '';
        const remBtn = `<button type="button" class="inspector-action-btn remove-wall${fullRefund ? ' is-full-refund' : ''}" data-barricade-action="remove"${remTitle}>${t('barricade.remove', { n: salvage, g })}${remBadge}</button>`;
        dom.inspectorClassicBarricade.innerHTML = `<div class="barricade-meta-bar"><span>${t('barricade.limit', { cur: activeBars, max: maxBars })}</span>${cdBadge}</div><div class="barricade-action-row">${upgBtn}${repBtn}${remBtn}</div><div class="barricade-bypass-note">${t('barricade.bypassNote')}</div>`;
      }
    } else {
      setInspectorIcon(dom.inspectorIcon, renderBarricadeIconHtml('steel', 38));
      dom.inspectorTitle.textContent = t('barricade.road.title');
      dom.inspectorSub.textContent = atLimit
        ? t('barricade.limitReached', { cur: activeBars, max: maxBars })
        : cdSec > 0
          ? t('barricade.cooldown', { s: cdSec })
          : t('barricade.road.sub');
      const affordMask = BARRICADE_TIERS.map((trId) =>
        state.gold >= getBarricadeBuildCost(trId, weeklyBarMods.costMul) ? '1' : '0'
      ).join('');
      const barKey = `${getLang()}:bar-b:${selClassicRoad.c},${selClassicRoad.r}:${activeBars}/${maxBars}:${cdSec}:${affordMask}:${bonuses.barricadeHpBonus}:${state.weeklyWeek ?? ''}`;
      if (dom.inspectorClassicBarricade.dataset.renderKey !== barKey) {
        dom.inspectorClassicBarricade.dataset.renderKey = barKey;
        const cdBadge =
          cdSec > 0
            ? `<span class="barricade-status is-cd">${t('barricade.cooldown', { s: cdSec })}</span>`
            : `<span class="barricade-status is-ready">${t('barricade.ready')}</span>`;
        const barHpMul = 1 + bonuses.barricadeHpBonus;
        const tierBtns = BARRICADE_TIERS.map((tier: BarricadeTier) => {
          const def = BARRICADE_DEFS[tier];
          const buildCost = getBarricadeBuildCost(tier, weeklyBarMods.costMul);
          const canPlace = !atLimit && cdSec <= 0 && state.gold >= buildCost;
          const thornsLine =
            def.thornsPct > 0
              ? `<span class="barricade-tier-thorns">${t('barricade.thorns', { pct: Math.round(def.thornsPct * 100) })}</span>`
              : '';
          const effMaxHp = getBarricadeMaxHp(tier, barHpMul);
          return `
            <button
              type="button"
              class="classic-buy-btn barricade-tier-btn"
              data-barricade-build="${tier}"
              ${canPlace ? '' : 'disabled'}
            >
              ${renderBarricadeIconHtml(tier, 30)}
              <span class="classic-buy-name">${t(`barricade.${tier}.short` as TKey)}</span>
              <span class="barricade-tier-hp">${effMaxHp} HP</span>
              ${thornsLine}
              <span class="classic-buy-meta">${buildCost}${g}</span>
            </button>
          `;
        }).join('');
        dom.inspectorClassicBarricade.innerHTML = `<div class="barricade-meta-bar"><span>${t('barricade.heading')} · ${t('barricade.limit', { cur: activeBars, max: maxBars })}</span>${cdBadge}</div><div class="barricade-tier-grid">${tierBtns}</div><div class="barricade-bypass-note">${t('barricade.bypassNote')}</div>`;
      }
    }
    updateIdlePrimaryCta(dom, state);
  } else if (selCellVal === CELL_WALL) {
    const wallCost = getEffectiveWallRemoveCost(bonuses);
    setInspectorIcon(dom.inspectorIcon, renderTowerIconHtml('wall', 38));
    dom.inspectorTitle.textContent = t('wall.title');
    dom.inspectorSub.textContent = t('wall.sub');
    if (state.phase !== 'WAVE_COMBAT') {
      dom.inspectorActions.style.display = 'flex';
      dom.btnInspectorAction.style.display = 'inline-flex';
      dom.btnInspectorAction.textContent =
        wallCost === 0 ? t('btn.salvageFree') : t('btn.salvage', { n: wallCost });
      dom.btnInspectorAction.disabled = state.gold < wallCost;
      dom.btnInspectorAction.classList.add('remove-wall');
    }
    updateIdlePrimaryCta(dom, state);
  } else if (selCellVal === CELL_OBSTACLE) {
    setInspectorIcon(dom.inspectorIcon, '');
    dom.inspectorTitle.textContent = t('terrain.title');
    dom.inspectorSub.textContent = t('terrain.sub');
    updateIdlePrimaryCta(dom, state);
  } else {
    setInspectorIcon(dom.inspectorIcon, '');
    if (isClassic) {
      if (state.phase === 'BUILD_READY') {
        dom.inspectorTitle.textContent = t('classic.idle.ready');
        dom.inspectorSub.textContent = t('classic.idle.readySub');
      } else {
        dom.inspectorTitle.textContent = t('classic.idle.engaged', { n: state.wave });
        dom.inspectorSub.textContent = t('classic.idle.engagedSub');
      }
    } else if (state.phase === 'BUILD_DRAFT') {
      const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
      const nextLv = state.draftLevels[state.draftIndex] === 2 ? 2 : 1;
      const def = TOWER_DEFS[nextEl];
      const vetTag = nextLv === 2 ? `<span class="veteran-pod-tag">${t('tag.veteranPod')}</span>` : '';
      setInspectorIcon(dom.inspectorIcon, renderTowerIconHtml(nextEl, 38));
      dom.inspectorTitle.innerHTML = `${t('idle.next', { name: towerName(nextEl) })} ${targetBadgeHtml(def.targets)}${vetTag}`;
      dom.inspectorSub.textContent = t('idle.nextSub', { role: towerRole(nextEl) });
    } else if (state.phase === 'KEEP_SELECT') {
      dom.inspectorTitle.textContent = t('idle.select');
      dom.inspectorSub.textContent = t('idle.selectSub');
    } else if (state.phase === 'BUILD_READY') {
      dom.inspectorTitle.textContent = t('idle.ready');
      dom.inspectorSub.textContent = t('idle.readySub');
    } else {
      dom.inspectorTitle.textContent = t('idle.engaged', { n: state.wave });
      dom.inspectorSub.textContent = t('idle.engagedSub');
    }
    updateIdlePrimaryCta(dom, state);
  }

  const hasPlacementPreview = !isClassic && state.phase === 'BUILD_DRAFT' && Boolean(state.previewCell);
  const hasSelectedClassicPad = Boolean(selClassicPad);
  const hasSelection =
    Boolean(selTower) ||
    hasSelectedClassicPad ||
    Boolean(selClassicRoad) ||
    selCellVal === CELL_WALL ||
    selCellVal === CELL_OBSTACLE;
  const hasInspectorError = Boolean(state.flashInvalid && state.flashInvalid.timer > 0);
  const mobileInspectorOpen =
    state.screen === 'playing' &&
    !state.drawerOpen &&
    (hasSelection || hasPlacementPreview || hasInspectorError);
  dom.inspectorSlotMobile.classList.toggle('is-open', mobileInspectorOpen);

  renderSidebarPanels(dom, state);

  if (state.drawerOpen && !isClassic) {
    renderRecipesDrawer(dom, state);
  }
}

function buildTerrainModPills(mods: {
  rangeMul: number;
  fireRateMul: number;
  splashMul: number;
  effectiveType: string | null;
}): string[] {
  const pills: string[] = [];
  if (mods.fireRateMul > 1) {
    pills.push(`<span class="buff-pill power-node">⚡ ${t('classic.pad.bonus.overcharge')}</span>`);
  }
  if (mods.rangeMul > 1) {
    const pct = Math.round((mods.rangeMul - 1) * 100);
    const label = t('classic.pad.bonus.highGround').replace('+20%', `+${pct}%`);
    pills.push(`<span class="buff-pill fortified">🎯 ${label}</span>`);
  } else if (mods.rangeMul < 1) {
    pills.push(`<span class="buff-pill debuff">↘ ${t('classic.pad.bonus.lowGroundPenalty')}</span>`);
  }
  if (mods.splashMul > 1) {
    const pct = Math.round((mods.splashMul - 1) * 100);
    const label = t('classic.pad.bonus.lowGroundSplash').replace('+20%', `+${pct}%`);
    pills.push(`<span class="buff-pill low-ground">◉ ${label}</span>`);
  } else if (mods.splashMul < 1) {
    pills.push(`<span class="buff-pill debuff">↘ ${t('classic.pad.bonus.highGroundPenalty')}</span>`);
  }
  return pills;
}

export function updateClassicPadPreviewSub(
  dom: GameDOM,
  state: GameState,
  terrainMasteryBonus = 0
): void {
  if (state.mode !== 'classic' || !state.selectedCell) return;
  const map = getClassicMapConfig(state.classicSectorId);
  const pad = getClassicBuildPad(map, state.selectedCell.c, state.selectedCell.r);
  if (!pad) return;
  const effPadType = getClassicPadEffectiveType(pad, state.grid);
  if (effPadType === 'debris') return;
  const mods = getClassicPadBonuses(
    map,
    pad.c,
    pad.r,
    state.grid,
    state.classicPreviewTower ?? undefined,
    terrainMasteryBonus
  );
  const pills = buildTerrainModPills(mods);
  const roleNote = state.classicPreviewTower
    ? `${towerShort(state.classicPreviewTower)}: ${towerRole(state.classicPreviewTower)}`
    : t('classic.pad.sub');
  if (pills.length > 0) {
    dom.inspectorSub.classList.add('has-buffs');
    dom.inspectorSub.innerHTML = `${pills.join('')}<span class="inspector-role">· ${roleNote}</span>`;
  } else {
    dom.inspectorSub.classList.remove('has-buffs');
    dom.inspectorSub.textContent = roleNote;
  }
}
