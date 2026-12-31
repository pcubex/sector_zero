import { EMP_COOLDOWN_SEC } from './config.ts';
import { sanitizeContracts } from './contracts.ts';
import {
  CAMPAIGN_SECTOR_COUNT,
  CLASSIC_SECTOR_COUNT,
  WALL_REMOVE_COST,
  type CampaignData,
  type ContractId,
  type DifficultyId,
  type DifficultyStarsMap,
  type GameMode,
  type LabAllocations,
  type LabPerkId,
} from './types.ts';

export const LAB_MAX_LEVEL = 3;
export const LAB_LEVEL_COSTS = [1, 2, 3] as const;
export const CONTRACTS_PER_BONUS_STAR = 4;
export const MAX_CONTRACT_BONUS_STARS = 8;

export const DIFFICULTY_LAB_MULTIPLIERS: Record<DifficultyId, number> = {
  normal: 1.0,
  hard: 1.5,
  insane: 2.2,
};

export function getDifficultyLabMultiplier(difficulty: DifficultyId = 'normal'): number {
  return DIFFICULTY_LAB_MULTIPLIERS[difficulty] ?? 1.0;
}

export const LAB_PERK_IDS: readonly LabPerkId[] = [
  'starting_gold',
  'pod_veteran',
  'emp_overclock',
  'salvage_ops',
  'outpost_armor',
  'fusion_yield',
];

export interface LabPerkDef {
  id: LabPerkId;
  icon: string;
  accent: string;
  values: readonly [number, number, number];
}

export const LAB_PERKS: Record<LabPerkId, LabPerkDef> = {
  starting_gold: {
    id: 'starting_gold',
    icon: '◆',
    accent: '#f59e0b',
    values: [10, 20, 35],
  },
  pod_veteran: {
    id: 'pod_veteran',
    icon: '★',
    accent: '#fde047',
    values: [0.1, 0.2, 0.3],
  },
  emp_overclock: {
    id: 'emp_overclock',
    icon: '⚡',
    accent: '#38bdf8',
    values: [0.12, 0.24, 0.35],
  },
  salvage_ops: {
    id: 'salvage_ops',
    icon: '⚙',
    accent: '#94a3b8',
    values: [1, 2, 3],
  },
  outpost_armor: {
    id: 'outpost_armor',
    icon: '⛨',
    accent: '#22c55e',
    values: [2, 4, 6],
  },
  fusion_yield: {
    id: 'fusion_yield',
    icon: '◈',
    accent: '#fb923c',
    values: [6, 12, 20],
  },
};

export interface LabBonuses {
  startingGoldBonus: number;
  podVeteranChance: number;
  empCooldownReduction: number;
  wallRemoveDiscount: number;
  sellRefundBonus: number;
  maxLivesBonus: number;
  fusionGoldBonus: number;
}

const SELL_REFUND_BONUSES: readonly [number, number, number] = [0.05, 0.1, 0.15];

export function isLabPerkId(val: unknown): val is LabPerkId {
  return typeof val === 'string' && LAB_PERK_IDS.includes(val as LabPerkId);
}

export function getMazeStarsTotal(stars: Record<number, number> | undefined): number {
  let total = 0;
  if (stars && typeof stars === 'object') {
    for (let id = 1; id <= CAMPAIGN_SECTOR_COUNT; id++) {
      const raw = stars[id];
      if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
        total += Math.min(3, Math.floor(raw));
      }
    }
  }
  return total;
}

export function getClassicStarsTotal(classicStars: Record<number, number> | undefined): number {
  let total = 0;
  if (classicStars && typeof classicStars === 'object') {
    for (let id = 1; id <= CLASSIC_SECTOR_COUNT; id++) {
      const raw = classicStars[id];
      if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
        total += Math.min(3, Math.floor(raw));
      }
    }
  }
  return total;
}

export function getEarnedStarsTotal(
  stars: Record<number, number> | undefined,
  classicStars?: Record<number, number> | undefined
): number {
  return getMazeStarsTotal(stars) + getClassicStarsTotal(classicStars);
}

export function getContractBonusStars(contracts?: readonly ContractId[]): number {
  const count = sanitizeContracts(contracts).length;
  return Math.min(MAX_CONTRACT_BONUS_STARS, Math.floor(count / CONTRACTS_PER_BONUS_STAR));
}

export const MAX_AD_BONUS_STARS = 99;
export const MAX_WEEKLY_BONUS_STARS = 99;

export function getAdBonusStars(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(MAX_AD_BONUS_STARS, Math.floor(raw));
}

export function getWeeklyBonusStars(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(MAX_WEEKLY_BONUS_STARS, Math.floor(raw));
}

