import {
  ALL_ENEMY_KINDS,
  ELITE_SCHEDULE,
  ENEMY_BASE_STATS,
  FUSION_RECIPES,
  TOWER_DEFS,
  findFusionPair,
  getAdjacencyBuffs,
  getAvailableFusions,
  getTowerSellValue,
  getTowerStats,
  getTowerUpgradeRefund,
  getWaveMutator,
  isAirWave,
  isPowerNode,
} from './config.ts';
import { SECTORS, getSectorConfig } from './levels.ts';
import {
  enemyDesc,
  enemyName,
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
  PODS_PER_DRAFT,
  WALL_REMOVE_COST,
  type CampaignData,
  type EnemyKind,
  type GameScreen,
  type GameState,
  type SavedMission,
  type SectorConfig,
  type TargetMode,
  type Tower,
} from './types.ts';

export type CodexTab = 'towers' | 'fusions' | 'enemies';

export interface GameDOM {
  hudWave: HTMLElement;
  hudLives: HTMLElement;
  hudGold: HTMLElement;
  btnSpeed: HTMLButtonElement;
  btnSound: HTMLButtonElement;
  iconSoundOn: HTMLElement;
  iconSoundOff: HTMLElement;
  btnMenu: HTMLButtonElement;

  phaseText: HTMLElement;
  phaseSub: HTMLElement;

  canvasWrap: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  fontSans: string;

  inspectorIcon: HTMLElement;
  inspectorTitle: HTMLElement;
  inspectorSub: HTMLElement;
  inspectorActions: HTMLElement;
  btnInspectorAction: HTMLButtonElement;
  btnInspectorPrio: HTMLButtonElement;
  btnInspectorSell: HTMLButtonElement;

  btnRecipes: HTMLButtonElement;
  fuseBadge: HTMLElement;
  btnPrimaryCta: HTMLButtonElement;

  drawerBackdrop: HTMLElement;
  recipesDrawer: HTMLElement;
  recipesList: HTMLElement;
  drawerReadyPill: HTMLElement;
  btnCloseDrawer: HTMLButtonElement;

  menuScreen: HTMLElement;
  menuStarsLabel: HTMLElement;
  btnMenuLang: HTMLButtonElement;
  btnMenuContinue: HTMLButtonElement;
  menuContinueLabel: HTMLElement;
  btnMenuPlay: HTMLButtonElement;
  btnMenuSectors: HTMLButtonElement;
  btnMenuCodex: HTMLButtonElement;
  btnMenuSettings: HTMLButtonElement;
  btnMenuEndless: HTMLButtonElement;
  menuEndlessBest: HTMLElement;
  menuFooter: HTMLElement;

  sectorScreen: HTMLElement;
  btnSectorsBack: HTMLButtonElement;
  totalStarsLabel: HTMLElement;
  sectorResumeWrap: HTMLElement;
  btnResumeMission: HTMLButtonElement;
  resumeLabel: HTMLElement;
  sectorList: HTMLElement;
  btnEndlessMode: HTMLButtonElement;
  endlessBestLabel: HTMLElement;

  codexModal: HTMLElement;
  btnCloseCodex: HTMLButtonElement;
  codexBody: HTMLElement;

  settingsModal: HTMLElement;
  btnCloseSettings: HTMLButtonElement;
  btnToggleBgm: HTMLButtonElement;
  btnToggleSfx: HTMLButtonElement;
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
  btnVictoryNext: HTMLButtonElement;
  btnVictorySectors: HTMLButtonElement;

  gameOverModal: HTMLElement;
  goWave: HTMLElement;
  goKills: HTMLElement;
  goBest: HTMLElement;
  btnGameOverRetry: HTMLButtonElement;
  btnGameOverSectors: HTMLButtonElement;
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
    hudWave: byId('hud-wave'),
    hudLives: byId('hud-lives'),
    hudGold: byId('hud-gold'),
    btnSpeed: byId<HTMLButtonElement>('btn-speed'),
    btnSound: byId<HTMLButtonElement>('btn-sound'),
    iconSoundOn: byId('icon-sound-on'),
    iconSoundOff: byId('icon-sound-off'),
    btnMenu: byId<HTMLButtonElement>('btn-menu'),

