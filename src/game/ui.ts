import {
  FUSION_RECIPES,
  TOWER_DEFS,
  findFusionPair,
  getAvailableFusions,
  getTowerStats,
  getTowerUpgradeRefund,
} from './config.ts';
import { SECTORS, getSectorConfig } from './levels.ts';
import {
  sectorName,
  sectorSub,
  t,
  tn,
  towerName,
  towerRole,
  towerShort,
  translateReason,
} from './i18n.ts';
import { getTowerSvg } from './renderer.ts';
import {
  CELL_EMPTY,
  CELL_OBSTACLE,
  CELL_WALL,
  PODS_PER_DRAFT,
  WALL_REMOVE_COST,
  type CampaignData,
  type GameScreen,
  type GameState,
  type SavedMission,
  type SectorConfig,
  type Tower,
} from './types.ts';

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
  btnInspectorAction: HTMLButtonElement;

  btnRecipes: HTMLButtonElement;
  fuseBadge: HTMLElement;
  btnPrimaryCta: HTMLButtonElement;

  drawerBackdrop: HTMLElement;
  recipesDrawer: HTMLElement;
  recipesList: HTMLElement;
  btnCloseDrawer: HTMLButtonElement;

  sectorScreen: HTMLElement;
  totalStarsLabel: HTMLElement;
  sectorResumeWrap: HTMLElement;
  btnResumeMission: HTMLButtonElement;
  resumeLabel: HTMLElement;
  sectorList: HTMLElement;
  btnEndlessMode: HTMLButtonElement;
  endlessBestLabel: HTMLElement;

  pauseModal: HTMLElement;
  btnPauseResume: HTMLButtonElement;
  btnPauseRestart: HTMLButtonElement;
  btnPauseSectors: HTMLButtonElement;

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
    btnInspectorAction: byId<HTMLButtonElement>('btn-inspector-action'),

    btnRecipes: byId<HTMLButtonElement>('btn-recipes'),
    fuseBadge: byId('fuse-count-badge'),
    btnPrimaryCta: byId<HTMLButtonElement>('btn-primary-cta'),

    drawerBackdrop: byId('drawer-backdrop'),
    recipesDrawer: byId('recipes-drawer'),
    recipesList: byId('recipes-list'),
    btnCloseDrawer: byId<HTMLButtonElement>('btn-close-drawer'),

    sectorScreen: byId('sector-screen'),
    totalStarsLabel: byId('total-stars-label'),
    sectorResumeWrap: byId('sector-resume-wrap'),
    btnResumeMission: byId<HTMLButtonElement>('btn-resume-mission'),
    resumeLabel: byId('resume-label'),
    sectorList: byId('sector-list'),
    btnEndlessMode: byId<HTMLButtonElement>('btn-endless-mode'),
    endlessBestLabel: byId('endless-best-label'),

    pauseModal: byId('pause-modal'),
    btnPauseResume: byId<HTMLButtonElement>('btn-pause-resume'),
    btnPauseRestart: byId<HTMLButtonElement>('btn-pause-restart'),
    btnPauseSectors: byId<HTMLButtonElement>('btn-pause-sectors'),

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

