import {
  CAMPAIGN_SECTOR_COUNT,
  CLASSIC_SECTOR_COUNT,
  DAILY_SECTOR_ID,
  type BossKind,
  type CampaignData,
  type ContractCategory,
  type ContractId,
  type DifficultyId,
  type GameMode,
} from './types.ts';

export const CONTRACT_CATEGORIES: readonly ContractCategory[] = [
  'campaign',
  'classic',
  'tactics',
  'challenge',
];

export const CONTRACT_IDS: readonly ContractId[] = [
  'first_clear',
  'perfect_defense',
  'maze_architect',
  'fusion_master',
  'no_sell_clear',
  'early_bird',
  'endless_survivor',
  'daily_commander',
  'star_collector',
  'campaign_veteran',
  'classic_first',
  'classic_veteran',
  'classic_evolver',
  'hard_victory',
  'insane_victory',
  'flawless_hard',
  'orbital_commander',
  'directive_strategist',
  'star_hoarder',
  'endless_legend',
  'hard_veteran',
  'hard_conqueror',
  'insane_veteran',
  'flawless_insane',
  'twin_slayer',
  'star_overlord',
  'synergy_novice',
  'synergy_master',
  'barricade_warden',
  'fortress_wall',
  'tactical_terrain',
  'boss_hunter',
];

export interface ContractDef {
  id: ContractId;
  icon: string;
  accent: string;
  category: ContractCategory;
}

export const CONTRACT_DEFS: Record<ContractId, ContractDef> = {
  // Campaign (5)
  first_clear: { id: 'first_clear', icon: '★', accent: '#f59e0b', category: 'campaign' },
  star_collector: { id: 'star_collector', icon: '✦', accent: '#eab308', category: 'campaign' },
  star_hoarder: { id: 'star_hoarder', icon: '✪', accent: '#fde047', category: 'campaign' },
  campaign_veteran: { id: 'campaign_veteran', icon: '♛', accent: '#a78bfa', category: 'campaign' },
  daily_commander: { id: 'daily_commander', icon: '◎', accent: '#38bdf8', category: 'campaign' },

  // Classic (6)
  classic_first: { id: 'classic_first', icon: '▣', accent: '#f97316', category: 'classic' },
  classic_veteran: { id: 'classic_veteran', icon: '♚', accent: '#fb923c', category: 'classic' },
  classic_evolver: { id: 'classic_evolver', icon: '⇑', accent: '#38bdf8', category: 'classic' },
  barricade_warden: { id: 'barricade_warden', icon: '⛨', accent: '#eab308', category: 'classic' },
  fortress_wall: { id: 'fortress_wall', icon: '⬢', accent: '#38bdf8', category: 'classic' },
  tactical_terrain: { id: 'tactical_terrain', icon: '⟁', accent: '#34d399', category: 'classic' },

  // Tactics (8)
  maze_architect: { id: 'maze_architect', icon: '▙', accent: '#38bdf8', category: 'tactics' },
  fusion_master: { id: 'fusion_master', icon: '◈', accent: '#fb923c', category: 'tactics' },
  no_sell_clear: { id: 'no_sell_clear', icon: '◆', accent: '#fde047', category: 'tactics' },
  early_bird: { id: 'early_bird', icon: '»', accent: '#f97316', category: 'tactics' },
  orbital_commander: { id: 'orbital_commander', icon: '⚡', accent: '#22d3ee', category: 'tactics' },
  directive_strategist: { id: 'directive_strategist', icon: '❖', accent: '#c084fc', category: 'tactics' },
  synergy_novice: { id: 'synergy_novice', icon: '✶', accent: '#22d3ee', category: 'tactics' },
  synergy_master: { id: 'synergy_master', icon: '✺', accent: '#f472b6', category: 'tactics' },

  // Challenge (13)
  perfect_defense: { id: 'perfect_defense', icon: '⛨', accent: '#22c55e', category: 'challenge' },
  hard_victory: { id: 'hard_victory', icon: '▲', accent: '#fb923c', category: 'challenge' },
  insane_victory: { id: 'insane_victory', icon: '☠', accent: '#f87171', category: 'challenge' },
  flawless_hard: { id: 'flawless_hard', icon: '✧', accent: '#4ade80', category: 'challenge' },
  endless_survivor: { id: 'endless_survivor', icon: '∞', accent: '#ef4444', category: 'challenge' },
  endless_legend: { id: 'endless_legend', icon: 'Ω', accent: '#f43f5e', category: 'challenge' },
  hard_veteran: { id: 'hard_veteran', icon: '△', accent: '#fb923c', category: 'challenge' },
  hard_conqueror: { id: 'hard_conqueror', icon: '▲', accent: '#f97316', category: 'challenge' },
  insane_veteran: { id: 'insane_veteran', icon: '⚔', accent: '#c084fc', category: 'challenge' },
  flawless_insane: { id: 'flawless_insane', icon: '❖', accent: '#e879f9', category: 'challenge' },
  twin_slayer: { id: 'twin_slayer', icon: '♊', accent: '#f43f5e', category: 'challenge' },
  star_overlord: { id: 'star_overlord', icon: '★', accent: '#fde047', category: 'challenge' },
  boss_hunter: { id: 'boss_hunter', icon: '⌖', accent: '#ef4444', category: 'challenge' },
};

