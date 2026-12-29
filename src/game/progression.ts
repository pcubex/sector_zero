import { CLASSIC_MAPS } from './classic.ts';
import {
  getClassicStarsForDifficulty,
  getEarnedStarsTotal,
  getMapStars,
  getMazeStarsForDifficulty,
  getModeStarsTotalForDifficulty,
} from './meta.ts';
import type { CampaignData, DifficultyId } from './types.ts';

export const DIFFICULTY_UNLOCK_STARS: Record<DifficultyId, number> = {
  normal: 0,
  hard: 0,
  insane: 0,
};

/**
 * Mode-star bypass thresholds indexed by sorted position 0..19 (C1..C20).
 * null means unlock only by clearing the previous map (or already cleared).
 */
export const CLASSIC_STAR_UNLOCK_THRESHOLDS: readonly (number | null)[] = [
  0,
  null,
  5,
  7,
  10,
  12,
  15,
  17,
  20,
  22,
  25,
  28,
  31,
  34,
  37,
  40,
  43,
  46,
  49,
  52,
];

/**
 * Mode-star bypass thresholds indexed by sectorId - 1 (S1..S15).
 * null means unlock only by clearing the previous sector (or already cleared).
 */
export const MAZE_STAR_UNLOCK_THRESHOLDS: readonly (number | null)[] = [
  0,
  null,
  5,
  7,
  10,
  12,
  15,
  17,
  20,
  22,
  25,
  28,
  31,
  34,
  37,
];

export interface DifficultyLockStatus {
  unlocked: boolean;
  requiredStars: number;
  missingStars: number;
  earnedStars: number;
}

export interface LevelLockStatus {
  unlocked: boolean;
  prevCode: string | null;
  requiredModeStars: number | null;
  earnedModeStars: number;
  requiredDifficulty?: DifficultyId | null;
  mapCode?: string;
}

export function isUnlockAllEnabled(search?: string): boolean {
  const raw =
    typeof search === 'string'
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  if (!raw) return false;
  const params = new URLSearchParams(raw);
  const val = params.get('unlockAll');
  if (!val) return false;
  const lower = val.trim().toLowerCase();
  return lower === '1' || lower === 'true';
}

export function getDifficultyLockStatus(
  difficulty: DifficultyId,
  campaign: CampaignData,
  _unlockAll = false
): DifficultyLockStatus {
  const earnedStars = getEarnedStarsTotal(campaign.stars, campaign.classicStars);
  const requiredStars = DIFFICULTY_UNLOCK_STARS[difficulty] ?? 0;
  return {
    unlocked: true,
    requiredStars,
    missingStars: 0,
    earnedStars,
  };
}

export function resolveUnlockedDifficulty(
  preferred: DifficultyId,
  campaign: CampaignData,
  unlockAll = false
): DifficultyId {
  return getDifficultyLockStatus(preferred, campaign, unlockAll).unlocked ? preferred : 'normal';
}

export function getClassicMapLockStatus(
  mapId: number,
  campaign: CampaignData,
  unlockAll = false,
  difficulty: DifficultyId = 'normal'
): LevelLockStatus {
  const idx = CLASSIC_MAPS.findIndex((m) => m.id === mapId);
  const mapCode = idx >= 0 ? CLASSIC_MAPS[idx].code : `C${mapId}`;
  const earnedModeStars = getModeStarsTotalForDifficulty(campaign, 'classic', difficulty);

  if (difficulty === 'hard' || difficulty === 'insane') {
    const requiredDifficulty: DifficultyId = difficulty === 'hard' ? 'normal' : 'hard';
    const prevDiffCleared = getMapStars(campaign, 'classic', mapId, requiredDifficulty) >= 1;
    const alreadyCleared = getMapStars(campaign, 'classic', mapId, difficulty) >= 1;
    return {
      unlocked: unlockAll || prevDiffCleared || alreadyCleared,
      prevCode: null,
      requiredModeStars: null,
      earnedModeStars,
      requiredDifficulty,
      mapCode,
    };
  }

  if (idx <= 0) {
    return {
      unlocked: true,
      prevCode: null,
      requiredModeStars: 0,
      earnedModeStars,
      requiredDifficulty: null,
      mapCode,
    };
  }
  const normalStars = getClassicStarsForDifficulty(campaign, 'normal');
  const prev = CLASSIC_MAPS[idx - 1];
  const requiredModeStars = CLASSIC_STAR_UNLOCK_THRESHOLDS[idx] ?? null;
  const alreadyCleared = (normalStars[mapId] ?? 0) > 0;
  const prevCleared = (normalStars[prev.id] ?? 0) > 0;
  const starBypass = requiredModeStars !== null && earnedModeStars >= requiredModeStars;
  return {
    unlocked: unlockAll || alreadyCleared || prevCleared || starBypass,
    prevCode: prev.code,
    requiredModeStars,
    earnedModeStars,
    requiredDifficulty: null,
    mapCode,
  };
}

export function getMazeSectorLockStatus(
  sectorId: number,
  campaign: CampaignData,
  unlockAll = false,
  difficulty: DifficultyId = 'normal'
): LevelLockStatus {
  const mapCode = `S${sectorId}`;
  const earnedModeStars = getModeStarsTotalForDifficulty(campaign, 'maze', difficulty);

  if (difficulty === 'hard' || difficulty === 'insane') {
    const requiredDifficulty: DifficultyId = difficulty === 'hard' ? 'normal' : 'hard';
    const prevDiffCleared = getMapStars(campaign, 'maze', sectorId, requiredDifficulty) >= 1;
    const alreadyCleared = getMapStars(campaign, 'maze', sectorId, difficulty) >= 1;
    return {
      unlocked: unlockAll || prevDiffCleared || alreadyCleared,
      prevCode: null,
      requiredModeStars: null,
      earnedModeStars,
      requiredDifficulty,
      mapCode,
    };
  }

  if (sectorId <= 1) {
    return {
      unlocked: true,
      prevCode: null,
      requiredModeStars: 0,
      earnedModeStars,
      requiredDifficulty: null,
      mapCode,
    };
  }
  const normalStars = getMazeStarsForDifficulty(campaign, 'normal');
  const prevId = sectorId - 1;
  const prevCode = `S${prevId}`;
  const requiredModeStars = MAZE_STAR_UNLOCK_THRESHOLDS[sectorId - 1] ?? null;
  const alreadyCleared = (normalStars[sectorId] ?? 0) > 0;
  const prevCleared = (normalStars[prevId] ?? 0) > 0;
  const starBypass = requiredModeStars !== null && earnedModeStars >= requiredModeStars;
  return {
    unlocked: unlockAll || alreadyCleared || prevCleared || starBypass,
    prevCode,
    requiredModeStars,
    earnedModeStars,
    requiredDifficulty: null,
    mapCode,
  };
}