    phaseText: byId('phase-text'),
    phaseSub: byId('phase-sub'),

    canvasWrap: byId('canvas-wrap'),
    canvas,
    ctx,
    fontSans: getComputedStyle(document.body).fontFamily || 'sans-serif',

    inspectorIcon: byId('inspector-icon'),
    inspectorTitle: byId('inspector-title'),
    inspectorSub: byId('inspector-sub'),
    inspectorActions: byId('inspector-actions'),
    btnInspectorAction: byId<HTMLButtonElement>('btn-inspector-action'),
    btnInspectorPrio: byId<HTMLButtonElement>('btn-inspector-prio'),
    btnInspectorSell: byId<HTMLButtonElement>('btn-inspector-sell'),

    btnRecipes: byId<HTMLButtonElement>('btn-recipes'),
    fuseBadge: byId('fuse-count-badge'),
    btnPrimaryCta: byId<HTMLButtonElement>('btn-primary-cta'),

    drawerBackdrop: byId('drawer-backdrop'),
    recipesDrawer: byId('recipes-drawer'),
    recipesList: byId('recipes-list'),
    drawerReadyPill: byId('drawer-ready-pill'),
    btnCloseDrawer: byId<HTMLButtonElement>('btn-close-drawer'),

    menuScreen: byId('menu-screen'),
    menuStarsLabel: byId('menu-stars-label'),
    btnMenuLang: byId<HTMLButtonElement>('btn-menu-lang'),
    btnMenuContinue: byId<HTMLButtonElement>('btn-menu-continue'),
    menuContinueLabel: byId('menu-continue-label'),
    btnMenuPlay: byId<HTMLButtonElement>('btn-menu-play'),
    btnMenuSectors: byId<HTMLButtonElement>('btn-menu-sectors'),
    btnMenuCodex: byId<HTMLButtonElement>('btn-menu-codex'),
    btnMenuSettings: byId<HTMLButtonElement>('btn-menu-settings'),
    btnMenuEndless: byId<HTMLButtonElement>('btn-menu-endless'),
    menuEndlessBest: byId('menu-endless-best'),
    menuFooter: byId('menu-footer'),

    sectorScreen: byId('sector-screen'),
    btnSectorsBack: byId<HTMLButtonElement>('btn-sectors-back'),
    totalStarsLabel: byId('total-stars-label'),
    sectorResumeWrap: byId('sector-resume-wrap'),
    btnResumeMission: byId<HTMLButtonElement>('btn-resume-mission'),
    resumeLabel: byId('resume-label'),
    sectorList: byId('sector-list'),
    btnEndlessMode: byId<HTMLButtonElement>('btn-endless-mode'),
    endlessBestLabel: byId('endless-best-label'),

    codexModal: byId('codex-modal'),
    btnCloseCodex: byId<HTMLButtonElement>('btn-close-codex'),
    codexBody: byId('codex-body'),

    settingsModal: byId('settings-modal'),
    btnCloseSettings: byId<HTMLButtonElement>('btn-close-settings'),
    btnToggleBgm: byId<HTMLButtonElement>('btn-toggle-bgm'),
    btnToggleSfx: byId<HTMLButtonElement>('btn-toggle-sfx'),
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
    btnVictoryNext: byId<HTMLButtonElement>('btn-victory-next'),
    btnVictorySectors: byId<HTMLButtonElement>('btn-victory-sectors'),

    gameOverModal: byId('gameover-modal'),
    goWave: byId('go-wave'),
    goKills: byId('go-kills'),
    goBest: byId('go-best'),
    btnGameOverRetry: byId<HTMLButtonElement>('btn-gameover-retry'),
    btnGameOverSectors: byId<HTMLButtonElement>('btn-gameover-sectors'),
  };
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