export function renderSectorScreen(
  dom: GameDOM,
  campaign: CampaignData,
  saved: SavedMission | null
): void {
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
    html += `
      <button type="button" class="sector-card" data-sector="${s.id}">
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
  dom.totalStarsLabel.textContent = `★ ${earnedTotal}/15`;
  dom.endlessBestLabel.textContent = t('endless.best', { n: campaign.endlessBest });

  if (saved) {
    const sec = getSectorConfig(saved.sectorId);
    dom.sectorResumeWrap.classList.add('visible');
    dom.resumeLabel.textContent = t('resume.label', { name: sectorName(sec.id).toUpperCase(), n: saved.wave });
  } else {
    dom.sectorResumeWrap.classList.remove('visible');
  }
}

export function applyScreenVisibility(
  dom: GameDOM,
  nextScreen: GameScreen
): void {
  document.body.dataset.state = nextScreen;
  dom.sectorScreen.classList.toggle('visible', nextScreen === 'title');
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
    dom.btnPrimaryCta.disabled = true;
    dom.btnPrimaryCta.textContent = t('cta.active', { n: state.wave });
  }
}

export function renderRecipesDrawer(dom: GameDOM, state: GameState): void {
  const hostKey = getSelectedHostKey(state);
  let html = '';
  for (let i = 0; i < FUSION_RECIPES.length; i++) {
    const id = FUSION_RECIPES[i];
    const def = TOWER_DEFS[id];
    const [elA, elB] = def.recipe!;
    const pair = findFusionPair(state.towers, id, hostKey);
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
            <div class="recipe-name-line">${towerName(id)}</div>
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

export function updateSoundToggleUI(dom: GameDOM, muted: boolean): void {
  dom.iconSoundOn.style.display = muted ? 'none' : 'block';
  dom.iconSoundOff.style.display = muted ? 'block' : 'none';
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
    dom.btnVictoryNext.textContent = t('victory.nextSector', { n: sec.id + 1 });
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

  if (state.phase === 'BUILD_DRAFT') {
    const nextEl = state.draftQueue[state.draftIndex] || 'plasma';
    const def = TOWER_DEFS[nextEl];
    dom.phaseText.textContent = t('phase.drop', { i: state.draftIndex + 1, n: PODS_PER_DRAFT });
    dom.phaseSub.innerHTML = `<span>${t('phase.next')}</span> ${getTowerSvg(nextEl, 15)} <span>${towerShort(nextEl)}</span>`;
  } else if (state.phase === 'KEEP_SELECT') {
    dom.phaseText.textContent = t('phase.select');
    dom.phaseSub.textContent = t('phase.selectSub', { n: PODS_PER_DRAFT - 1 });
  } else if (state.phase === 'BUILD_READY') {
    dom.phaseText.textContent = t('phase.ready', { code: sec.code, n: state.wave });
    const steps = Math.max(0, state.currentPath.length - 1);
    dom.phaseSub.textContent = tn('phase.route', steps);
  } else if (state.phase === 'WAVE_COMBAT') {
    const alive = state.enemies.filter((e) => !e.dead).length + state.spawnQueue.length;
    const isBoss = sec.id > 0 ? state.wave === sec.totalWaves : state.wave % 5 === 0;
    dom.phaseText.textContent = `${t('phase.wave', { n: state.wave })}${isBoss ? ` · ${t('phase.matriarch')}` : ''}`;
    dom.phaseSub.textContent = t('phase.left', { n: alive });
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

  dom.btnInspectorAction.style.display = 'none';
  dom.btnInspectorAction.className = 'inspector-action-btn';
  dom.inspectorSub.classList.remove('error-text');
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
    if (state.previewCell.valid && state.previewCell.path) {
      const newSteps = Math.max(0, state.previewCell.path.length - 1);
      dom.inspectorTitle.textContent = t('insp.dropPreview', { name: towerName(nextEl) });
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
    const tag = selTower.isTemp ? t('tag.pod') : t('tag.mk', { n: stats.level });
    dom.inspectorTitle.textContent = `${towerName(selTower.type)} (${tag})`;
    dom.inspectorSub.textContent = t('insp.towerStats', { dmg: stats.damage, rate: stats.fireRate, role: towerRole(selTower.type) });

    if (state.phase === 'KEEP_SELECT' && selTower.isTemp) {
      dom.btnPrimaryCta.disabled = false;
      dom.btnPrimaryCta.classList.add('cta-keep');
      dom.btnPrimaryCta.textContent = t('cta.deploy', { name: towerShort(selTower.type).toUpperCase() });
    } else if (!selTower.isTemp) {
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
      updateIdlePrimaryCta(dom, state);
    } else {
      updateIdlePrimaryCta(dom, state);
    }
  } else if (selCellVal === CELL_WALL) {
    dom.inspectorIcon.innerHTML = getTowerSvg('wall', 24);
    dom.inspectorTitle.textContent = t('wall.title');
    dom.inspectorSub.textContent = t('wall.sub');
    if (state.phase !== 'WAVE_COMBAT') {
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
      dom.inspectorTitle.textContent = t('idle.next', { name: towerName(nextEl) });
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