export function isContractId(val: unknown): val is ContractId {
  return typeof val === 'string' && CONTRACT_IDS.includes(val as ContractId);
}

export function sanitizeContracts(raw: unknown): ContractId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<ContractId>();
  for (const item of raw) {
    if (isContractId(item)) seen.add(item);
  }
  return CONTRACT_IDS.filter((id) => seen.has(id));
}

export function mergeContracts(
  a: readonly ContractId[] | undefined,
  b: readonly ContractId[] | undefined
): ContractId[] {
  const seen = new Set<ContractId>();
  if (Array.isArray(a)) {
    for (const id of a) {
      if (isContractId(id)) seen.add(id);
    }
  }
  if (Array.isArray(b)) {
    for (const id of b) {
      if (isContractId(id)) seen.add(id);
    }
  }
  return CONTRACT_IDS.filter((id) => seen.has(id));
}

export interface ContractEvalContext {
  event: 'wave_clear' | 'victory' | 'gameover';
  sectorId: number;
  wave: number;
  starsEarned: number;
  pathLen: number;
  fusionsCount: number;
  soldTowersCount: number;
  earlyCalls: number;
  campaign: CampaignData;
  mode?: GameMode;
  difficulty?: DifficultyId;
  abilitiesUsed?: number;
  directivesCount?: number;
  classicEvolutionsCount?: number;
  synergyTriggers?: number;
  barricadesBuilt?: number;
  upgradedEnergyBarricade?: boolean;
  hasHighAndLowGroundTowers?: boolean;
  isDualBossVictory?: boolean;
  defeatedBosses?: readonly BossKind[];
  isDaily?: boolean;
}

function countEarnedCampaignStars(stars: Record<number, number> | undefined): number {
  if (!stars || typeof stars !== 'object') return 0;
  let total = 0;
  for (let id = 1; id <= CAMPAIGN_SECTOR_COUNT; id++) {
    const raw = stars[id];
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      total += Math.min(3, Math.floor(raw));
    }
  }
  return total;
}

function countClassicStars(stars: Record<number, number> | undefined): number {
  if (!stars || typeof stars !== 'object') return 0;
  let total = 0;
  for (let id = 1; id <= CLASSIC_SECTOR_COUNT; id++) {
    const raw = stars[id];
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
      total += Math.min(3, Math.floor(raw));
    }
  }
  return total;
}