function getTotalStarsEarned(campaign: CampaignData): number {
  let earned = 0;
  for (let i = 0; i < SECTORS.length; i++) {
    earned += campaign.stars[SECTORS[i].id] || 0;
  }
  return earned;
}

export function renderMenuScreen(
  dom: GameDOM,
  campaign: CampaignData,
  saved: SavedMission | null
): void {
  const earnedTotal = getTotalStarsEarned(campaign);
  const maxStars = SECTORS.length * 3;
  dom.menuStarsLabel.textContent = `★ ${earnedTotal}/${maxStars}`;
  dom.menuEndlessBest.textContent = t('endless.best', { n: campaign.endlessBest });
  dom.btnMenuLang.textContent = t('lang.name');

  if (saved) {
    const sec = getSectorConfig(saved.sectorId);
    dom.btnMenuContinue.style.display = 'flex';
    dom.menuContinueLabel.textContent = t('resume.label', {
      name: sectorName(sec.id).toUpperCase(),
      n: saved.wave,
    });
  } else {
    dom.btnMenuContinue.style.display = 'none';
  }
}

export function renderSectorScreen(
  dom: GameDOM,
  campaign: CampaignData,
  saved: SavedMission | null
): void {
  const maxStars = SECTORS.length * 3;
  let earnedTotal = 0;
  let html = '';

  for (let i = 0; i < SECTORS.length; i++) {
    const s = SECTORS[i];
    const st = campaign.stars[s.id] || 0;
    earnedTotal += st;
    let starHtml = '';
    for (let k = 1; k <= 3; k++) {
      starHtml += `<span class="${k <= st ? 'earned' : ''}">★</span>`;
    }
    const isActive = saved && saved.sectorId === s.id ? ' active-mission' : '';
    html += `
      <button type="button" class="sector-card${isActive}" data-sector="${s.id}">
        <div class="sector-left">
          <div class="sector-swatch" style="background-color: ${s.bgColor}; color: ${s.accent};">
            ${s.code}
          </div>
          <div class="sector-meta">
            <div class="sector-name">${sectorName(s.id)}</div>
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

  dom.sectorList.innerHTML = html;
  dom.totalStarsLabel.textContent = `★ ${earnedTotal}/${maxStars}`;
  dom.endlessBestLabel.textContent = t('endless.best', { n: campaign.endlessBest });

  if (saved) {
    const sec = getSectorConfig(saved.sectorId);
    dom.sectorResumeWrap.classList.add('visible');
    dom.resumeLabel.textContent = t('resume.label', { name: sectorName(sec.id).toUpperCase(), n: saved.wave });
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
  sfxMuted: boolean
): void {
  dom.btnToggleBgm.textContent = bgmMuted ? t('settings.off') : t('settings.on');
  dom.btnToggleBgm.classList.toggle('on', !bgmMuted);
  dom.btnToggleSfx.textContent = sfxMuted ? t('settings.off') : t('settings.on');
  dom.btnToggleSfx.classList.toggle('on', !sfxMuted);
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
  if (state.phase === 'BUILD_DRAFT') {
    dom.btnPrimaryCta.disabled = true;
    dom.btnPrimaryCta.textContent = t('cta.tapPreview');
  } else if (state.phase === 'KEEP_SELECT') {
    dom.btnPrimaryCta.disabled = true;
    dom.btnPrimaryCta.textContent = t('cta.pick', { n: PODS_PER_DRAFT });
  } else if (state.phase === 'BUILD_READY') {
    dom.btnPrimaryCta.disabled = false;
    dom.btnPrimaryCta.classList.add('cta-wave');
    dom.btnPrimaryCta.textContent = t('cta.send', { n: state.wave });
  } else {
    const cd = Math.ceil(state.empCooldown ?? 0);
    if (cd > 0) {
      dom.btnPrimaryCta.disabled = true;
      dom.btnPrimaryCta.textContent = t('emp.cd', { n: cd });
    } else {
      dom.btnPrimaryCta.disabled = false;
      dom.btnPrimaryCta.classList.add('cta-keep');
      dom.btnPrimaryCta.textContent = t('emp.ready');
    }
  }
}

export function renderRecipesDrawer(dom: GameDOM, state: GameState): void {
  const hostKey = getSelectedHostKey(state);
  let html = '';
  let readyCount = 0;
  for (let i = 0; i < FUSION_RECIPES.length; i++) {
    const id = FUSION_RECIPES[i];
    const def = TOWER_DEFS[id];
    const [elA, elB] = def.recipe!;
    const pair = findFusionPair(state.towers, id, hostKey);
    if (pair) readyCount += 1;
    const hasA = state.towers.some((t) => !t.isTemp && t.type === elA);
    const hasB = state.towers.some((t) => !t.isTemp && t.type === elB);
    const nameA = towerShort(elA);
    const nameB = towerShort(elB);
    const statusA = hasA ? `✓ ${nameA}` : nameA;
    const statusB = hasB ? `✓ ${nameB}` : nameB;
    const refund = pair
      ? getTowerUpgradeRefund(pair.host) + getTowerUpgradeRefund(pair.partner)
      : 0;
    const refundTag = refund > 0 ? ` · +${refund}${t('unit.gold')}` : '';

    html += `
      <div class="recipe-row ${pair ? 'craftable' : ''}">
        <div class="recipe-left">
          ${getTowerSvg(id, 30)}
          <div class="recipe-meta">
            <div class="recipe-name-line">${towerName(id)} ${targetBadgeHtml(def.targets)}</div>
            <div class="recipe-formula">${statusA} + ${statusB}${refundTag}</div>
            <div class="recipe-desc">${def.damage} ${t('unit.dmg')} · ${towerRole(id)}</div>
          </div>
        </div>
        <button
          type="button"
          class="btn-fuse ${pair ? 'ready' : ''}"
          data-fuse="${id}"
          ${pair ? '' : 'disabled'}
        >
          ${t('fuse.btn')}
        </button>
      </div>
    `;
  }
  dom.recipesList.innerHTML = html;
  if (readyCount > 0) {
    dom.drawerReadyPill.style.display = 'inline-flex';
    dom.drawerReadyPill.textContent = t('drawer.ready', { n: readyCount });
  } else {
    dom.drawerReadyPill.style.display = 'none';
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

export function updateVictoryModalUI(
  dom: GameDOM,
  sec: SectorConfig,
  stars: number,
  lives: number,
  kills: number
): void {
  let starStr = '';
  for (let i = 1; i <= 3; i++) {
    starStr += `<span class="${i <= stars ? 'earned' : ''}">★</span>`;
  }
  dom.victoryStars.innerHTML = starStr;
  dom.victorySub.textContent = t('victory.cleared', { name: sectorName(sec.id) });
  dom.vicLives.textContent = String(lives);
  dom.vicKills.textContent = String(kills);
  dom.vicWaves.textContent = String(sec.totalWaves);

  if (sec.id < SECTORS.length) {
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
  endlessBest: number
): void {
  dom.goWave.textContent = String(wave);
  dom.goKills.textContent = String(kills);
  dom.goBest.textContent = String(endlessBest);
}

export function updateHUD(dom: GameDOM, state: GameState): void {
  const sec = getSectorConfig(state.sectorId);
  dom.hudWave.textContent = sec.id > 0 ? `${state.wave}/${sec.totalWaves}` : String(state.wave);
  dom.hudLives.textContent = String(Math.max(0, state.lives));
  dom.hudLives.classList.toggle('lives-low', state.lives <= 5);
  dom.hudGold.textContent = String(state.gold);
  dom.btnSpeed.textContent = `${state.speed}x`;
  dom.btnSpeed.classList.toggle('active-speed', state.speed === 2);

  dom.phaseSub.classList.remove('phase-air-warn');
  const nextIsAir = isAirWave(state.wave, state.sectorId);

  dom.phaseSub.title = '';
  if (state.phase === 'BUILD_DRAFT') {
    const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
    dom.phaseText.textContent = t('phase.drop', { i: state.draftIndex + 1, n: PODS_PER_DRAFT });
    dom.phaseSub.innerHTML = `<span>${t('phase.next')}</span> ${getTowerSvg(nextEl, 15)} <span>${towerShort(nextEl)}</span>`;
  } else if (state.phase === 'KEEP_SELECT') {
    dom.phaseText.textContent = t('phase.select');
    dom.phaseSub.textContent = t('phase.selectSub', { n: PODS_PER_DRAFT - 1 });
  } else if (state.phase === 'BUILD_READY') {
    dom.phaseText.textContent = t('phase.ready', { code: sec.code, n: state.wave });
    const mut = getWaveMutator(state.wave);
    if (nextIsAir && mut.id !== 'none') {
      dom.phaseSub.textContent = `▲ ${t('phase.airWarn')} · ${t(`mut.${mut.id}.short` as TKey)}`;
      dom.phaseSub.title = t(`mut.${mut.id}` as TKey);
      dom.phaseSub.classList.add('phase-air-warn');
    } else if (nextIsAir) {
      dom.phaseSub.textContent = `▲ ${t('phase.airWarn')}`;
      dom.phaseSub.classList.add('phase-air-warn');
    } else {
      const steps = Math.max(0, state.currentPath.length - 1);
      if (mut.id !== 'none') {
        dom.phaseSub.textContent = t(`mut.${mut.id}.short` as TKey);
        dom.phaseSub.title = t(`mut.${mut.id}` as TKey);
      } else {
        dom.phaseSub.textContent = tn('phase.route', steps);
      }
    }
  } else if (state.phase === 'WAVE_COMBAT') {
    const alive = state.enemies.filter((e) => !e.dead).length + state.spawnQueue.length;
    const isBoss = sec.id > 0 ? state.wave === sec.totalWaves : state.wave % 5 === 0;
    const badge = isBoss ? ` · ${t('phase.matriarch')}` : nextIsAir ? ` · ${t('phase.airWave')}` : '';
    dom.phaseText.textContent = `${t('phase.wave', { n: state.wave })}${badge}`;
    dom.phaseSub.textContent = t('phase.left', { n: alive });
    if (nextIsAir) dom.phaseSub.classList.add('phase-air-warn');
  }

  const hostKey = getSelectedHostKey(state);
  const availableFusions = getAvailableFusions(state.towers, hostKey);
  const fuseCount = availableFusions.length;
  if (fuseCount > 0) {
    dom.fuseBadge.style.display = 'inline-flex';
    dom.fuseBadge.textContent = String(fuseCount);
    dom.btnRecipes.classList.add('has-fusions');
  } else {
    dom.fuseBadge.style.display = 'none';
    dom.btnRecipes.classList.remove('has-fusions');
  }

  dom.inspectorActions.style.display = 'none';
  dom.btnInspectorAction.style.display = 'none';
  dom.btnInspectorAction.className = 'inspector-action-btn';
  dom.btnInspectorPrio.style.display = 'none';
  dom.btnInspectorSell.style.display = 'none';
  dom.inspectorSub.classList.remove('error-text', 'has-buffs');
  dom.inspectorIcon.style.display = 'none';
  dom.btnPrimaryCta.className = 'btn-primary-cta';

  const selTower = state.selectedCell
    ? getTowerAt(state, state.selectedCell.c, state.selectedCell.r)
    : null;
  const selCellVal = state.selectedCell
    ? state.grid[state.selectedCell.r][state.selectedCell.c]
    : CELL_EMPTY;

  if (state.phase === 'BUILD_DRAFT' && state.previewCell) {
    const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
    const def = TOWER_DEFS[nextEl];
    dom.inspectorIcon.innerHTML = getTowerSvg(nextEl, 24);
    dom.inspectorIcon.style.display = 'flex';
    if (state.previewCell.valid && state.previewCell.path) {
      const newSteps = Math.max(0, state.previewCell.path.length - 1);
      dom.inspectorTitle.innerHTML = `${t('insp.dropPreview', { name: towerName(nextEl) })} ${targetBadgeHtml(def.targets)}`;
      dom.inspectorSub.textContent = t('insp.previewStats', { dmg: def.damage, rng: def.range, route: tn('phase.route', newSteps) });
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
    const tag = selTower.isTemp ? t('tag.pod') : t('tag.mk', { n: stats.level });
    dom.inspectorTitle.innerHTML = `${towerName(selTower.type)} (${tag}) ${targetBadgeHtml(stats.targets)}`;
    dom.inspectorSub.textContent = t('insp.towerStats', { dmg: stats.damage, rate: stats.fireRate, role: towerRole(selTower.type) });

    if (state.phase === 'KEEP_SELECT' && selTower.isTemp) {
      dom.btnPrimaryCta.disabled = false;
      dom.btnPrimaryCta.classList.add('cta-keep');
      dom.btnPrimaryCta.textContent = t('cta.deploy', { name: towerShort(selTower.type).toUpperCase() });
    } else if (!selTower.isTemp) {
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
      if (state.phase !== 'WAVE_COMBAT') {
        dom.btnInspectorSell.style.display = 'inline-flex';
        dom.btnInspectorSell.textContent = t('btn.sell', { n: getTowerSellValue(selTower) });
      }
      dom.btnInspectorPrio.style.display = 'inline-flex';
      dom.btnInspectorPrio.textContent = t(`prio.${selTower.priority ?? 'first'}` as TKey);
      const adj = getAdjacencyBuffs(selTower, state.towers);
      const buffPills: string[] = [];
      if (adj.dmgMul > 1) {
        buffPills.push(`<span class="buff-pill">+${Math.round((adj.dmgMul - 1) * 100)}% ${t('unit.dmg')}</span>`);
      }
      if (adj.rateMul > 1) {
        buffPills.push(`<span class="buff-pill">+${Math.round((adj.rateMul - 1) * 100)}% ${t('unit.spd')}</span>`);
      }
      if (isPowerNode(state.sectorId, selTower.c, selTower.r)) {
        buffPills.push(`<span class="buff-pill power-node">⚡ +20% ${t('unit.spd')}</span>`);
      }
      if (buffPills.length > 0) {
        dom.inspectorSub.classList.add('has-buffs');
        dom.inspectorSub.innerHTML = `<span class="inspector-stats-core">${stats.damage} ${t('unit.dmg')} · ${stats.fireRate}/${t('unit.sec')}</span>${buffPills.join('')}<span class="inspector-role">· ${towerRole(selTower.type)}</span>`;
      }
      updateIdlePrimaryCta(dom, state);
    } else {
      updateIdlePrimaryCta(dom, state);
    }
  } else if (selCellVal === CELL_WALL) {
    dom.inspectorIcon.innerHTML = getTowerSvg('wall', 24);
    dom.inspectorIcon.style.display = 'flex';
    dom.inspectorTitle.textContent = t('wall.title');
    dom.inspectorSub.textContent = t('wall.sub');
    if (state.phase !== 'WAVE_COMBAT') {
      dom.inspectorActions.style.display = 'flex';
      dom.btnInspectorAction.style.display = 'inline-flex';
      dom.btnInspectorAction.textContent = t('btn.salvage', { n: WALL_REMOVE_COST });
      dom.btnInspectorAction.disabled = state.gold < WALL_REMOVE_COST;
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
    if (state.phase === 'BUILD_DRAFT') {
      const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
      const def = TOWER_DEFS[nextEl];
      dom.inspectorIcon.innerHTML = getTowerSvg(nextEl, 24);
      dom.inspectorIcon.style.display = 'flex';
      dom.inspectorTitle.innerHTML = `${t('idle.next', { name: towerName(nextEl) })} ${targetBadgeHtml(def.targets)}`;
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

  if (state.drawerOpen) {
    renderRecipesDrawer(dom, state);
  }
}