export function getMazeStarsForDifficulty(
  campaign: Pick<CampaignData, 'stars' | 'starsByDifficulty'>,
  difficulty: DifficultyId = 'normal'
): Record<number, number> {
  const fromDiff = campaign.starsByDifficulty?.[difficulty];
  if (difficulty === 'normal') {
    const out: Record<number, number> = {};
    for (let id = 1; id <= CAMPAIGN_SECTOR_COUNT; id++) {
      const a = campaign.stars?.[id];
      const b = fromDiff?.[id];
      const best = Math.max(
        typeof a === 'number' && Number.isFinite(a) && a > 0 ? Math.min(3, Math.floor(a)) : 0,
        typeof b === 'number' && Number.isFinite(b) && b > 0 ? Math.min(3, Math.floor(b)) : 0
      );
      if (best > 0) out[id] = best;
    }
    return out;
  }
  const out: Record<number, number> = {};
  if (fromDiff && typeof fromDiff === 'object') {
    for (let id = 1; id <= CAMPAIGN_SECTOR_COUNT; id++) {
      const raw = fromDiff[id];
      if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
        out[id] = Math.min(3, Math.floor(raw));
      }
    }
  }
  return out;
}

export function getClassicStarsForDifficulty(
  campaign: Pick<CampaignData, 'classicStars' | 'classicStarsByDifficulty'>,
  difficulty: DifficultyId = 'normal'
): Record<number, number> {
  const fromDiff = campaign.classicStarsByDifficulty?.[difficulty];
  if (difficulty === 'normal') {
    const out: Record<number, number> = {};
    for (let id = 1; id <= CLASSIC_SECTOR_COUNT; id++) {
      const a = campaign.classicStars?.[id];
      const b = fromDiff?.[id];
      const best = Math.max(
        typeof a === 'number' && Number.isFinite(a) && a > 0 ? Math.min(3, Math.floor(a)) : 0,
        typeof b === 'number' && Number.isFinite(b) && b > 0 ? Math.min(3, Math.floor(b)) : 0
      );
      if (best > 0) out[id] = best;
    }
    return out;
  }
  const out: Record<number, number> = {};
  if (fromDiff && typeof fromDiff === 'object') {
    for (let id = 1; id <= CLASSIC_SECTOR_COUNT; id++) {
      const raw = fromDiff[id];
      if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
        out[id] = Math.min(3, Math.floor(raw));
      }
    }
  }
  return out;
}

export function getMapStars(
  campaign: Pick<
    CampaignData,
    'stars' | 'classicStars' | 'starsByDifficulty' | 'classicStarsByDifficulty'
  >,
  mode: GameMode,
  mapId: number,
  difficulty: DifficultyId = 'normal'
): number {
  const map =
    mode === 'classic'
      ? getClassicStarsForDifficulty(campaign, difficulty)
      : getMazeStarsForDifficulty(campaign, difficulty);
  return map[mapId] ?? 0;
}

export function getModeStarsTotalForDifficulty(
  campaign: Pick<
    CampaignData,
    'stars' | 'classicStars' | 'starsByDifficulty' | 'classicStarsByDifficulty'
  >,
  mode: GameMode,
  difficulty: DifficultyId = 'normal'
): number {
  if (mode === 'classic') {
    return getClassicStarsTotal(getClassicStarsForDifficulty(campaign, difficulty));
  }
  return getMazeStarsTotal(getMazeStarsForDifficulty(campaign, difficulty));
}

export function getLabPointsFromDifficultyStars(
  campaign: Pick<
    CampaignData,
    'stars' | 'classicStars' | 'starsByDifficulty' | 'classicStarsByDifficulty'
  >
): number {
  const normalStars =
    getModeStarsTotalForDifficulty(campaign, 'maze', 'normal') +
    getModeStarsTotalForDifficulty(campaign, 'classic', 'normal');
  const hardStars =
    getModeStarsTotalForDifficulty(campaign, 'maze', 'hard') +
    getModeStarsTotalForDifficulty(campaign, 'classic', 'hard');
  const insaneStars =
    getModeStarsTotalForDifficulty(campaign, 'maze', 'insane') +
    getModeStarsTotalForDifficulty(campaign, 'classic', 'insane');
  return Math.round(
    normalStars * DIFFICULTY_LAB_MULTIPLIERS.normal +
      hardStars * DIFFICULTY_LAB_MULTIPLIERS.hard +
      insaneStars * DIFFICULTY_LAB_MULTIPLIERS.insane
  );
}