function countClearedClassicMaps(stars: Record<number, number> | undefined): number {
  if (!stars || typeof stars !== 'object') return 0;
  let count = 0;
  for (let id = 1; id <= CLASSIC_SECTOR_COUNT; id++) {
    if (stars[id] && stars[id] > 0) count += 1;
  }
  return count;
}

function clearedAllCampaignSectors(stars: Record<number, number> | undefined): boolean {
  if (!stars || typeof stars !== 'object') return false;
  for (let id = 1; id <= CAMPAIGN_SECTOR_COUNT; id++) {
    if (!stars[id] || stars[id] <= 0) return false;
  }
  return true;
}

function clearedAllClassicMaps(stars: Record<number, number> | undefined): boolean {
  return countClearedClassicMaps(stars) >= CLASSIC_SECTOR_COUNT;
}

function countMapsClearedAtDifficulty(
  campaign: CampaignData,
  diff: 'hard' | 'insane'
): number {
  let count = 0;
  for (let id = 1; id <= CAMPAIGN_SECTOR_COUNT; id++) {
    const byStars = (campaign.starsByDifficulty?.[diff]?.[id] ?? 0) > 0;
    const legacy = campaign.difficultyClears?.[id];
    const byLegacy = diff === 'hard' ? legacy === 'hard' || legacy === 'insane' : legacy === 'insane';
    if (byStars || byLegacy) count += 1;
  }
  for (let id = 1; id <= CLASSIC_SECTOR_COUNT; id++) {
    const byStars = (campaign.classicStarsByDifficulty?.[diff]?.[id] ?? 0) > 0;
    const legacy = campaign.classicHardClears?.[id];
    const byLegacy = diff === 'hard' ? legacy === 'hard' || legacy === 'insane' : legacy === 'insane';
    if (byStars || byLegacy) count += 1;
  }
  return count;
}

function clampStar(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0
    ? Math.min(3, Math.floor(raw))
    : 0;
}

function countAllDifficultyStars(campaign: CampaignData): number {
  let total = 0;
  for (let id = 1; id <= CAMPAIGN_SECTOR_COUNT; id++) {
    total += Math.max(clampStar(campaign.stars?.[id]), clampStar(campaign.starsByDifficulty?.normal?.[id]));
    total += clampStar(campaign.starsByDifficulty?.hard?.[id]);
    total += clampStar(campaign.starsByDifficulty?.insane?.[id]);
  }
  for (let id = 1; id <= CLASSIC_SECTOR_COUNT; id++) {
    total += Math.max(
      clampStar(campaign.classicStars?.[id]),
      clampStar(campaign.classicStarsByDifficulty?.normal?.[id])
    );
    total += clampStar(campaign.classicStarsByDifficulty?.hard?.[id]);
    total += clampStar(campaign.classicStarsByDifficulty?.insane?.[id]);
  }
  return total;
}

