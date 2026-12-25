import {
  ABILITY_DEFS,
  ABILITY_IDS,
  DEFAULT_ABILITY_LOADOUT,
  canActivateAbility,
  getAbilityCooldown,
} from './abilities.ts';
import {
  ALL_ENEMY_KINDS,
  ELITE_SCHEDULE,
  ENEMY_BASE_STATS,
  FUSION_RECIPES,
  TOWER_DEFS,
  canCallWaveEarly,
  computeEarlyWaveBonus,
  findFusionPair,
  getAdjacencyBuffs,
  getAvailableFusions,
  getClassicEvolutionCost,
  getClassicEvolutions,
  getClassicTowerCost,
  getMissionSectorConfig,
  getMvpTower,
  getNextUnclearedLevel,
  getNextWavePreview,
  getTowerSellValue,
  getTowerStats,
  getTowerUpgradeRefund,
  isAirWave,
  isMixedAirWave,
  isPowerNode,
} from './config.ts';
import {
  CLASSIC_MAPS,
  getClassicBuildPad,
  getClassicMapConfig,
  getUniqueClassicPortals,
} from './classic.ts';
import { REVIVE_LIVES_RESTORED } from './ads.ts';
import {
  CONTRACT_CATEGORIES,
  CONTRACT_DEFS,
  CONTRACT_IDS,
  sanitizeContracts,
} from './contracts.ts';
import { generateDailySector, getUtcDateString } from './daily.ts';
import {
  DIRECTIVE_DEFS,
  computeDirectiveModifiers,
  getEffectiveTowerRange,
  getFortifiedWallDamageMul,
} from './directives.ts';
import { SECTORS, getSectorConfig } from './levels.ts';
import {
  CONTRACTS_PER_BONUS_STAR,
  LAB_MAX_LEVEL,
  LAB_PERKS,
  LAB_PERK_IDS,
  MAX_CONTRACT_BONUS_STARS,
  canUpgradeLabPerk,
  computeLabBonuses,
  getAvailableStars,
  getClassicStarsTotal,
  getContractBonusStars,
  getEarnedStarsTotal,
  getEffectiveWallRemoveCost,
  getMazeStarsTotal,
  getPerkLevel,
  getPerkNextCost,
  getSpentStars,
  type LabBonuses,
} from './meta.ts';
import {
  classicMapName,
  classicMapSub,
  enemyDesc,
  enemyName,
  getLang,
  sectorName,
  sectorSub,
  t,
  targetModeLabel,
  tn,
  towerName,
  towerRole,
  towerShort,
  translateReason,
  type TKey,
} from './i18n.ts';
import { getTowerSvg } from './renderer.ts';
import type { CloudSyncState } from './storage.ts';
import {
  BASE_ELEMENTS,
  CELL_EMPTY,
  CELL_OBSTACLE,
  CELL_WALL,
  CLASSIC_BUILD_ORDER,
  CLASSIC_SECTOR_COUNT,
  DAILY_SECTOR_ID,
  PODS_PER_DRAFT,
  type AbilityLoadout,
  type BaseElement,
  type CampaignData,
  type ContractId,
  type DifficultyId,
  type DirectiveId,
  type EnemyKind,
  type GameMode,
  type GameScreen,
  type GameState,
  type HubTab,
  type LabPerkId,
  type SavedMission,
  type SectorConfig,
  type TargetMode,
  type Tower,
} from './types.ts';

declare const __HAS_HERO_BANNER__: boolean | undefined;

export type CodexTab = 'towers' | 'fusions' | 'enemies';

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
  btnMenuSectors: HTMLButtonElement;
  btnMenuDaily: HTMLButtonElement;
  menuDailyStatus: HTMLElement;
  btnMenuEndless: HTMLButtonElement;
  menuEndlessBest: HTMLElement;
  menuFooter: HTMLElement;
  hubNav: HTMLElement;
  hubLabBadge: HTMLElement;
  hubContractsBadge: HTMLElement;

  sectorScreen: HTMLElement;
  btnSectorsBack: HTMLButtonElement;
  totalStarsLabel: HTMLElement;
  modeTabs: HTMLElement;
  difficultySelector: HTMLElement;
  difficultyDesc: HTMLElement;
  abilitySelector: HTMLElement;
  sectorResumeWrap: HTMLElement;
  btnResumeMission: HTMLButtonElement;
  resumeLabel: HTMLElement;
  sectorList: HTMLElement;
  btnSectorsLab: HTMLButtonElement;
  sectorsLabBadge: HTMLElement;
  btnEndlessMode: HTMLButtonElement;
  endlessBestLabel: HTMLElement;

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
  vicFusions: HTMLElement;
  vicEarly: HTMLElement;
  vicDamage: HTMLElement;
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

