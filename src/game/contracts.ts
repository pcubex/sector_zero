import {
  CAMPAIGN_SECTOR_COUNT,
  CLASSIC_SECTOR_COUNT,
  DAILY_SECTOR_ID,
  type CampaignData,
  type ContractId,
  type GameMode,
} from './types.ts';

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
];

export interface ContractDef {
  id: ContractId;
  icon: string;
  accent: string;
}

export const CONTRACT_DEFS: Record<ContractId, ContractDef> = {
  first_clear: { id: 'first_clear', icon: '★', accent: '#f59e0b' },
  perfect_defense: { id: 'perfect_defense', icon: '⛨', accent: '#22c55e' },
  maze_architect: { id: 'maze_architect', icon: '▙', accent: '#38bdf8' },
  fusion_master: { id: 'fusion_master', icon: '◈', accent: '#fb923c' },
  no_sell_clear: { id: 'no_sell_clear', icon: '◆', accent: '#fde047' },
  early_bird: { id: 'early_bird', icon: '»', accent: '#f97316' },
  endless_survivor: { id: 'endless_survivor', icon: '∞', accent: '#ef4444' },
  daily_commander: { id: 'daily_commander', icon: '◎', accent: '#38bdf8' },
  star_collector: { id: 'star_collector', icon: '✦', accent: '#eab308' },
  campaign_veteran: { id: 'campaign_veteran', icon: '♛', accent: '#a78bfa' },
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

function clearedAllCampaignSectors(stars: Record<number, number> | undefined): boolean {
  if (!stars || typeof stars !== 'object') return false;
  for (let id = 1; id <= CAMPAIGN_SECTOR_COUNT; id++) {
    if (!stars[id] || stars[id] <= 0) return false;
  }
  return true;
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
  const isDaily = !isClassic && ctx.sectorId === DAILY_SECTOR_ID;
  const isEndless = !isClassic && ctx.sectorId === 0;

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
  if (
    countEarnedCampaignStars(ctx.campaign.stars) +
      countClassicStars(ctx.campaign.classicStars) >=
    15
  ) {
    grant('star_collector');
  }
  if (clearedAllCampaignSectors(ctx.campaign.stars)) {
    grant('campaign_veteran');
  }

  return newlyUnlocked;
}