export function getTotalLabStarBudget(
  campaign: Pick<
    CampaignData,
    | 'stars'
    | 'classicStars'
    | 'starsByDifficulty'
    | 'classicStarsByDifficulty'
    | 'contracts'
    | 'adBonusStars'
    | 'weeklyBonusStars'
  >
): number {
  return (
    getLabPointsFromDifficultyStars(campaign) +
    getContractBonusStars(campaign.contracts) +
    getAdBonusStars(campaign.adBonusStars) +
    getWeeklyBonusStars(campaign.weeklyBonusStars)
  );
}

export function getPerkLevel(lab: LabAllocations | undefined, perkId: LabPerkId): number {
  if (!lab) return 0;
  const raw = lab[perkId];
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(LAB_MAX_LEVEL, Math.floor(raw));
}

export function getPerkNextCost(level: number): number | null {
  if (level < 0 || level >= LAB_MAX_LEVEL) return null;
  return LAB_LEVEL_COSTS[level];
}

export function getPerkSpentStars(level: number): number {
  const clamped = Math.max(0, Math.min(LAB_MAX_LEVEL, Math.floor(level)));
  let sum = 0;
  for (let i = 0; i < clamped; i++) sum += LAB_LEVEL_COSTS[i];
  return sum;
}

export function getSpentStars(lab: LabAllocations | undefined): number {
  if (!lab) return 0;
  let sum = 0;
  for (const id of LAB_PERK_IDS) {
    sum += getPerkSpentStars(getPerkLevel(lab, id));
  }
  return sum;
}

export function getAvailableStars(campaign: CampaignData): number {
  return Math.max(0, getTotalLabStarBudget(campaign) - getSpentStars(campaign.lab));
}

export function sanitizeLabAllocations(
  lab: LabAllocations | undefined,
  earnedStars: number
): LabAllocations {
  const clean: LabAllocations = {};
  if (!lab || typeof lab !== 'object') return clean;
  for (const id of LAB_PERK_IDS) {
    const lv = getPerkLevel(lab, id);
    if (lv > 0) clean[id] = lv;
  }
  const budget = Math.max(0, Math.floor(earnedStars));
  let spent = getSpentStars(clean);
  if (spent > budget) {
    for (let i = LAB_PERK_IDS.length - 1; i >= 0 && spent > budget; i--) {
      const id = LAB_PERK_IDS[i];
      while ((clean[id] ?? 0) > 0 && spent > budget) {
        const cur = clean[id]!;
        spent -= LAB_LEVEL_COSTS[cur - 1];
        if (cur - 1 <= 0) delete clean[id];
        else clean[id] = cur - 1;
      }
    }
  }
  return clean;
}

export function canUpgradeLabPerk(campaign: CampaignData, perkId: LabPerkId): boolean {
  const lv = getPerkLevel(campaign.lab, perkId);
  const cost = getPerkNextCost(lv);
  if (cost === null) return false;
  return getAvailableStars(campaign) >= cost;
}