export function queryGameDOM(): GameDOM {
  const canvas = byId<HTMLCanvasElement>('game-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D rendering context');
  }

  return {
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
    btnMenuSectors: byId<HTMLButtonElement>('btn-menu-sectors'),
    btnMenuDaily: byId<HTMLButtonElement>('btn-menu-daily'),
    menuDailyStatus: byId('menu-daily-status'),
    btnMenuEndless: byId<HTMLButtonElement>('btn-menu-endless'),
    menuEndlessBest: byId('menu-endless-best'),
    menuFooter: byId('menu-footer'),
    hubNav: byId('hub-nav'),
    hubLabBadge: byId('hub-lab-badge'),
    hubContractsBadge: byId('hub-contracts-badge'),

    sectorScreen: byId('sector-screen'),
    btnSectorsBack: byId<HTMLButtonElement>('btn-sectors-back'),
    totalStarsLabel: byId('total-stars-label'),
    modeTabs: byId('mode-tabs'),
    difficultySelector: byId('difficulty-selector'),
    difficultyDesc: byId('difficulty-desc'),
    abilitySelector: byId('ability-selector'),
    sectorResumeWrap: byId('sector-resume-wrap'),
    btnResumeMission: byId<HTMLButtonElement>('btn-resume-mission'),
    resumeLabel: byId('resume-label'),
    sectorList: byId('sector-list'),
    btnSectorsLab: byId<HTMLButtonElement>('btn-sectors-lab'),
    sectorsLabBadge: byId('sectors-lab-badge'),
    btnEndlessMode: byId<HTMLButtonElement>('btn-endless-mode'),
    endlessBestLabel: byId('endless-best-label'),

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
    vicFusions: byId('vic-fusions'),
    vicEarly: byId('vic-early'),
    vicDamage: byId('vic-damage'),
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
  if (saved.mode === 'classic') {
    const cfg = getClassicMapConfig(saved.classicSectorId ?? saved.sectorId);
    return t('hub.continue.classic', { code: cfg.code, n: saved.wave });
  }
  if (saved.sectorId === DAILY_SECTOR_ID) {
    return t('hub.continue.daily', { n: saved.wave });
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
  dom.sectorsLabBadge.style.display = show ? 'inline-flex' : 'none';
  dom.sectorsLabBadge.textContent = String(free);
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

  const nextLevel = getNextUnclearedLevel(activeMode, campaign);
  dom.btnMenuPlay.textContent = t(isClassic ? 'hub.play.classic' : 'hub.play.maze', {
    code: nextLevel.code,
  });
  dom.btnMenuSectors.textContent = t(isClassic ? 'hub.select.classic' : 'hub.select.maze', {
    n: isClassic ? CLASSIC_MAPS.length : SECTORS.length,
  });

  const today = getUtcDateString();
  const todayBest =
    campaign.dailyBest && campaign.dailyBest.date === today ? campaign.dailyBest : null;
  if (todayBest && todayBest.stars > 0) {
    dom.menuDailyStatus.textContent = t('hub.daily.stars', {
      stars: '★'.repeat(todayBest.stars) + '☆'.repeat(3 - todayBest.stars),
    });
  } else if (todayBest) {
    dom.menuDailyStatus.textContent = t('hub.daily.wave', { n: todayBest.wave });
  } else {
    dom.menuDailyStatus.textContent = t('hub.daily.todo');
  }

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
  highlightDaily = false,
  selectedDifficulty: DifficultyId = 'normal',
  selectedAbilities: AbilityLoadout = DEFAULT_ABILITY_LOADOUT,
  activeModeTab: GameMode = 'maze'
): void {
  const maxStars = SECTORS.length * 3 + CLASSIC_MAPS.length * 3;
  const earnedTotal = getEarnedStarsTotal(campaign.stars, campaign.classicStars);

  dom.modeTabs.querySelectorAll<HTMLButtonElement>('[data-mode-tab]').forEach((tab) => {
    const isSelected = tab.dataset.modeTab === activeModeTab;
    tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    tab.setAttribute('tabindex', isSelected ? '0' : '-1');
  });
  dom.sectorList.setAttribute(
    'aria-labelledby',
    activeModeTab === 'classic' ? 'tab-mode-classic' : 'tab-mode-maze'
  );

  dom.difficultySelector.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((btn) => {
    const active = btn.dataset.diff === selectedDifficulty;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  dom.difficultyDesc.textContent = t(`diff.${selectedDifficulty}.desc` as TKey);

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
  if (activeModeTab === 'classic') {
    for (let i = 0; i < CLASSIC_MAPS.length; i++) {
      const m = CLASSIC_MAPS[i];
      const st = campaign.classicStars?.[m.id] || 0;
      const diffClear = campaign.classicHardClears?.[m.id];
      const diffBadge =
        diffClear === 'insane' || diffClear === 'hard'
          ? `<span class="diff-clear-badge ${diffClear}">${t(`diff.${diffClear}` as TKey)}</span>`
          : '';
      const portalCount = getUniqueClassicPortals(m).length;
      const portalTag = `<span class="classic-card-portals">${tn('classic.portals', portalCount)}</span>`;
      let starHtml = '';
      for (let k = 1; k <= 3; k++) {
        starHtml += `<span class="${k <= st ? 'earned' : ''}">★</span>`;
      }
      const isActive =
        saved && saved.mode === 'classic' && (saved.classicSectorId ?? saved.sectorId) === m.id
          ? ' active-mission'
          : '';
      html += `
        <button type="button" class="sector-card classic-map-card${isActive}" data-classic-map="${m.id}">
          <div class="sector-left">
            <div class="sector-swatch" style="background-color: ${m.bgColor}; color: ${m.accent}; border-color: ${m.accent}88;">
              ${m.code}
            </div>
            <div class="sector-meta">
              <div class="sector-name-row">
                <div class="sector-name">${classicMapName(m.id)}</div>
                ${portalTag}
                ${diffBadge}
              </div>
              <div class="sector-detail">${tn('sector.waves', m.wavesBeforeBoss)} + ${m.doubleBoss ? t('sector.dualBoss') : t('sector.boss')} · ${classicMapSub(m.id)}</div>
            </div>
          </div>
          <div class="sector-right">
            <div class="sector-stars" aria-label="${t('sector.stars.aria', { n: st })}">${starHtml}</div>
            <span class="sector-deploy-tag">${t('deploy.tag')}</span>
          </div>
        </button>
      `;
    }
  } else {
    const today = getUtcDateString();
    const daily = generateDailySector(today);
    const dailyCfg = daily.config;
    const biomeLabel = t(`daily.biome.${daily.biomeKey}` as TKey);
    const todayBest =
      campaign.dailyBest && campaign.dailyBest.date === today ? campaign.dailyBest : null;
    let dailyRecordText = t('daily.notPlayed');
    if (todayBest) {
      if (todayBest.stars > 0) {
        dailyRecordText = t('daily.best', {
          stars: '★'.repeat(todayBest.stars) + '☆'.repeat(3 - todayBest.stars),
          w: todayBest.wave,
          p: todayBest.pathLen,
        });
      } else {
        dailyRecordText = t('daily.bestWave', {
          w: todayBest.wave,
          p: todayBest.pathLen,
        });
      }
    }
    const dailyActive =
      saved && saved.mode !== 'classic' && saved.sectorId === DAILY_SECTOR_ID ? ' active-mission' : '';
    const dailyHl = highlightDaily ? ' daily-highlight' : '';
    const unlockedContracts = sanitizeContracts(campaign.contracts).length;

    html = `
      <button id="daily-sector-card" type="button" class="sector-card daily-sector-card${dailyActive}${dailyHl}" data-sector="${DAILY_SECTOR_ID}">
        <div class="sector-left">
          <div class="sector-swatch" style="background-color: ${dailyCfg.bgColor}; color: ${dailyCfg.accent}; border-color: ${dailyCfg.accent}88;">
            ${dailyCfg.code}
          </div>
          <div class="sector-meta">
            <div class="daily-title-row">
              <div class="sector-name">${t('daily.title')}</div>
              <span class="daily-pill">${t('daily.badge')}</span>
            </div>
            <div class="sector-detail">${t('daily.meta', { biome: biomeLabel, date: today })}</div>
            <div class="daily-record tabular-nums">${dailyRecordText}</div>
          </div>
        </div>
        <div class="sector-right">
          <span class="sector-deploy-tag">${t('deploy.tag')}</span>
        </div>
      </button>
      <button type="button" class="sector-contracts-bar" data-open-contracts="true">
        <span>★ ${t('menu.contracts')}</span>
        <span class="contracts-badge tabular-nums">${unlockedContracts}/${CONTRACT_IDS.length}</span>
      </button>
    `;

    for (let i = 0; i < SECTORS.length; i++) {
      const s = SECTORS[i];
      const st = campaign.stars[s.id] || 0;
      const diffClear = campaign.difficultyClears?.[s.id];
      const diffBadge =
        diffClear === 'insane' || diffClear === 'hard'
          ? `<span class="diff-clear-badge ${diffClear}">${t(`diff.${diffClear}` as TKey)}</span>`
          : '';
      let starHtml = '';
      for (let k = 1; k <= 3; k++) {
        starHtml += `<span class="${k <= st ? 'earned' : ''}">★</span>`;
      }
      const isActive =
        saved && saved.mode !== 'classic' && saved.sectorId === s.id ? ' active-mission' : '';
      html += `
        <button type="button" class="sector-card${isActive}" data-sector="${s.id}">
          <div class="sector-left">
            <div class="sector-swatch" style="background-color: ${s.bgColor}; color: ${s.accent};">
              ${s.code}
            </div>
            <div class="sector-meta">
              <div class="sector-name-row">
                <div class="sector-name">${sectorName(s.id)}</div>
                ${diffBadge}
              </div>
              <div class="sector-detail">${tn('sector.waves', s.wavesBeforeBoss)} + ${s.doubleBoss ? t('sector.dualBoss') : t('sector.boss')} · ${sectorSub(s.id)}</div>
            </div>
          </div>
          <div class="sector-right">
            <div class="sector-stars" aria-label="${t('sector.stars.aria', { n: st })}">${starHtml}</div>
            <span class="sector-deploy-tag">${t('deploy.tag')}</span>
          </div>
        </button>
      `;
    }
  }

  dom.sectorList.innerHTML = html;
  dom.totalStarsLabel.textContent = `★ ${earnedTotal}/${maxStars}`;
  dom.endlessBestLabel.textContent = t('endless.best', { n: campaign.endlessBest });
  updateLabBadges(dom, campaign);
  updateContractsBadge(dom, campaign);

  if (saved) {
    dom.sectorResumeWrap.classList.add('visible');
    dom.resumeLabel.textContent = formatContinueLabel(saved);
  } else {
    dom.sectorResumeWrap.classList.remove('visible');
  }
}

const ENEMY_COLORS: Record<EnemyKind, string> = {
  normal: '#b91c1c',
  swarm: '#ef4444',
  fast: '#f59e0b',
  tank: '#be123c',
  armored: '#64748b',
  regen: '#16a34a',
  splitter: '#a855f7',
  medic: '#22d3ee',
  burrower: '#ea580c',
  juggernaut: '#475569',
  wasp: '#38bdf8',
  drake: '#0284c7',
  boss: '#9f1239',
};

export function renderCodexModal(dom: GameDOM, tab: CodexTab): void {
  let html = '';
  if (tab === 'towers') {
    for (const id of BASE_ELEMENTS) {
      const def = TOWER_DEFS[id];
      html += `
        <div class="codex-item">
          ${getTowerSvg(id, 32)}
          <div class="codex-item-meta">
            <div class="codex-item-title">${towerName(id)} ${targetBadgeHtml(def.targets)}</div>
            <div class="codex-item-sub">${def.damage} ${t('unit.dmg')} · ${def.fireRate}/${t('unit.sec')} · ${t('unit.rng')} ${def.range}</div>
            <div class="codex-item-desc">${towerRole(id)}</div>
          </div>
        </div>
      `;
    }
  } else if (tab === 'fusions') {
    for (const id of FUSION_RECIPES) {
      const def = TOWER_DEFS[id];
      const [a, b] = def.recipe!;
      html += `
        <div class="codex-item">
          ${getTowerSvg(id, 32)}
          <div class="codex-item-meta">
            <div class="codex-item-title">${towerName(id)} ${targetBadgeHtml(def.targets)}</div>
            <div class="codex-item-sub">${towerShort(a)} + ${towerShort(b)} · ${def.damage} ${t('unit.dmg')} · ${def.fireRate}/${t('unit.sec')}</div>
            <div class="codex-item-desc">${towerRole(id)}</div>
          </div>
        </div>
      `;
    }
  } else {
    for (const kind of ALL_ENEMY_KINDS) {
      const st = ENEMY_BASE_STATS[kind];
      const isFly = !!st.flying;
      const eliteInfo = ELITE_SCHEDULE.find((e) => e.kind === kind);
      const unlockWave = kind === 'wasp' ? 6 : kind === 'drake' ? 12 : eliteInfo?.unlockWave;
      const unlockTag = unlockWave ? ` · ${t('codex.unlock', { n: unlockWave })}` : '';
      const modeBadge = `<span class="target-badge ${isFly ? 'air' : 'ground'}">${isFly ? t('codex.flying') : t('codex.ground')}</span>`;
      html += `
        <div class="codex-item">
          <div class="codex-swatch" style="background:${ENEMY_COLORS[kind]};">${isFly ? '▲' : '●'}</div>
          <div class="codex-item-meta">
            <div class="codex-item-title">${enemyName(kind)} ${modeBadge}</div>
            <div class="codex-item-sub">HP ${st.hp} · ${t('unit.spd')} ${st.speed} · +${st.reward}${t('unit.gold')}${unlockTag}</div>
            <div class="codex-item-desc">${enemyDesc(kind)}</div>
          </div>
        </div>
      `;
    }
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
    dom.menuFooter.textContent = t('menu.footer');
    dom.settingsCloudSub.textContent = t('settings.cloudLocalSub');
    dom.btnCloudSync.textContent = t('settings.cloudLocalBtn');
    dom.btnCloudSync.disabled = true;
    return;
  }

  dom.btnCloudSync.disabled = status === 'syncing';
  if (status === 'syncing') {
    dom.menuFooter.classList.add('sync-syncing');
    dom.menuFooter.textContent = t('cloud.footer.syncing');
    dom.settingsCloudSub.textContent = t('settings.cloudSyncingSub');
    dom.btnCloudSync.classList.add('syncing');
    dom.btnCloudSync.textContent = t('settings.cloudSyncingBtn');
  } else if (status === 'synced') {
    dom.menuFooter.textContent = t('cloud.footer.synced');
    dom.settingsCloudSub.textContent = t('settings.cloudSyncedSub');
    dom.btnCloudSync.classList.add('on');
    dom.btnCloudSync.textContent = t('settings.cloudSyncedBtn');
  } else {
    dom.menuFooter.classList.add('sync-offline');
    dom.menuFooter.textContent = t('cloud.footer.offline');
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
        s: state.autoWaveTimer.toFixed(1),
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
            ${getTowerSvg(id, 28)}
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
  dom.recipesList.innerHTML = html;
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
  dom.sidebarFusionsList.innerHTML = html;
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
    const sellPct = lv * 5;
    const wallTxt = lv >= LAB_MAX_LEVEL ? t('lab.freeCost') : `-${disc}${goldUnit}`;
    return `${wallTxt} / +${sellPct}%`;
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
  return `${Math.round(val * 100)}%`;
}

export function renderLabModal(dom: GameDOM, campaign: CampaignData): void {
  const free = getAvailableStars(campaign);
  const spent = getSpentStars(campaign.lab);
  const contractBonus = getContractBonusStars(campaign.contracts);
  dom.labStarsFree.textContent = t('lab.free', { n: free });
  dom.labStarsSpent.textContent = t('lab.spent', { n: spent });
  if (contractBonus > 0) {
    dom.labStarsBonus.style.display = 'inline-flex';
    dom.labStarsBonus.textContent = t('lab.contractBonus', { n: contractBonus });
  } else {
    dom.labStarsBonus.style.display = 'none';
  }
  dom.btnLabRespec.disabled = spent <= 0;

  let html = '';
  for (const id of LAB_PERK_IDS) {
    const def = LAB_PERKS[id];
    const lv = getPerkLevel(campaign.lab, id);
    const nextCost = getPerkNextCost(lv);
    const canBuy = canUpgradeLabPerk(campaign, id);
    let pips = '';
    for (let i = 1; i <= LAB_MAX_LEVEL; i++) {
      pips += `<span class="lab-pip${i <= lv ? ' filled' : ''}"></span>`;
    }
    const currVal = formatLabPerkValue(id, lv);
    const bonusText =
      lv < LAB_MAX_LEVEL
        ? `${t('lab.bonusCurr', { v: currVal })} → ${t('lab.bonusNext', { v: formatLabPerkValue(id, lv + 1) })}`
        : `${t('lab.bonusCurr', { v: currVal })} · ${t('lab.max')}`;
    const btnLabel = nextCost === null ? t('lab.max') : `${nextCost}★`;
    const btnCls = nextCost === null ? 'lab-upgrade-btn is-max' : 'lab-upgrade-btn';
    html += `
      <div class="lab-perk-card">
        <div class="lab-perk-icon" style="color: ${def.accent}; border-color: ${def.accent}66;" aria-hidden="true">${def.icon}</div>
        <div class="lab-perk-meta">
          <div class="lab-perk-head">
            <span class="lab-perk-name">${t(`lab.perk.${id}.name` as TKey)}</span>
            <span class="lab-pips" aria-label="${t('lab.lv', { n: lv })}">${pips}</span>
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
  fusionsEl: HTMLElement,
  earlyEl: HTMLElement,
  damageEl: HTMLElement,
  state: GameState
): void {
  const mvp = getMvpTower(state.towers);
  if (mvp) {
    iconEl.innerHTML = getTowerSvg(mvp.type, 24);
    nameEl.textContent = `${towerName(mvp.type)} (${t('tag.mk', { n: mvp.level })})`;
    statsEl.textContent = t('summary.mvpStats', {
      dmg: formatDamage(mvp.totalDamage),
      kills: mvp.kills,
    });
  } else {
    iconEl.textContent = '—';
    nameEl.textContent = t('summary.mvpNone');
    statsEl.textContent = t('summary.mvpStats', { dmg: '0', kills: 0 });
  }
  if (state.mode === 'classic') {
    mazeEl.textContent = '—';
  } else {
    const mazeLen = Math.max(0, state.currentPath.length - 1);
    mazeEl.textContent = String(mazeLen);
  }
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
  state: GameState
): void {
  let starStr = '';
  for (let i = 1; i <= 3; i++) {
    starStr += `<span class="${i <= stars ? 'earned' : ''}">★</span>`;
  }
  dom.victoryStars.innerHTML = starStr;
  const displayName = state.mode === 'classic' ? classicMapName(sec.id) : sectorName(sec.id);
  dom.victorySub.textContent = t('victory.cleared', { name: displayName });
  dom.vicLives.textContent = String(lives);
  dom.vicKills.textContent = String(kills);
  dom.vicWaves.textContent = String(sec.totalWaves);
  dom.btnVictoryShare.textContent = t('btn.share');
  dom.btnVictoryShare.classList.remove('copied');
  renderRunSummary(
    dom.vicMvpIcon,
    dom.vicMvpName,
    dom.vicMvpStats,
    dom.vicMaze,
    dom.vicFusions,
    dom.vicEarly,
    dom.vicDamage,
    state
  );

  if (state.mode === 'classic') {
    if (sec.id > 0 && sec.id < CLASSIC_SECTOR_COUNT) {
      const nextMap = getClassicMapConfig(sec.id + 1);
      dom.btnVictoryNext.textContent = t('victory.nextClassic', { code: nextMap.code });
    } else {
      dom.btnVictoryNext.textContent = t('btn.sectors');
    }
  } else if (sec.id === DAILY_SECTOR_ID) {
    dom.btnVictoryNext.textContent = t('daily.replay');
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
  dom.btnGameOverRevive.textContent = t('ads.revive', { n: REVIVE_LIVES_RESTORED });
  renderRunSummary(
    dom.goMvpIcon,
    dom.goMvpName,
    dom.goMvpStats,
    dom.goMaze,
    dom.goFusions,
    dom.goEarly,
    dom.goDamage,
    state
  );
}

export function updateHUD(dom: GameDOM, state: GameState, labBonuses?: LabBonuses): void {
  const bonuses = labBonuses ?? computeLabBonuses(undefined);
  const dirMods = computeDirectiveModifiers(state.directives);
  const isClassic = state.mode === 'classic';
  const effectiveId = isClassic ? state.classicSectorId || state.sectorId : state.sectorId;
  const classicMap = isClassic ? getClassicMapConfig(effectiveId) : null;
  const sec = getMissionSectorConfig(effectiveId, state.mode, state.dailyDate);

  dom.appShell.classList.toggle('classic-mode', isClassic);
  dom.sidebarHotkeys.textContent = t(isClassic ? 'classic.sidebar.hotkeys' : 'sidebar.hotkeys');

  dom.hudWave.textContent = sec.id !== 0 ? `${state.wave}/${sec.totalWaves}` : String(state.wave);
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

  const earlyAvailable = canCallWaveEarly({
    phase: state.phase,
    spawnQueueLength: state.spawnQueue.length,
    aliveEnemies,
    wave: state.wave,
    sectorId: effectiveId,
    totalWaves: sec.totalWaves,
    pendingDirectivesCount: state.pendingDirectives.length,
    takenDirectives: state.directives,
  });
  if (earlyAvailable) {
    dom.btnEarlyWave.style.display = 'inline-flex';
    dom.btnEarlyWave.textContent = t('btn.earlyWave', { n: computeEarlyWaveBonus(aliveEnemies) });
  } else {
    dom.btnEarlyWave.style.display = 'none';
  }

  dom.phaseSub.classList.remove('phase-air-warn');
  dom.phaseSub.style.display = '';
  const nextIsAir = isAirWave(state.wave, effectiveId, state.mode);
  const nextIsMixedAir = !nextIsAir && isMixedAirWave(state.wave, effectiveId, state.mode);
  const preview = state.phase === 'WAVE_COMBAT' ? null : getNextWavePreview(state);

  const previewPills: string[] = [];
  if (preview) {
    if (preview.isBoss) {
      previewPills.push(
        `<span class="wave-pill boss" title="${t('preview.bossTip')}">${t(preview.doubleBoss ? 'preview.doubleBoss' : 'preview.boss')}</span>`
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
    dom.phaseText.textContent = isClassic
      ? t('classic.phase.ready', { code: sec.code, n: state.wave })
      : t('phase.ready', { code: sec.code, n: state.wave });
    dom.phaseSub.textContent = '';
    dom.phaseSub.style.display = 'none';
  } else if (state.phase === 'WAVE_COMBAT') {
    const alive = aliveEnemies + state.spawnQueue.length;
    const isBoss = sec.id !== 0 ? state.wave === sec.totalWaves : state.wave % 5 === 0;
    const badge = isBoss ? ` · ${t('phase.matriarch')}` : nextIsAir ? ` · ${t('phase.airWave')}` : nextIsMixedAir ? ` · ${t('phase.mixedAirWarn')}` : '';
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
  dom.btnInspectorAction.style.display = 'none';
  dom.btnInspectorAction.className = 'inspector-action-btn';
  dom.btnInspectorPrio.style.display = 'none';
  dom.btnInspectorSell.style.display = 'none';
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

  if (!isClassic && state.phase === 'BUILD_DRAFT' && state.previewCell) {
    const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
    const nextLv = state.draftLevels[state.draftIndex] === 2 ? 2 : 1;
    const def = TOWER_DEFS[nextEl];
    const pStats = getTowerStats(nextEl, nextLv);
    const effRange = Number(getEffectiveTowerRange(pStats.range, def.targets, dirMods).toFixed(1));
    const vetTag = nextLv === 2 ? `<span class="veteran-pod-tag">${t('tag.veteranPod')}</span>` : '';
    dom.inspectorIcon.innerHTML = getTowerSvg(nextEl, 24);
    dom.inspectorIcon.style.display = 'flex';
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
    dom.inspectorIcon.innerHTML = getTowerSvg(selTower.type, 24);
    dom.inspectorIcon.style.display = 'flex';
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
        dom.btnInspectorSell.style.display = 'inline-flex';
        dom.btnInspectorSell.textContent = t('btn.sell', {
          n: getTowerSellValue(selTower, bonuses.sellRefundBonus, state.mode),
        });
      }
      dom.btnInspectorPrio.style.display = 'inline-flex';
      dom.btnInspectorPrio.textContent = t(`prio.${selTower.priority ?? 'first'}` as TKey);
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
      if (isPowerNode(effectiveId, selTower.c, selTower.r, state.dailyDate, state.mode)) {
        buffPills.push(`<span class="buff-pill power-node">⚡ +20% ${t('unit.spd')}</span>`);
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
                    ${getTowerSvg(evoId, 22)}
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
    dom.inspectorIcon.innerHTML = '';
    dom.inspectorTitle.textContent = selClassicPad.powerNode
      ? t('classic.pad.powerTitle')
      : t('classic.pad.title');
    dom.inspectorSub.textContent = t('classic.pad.sub');
    const affordMask = CLASSIC_BUILD_ORDER.map((id) =>
      state.gold >= getClassicTowerCost(id) ? '1' : '0'
    ).join('');
    const buyKey = `${getLang()}:${selClassicPad.c},${selClassicPad.r}:${affordMask}:${state.classicPreviewTower ?? ''}`;
    dom.inspectorClassicBuy.style.display = 'flex';
    if (dom.inspectorClassicBuy.dataset.renderKey !== buyKey) {
      dom.inspectorClassicBuy.dataset.renderKey = buyKey;
      const btns = CLASSIC_BUILD_ORDER.map((id, idx) => {
        const def = TOWER_DEFS[id];
        const cost = getClassicTowerCost(id);
        const canBuy = state.gold >= cost;
        return `
          <button
            type="button"
            class="classic-buy-btn"
            data-classic-buy="${id}"
            title="${towerName(id)} — ${towerRole(id)} [${idx + 1}]"
            ${canBuy ? '' : 'disabled'}
          >
            <span class="classic-buy-hotkey">${idx + 1}</span>
            <span class="classic-buy-top">
              ${getTowerSvg(id, 20)}
              ${targetBadgeHtml(def.targets)}
            </span>
            <span class="classic-buy-name">${towerShort(id)}</span>
            <span class="classic-buy-meta">${cost}${t('unit.gold')}</span>
          </button>
        `;
      }).join('');
      dom.inspectorClassicBuy.innerHTML = `<div class="classic-panel-head"><span>${t('classic.buy.heading')}</span></div><div class="classic-buy-grid">${btns}</div>`;
    }
    updateIdlePrimaryCta(dom, state);
  } else if (selCellVal === CELL_WALL) {
    const wallCost = getEffectiveWallRemoveCost(bonuses);
    dom.inspectorIcon.innerHTML = getTowerSvg('wall', 24);
    dom.inspectorIcon.style.display = 'flex';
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
    dom.inspectorIcon.innerHTML = '';
    dom.inspectorTitle.textContent = t('terrain.title');
    dom.inspectorSub.textContent = t('terrain.sub');
    updateIdlePrimaryCta(dom, state);
  } else {
    dom.inspectorIcon.innerHTML = '';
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
      dom.inspectorIcon.innerHTML = getTowerSvg(nextEl, 24);
      dom.inspectorIcon.style.display = 'flex';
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
    Boolean(selTower) || hasSelectedClassicPad || selCellVal === CELL_WALL || selCellVal === CELL_OBSTACLE;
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