export function evaluateContracts(ctx: ContractEvalContext): ContractId[] {
  const already = new Set<ContractId>(sanitizeContracts(ctx.campaign.contracts));
  const newlyUnlocked: ContractId[] = [];
  const grant = (id: ContractId): void => {
    if (!already.has(id)) {
      already.add(id);
      newlyUnlocked.push(id);
    }
  };

  const isClassic = ctx.mode === 'classic';
  const isVictory = ctx.event === 'victory';
  const isCampaign = !isClassic && ctx.sectorId >= 1 && ctx.sectorId <= CAMPAIGN_SECTOR_COUNT;
  const isDaily = ctx.sectorId === DAILY_SECTOR_ID || Boolean(ctx.isDaily);
  const isEndless = !isClassic && ctx.sectorId === 0;
  const totalStars =
    countEarnedCampaignStars(ctx.campaign.stars) + countClassicStars(ctx.campaign.classicStars);

  if (isVictory && (isCampaign || isClassic)) {
    grant('first_clear');
    if (ctx.soldTowersCount === 0) {
      grant('no_sell_clear');
    }
  }
  if (isVictory && ctx.starsEarned >= 3) {
    grant('perfect_defense');
  }
  if (!isClassic && ctx.pathLen >= 50) {
    grant('maze_architect');
  }
  if (ctx.fusionsCount >= 4) {
    grant('fusion_master');
  }
  if (ctx.earlyCalls >= 3) {
    grant('early_bird');
  }
  if ((isEndless && ctx.wave >= 20) || (ctx.campaign.endlessBest || 1) >= 20) {
    grant('endless_survivor');
  }
  if (isVictory && isDaily) {
    grant('daily_commander');
  }
  if (totalStars >= 15) {
    grant('star_collector');
  }
  if (clearedAllCampaignSectors(ctx.campaign.stars)) {
    grant('campaign_veteran');
  }

  // Sprint 6: 10 new contracts
  if ((isVictory && isClassic) || countClearedClassicMaps(ctx.campaign.classicStars) >= 1) {
    grant('classic_first');
  }
  if (clearedAllClassicMaps(ctx.campaign.classicStars)) {
    grant('classic_veteran');
  }
  if (isClassic && (ctx.classicEvolutionsCount ?? 0) >= 3) {
    grant('classic_evolver');
  }
  if (isVictory && ctx.difficulty === 'hard') {
    grant('hard_victory');
  }
  if (isVictory && ctx.difficulty === 'insane') {
    grant('insane_victory');
  }
  if (
    isVictory &&
    (ctx.difficulty === 'hard' || ctx.difficulty === 'insane') &&
    ctx.starsEarned >= 3
  ) {
    grant('flawless_hard');
  }
  if ((ctx.abilitiesUsed ?? 0) >= 4) {
    grant('orbital_commander');
  }
  if (isVictory && (ctx.directivesCount ?? 0) >= 3) {
    grant('directive_strategist');
  }
  if (totalStars >= 35) {
    grant('star_hoarder');
  }
  if ((isEndless && ctx.wave >= 35) || (ctx.campaign.endlessBest || 1) >= 35) {
    grant('endless_legend');
  }

  // Sprint 16: 12 new contracts (total 32)
  const hardClears = countMapsClearedAtDifficulty(ctx.campaign, 'hard');
  const insaneClears = countMapsClearedAtDifficulty(ctx.campaign, 'insane');
  const allDiffStars = countAllDifficultyStars(ctx.campaign);

  if (hardClears >= 5) {
    grant('hard_veteran');
  }
  if (hardClears >= 15) {
    grant('hard_conqueror');
  }
  if (insaneClears >= 5) {
    grant('insane_veteran');
  }
  if (isVictory && ctx.difficulty === 'insane' && ctx.starsEarned >= 3) {
    grant('flawless_insane');
  }
  if (isVictory && ctx.difficulty === 'insane' && Boolean(ctx.isDualBossVictory)) {
    grant('twin_slayer');
  }
  if (allDiffStars >= 75) {
    grant('star_overlord');
  }
  if ((ctx.synergyTriggers ?? 0) >= 10) {
    grant('synergy_novice');
  }
  if ((ctx.synergyTriggers ?? 0) >= 30) {
    grant('synergy_master');
  }
  if (isVictory && isClassic && (ctx.barricadesBuilt ?? 0) >= 2) {
    grant('barricade_warden');
  }
  if (isVictory && isClassic && Boolean(ctx.upgradedEnergyBarricade)) {
    grant('fortress_wall');
  }
  if (isVictory && isClassic && Boolean(ctx.hasHighAndLowGroundTowers)) {
    grant('tactical_terrain');
  }
  if (
    ctx.defeatedBosses?.some(
      (k) =>
        k === 'boss_dread_burrower' ||
        k === 'boss_sky_dreadnought' ||
        k === 'boss_chrono_weaver'
    )
  ) {
    grant('boss_hunter');
  }

  return newlyUnlocked;
}