function cloneDifficultyStarsMap(map: DifficultyStarsMap | undefined): DifficultyStarsMap | undefined {
  if (!map) return undefined;
  const out: DifficultyStarsMap = {};
  for (const diff of ['normal', 'hard', 'insane'] as const) {
    const entry = map[diff];
    if (entry && Object.keys(entry).length > 0) {
      out[diff] = { ...entry };
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function upgradeLabPerk(
  campaign: CampaignData,
  perkId: LabPerkId,
  nowMs = Date.now()
): CampaignData | null {
  if (!canUpgradeLabPerk(campaign, perkId)) return null;
  const totalBudget = getTotalLabStarBudget(campaign);
  const nextLab = sanitizeLabAllocations(campaign.lab, totalBudget);
  const nextLv = getPerkLevel(nextLab, perkId) + 1;
  nextLab[perkId] = nextLv;
  const starsByDifficulty = cloneDifficultyStarsMap(campaign.starsByDifficulty);
  const classicStarsByDifficulty = cloneDifficultyStarsMap(campaign.classicStarsByDifficulty);
  const result: CampaignData = {
    stars: { ...campaign.stars },
    endlessBest: campaign.endlessBest || 1,
    lab: nextLab,
    labUpdatedAt: nowMs,
    updatedAt: nowMs,
    ...(campaign.dailyBest ? { dailyBest: { ...campaign.dailyBest } } : {}),
    ...(campaign.weeklyProgress ? { weeklyProgress: { ...campaign.weeklyProgress } } : {}),
    ...(getWeeklyBonusStars(campaign.weeklyBonusStars) > 0
      ? { weeklyBonusStars: getWeeklyBonusStars(campaign.weeklyBonusStars) }
      : {}),
    ...(campaign.contracts && campaign.contracts.length > 0
      ? { contracts: campaign.contracts.slice() }
      : {}),
    ...(campaign.difficultyClears && Object.keys(campaign.difficultyClears).length > 0
      ? { difficultyClears: { ...campaign.difficultyClears } }
      : {}),
    ...(campaign.classicStars && Object.keys(campaign.classicStars).length > 0
      ? { classicStars: { ...campaign.classicStars } }
      : {}),
    ...(campaign.classicHardClears && Object.keys(campaign.classicHardClears).length > 0
      ? { classicHardClears: { ...campaign.classicHardClears } }
      : {}),
    ...(starsByDifficulty ? { starsByDifficulty } : {}),
    ...(classicStarsByDifficulty ? { classicStarsByDifficulty } : {}),
    ...(getAdBonusStars(campaign.adBonusStars) > 0
      ? { adBonusStars: getAdBonusStars(campaign.adBonusStars) }
      : {}),
  };
  return result;
}

export function respecLab(campaign: CampaignData, nowMs = Date.now()): CampaignData {
  const starsByDifficulty = cloneDifficultyStarsMap(campaign.starsByDifficulty);
  const classicStarsByDifficulty = cloneDifficultyStarsMap(campaign.classicStarsByDifficulty);
  return {
    stars: { ...campaign.stars },
    endlessBest: campaign.endlessBest || 1,
    lab: {},
    labUpdatedAt: nowMs,
    updatedAt: nowMs,
    ...(campaign.dailyBest ? { dailyBest: { ...campaign.dailyBest } } : {}),
    ...(campaign.weeklyProgress ? { weeklyProgress: { ...campaign.weeklyProgress } } : {}),
    ...(getWeeklyBonusStars(campaign.weeklyBonusStars) > 0
      ? { weeklyBonusStars: getWeeklyBonusStars(campaign.weeklyBonusStars) }
      : {}),
    ...(campaign.contracts && campaign.contracts.length > 0
      ? { contracts: campaign.contracts.slice() }
      : {}),
    ...(campaign.difficultyClears && Object.keys(campaign.difficultyClears).length > 0
      ? { difficultyClears: { ...campaign.difficultyClears } }
      : {}),
    ...(campaign.classicStars && Object.keys(campaign.classicStars).length > 0
      ? { classicStars: { ...campaign.classicStars } }
      : {}),
    ...(campaign.classicHardClears && Object.keys(campaign.classicHardClears).length > 0
      ? { classicHardClears: { ...campaign.classicHardClears } }
      : {}),
    ...(starsByDifficulty ? { starsByDifficulty } : {}),
    ...(classicStarsByDifficulty ? { classicStarsByDifficulty } : {}),
    ...(getAdBonusStars(campaign.adBonusStars) > 0
      ? { adBonusStars: getAdBonusStars(campaign.adBonusStars) }
      : {}),
  };
}

export function computeLabBonuses(lab: LabAllocations | undefined): LabBonuses {
  const goldLv = getPerkLevel(lab, 'starting_gold');
  const vetLv = getPerkLevel(lab, 'pod_veteran');
  const empLv = getPerkLevel(lab, 'emp_overclock');
  const salvLv = getPerkLevel(lab, 'salvage_ops');
  const armorLv = getPerkLevel(lab, 'outpost_armor');
  const fuseLv = getPerkLevel(lab, 'fusion_yield');

  return {
    startingGoldBonus: goldLv > 0 ? LAB_PERKS.starting_gold.values[goldLv - 1] : 0,
    podVeteranChance: vetLv > 0 ? LAB_PERKS.pod_veteran.values[vetLv - 1] : 0,
    empCooldownReduction: empLv > 0 ? LAB_PERKS.emp_overclock.values[empLv - 1] : 0,
    wallRemoveDiscount: salvLv > 0 ? LAB_PERKS.salvage_ops.values[salvLv - 1] : 0,
    sellRefundBonus: salvLv > 0 ? SELL_REFUND_BONUSES[salvLv - 1] : 0,
    maxLivesBonus: armorLv > 0 ? LAB_PERKS.outpost_armor.values[armorLv - 1] : 0,
    fusionGoldBonus: fuseLv > 0 ? LAB_PERKS.fusion_yield.values[fuseLv - 1] : 0,
  };
}

export function getEffectiveWallRemoveCost(bonuses: LabBonuses): number {
  return Math.max(0, WALL_REMOVE_COST - bonuses.wallRemoveDiscount);
}

export function getEffectiveEmpCooldown(bonuses: LabBonuses): number {
  return Math.max(1, Math.round(EMP_COOLDOWN_SEC * (1 - bonuses.empCooldownReduction)));
}
