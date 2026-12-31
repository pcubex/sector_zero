import { ABILITY_IDS, DEFAULT_ABILITY_LOADOUT, isAbilityId, sanitizeAbilityLoadout } from './abilities.ts';
import { isCrazyGamesSdkActive, type AdsWindowLike } from './ads.ts';
import { mergeContracts, sanitizeContracts } from './contracts.ts';
import { isValidUtcDateString } from './daily.ts';
import { DIRECTIVE_IDS } from './directives.ts';
import { BOSS_KINDS, isThreatKind } from './enemies.ts';
import {
  LAB_PERK_IDS,
  getAdBonusStars,
  getPerkLevel,
  getSpentStars,
  getTotalLabStarBudget,
  getWeeklyBonusStars,
  respecLab as respecLabData,
  sanitizeLabAllocations,
  upgradeLabPerk as upgradeLabPerkData,
} from './meta.ts';
import type { CloudStorageLike } from './telegram.ts';
import {
  applyWeeklyStageClear,
  isValidIsoWeekKey,
  mergeWeeklyProgress,
  sanitizeWeeklyProgress,
  weeklyProgressEqual,
} from './weekly.ts';
import {
  ABILITY_LOADOUT_KEY,
  AUTO_WAVE_KEY,
  CAMPAIGN_KEY,
  CAMPAIGN_SECTOR_COUNT,
  CLASSIC_SECTOR_COUNT,
  COLS,
  DAILY_SECTOR_ID,
  DIFFICULTY_KEY,
  LEGACY_CAMPAIGN_KEY,
  LEGACY_MISSION_SAVE_KEY,
  MAX_LIVES,
  MISSION_SAVE_KEY,
  PREFERRED_MODE_KEY,
  ROWS,
  SEEN_THREATS_KEY,
  SYNC_META_KEY,
  TUTORIAL_DONE_KEY,
  WEEKLY_SECTOR_ID,
  type AbilityId,
  type AbilityLoadout,
  type BaseElement,
  type BossKind,
  type CampaignData,
  type CellValue,
  type ContractId,
  type DailyBestRecord,
  type DifficultyId,
  type DifficultyStarsMap,
  type DirectiveId,
  type GameMode,
  type GamePhase,
  type GameSpeed,
  type HardClearTier,
  type LabAllocations,
  type LabPerkId,
  type SavedBarricade,
  type SavedMission,
  type SavedTower,
  type TargetPriority,
  type ThreatKind,
  type TowerId,
  type WeeklyProgressRecord,
} from './types.ts';

export const CLOUD_VALUE_LIMIT = 4096;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type CloudSyncState = 'local' | 'syncing' | 'synced' | 'offline';

interface SyncMeta {
  missionClearedAt?: number;
  resetAt?: number;
}

type CompactTowerTuple =
  | [number, number, TowerId, number, 0 | 1, TargetPriority]
  | [number, number, TowerId, number, 0 | 1, TargetPriority, number, number];

interface CompactMissionV2 {
  v: 2;
  s: number;
  m?: 1;
  p: GamePhase;
  w: number;
  l: number;
  g: number;
  k: number;
  sp: GameSpeed;
  gr: string;
  t: CompactTowerTuple[];
  dq: BaseElement[];
  di: number;
  u: number;
  fc?: number;
  td?: number;
  dp?: number;
  ml?: number;
  dr?: number[];
  pd?: number[];
  ec?: number;
  dl?: number[];
  dd?: string;
  ww?: string;
  ws?: 0 | 1 | 2;
  sc?: number;
  df?: 1 | 2;
  ab?: [number, number];
  ac?: [number, number];
  rv?: 1;
  au?: number;
  ce?: number;
  br?: Array<[number, number, 0 | 1 | 2, number]>;
  bc?: number;
  st?: number;
  bb?: number;
  be?: 1;
  db?: number[];
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch (_err) {
    return null;
  }
}

export function sanitizeDailyBest(raw: unknown): DailyBestRecord | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<DailyBestRecord>;
  if (!isValidUtcDateString(r.date)) return undefined;
  const wave = typeof r.wave === 'number' && Number.isFinite(r.wave) ? Math.max(0, Math.floor(r.wave)) : 0;
  const stars =
    typeof r.stars === 'number' && Number.isFinite(r.stars)
      ? Math.max(0, Math.min(3, Math.floor(r.stars)))
      : 0;
  const pathLen =
    typeof r.pathLen === 'number' && Number.isFinite(r.pathLen) ? Math.max(0, Math.floor(r.pathLen)) : 0;
  return { date: r.date, wave, stars, pathLen };
}

export function isBetterDailyBest(candidate: DailyBestRecord, current: DailyBestRecord | undefined): boolean {
  if (!current) return true;
  if (candidate.date > current.date) return true;
  if (candidate.date < current.date) return false;
  if (candidate.stars !== current.stars) return candidate.stars > current.stars;
  if (candidate.wave !== current.wave) return candidate.wave > current.wave;
  return candidate.pathLen > current.pathLen;
}

function dailyBestEqual(a: DailyBestRecord | undefined, b: DailyBestRecord | undefined): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return a.date === b.date && a.wave === b.wave && a.stars === b.stars && a.pathLen === b.pathLen;
}

function contractsEqual(a: readonly ContractId[] | undefined, b: readonly ContractId[] | undefined): boolean {
  const ca = sanitizeContracts(a);
  const cb = sanitizeContracts(b);
  if (ca.length !== cb.length) return false;
  for (let i = 0; i < ca.length; i++) {
    if (ca[i] !== cb[i]) return false;
  }
  return true;
}

export function sanitizeDifficultyClears(raw: unknown): Record<number, HardClearTier> {
  const out: Record<number, HardClearTier> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(k);
    if (!Number.isInteger(id) || id < 1 || id > CAMPAIGN_SECTOR_COUNT) continue;
    if (v === 'hard' || v === 'insane') {
      out[id] = v;
    }
  }
  return out;
}

export function sanitizeMazeStars(raw: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(k);
    if (!Number.isInteger(id) || id < 1 || id > CAMPAIGN_SECTOR_COUNT) continue;
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[id] = Math.min(3, Math.floor(v));
    }
  }
  return out;
}

export function sanitizeClassicStars(raw: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(k);
    if (!Number.isInteger(id) || id < 1 || id > CLASSIC_SECTOR_COUNT) continue;
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[id] = Math.min(3, Math.floor(v));
    }
  }
  return out;
}

const STAR_DIFFICULTIES: readonly DifficultyId[] = ['normal', 'hard', 'insane'];

export function sanitizeDifficultyStarsMap(
  raw: unknown,
  legacyNormal: Record<number, number> | undefined,
  maxId: number
): DifficultyStarsMap {
  const sanitizeBucket = (bucket: unknown): Record<number, number> => {
    const out: Record<number, number> = {};
    if (!bucket || typeof bucket !== 'object') return out;
    for (const [k, v] of Object.entries(bucket as Record<string, unknown>)) {
      const id = Number(k);
      if (!Number.isInteger(id) || id < 1 || id > maxId) continue;
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[id] = Math.min(3, Math.floor(v));
      }
    }
    return out;
  };

  const out: DifficultyStarsMap = {};
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const normalBucket = sanitizeBucket(src.normal);
  const legacyBucket = sanitizeBucket(legacyNormal);
  for (const [k, v] of Object.entries(legacyBucket)) {
    const id = Number(k);
    normalBucket[id] = Math.max(normalBucket[id] || 0, v);
  }
  if (Object.keys(normalBucket).length > 0) {
    out.normal = normalBucket;
  }
  for (const diff of ['hard', 'insane'] as const) {
    const bucket = sanitizeBucket(src[diff]);
    if (Object.keys(bucket).length > 0) {
      out[diff] = bucket;
    }
  }
  return out;
}

export function mergeDifficultyStarsMaps(
  a: DifficultyStarsMap | undefined,
  b: DifficultyStarsMap | undefined,
  maxId: number
): DifficultyStarsMap {
  const ca = sanitizeDifficultyStarsMap(a, undefined, maxId);
  const cb = sanitizeDifficultyStarsMap(b, undefined, maxId);
  const out: DifficultyStarsMap = {};
  for (const diff of STAR_DIFFICULTIES) {
    const ba = ca[diff] ?? {};
    const bb = cb[diff] ?? {};
    const merged: Record<number, number> = {};
    const ids = new Set([...Object.keys(ba), ...Object.keys(bb)]);
    for (const k of ids) {
      const id = Number(k);
      const best = Math.max(ba[id] || 0, bb[id] || 0);
      if (best > 0) merged[id] = best;
    }
    if (Object.keys(merged).length > 0) {
      out[diff] = merged;
    }
  }
  return out;
}

function hasAnyDifficultyStars(map: DifficultyStarsMap | undefined): boolean {
  if (!map) return false;
  for (const diff of STAR_DIFFICULTIES) {
    const bucket = map[diff];
    if (bucket && Object.keys(bucket).length > 0) return true;
  }
  return false;
}

function difficultyStarsEqual(
  a: DifficultyStarsMap | undefined,
  b: DifficultyStarsMap | undefined,
  maxId: number
): boolean {
  const ca = sanitizeDifficultyStarsMap(a, undefined, maxId);
  const cb = sanitizeDifficultyStarsMap(b, undefined, maxId);
  for (const diff of STAR_DIFFICULTIES) {
    const ba = ca[diff] ?? {};
    const bb = cb[diff] ?? {};
    const keys = new Set([...Object.keys(ba), ...Object.keys(bb)]);
    for (const k of keys) {
      const id = Number(k);
      if ((ba[id] || 0) !== (bb[id] || 0)) return false;
    }
  }
  return true;
}

export function sanitizeClassicHardClears(raw: unknown): Record<number, HardClearTier> {
  const out: Record<number, HardClearTier> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(k);
    if (!Number.isInteger(id) || id < 1 || id > CLASSIC_SECTOR_COUNT) continue;
    if (v === 'hard' || v === 'insane') {
      out[id] = v;
    }
  }
  return out;
}

export function mergeDifficultyClears(
  a: Record<number, HardClearTier> | undefined,
  b: Record<number, HardClearTier> | undefined
): Record<number, HardClearTier> {
  const ca = sanitizeDifficultyClears(a);
  const cb = sanitizeDifficultyClears(b);
  const out: Record<number, HardClearTier> = { ...ca };
  for (const [k, v] of Object.entries(cb)) {
    const id = Number(k);
    if (v === 'insane' || out[id] !== 'insane') {
      out[id] = v;
    }
  }
  return out;
}

export function mergeClassicHardClears(
  a: Record<number, HardClearTier> | undefined,
  b: Record<number, HardClearTier> | undefined
): Record<number, HardClearTier> {
  const ca = sanitizeClassicHardClears(a);
  const cb = sanitizeClassicHardClears(b);
  const out: Record<number, HardClearTier> = { ...ca };
  for (const [k, v] of Object.entries(cb)) {
    const id = Number(k);
    if (v === 'insane' || out[id] !== 'insane') {
      out[id] = v;
    }
  }
  return out;
}

function difficultyClearsEqual(
  a: Record<number, HardClearTier> | undefined,
  b: Record<number, HardClearTier> | undefined
): boolean {
  const ca = sanitizeDifficultyClears(a);
  const cb = sanitizeDifficultyClears(b);
  const keys = new Set([...Object.keys(ca), ...Object.keys(cb)]);
  for (const k of keys) {
    const id = Number(k);
    if (ca[id] !== cb[id]) return false;
  }
  return true;
}

function classicHardClearsEqual(
  a: Record<number, HardClearTier> | undefined,
  b: Record<number, HardClearTier> | undefined
): boolean {
  const ca = sanitizeClassicHardClears(a);
  const cb = sanitizeClassicHardClears(b);
  const keys = new Set([...Object.keys(ca), ...Object.keys(cb)]);
  for (const k of keys) {
    const id = Number(k);
    if (ca[id] !== cb[id]) return false;
  }
  return true;
}

function sanitizeCampaignObject(parsed: Partial<CampaignData>): CampaignData {
  const legacyStars = sanitizeMazeStars(parsed.stars);
  const cleanStarsByDiff = sanitizeDifficultyStarsMap(
    parsed.starsByDifficulty,
    legacyStars,
    CAMPAIGN_SECTOR_COUNT
  );
  const stars = cleanStarsByDiff.normal ? { ...cleanStarsByDiff.normal } : {};

  const legacyClassicStars = sanitizeClassicStars(parsed.classicStars);
  const cleanClassicStarsByDiff = sanitizeDifficultyStarsMap(
    parsed.classicStarsByDifficulty,
    legacyClassicStars,
    CLASSIC_SECTOR_COUNT
  );
  const cleanClassicStars = cleanClassicStarsByDiff.normal
    ? { ...cleanClassicStarsByDiff.normal }
    : {};

  const cleanClassicHardClears = sanitizeClassicHardClears(parsed.classicHardClears);
  const result: CampaignData = {
    stars,
    endlessBest: Number.isFinite(parsed.endlessBest) ? Math.max(1, parsed.endlessBest as number) : 1,
  };
  if (typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)) {
    result.updatedAt = parsed.updatedAt;
  }
  if (typeof parsed.resetAt === 'number' && Number.isFinite(parsed.resetAt)) {
    result.resetAt = parsed.resetAt;
  }
  if (Object.keys(cleanClassicStars).length > 0) {
    result.classicStars = cleanClassicStars;
  }
  if (hasAnyDifficultyStars(cleanStarsByDiff)) {
    result.starsByDifficulty = cleanStarsByDiff;
  }
  if (hasAnyDifficultyStars(cleanClassicStarsByDiff)) {
    result.classicStarsByDifficulty = cleanClassicStarsByDiff;
  }
  if (Object.keys(cleanClassicHardClears).length > 0) {
    result.classicHardClears = cleanClassicHardClears;
  }
  const cleanContracts = sanitizeContracts(parsed.contracts);
  if (cleanContracts.length > 0) {
    result.contracts = cleanContracts;
  }
  const cleanAdBonusStars = getAdBonusStars(parsed.adBonusStars);
  if (cleanAdBonusStars > 0) {
    result.adBonusStars = cleanAdBonusStars;
  }
  const cleanWeeklyBonusStars = getWeeklyBonusStars(parsed.weeklyBonusStars);
  if (cleanWeeklyBonusStars > 0) {
    result.weeklyBonusStars = cleanWeeklyBonusStars;
  }
  if (parsed.lab && typeof parsed.lab === 'object') {
    const cleanLab = sanitizeLabAllocations(
      parsed.lab,
      getTotalLabStarBudget({
        stars,
        classicStars: cleanClassicStars,
        starsByDifficulty: cleanStarsByDiff,
        classicStarsByDifficulty: cleanClassicStarsByDiff,
        contracts: cleanContracts,
        adBonusStars: cleanAdBonusStars,
        weeklyBonusStars: cleanWeeklyBonusStars,
      })
    );
    result.lab = cleanLab;
  }
  if (typeof parsed.labUpdatedAt === 'number' && Number.isFinite(parsed.labUpdatedAt)) {
    result.labUpdatedAt = parsed.labUpdatedAt;
  }
  const cleanDaily = sanitizeDailyBest(parsed.dailyBest);
  if (cleanDaily) {
    result.dailyBest = cleanDaily;
  }
  const cleanWeekly = sanitizeWeeklyProgress(parsed.weeklyProgress);
  if (cleanWeekly) {
    result.weeklyProgress = cleanWeekly;
  }
  const cleanDiffClears = sanitizeDifficultyClears(parsed.difficultyClears);
  if (Object.keys(cleanDiffClears).length > 0) {
    result.difficultyClears = cleanDiffClears;
  }
  return result;
}

function parseCampaignJson(raw: string | null | undefined): CampaignData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CampaignData>;
    if (!parsed || typeof parsed !== 'object') return null;
    return sanitizeCampaignObject(parsed);
  } catch (_err) {
    return null;
  }
}

function readSyncMeta(storage?: StorageLike): SyncMeta {
  const store = resolveStorage(storage);
  if (!store) return {};
  try {
    const raw = store.getItem(SYNC_META_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SyncMeta;
    if (!parsed || typeof parsed !== 'object') return {};
    const meta: SyncMeta = {};
    if (typeof parsed.missionClearedAt === 'number' && Number.isFinite(parsed.missionClearedAt)) {
      meta.missionClearedAt = parsed.missionClearedAt;
    }
    if (typeof parsed.resetAt === 'number' && Number.isFinite(parsed.resetAt)) {
      meta.resetAt = parsed.resetAt;
    }
    return meta;
  } catch (_err) {
    return {};
  }
}

function writeSyncMeta(meta: SyncMeta, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    if (meta.missionClearedAt === undefined && meta.resetAt === undefined) {
      store.removeItem(SYNC_META_KEY);
    } else {
      store.setItem(SYNC_META_KEY, JSON.stringify(meta));
    }
  } catch (_err) {
    // Ignore
  }
}

export function loadCampaignData(storage?: StorageLike): CampaignData {
  const store = resolveStorage(storage);
  if (!store) return { stars: {}, endlessBest: 1 };
  try {
    let raw = store.getItem(CAMPAIGN_KEY);
    if (!raw) {
      raw = store.getItem(LEGACY_CAMPAIGN_KEY);
      if (raw) {
        store.setItem(CAMPAIGN_KEY, raw);
        store.removeItem(LEGACY_CAMPAIGN_KEY);
      }
    }
    return parseCampaignJson(raw) ?? { stars: {}, endlessBest: 1 };
  } catch (_err) {
    return { stars: {}, endlessBest: 1 };
  }
}

export function saveCampaignStar(
  sectorId: number,
  starsEarned: number,
  storage?: StorageLike,
  difficulty: DifficultyId = 'normal'
): void {
  if (!Number.isInteger(sectorId) || sectorId < 1 || sectorId > CAMPAIGN_SECTOR_COUNT) return;
  const clamped = Math.max(0, Math.min(3, Math.floor(starsEarned)));
  if (clamped <= 0) return;
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    const data = loadCampaignData(store);
    const byDiff = sanitizeDifficultyStarsMap(
      data.starsByDifficulty,
      data.stars,
      CAMPAIGN_SECTOR_COUNT
    );
    const bucket = byDiff[difficulty] ? { ...byDiff[difficulty] } : {};
    const prev = bucket[sectorId] || 0;
    if (clamped > prev) {
      bucket[sectorId] = clamped;
      byDiff[difficulty] = bucket;
      data.starsByDifficulty = byDiff;
      if (difficulty === 'normal') {
        data.stars[sectorId] = clamped;
      }
      data.updatedAt = Date.now();
      delete data.resetAt;
      store.setItem(CAMPAIGN_KEY, JSON.stringify(data));
    }
  } catch (_err) {
    // Ignore
  }
}

export function saveEndlessBest(wave: number, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    const data = loadCampaignData(store);
    if (wave > data.endlessBest) {
      data.endlessBest = wave;
      data.updatedAt = Date.now();
      delete data.resetAt;
      store.setItem(CAMPAIGN_KEY, JSON.stringify(data));
    }
  } catch (_err) {
    // Ignore
  }
}

export function saveDailyBest(record: DailyBestRecord, storage?: StorageLike): boolean {
  const clean = sanitizeDailyBest(record);
  if (!clean) return false;
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    const data = loadCampaignData(store);
    if (isBetterDailyBest(clean, data.dailyBest)) {
      data.dailyBest = clean;
      data.updatedAt = Date.now();
      delete data.resetAt;
      store.setItem(CAMPAIGN_KEY, JSON.stringify(data));
      return true;
    }
    return false;
  } catch (_err) {
    return false;
  }
}

export function loadSavedMission(storage?: StorageLike): SavedMission | null {
  const store = resolveStorage(storage);
  if (!store) return null;
  try {
    let raw = store.getItem(MISSION_SAVE_KEY);
    if (!raw) {
      raw = store.getItem(LEGACY_MISSION_SAVE_KEY);
      if (raw) {
        store.setItem(MISSION_SAVE_KEY, raw);
        store.removeItem(LEGACY_MISSION_SAVE_KEY);
      }
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedMission;
    if (!parsed || !Array.isArray(parsed.grid) || parsed.grid.length !== ROWS) return null;
    if (parsed.lives <= 0) return null;
    return parsed;
  } catch (_err) {
    return null;
  }
}

export function writeSavedMission(payload: SavedMission, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    const stamped: SavedMission = {
      ...payload,
      updatedAt: payload.updatedAt ?? Date.now(),
    };
    store.setItem(MISSION_SAVE_KEY, JSON.stringify(stamped));
  } catch (_err) {
    // Ignore
  }
}

export function clearSavedMission(storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.removeItem(MISSION_SAVE_KEY);
    store.removeItem(LEGACY_MISSION_SAVE_KEY);
  } catch (_err) {
    // Ignore
  }
}

export function loadTutorialDone(storage?: StorageLike): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    return store.getItem(TUTORIAL_DONE_KEY) === '1';
  } catch (_err) {
    return false;
  }
}

export function saveTutorialDone(done: boolean, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    if (done) store.setItem(TUTORIAL_DONE_KEY, '1');
    else store.removeItem(TUTORIAL_DONE_KEY);
  } catch (_err) {
    // Ignore
  }
}

export function loadSeenThreats(storage?: StorageLike): Set<ThreatKind> {
  const store = resolveStorage(storage);
  const out = new Set<ThreatKind>();
  if (!store) return out;
  try {
    const raw = store.getItem(SEEN_THREATS_KEY);
    if (!raw) return out;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return out;
    for (const item of parsed) {
      if (isThreatKind(item)) out.add(item);
    }
  } catch (_err) {
    // Ignore corrupt local JSON
  }
  return out;
}

export function saveSeenThreats(seen: ReadonlySet<ThreatKind>, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    if (seen.size === 0) store.removeItem(SEEN_THREATS_KEY);
    else store.setItem(SEEN_THREATS_KEY, JSON.stringify(Array.from(seen)));
  } catch (_err) {
    // Ignore quota errors
  }
}

export function markThreatSeen(kind: ThreatKind, storage?: StorageLike): Set<ThreatKind> {
  const seen = loadSeenThreats(storage);
  seen.add(kind);
  saveSeenThreats(seen, storage);
  return seen;
}

export function resetAllProgress(storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.removeItem(CAMPAIGN_KEY);
    store.removeItem(LEGACY_CAMPAIGN_KEY);
    store.removeItem(MISSION_SAVE_KEY);
    store.removeItem(LEGACY_MISSION_SAVE_KEY);
    store.removeItem(TUTORIAL_DONE_KEY);
    store.removeItem(PREFERRED_MODE_KEY);
    store.removeItem(SEEN_THREATS_KEY);
  } catch (_err) {
    // Ignore
  }
}

export function savePreferredMode(mode: GameMode, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(PREFERRED_MODE_KEY, mode === 'classic' ? 'classic' : 'maze');
  } catch (_err) {
    // Ignore
  }
}

export function loadPreferredMode(
  campaign: CampaignData,
  savedMission: SavedMission | null,
  storage?: StorageLike
): GameMode {
  const store = resolveStorage(storage);
  if (store) {
    try {
      const raw = store.getItem(PREFERRED_MODE_KEY);
      if (raw === 'classic' || raw === 'maze') return raw;
    } catch (_err) {
      // Ignore
    }
  }
  if (savedMission?.mode === 'classic' || savedMission?.mode === 'maze') {
    return savedMission.mode;
  }
  const hasClassicProgress = Object.keys(sanitizeClassicStars(campaign.classicStars)).length > 0;
  const hasMazeOrLegacyProgress =
    Object.keys(campaign.stars ?? {}).some((k) => (campaign.stars[Number(k)] || 0) > 0) ||
    (campaign.endlessBest || 1) > 1 ||
    campaign.dailyBest !== undefined ||
    sanitizeContracts(campaign.contracts).length > 0 ||
    Object.keys(sanitizeDifficultyClears(campaign.difficultyClears)).length > 0;
  if (!hasClassicProgress && hasMazeOrLegacyProgress) {
    return 'maze';
  }
  return 'classic';
}

export function loadAutoWavePref(storage?: StorageLike): boolean {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    return store.getItem(AUTO_WAVE_KEY) === '1';
  } catch (_err) {
    return false;
  }
}

export function saveAutoWavePref(enabled: boolean, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(AUTO_WAVE_KEY, enabled ? '1' : '0');
  } catch (_err) {
    // Ignore
  }
}

export function loadDifficultyPref(storage?: StorageLike): DifficultyId {
  const store = resolveStorage(storage);
  if (!store) return 'normal';
  try {
    const raw = store.getItem(DIFFICULTY_KEY);
    return raw === 'hard' || raw === 'insane' ? raw : 'normal';
  } catch (_err) {
    return 'normal';
  }
}

export function saveDifficultyPref(diff: DifficultyId, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(DIFFICULTY_KEY, diff === 'hard' || diff === 'insane' ? diff : 'normal');
  } catch (_err) {
    // Ignore
  }
}

export function loadAbilityLoadout(storage?: StorageLike): AbilityLoadout {
  const store = resolveStorage(storage);
  if (!store) return [...DEFAULT_ABILITY_LOADOUT];
  try {
    const raw = store.getItem(ABILITY_LOADOUT_KEY);
    if (!raw) return [...DEFAULT_ABILITY_LOADOUT];
    return sanitizeAbilityLoadout(JSON.parse(raw));
  } catch (_err) {
    return [...DEFAULT_ABILITY_LOADOUT];
  }
}

export function saveAbilityLoadout(loadout: AbilityLoadout, storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.setItem(ABILITY_LOADOUT_KEY, JSON.stringify(sanitizeAbilityLoadout(loadout)));
  } catch (_err) {
    // Ignore
  }
}

// ------------------------------------------------------------------
// Compact Cloud Codec (Telegram CloudStorage 4096-byte value limit)
// ------------------------------------------------------------------
function normalizeGameSpeed(val: unknown): GameSpeed {
  return val === 3 ? 3 : val === 2 ? 2 : 1;
}

function encodeDifficulty(val: unknown): 1 | 2 | undefined {
  if (val === 'hard') return 1;
  if (val === 'insane') return 2;
  return undefined;
}

function decodeDifficulty(val: unknown): DifficultyId | undefined {
  if (val === 1) return 'hard';
  if (val === 2) return 'insane';
  return undefined;
}

export function serializeMissionForCloud(mission: SavedMission): string {
  let flatGrid = '';
  for (let r = 0; r < mission.grid.length; r++) {
    const row = mission.grid[r];
    for (let c = 0; c < row.length; c++) {
      flatGrid += String(row[c]);
    }
  }
  const isClassic = mission.mode === 'classic';
  const compact: CompactMissionV2 = {
    v: 2,
    s: isClassic ? mission.classicSectorId ?? mission.sectorId : mission.sectorId,
    ...(isClassic ? { m: 1 as const } : {}),
    p: mission.phase,
    w: mission.wave,
    l: mission.lives,
    g: mission.gold,
    k: mission.kills,
    sp: normalizeGameSpeed(mission.speed),
    gr: flatGrid,
    t: mission.towers.map((tw) => {
      const dmg = Math.max(0, Math.round(tw.totalDamage ?? 0));
      const kills = Math.max(0, Math.round(tw.kills ?? 0));
      if (dmg > 0 || kills > 0) {
        return [tw.c, tw.r, tw.type, tw.level, tw.isTemp ? 1 : 0, tw.priority ?? 'first', dmg, kills];
      }
      return [tw.c, tw.r, tw.type, tw.level, tw.isTemp ? 1 : 0, tw.priority ?? 'first'];
    }),
    dq: mission.draftQueue,
    di: mission.draftIndex,
    u: mission.updatedAt ?? Date.now(),
  };
  if (typeof mission.fusionsCount === 'number' && Number.isFinite(mission.fusionsCount) && mission.fusionsCount > 0) {
    compact.fc = Math.round(mission.fusionsCount);
  }
  if (
    typeof mission.totalDamageDealt === 'number' &&
    Number.isFinite(mission.totalDamageDealt) &&
    mission.totalDamageDealt > 0
  ) {
    compact.td = Math.round(mission.totalDamageDealt);
  }
  if (
    typeof mission.draftStartPathLen === 'number' &&
    Number.isFinite(mission.draftStartPathLen) &&
    mission.draftStartPathLen >= 0
  ) {
    compact.dp = Math.round(mission.draftStartPathLen);
  }
  if (typeof mission.maxLives === 'number' && Number.isFinite(mission.maxLives) && mission.maxLives !== MAX_LIVES) {
    compact.ml = Math.max(1, Math.round(mission.maxLives));
  }
  if (Array.isArray(mission.directives) && mission.directives.length > 0) {
    const idxs: number[] = [];
    for (const d of mission.directives) {
      const idx = DIRECTIVE_IDS.indexOf(d);
      if (idx >= 0 && !idxs.includes(idx)) idxs.push(idx);
    }
    if (idxs.length > 0) compact.dr = idxs;
  }
  if (Array.isArray(mission.pendingDirectives) && mission.pendingDirectives.length > 0) {
    const idxs: number[] = [];
    for (const d of mission.pendingDirectives) {
      const idx = DIRECTIVE_IDS.indexOf(d);
      if (idx >= 0 && !idxs.includes(idx)) idxs.push(idx);
    }
    if (idxs.length > 0) compact.pd = idxs;
  }
  if (typeof mission.earlyCalls === 'number' && Number.isFinite(mission.earlyCalls) && mission.earlyCalls > 0) {
    compact.ec = Math.round(mission.earlyCalls);
  }
  if (Array.isArray(mission.draftLevels) && mission.draftLevels.some((lv) => lv > 1)) {
    compact.dl = mission.draftLevels.map((lv) => (lv >= 2 ? 2 : 1));
  }
  if (isValidUtcDateString(mission.dailyDate)) {
    compact.dd = mission.dailyDate;
  }
  if (isValidIsoWeekKey(mission.weeklyWeek)) {
    compact.ww = mission.weeklyWeek;
    const st =
      typeof mission.weeklyStage === 'number' && Number.isFinite(mission.weeklyStage)
        ? Math.max(0, Math.min(2, Math.floor(mission.weeklyStage)))
        : 0;
    compact.ws = st as 0 | 1 | 2;
  }
  if (
    typeof mission.soldTowersCount === 'number' &&
    Number.isFinite(mission.soldTowersCount) &&
    mission.soldTowersCount > 0
  ) {
    compact.sc = Math.round(mission.soldTowersCount);
  }
  const df = encodeDifficulty(mission.difficulty);
  if (df) {
    compact.df = df;
  }
  if (mission.abilities) {
    const ab = sanitizeAbilityLoadout(mission.abilities);
    if (ab[0] !== DEFAULT_ABILITY_LOADOUT[0] || ab[1] !== DEFAULT_ABILITY_LOADOUT[1]) {
      compact.ab = [ABILITY_IDS.indexOf(ab[0]), ABILITY_IDS.indexOf(ab[1])];
    }
    if (mission.abilityCooldowns) {
      const c0 = Math.max(0, Math.round(mission.abilityCooldowns[ab[0]] ?? 0));
      const c1 = Math.max(0, Math.round(mission.abilityCooldowns[ab[1]] ?? 0));
      if (c0 > 0 || c1 > 0) {
        compact.ac = [c0, c1];
      }
    }
  }
  if (mission.reviveUsed === true) {
    compact.rv = 1;
  }
  if (
    typeof mission.abilitiesUsed === 'number' &&
    Number.isFinite(mission.abilitiesUsed) &&
    mission.abilitiesUsed > 0
  ) {
    compact.au = Math.round(mission.abilitiesUsed);
  }
  if (
    typeof mission.classicEvolutionsCount === 'number' &&
    Number.isFinite(mission.classicEvolutionsCount) &&
    mission.classicEvolutionsCount > 0
  ) {
    compact.ce = Math.round(mission.classicEvolutionsCount);
  }
  if (isClassic && Array.isArray(mission.barricades) && mission.barricades.length > 0) {
    const tierOrder = ['steel', 'titanium', 'energy'] as const;
    const br: Array<[number, number, 0 | 1 | 2, number]> = [];
    for (const b of mission.barricades) {
      const tIdx = tierOrder.indexOf(b.tier);
      if (
        tIdx >= 0 &&
        Number.isInteger(b.c) &&
        b.c >= 0 &&
        b.c < COLS &&
        Number.isInteger(b.r) &&
        b.r >= 0 &&
        b.r < ROWS &&
        typeof b.hp === 'number' &&
        Number.isFinite(b.hp) &&
        b.hp > 0
      ) {
        br.push([b.c, b.r, tIdx as 0 | 1 | 2, Math.max(1, Math.ceil(b.hp))]);
      }
    }
    if (br.length > 0) {
      compact.br = br;
    }
  }
  if (
    isClassic &&
    typeof mission.barricadeCooldown === 'number' &&
    Number.isFinite(mission.barricadeCooldown) &&
    mission.barricadeCooldown > 0
  ) {
    compact.bc = Math.max(1, Math.ceil(mission.barricadeCooldown));
  }
  if (
    typeof mission.synergyTriggers === 'number' &&
    Number.isFinite(mission.synergyTriggers) &&
    mission.synergyTriggers > 0
  ) {
    compact.st = Math.round(mission.synergyTriggers);
  }
  if (
    isClassic &&
    typeof mission.barricadesBuilt === 'number' &&
    Number.isFinite(mission.barricadesBuilt) &&
    mission.barricadesBuilt > 0
  ) {
    compact.bb = Math.round(mission.barricadesBuilt);
  }
  if (isClassic && mission.upgradedEnergyBarricade === true) {
    compact.be = 1;
  }
  if (Array.isArray(mission.defeatedBosses) && mission.defeatedBosses.length > 0) {
    const idxs: number[] = [];
    for (const kind of mission.defeatedBosses) {
      const idx = BOSS_KINDS.indexOf(kind);
      if (idx >= 0 && !idxs.includes(idx)) idxs.push(idx);
    }
    if (idxs.length > 0) compact.db = idxs;
  }
  let encoded = JSON.stringify(compact);
  if (encoded.length > CLOUD_VALUE_LIMIT) {
    // Strip optional per-tower telemetry tuples first so Telegram CloudStorage saves still fit
    compact.t = compact.t.map((entry) => [entry[0], entry[1], entry[2], entry[3], entry[4], entry[5]]);
    encoded = JSON.stringify(compact);
  }
  return encoded;
}

function decodeDirectiveIndices(raw: unknown): DirectiveId[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: DirectiveId[] = [];
  for (const v of raw) {
    if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < DIRECTIVE_IDS.length) {
      const id = DIRECTIVE_IDS[v];
      if (!out.includes(id)) out.push(id);
    }
  }
  return out.length > 0 ? out : undefined;
}

export function deserializeMissionEnvelope(
  raw: string | null | undefined
): { mission: SavedMission | null; clearedAt: number } {
  if (!raw) return { mission: null, clearedAt: 0 };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return { mission: null, clearedAt: 0 };

    // Tombstone written when mission was cleared or progress was reset
    if (
      typeof parsed.clearedAt === 'number' &&
      Number.isFinite(parsed.clearedAt) &&
      parsed.clearedAt > 0 &&
      !('grid' in parsed) &&
      !('gr' in parsed)
    ) {
      return { mission: null, clearedAt: parsed.clearedAt };
    }

    // Compact v2 format
    if (parsed.v === 2) {
      const gr = parsed.gr;
      if (typeof gr !== 'string' || gr.length !== ROWS * COLS || !/^[0-4]+$/.test(gr)) {
        return { mission: null, clearedAt: 0 };
      }
      const lives = typeof parsed.l === 'number' ? parsed.l : 0;
      if (lives <= 0) return { mission: null, clearedAt: 0 };

      const grid: CellValue[][] = [];
      for (let r = 0; r < ROWS; r++) {
        const row: CellValue[] = [];
        for (let c = 0; c < COLS; c++) {
          row.push(Number(gr[r * COLS + c]) as CellValue);
        }
        grid.push(row);
      }

      const rawTowers = Array.isArray(parsed.t) ? parsed.t : [];
      const towers: SavedTower[] = rawTowers
        .filter(
          (
            entry
          ): entry is [
            number,
            number,
            TowerId,
            number,
            number,
            TargetPriority?,
            number?,
            number?,
          ] => Array.isArray(entry) && entry.length >= 5
        )
        .map((entry) => {
          const tw: SavedTower = {
            c: entry[0],
            r: entry[1],
            type: entry[2],
            level: entry[3],
            isTemp: entry[4] === 1,
            priority: entry[5] ?? 'first',
          };
          if (typeof entry[6] === 'number' && Number.isFinite(entry[6])) {
            tw.totalDamage = Math.max(0, Math.round(entry[6]));
          }
          if (typeof entry[7] === 'number' && Number.isFinite(entry[7])) {
            tw.kills = Math.max(0, Math.round(entry[7]));
          }
          return tw;
        });

      const mission: SavedMission = {
        sectorId: typeof parsed.s === 'number' ? parsed.s : 1,
        phase: (parsed.p as GamePhase) || 'BUILD_DRAFT',
        wave: typeof parsed.w === 'number' ? parsed.w : 1,
        lives,
        gold: typeof parsed.g === 'number' ? parsed.g : 0,
        kills: typeof parsed.k === 'number' ? parsed.k : 0,
        speed: normalizeGameSpeed(parsed.sp),
        grid,
        towers,
        draftQueue: Array.isArray(parsed.dq) ? (parsed.dq as BaseElement[]) : [],
        draftIndex: typeof parsed.di === 'number' ? parsed.di : 0,
        updatedAt: typeof parsed.u === 'number' && Number.isFinite(parsed.u) ? parsed.u : 0,
      };
      if (typeof parsed.fc === 'number' && Number.isFinite(parsed.fc) && parsed.fc >= 0) {
        mission.fusionsCount = Math.round(parsed.fc);
      }
      if (typeof parsed.td === 'number' && Number.isFinite(parsed.td) && parsed.td >= 0) {
        mission.totalDamageDealt = Math.round(parsed.td);
      }
      if (typeof parsed.dp === 'number' && Number.isFinite(parsed.dp) && parsed.dp >= 0) {
        mission.draftStartPathLen = Math.round(parsed.dp);
      }
      if (typeof parsed.ml === 'number' && Number.isFinite(parsed.ml) && parsed.ml > 0) {
        mission.maxLives = Math.round(parsed.ml);
      }
      const dr = decodeDirectiveIndices(parsed.dr);
      if (dr) mission.directives = dr;
      const pd = decodeDirectiveIndices(parsed.pd);
      if (pd) mission.pendingDirectives = pd;
      if (typeof parsed.ec === 'number' && Number.isFinite(parsed.ec) && parsed.ec >= 0) {
        mission.earlyCalls = Math.round(parsed.ec);
      }
      if (Array.isArray(parsed.dl)) {
        mission.draftLevels = parsed.dl.map((lv) => (lv === 2 ? 2 : 1));
      }
      if (isValidUtcDateString(parsed.dd)) {
        mission.dailyDate = parsed.dd;
      }
      if (isValidIsoWeekKey(parsed.ww)) {
        mission.weeklyWeek = parsed.ww;
        const ws =
          typeof parsed.ws === 'number' && Number.isFinite(parsed.ws)
            ? Math.max(0, Math.min(2, Math.floor(parsed.ws)))
            : 0;
        mission.weeklyStage = ws;
      }
      if (typeof parsed.sc === 'number' && Number.isFinite(parsed.sc) && parsed.sc >= 0) {
        mission.soldTowersCount = Math.round(parsed.sc);
      }
      const df = decodeDifficulty(parsed.df);
      if (df) {
        mission.difficulty = df;
      }
      let decodedLoadout: AbilityLoadout = [...DEFAULT_ABILITY_LOADOUT];
      if (
        Array.isArray(parsed.ab) &&
        parsed.ab.length === 2 &&
        typeof parsed.ab[0] === 'number' &&
        typeof parsed.ab[1] === 'number'
      ) {
        const a0 = ABILITY_IDS[parsed.ab[0]];
        const a1 = ABILITY_IDS[parsed.ab[1]];
        if (isAbilityId(a0) && isAbilityId(a1)) {
          decodedLoadout = sanitizeAbilityLoadout([a0, a1]);
          mission.abilities = decodedLoadout;
        }
      }
      if (
        Array.isArray(parsed.ac) &&
        parsed.ac.length === 2 &&
        typeof parsed.ac[0] === 'number' &&
        typeof parsed.ac[1] === 'number'
      ) {
        const cds: Partial<Record<AbilityId, number>> = {};
        if (Number.isFinite(parsed.ac[0]) && parsed.ac[0] > 0) {
          cds[decodedLoadout[0]] = Math.max(0, Math.round(parsed.ac[0]));
        }
        if (Number.isFinite(parsed.ac[1]) && parsed.ac[1] > 0) {
          cds[decodedLoadout[1]] = Math.max(0, Math.round(parsed.ac[1]));
        }
        if (Object.keys(cds).length > 0) {
          mission.abilityCooldowns = cds;
        }
      }
      if (parsed.rv === 1) {
        mission.reviveUsed = true;
      }
      if (typeof parsed.au === 'number' && Number.isFinite(parsed.au) && parsed.au >= 0) {
        mission.abilitiesUsed = Math.round(parsed.au);
      }
      if (typeof parsed.ce === 'number' && Number.isFinite(parsed.ce) && parsed.ce >= 0) {
        mission.classicEvolutionsCount = Math.round(parsed.ce);
      }
      if (parsed.m === 1) {
        mission.mode = 'classic';
        mission.classicSectorId = mission.sectorId;
        if (mission.weeklyWeek) {
          mission.sectorId = WEEKLY_SECTOR_ID;
        } else if (mission.dailyDate) {
          mission.sectorId = DAILY_SECTOR_ID;
        }
      }
      if (parsed.m === 1 && Array.isArray(parsed.br)) {
        const tierOrder = ['steel', 'titanium', 'energy'] as const;
        const barricades: SavedBarricade[] = [];
        for (const entry of parsed.br) {
          if (
            Array.isArray(entry) &&
            entry.length >= 4 &&
            typeof entry[0] === 'number' &&
            Number.isInteger(entry[0]) &&
            entry[0] >= 0 &&
            entry[0] < COLS &&
            typeof entry[1] === 'number' &&
            Number.isInteger(entry[1]) &&
            entry[1] >= 0 &&
            entry[1] < ROWS &&
            typeof entry[2] === 'number' &&
            Number.isInteger(entry[2]) &&
            entry[2] >= 0 &&
            entry[2] < tierOrder.length &&
            typeof entry[3] === 'number' &&
            Number.isFinite(entry[3]) &&
            entry[3] > 0
          ) {
            barricades.push({
              c: entry[0],
              r: entry[1],
              tier: tierOrder[entry[2]],
              hp: Math.max(1, Math.round(entry[3])),
            });
          }
        }
        if (barricades.length > 0) {
          mission.barricades = barricades;
        }
      }
      if (
        parsed.m === 1 &&
        typeof parsed.bc === 'number' &&
        Number.isFinite(parsed.bc) &&
        parsed.bc > 0
      ) {
        mission.barricadeCooldown = Math.min(60, Math.round(parsed.bc));
      }
      if (typeof parsed.st === 'number' && Number.isFinite(parsed.st) && parsed.st >= 0) {
        mission.synergyTriggers = Math.round(parsed.st);
      }
      if (
        parsed.m === 1 &&
        typeof parsed.bb === 'number' &&
        Number.isFinite(parsed.bb) &&
        parsed.bb >= 0
      ) {
        mission.barricadesBuilt = Math.round(parsed.bb);
      }
      if (parsed.m === 1 && parsed.be === 1) {
        mission.upgradedEnergyBarricade = true;
      }
      if (Array.isArray(parsed.db)) {
        const defeated: BossKind[] = [];
        for (const v of parsed.db) {
          if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < BOSS_KINDS.length) {
            const kind = BOSS_KINDS[v];
            if (!defeated.includes(kind)) defeated.push(kind);
          }
        }
        if (defeated.length > 0) {
          mission.defeatedBosses = defeated;
        }
      }
      return { mission, clearedAt: 0 };
    }

    // Standard v1 SavedMission fallback
    const legacy = parsed as unknown as SavedMission;
    if (Array.isArray(legacy.grid) && legacy.grid.length === ROWS && legacy.lives > 0) {
      return { mission: legacy, clearedAt: 0 };
    }
    return { mission: null, clearedAt: 0 };
  } catch (_err) {
    return { mission: null, clearedAt: 0 };
  }
}

// ------------------------------------------------------------------
// Pure Reconciliation Helpers
// ------------------------------------------------------------------
function starsEqual(a: Record<number, number>, b: Record<number, number>): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const id = Number(k);
    if ((a[id] || 0) !== (b[id] || 0)) return false;
  }
  return true;
}

function labEqual(a: LabAllocations | undefined, b: LabAllocations | undefined): boolean {
  for (const id of LAB_PERK_IDS) {
    if (getPerkLevel(a, id) !== getPerkLevel(b, id)) return false;
  }
  return true;
}

export function mergeCampaignData(
  local: CampaignData,
  cloud: CampaignData | null,
  localMetaResetAt = 0
): { merged: CampaignData; pushToCloud: boolean; writeToLocal: boolean } {
  const localResetAt = Math.max(local.resetAt ?? 0, localMetaResetAt);
  const cloudResetAt = cloud?.resetAt ?? 0;
  const localUpdated = Math.max(local.updatedAt ?? 0, local.labUpdatedAt ?? 0);
  const cloudUpdated = Math.max(cloud?.updatedAt ?? 0, cloud?.labUpdatedAt ?? 0);

  // Case 1: cloud is empty
  if (cloud === null) {
    const hasLocalProgress =
      Object.keys(local.stars).length > 0 ||
      hasAnyDifficultyStars(local.starsByDifficulty) ||
      hasAnyDifficultyStars(local.classicStarsByDifficulty) ||
      local.endlessBest > 1 ||
      getSpentStars(local.lab) > 0 ||
      (local.labUpdatedAt ?? 0) > 0 ||
      local.dailyBest !== undefined ||
      local.weeklyProgress !== undefined ||
      getWeeklyBonusStars(local.weeklyBonusStars) > 0 ||
      sanitizeContracts(local.contracts).length > 0 ||
      Object.keys(sanitizeDifficultyClears(local.difficultyClears)).length > 0 ||
      Object.keys(sanitizeClassicStars(local.classicStars)).length > 0 ||
      Object.keys(sanitizeClassicHardClears(local.classicHardClears)).length > 0;
    return {
      merged: local,
      pushToCloud: hasLocalProgress || localResetAt > 0,
      writeToLocal: false,
    };
  }

  // Cases 2 & 3: reconcile against the latest reset timestamp on either side
  const effectiveResetAt = Math.max(localResetAt, cloudResetAt);
  if (effectiveResetAt > 0) {
    const localHasNewer = localUpdated > effectiveResetAt;
    const cloudHasNewer = cloudUpdated > effectiveResetAt;
    if (!localHasNewer && !cloudHasNewer) {
      const localHasData =
        Object.keys(local.stars).length > 0 ||
        hasAnyDifficultyStars(local.starsByDifficulty) ||
        hasAnyDifficultyStars(local.classicStarsByDifficulty) ||
        (local.endlessBest || 1) > 1 ||
        getSpentStars(local.lab) > 0 ||
        local.dailyBest !== undefined ||
        local.weeklyProgress !== undefined ||
        getWeeklyBonusStars(local.weeklyBonusStars) > 0 ||
        sanitizeContracts(local.contracts).length > 0 ||
        Object.keys(sanitizeDifficultyClears(local.difficultyClears)).length > 0 ||
        Object.keys(sanitizeClassicStars(local.classicStars)).length > 0 ||
        Object.keys(sanitizeClassicHardClears(local.classicHardClears)).length > 0 ||
        getAdBonusStars(local.adBonusStars) > 0;
      const cloudHasData =
        Object.keys(cloud.stars).length > 0 ||
        hasAnyDifficultyStars(cloud.starsByDifficulty) ||
        hasAnyDifficultyStars(cloud.classicStarsByDifficulty) ||
        (cloud.endlessBest || 1) > 1 ||
        getSpentStars(cloud.lab) > 0 ||
        cloud.dailyBest !== undefined ||
        cloud.weeklyProgress !== undefined ||
        getWeeklyBonusStars(cloud.weeklyBonusStars) > 0 ||
        sanitizeContracts(cloud.contracts).length > 0 ||
        Object.keys(sanitizeDifficultyClears(cloud.difficultyClears)).length > 0 ||
        Object.keys(sanitizeClassicStars(cloud.classicStars)).length > 0 ||
        Object.keys(sanitizeClassicHardClears(cloud.classicHardClears)).length > 0 ||
        getAdBonusStars(cloud.adBonusStars) > 0;
      return {
        merged: {
          stars: {},
          endlessBest: 1,
          resetAt: effectiveResetAt,
          updatedAt: effectiveResetAt,
        },
        pushToCloud: cloudHasData || cloudResetAt < effectiveResetAt,
        writeToLocal: localHasData || localResetAt < effectiveResetAt,
      };
    }
    if (localHasNewer && !cloudHasNewer) {
      const cleanDaily = sanitizeDailyBest(local.dailyBest);
      const cleanWeekly = sanitizeWeeklyProgress(local.weeklyProgress);
      const cleanWeeklyBonusStars = getWeeklyBonusStars(local.weeklyBonusStars);
      const cleanContracts = sanitizeContracts(local.contracts);
      const cleanDiffClears = sanitizeDifficultyClears(local.difficultyClears);
      const cleanStarsByDiff = sanitizeDifficultyStarsMap(
        local.starsByDifficulty,
        local.stars,
        CAMPAIGN_SECTOR_COUNT
      );
      const cleanClassicStarsByDiff = sanitizeDifficultyStarsMap(
        local.classicStarsByDifficulty,
        local.classicStars,
        CLASSIC_SECTOR_COUNT
      );
      const cleanStars = cleanStarsByDiff.normal ? { ...cleanStarsByDiff.normal } : {};
      const cleanClassicStars = cleanClassicStarsByDiff.normal
        ? { ...cleanClassicStarsByDiff.normal }
        : {};
      const cleanClassicHardClears = sanitizeClassicHardClears(local.classicHardClears);
      const cleanAdBonusStars = getAdBonusStars(local.adBonusStars);
      return {
        merged: {
          stars: cleanStars,
          endlessBest: local.endlessBest || 1,
          updatedAt: localUpdated,
          ...(Object.keys(cleanClassicStars).length > 0 ? { classicStars: cleanClassicStars } : {}),
          ...(hasAnyDifficultyStars(cleanStarsByDiff) ? { starsByDifficulty: cleanStarsByDiff } : {}),
          ...(hasAnyDifficultyStars(cleanClassicStarsByDiff)
            ? { classicStarsByDifficulty: cleanClassicStarsByDiff }
            : {}),
          ...(Object.keys(cleanClassicHardClears).length > 0
            ? { classicHardClears: cleanClassicHardClears }
            : {}),
          ...(cleanAdBonusStars > 0 ? { adBonusStars: cleanAdBonusStars } : {}),
          ...(cleanWeeklyBonusStars > 0 ? { weeklyBonusStars: cleanWeeklyBonusStars } : {}),
          ...(local.lab
            ? {
                lab: sanitizeLabAllocations(
                  local.lab,
                  getTotalLabStarBudget({
                    stars: cleanStars,
                    classicStars: cleanClassicStars,
                    starsByDifficulty: cleanStarsByDiff,
                    classicStarsByDifficulty: cleanClassicStarsByDiff,
                    contracts: cleanContracts,
                    adBonusStars: cleanAdBonusStars,
                    weeklyBonusStars: cleanWeeklyBonusStars,
                  })
                ),
              }
            : {}),
          ...(local.labUpdatedAt ? { labUpdatedAt: local.labUpdatedAt } : {}),
          ...(cleanDaily ? { dailyBest: cleanDaily } : {}),
          ...(cleanWeekly ? { weeklyProgress: cleanWeekly } : {}),
          ...(cleanContracts.length > 0 ? { contracts: cleanContracts } : {}),
          ...(Object.keys(cleanDiffClears).length > 0 ? { difficultyClears: cleanDiffClears } : {}),
        },
        pushToCloud: true,
        writeToLocal: false,
      };
    }
    if (cloudHasNewer && !localHasNewer) {
      const cleanDaily = sanitizeDailyBest(cloud.dailyBest);
      const cleanWeekly = sanitizeWeeklyProgress(cloud.weeklyProgress);
      const cleanWeeklyBonusStars = getWeeklyBonusStars(cloud.weeklyBonusStars);
      const cleanContracts = sanitizeContracts(cloud.contracts);
      const cleanDiffClears = sanitizeDifficultyClears(cloud.difficultyClears);
      const cleanStarsByDiff = sanitizeDifficultyStarsMap(
        cloud.starsByDifficulty,
        cloud.stars,
        CAMPAIGN_SECTOR_COUNT
      );
      const cleanClassicStarsByDiff = sanitizeDifficultyStarsMap(
        cloud.classicStarsByDifficulty,
        cloud.classicStars,
        CLASSIC_SECTOR_COUNT
      );
      const cleanStars = cleanStarsByDiff.normal ? { ...cleanStarsByDiff.normal } : {};
      const cleanClassicStars = cleanClassicStarsByDiff.normal
        ? { ...cleanClassicStarsByDiff.normal }
        : {};
      const cleanClassicHardClears = sanitizeClassicHardClears(cloud.classicHardClears);
      const cleanAdBonusStars = getAdBonusStars(cloud.adBonusStars);
      return {
        merged: {
          stars: cleanStars,
          endlessBest: cloud.endlessBest || 1,
          updatedAt: cloudUpdated,
          ...(Object.keys(cleanClassicStars).length > 0 ? { classicStars: cleanClassicStars } : {}),
          ...(hasAnyDifficultyStars(cleanStarsByDiff) ? { starsByDifficulty: cleanStarsByDiff } : {}),
          ...(hasAnyDifficultyStars(cleanClassicStarsByDiff)
            ? { classicStarsByDifficulty: cleanClassicStarsByDiff }
            : {}),
          ...(Object.keys(cleanClassicHardClears).length > 0
            ? { classicHardClears: cleanClassicHardClears }
            : {}),
          ...(cleanAdBonusStars > 0 ? { adBonusStars: cleanAdBonusStars } : {}),
          ...(cleanWeeklyBonusStars > 0 ? { weeklyBonusStars: cleanWeeklyBonusStars } : {}),
          ...(cloud.lab
            ? {
                lab: sanitizeLabAllocations(
                  cloud.lab,
                  getTotalLabStarBudget({
                    stars: cleanStars,
                    classicStars: cleanClassicStars,
                    starsByDifficulty: cleanStarsByDiff,
                    classicStarsByDifficulty: cleanClassicStarsByDiff,
                    contracts: cleanContracts,
                    adBonusStars: cleanAdBonusStars,
                    weeklyBonusStars: cleanWeeklyBonusStars,
                  })
                ),
              }
            : {}),
          ...(cloud.labUpdatedAt ? { labUpdatedAt: cloud.labUpdatedAt } : {}),
          ...(cleanDaily ? { dailyBest: cleanDaily } : {}),
          ...(cleanWeekly ? { weeklyProgress: cleanWeekly } : {}),
          ...(cleanContracts.length > 0 ? { contracts: cleanContracts } : {}),
          ...(Object.keys(cleanDiffClears).length > 0 ? { difficultyClears: cleanDiffClears } : {}),
        },
        pushToCloud: false,
        writeToLocal: true,
      };
    }
  }

  // Case 4: union-max stars merge across devices; newer labUpdatedAt wins for Command Lab;
  // dailyBest picks newer date then best stats; contracts union-merge; difficultyClears union-max (insane > hard)
  const localStarsByDiff = sanitizeDifficultyStarsMap(
    local.starsByDifficulty,
    local.stars,
    CAMPAIGN_SECTOR_COUNT
  );
  const cloudStarsByDiff = sanitizeDifficultyStarsMap(
    cloud.starsByDifficulty,
    cloud.stars,
    CAMPAIGN_SECTOR_COUNT
  );
  const mergedStarsByDiff = mergeDifficultyStarsMaps(
    localStarsByDiff,
    cloudStarsByDiff,
    CAMPAIGN_SECTOR_COUNT
  );
  const mergedStars: Record<number, number> = mergedStarsByDiff.normal
    ? { ...mergedStarsByDiff.normal }
    : {};
  const hasStarsByDiff = hasAnyDifficultyStars(mergedStarsByDiff);

  const localClassicStarsByDiff = sanitizeDifficultyStarsMap(
    local.classicStarsByDifficulty,
    local.classicStars,
    CLASSIC_SECTOR_COUNT
  );
  const cloudClassicStarsByDiff = sanitizeDifficultyStarsMap(
    cloud.classicStarsByDifficulty,
    cloud.classicStars,
    CLASSIC_SECTOR_COUNT
  );
  const mergedClassicStarsByDiff = mergeDifficultyStarsMaps(
    localClassicStarsByDiff,
    cloudClassicStarsByDiff,
    CLASSIC_SECTOR_COUNT
  );
  const mergedClassicStars: Record<number, number> = mergedClassicStarsByDiff.normal
    ? { ...mergedClassicStarsByDiff.normal }
    : {};
  const hasClassicStars = Object.keys(mergedClassicStars).length > 0;
  const hasClassicStarsByDiff = hasAnyDifficultyStars(mergedClassicStarsByDiff);
  const localClassicStars = sanitizeClassicStars(local.classicStars);
  const cloudClassicStars = sanitizeClassicStars(cloud.classicStars);

  const mergedBest = Math.max(local.endlessBest || 1, cloud.endlessBest || 1);
  const mergedContracts = mergeContracts(local.contracts, cloud.contracts);
  const localAdBonus = getAdBonusStars(local.adBonusStars);
  const cloudAdBonus = getAdBonusStars(cloud.adBonusStars);
  const mergedAdBonus = Math.max(localAdBonus, cloudAdBonus);
  const localWeeklyBonus = getWeeklyBonusStars(local.weeklyBonusStars);
  const cloudWeeklyBonus = getWeeklyBonusStars(cloud.weeklyBonusStars);
  const mergedWeeklyBonus = Math.max(localWeeklyBonus, cloudWeeklyBonus);
  const earnedTotal = getTotalLabStarBudget({
    stars: mergedStars,
    classicStars: mergedClassicStars,
    starsByDifficulty: mergedStarsByDiff,
    classicStarsByDifficulty: mergedClassicStarsByDiff,
    contracts: mergedContracts,
    adBonusStars: mergedAdBonus,
    weeklyBonusStars: mergedWeeklyBonus,
  });

  const localLabTs = local.labUpdatedAt ?? 0;
  const cloudLabTs = cloud.labUpdatedAt ?? 0;
  const hasAnyLab = local.lab !== undefined || cloud.lab !== undefined || localLabTs > 0 || cloudLabTs > 0;
  let chosenRawLab: LabAllocations | undefined;
  let chosenLabTs = 0;
  if (hasAnyLab) {
    if (cloudLabTs > localLabTs) {
      chosenRawLab = cloud.lab;
      chosenLabTs = cloudLabTs;
    } else if (localLabTs > cloudLabTs) {
      chosenRawLab = local.lab;
      chosenLabTs = localLabTs;
    } else if (getSpentStars(cloud.lab) > getSpentStars(local.lab)) {
      chosenRawLab = cloud.lab;
      chosenLabTs = cloudLabTs;
    } else {
      chosenRawLab = local.lab;
      chosenLabTs = localLabTs;
    }
  }
  const mergedLab = hasAnyLab ? sanitizeLabAllocations(chosenRawLab, earnedTotal) : undefined;

  const localDaily = sanitizeDailyBest(local.dailyBest);
  const cloudDaily = sanitizeDailyBest(cloud.dailyBest);
  let mergedDaily: DailyBestRecord | undefined = localDaily;
  if (cloudDaily && isBetterDailyBest(cloudDaily, mergedDaily)) {
    mergedDaily = cloudDaily;
  }

  const localWeekly = sanitizeWeeklyProgress(local.weeklyProgress);
  const cloudWeekly = sanitizeWeeklyProgress(cloud.weeklyProgress);
  const mergedWeekly = mergeWeeklyProgress(localWeekly, cloudWeekly);

  const mergedDiffClears = mergeDifficultyClears(local.difficultyClears, cloud.difficultyClears);
  const hasDiffClears = Object.keys(mergedDiffClears).length > 0;
  const mergedClassicHardClears = mergeClassicHardClears(
    local.classicHardClears,
    cloud.classicHardClears
  );
  const hasClassicHardClears = Object.keys(mergedClassicHardClears).length > 0;
  const mergedUpdated = Math.max(localUpdated, cloudUpdated) || Date.now();
  const merged: CampaignData = {
    stars: mergedStars,
    endlessBest: mergedBest,
    updatedAt: mergedUpdated,
  };
  if (hasClassicStars) {
    merged.classicStars = mergedClassicStars;
  }
  if (hasStarsByDiff) {
    merged.starsByDifficulty = mergedStarsByDiff;
  }
  if (hasClassicStarsByDiff) {
    merged.classicStarsByDifficulty = mergedClassicStarsByDiff;
  }
  if (hasClassicHardClears) {
    merged.classicHardClears = mergedClassicHardClears;
  }
  if (mergedAdBonus > 0) {
    merged.adBonusStars = mergedAdBonus;
  }
  if (mergedWeeklyBonus > 0) {
    merged.weeklyBonusStars = mergedWeeklyBonus;
  }
  if (hasAnyLab) {
    merged.lab = mergedLab;
    if (chosenLabTs > 0) merged.labUpdatedAt = chosenLabTs;
  }
  if (mergedDaily) {
    merged.dailyBest = mergedDaily;
  }
  if (mergedWeekly) {
    merged.weeklyProgress = mergedWeekly;
  }
  if (mergedContracts.length > 0) {
    merged.contracts = mergedContracts;
  }
  if (hasDiffClears) {
    merged.difficultyClears = mergedDiffClears;
  }

  const writeToLocal =
    !starsEqual(mergedStars, local.stars) ||
    !starsEqual(mergedClassicStars, localClassicStars) ||
    !difficultyStarsEqual(mergedStarsByDiff, localStarsByDiff, CAMPAIGN_SECTOR_COUNT) ||
    !difficultyStarsEqual(mergedClassicStarsByDiff, localClassicStarsByDiff, CLASSIC_SECTOR_COUNT) ||
    mergedBest !== (local.endlessBest || 1) ||
    mergedAdBonus !== localAdBonus ||
    mergedWeeklyBonus !== localWeeklyBonus ||
    (hasAnyLab && (!labEqual(mergedLab, local.lab) || (chosenLabTs > 0 && chosenLabTs !== localLabTs))) ||
    !dailyBestEqual(mergedDaily, localDaily) ||
    !weeklyProgressEqual(mergedWeekly, localWeekly) ||
    !contractsEqual(mergedContracts, local.contracts) ||
    !difficultyClearsEqual(mergedDiffClears, local.difficultyClears) ||
    !classicHardClearsEqual(mergedClassicHardClears, local.classicHardClears) ||
    (Boolean(local.resetAt) &&
      (Object.keys(mergedStars).length > 0 ||
        hasStarsByDiff ||
        hasClassicStars ||
        hasClassicStarsByDiff ||
        mergedBest > 1 ||
        mergedAdBonus > 0 ||
        mergedWeeklyBonus > 0 ||
        getSpentStars(mergedLab) > 0 ||
        mergedDaily !== undefined ||
        mergedWeekly !== undefined ||
        mergedContracts.length > 0 ||
        hasDiffClears ||
        hasClassicHardClears));
  const pushToCloud =
    !starsEqual(mergedStars, cloud.stars) ||
    !starsEqual(mergedClassicStars, cloudClassicStars) ||
    !difficultyStarsEqual(mergedStarsByDiff, cloudStarsByDiff, CAMPAIGN_SECTOR_COUNT) ||
    !difficultyStarsEqual(mergedClassicStarsByDiff, cloudClassicStarsByDiff, CLASSIC_SECTOR_COUNT) ||
    mergedBest !== (cloud.endlessBest || 1) ||
    mergedAdBonus !== cloudAdBonus ||
    mergedWeeklyBonus !== cloudWeeklyBonus ||
    (hasAnyLab && (!labEqual(mergedLab, cloud.lab) || (chosenLabTs > 0 && chosenLabTs !== cloudLabTs))) ||
    !dailyBestEqual(mergedDaily, cloudDaily) ||
    !weeklyProgressEqual(mergedWeekly, cloudWeekly) ||
    !contractsEqual(mergedContracts, cloud.contracts) ||
    !difficultyClearsEqual(mergedDiffClears, cloud.difficultyClears) ||
    !classicHardClearsEqual(mergedClassicHardClears, cloud.classicHardClears) ||
    (Boolean(cloud.resetAt) &&
      (Object.keys(mergedStars).length > 0 ||
        hasStarsByDiff ||
        hasClassicStars ||
        hasClassicStarsByDiff ||
        mergedBest > 1 ||
        mergedAdBonus > 0 ||
        mergedWeeklyBonus > 0 ||
        getSpentStars(mergedLab) > 0 ||
        mergedDaily !== undefined ||
        mergedWeekly !== undefined ||
        mergedContracts.length > 0 ||
        hasDiffClears ||
        hasClassicHardClears));

  return { merged, pushToCloud, writeToLocal };
}

export function reconcileSavedMission(
  local: SavedMission | null,
  localClearedAt: number,
  cloud: SavedMission | null,
  cloudClearedAt: number
): {
  winner: SavedMission | null;
  writeToLocal: boolean;
  clearLocal: boolean;
  pushToCloud: boolean;
  clearCloud: boolean;
} {
  const localTs = local?.updatedAt ?? 0;
  const cloudTs = cloud?.updatedAt ?? 0;

  if (local && cloud) {
    if (localTs > cloudTs) {
      return {
        winner: local,
        writeToLocal: false,
        clearLocal: false,
        pushToCloud: true,
        clearCloud: false,
      };
    }
    if (cloudTs > localTs) {
      return {
        winner: cloud,
        writeToLocal: true,
        clearLocal: false,
        pushToCloud: false,
        clearCloud: false,
      };
    }
    if (local.wave > cloud.wave || (local.wave === cloud.wave && local.kills > cloud.kills)) {
      return {
        winner: local,
        writeToLocal: false,
        clearLocal: false,
        pushToCloud: true,
        clearCloud: false,
      };
    }
    if (cloud.wave > local.wave || (cloud.wave === local.wave && cloud.kills > local.kills)) {
      return {
        winner: cloud,
        writeToLocal: true,
        clearLocal: false,
        pushToCloud: false,
        clearCloud: false,
      };
    }
    return {
      winner: cloud,
      writeToLocal: false,
      clearLocal: false,
      pushToCloud: false,
      clearCloud: false,
    };
  }

  if (!local && cloud) {
    if (localClearedAt > 0 && localClearedAt >= cloudTs) {
      return {
        winner: null,
        writeToLocal: false,
        clearLocal: false,
        pushToCloud: false,
        clearCloud: true,
      };
    }
    return {
      winner: cloud,
      writeToLocal: true,
      clearLocal: false,
      pushToCloud: false,
      clearCloud: false,
    };
  }

  if (local && !cloud) {
    if (cloudClearedAt > 0 && cloudClearedAt >= localTs) {
      return {
        winner: null,
        writeToLocal: false,
        clearLocal: true,
        pushToCloud: false,
        clearCloud: false,
      };
    }
    return {
      winner: local,
      writeToLocal: false,
      clearLocal: false,
      pushToCloud: true,
      clearCloud: false,
    };
  }

  return {
    winner: null,
    writeToLocal: false,
    clearLocal: false,
    pushToCloud: false,
    clearCloud: false,
  };
}

// ------------------------------------------------------------------
// CrazyGames Data Cloud Storage Adapter & Provider Resolution
// ------------------------------------------------------------------
export const BATTLES_COMPLETED_KEY = 'sector_zero_battles_completed_v1';

export function getCompletedBattlesCount(storage?: StorageLike): number {
  const store = resolveStorage(storage);
  if (!store) return 0;
  try {
    const raw = store.getItem(BATTLES_COMPLETED_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch (_err) {
    return 0;
  }
}

export function incrementCompletedBattlesCount(storage?: StorageLike): number {
  const next = getCompletedBattlesCount(storage) + 1;
  const store = resolveStorage(storage);
  if (store) {
    try {
      store.setItem(BATTLES_COMPLETED_KEY, String(next));
    } catch (_err) {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function createCrazyGamesCloudStorage(
  windowObj?: AdsWindowLike | null
): CloudStorageLike | null {
  const win =
    windowObj !== undefined
      ? windowObj
      : typeof window !== 'undefined'
        ? (window as unknown as AdsWindowLike)
        : null;
  if (!isCrazyGamesSdkActive(win)) return null;
  const sdk = win?.CrazyGames?.SDK;
  const dataMod = sdk?.data;
  if (!dataMod || typeof dataMod.getItem !== 'function' || typeof dataMod.setItem !== 'function') {
    return null;
  }

  let initPromise: Promise<void> | null = null;
  const ensureInit = (): Promise<void> => {
    if (!sdk?.init) return Promise.resolve();
    if (!initPromise) {
      try {
        initPromise = Promise.resolve(sdk.init()).catch(() => {});
      } catch (_err) {
        initPromise = Promise.resolve();
      }
    }
    return initPromise;
  };

  return {
    async getItems(keys: string[]): Promise<Record<string, string>> {
      await ensureInit();
      const result: Record<string, string> = {};
      for (const key of keys) {
        const val = await Promise.resolve(dataMod.getItem!(key));
        if (typeof val === 'string' && val.length > 0) {
          result[key] = val;
        }
      }
      return result;
    },
    async setItem(key: string, value: string): Promise<boolean> {
      await ensureInit();
      await Promise.resolve(dataMod.setItem!(key, value));
      return true;
    },
    async removeItems(keys: string[]): Promise<boolean> {
      await ensureInit();
      if (typeof dataMod.removeItem === 'function') {
        for (const key of keys) {
          await Promise.resolve(dataMod.removeItem(key));
        }
      }
      return true;
    },
  };
}

export function resolveCloudStorage(options?: {
  windowObj?: AdsWindowLike | null;
  telegramCloud?: CloudStorageLike | null;
}): CloudStorageLike | null {
  const cgCloud = createCrazyGamesCloudStorage(options?.windowObj);
  if (cgCloud) return cgCloud;
  return options?.telegramCloud ?? null;
}

// ------------------------------------------------------------------
// Progress Store (localStorage-first + serialized CloudStorage sync)
// ------------------------------------------------------------------
export interface ProgressStoreOptions {
  storage?: StorageLike;
  cloud?: CloudStorageLike | null;
  debounceMs?: number;
  now?: () => number;
  onStatusChange?: (status: CloudSyncState) => void;
}

export interface ProgressStore {
  readonly hasCloud: boolean;
  readonly status: CloudSyncState;
  loadCampaign(): CampaignData;
  saveStar(sectorId: number, starsEarned: number, difficulty?: DifficultyId): void;
  saveDifficultyClear(sectorId: number, difficulty: DifficultyId): void;
  saveClassicStar(mapId: number, starsEarned: number, difficulty?: DifficultyId): void;
  saveClassicHardClear(mapId: number, difficulty: DifficultyId): void;
  saveEndlessBest(wave: number): void;
  saveDailyBest(record: DailyBestRecord): boolean;
  saveWeeklyStageClear(
    weekKey: string,
    stageIndex: number
  ): {
    progress: WeeklyProgressRecord;
    newlyClaimedReward: boolean;
    rewardStarsDelta: number;
    campaign: CampaignData;
  };
  unlockContracts(ids: readonly ContractId[]): ContractId[];
  addAdBonusStars(amount: number): CampaignData;
  upgradeLabPerk(perkId: LabPerkId): CampaignData | null;
  respecLab(): CampaignData;
  loadMission(): SavedMission | null;
  saveMission(payload: SavedMission): void;
  clearMission(): void;
  resetAll(): void;
  flushPending(): Promise<void>;
  syncFromCloud(): Promise<{ campaignChanged: boolean; missionChanged: boolean }>;
}

export function createProgressStore(options: ProgressStoreOptions = {}): ProgressStore {
  const storage = options.storage;
  const cloud = options.cloud ?? null;
  const debounceMs = options.debounceMs ?? 300;
  const now = options.now ?? (() => Date.now());
  const onStatusChange = options.onStatusChange;

  let status: CloudSyncState = cloud ? 'syncing' : 'local';
  let campaignEpoch = 0;
  let missionEpoch = 0;
  let campaignChain: Promise<void> = Promise.resolve();
  let missionChain: Promise<void> = Promise.resolve();
  let missionTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingMissionEncoded: string | null = null;

  const setStatus = (next: CloudSyncState): void => {
    if (status === next) return;
    status = next;
    onStatusChange?.(status);
  };

  const enqueueCampaign = (value: string): void => {
    if (!cloud) return;
    if (value.length > CLOUD_VALUE_LIMIT) return;
    campaignChain = campaignChain.then(async () => {
      try {
        await cloud.setItem(CAMPAIGN_KEY, value);
        setStatus('synced');
      } catch (_err) {
        setStatus('offline');
      }
    });
  };

  const enqueueMission = (value: string): void => {
    if (!cloud) return;
    if (value.length > CLOUD_VALUE_LIMIT) return;
    missionChain = missionChain.then(async () => {
      try {
        await cloud.setItem(MISSION_SAVE_KEY, value);
        setStatus('synced');
      } catch (_err) {
        setStatus('offline');
      }
    });
  };

  const cancelPendingMissionTimer = (): void => {
    if (missionTimer !== null) {
      clearTimeout(missionTimer);
      missionTimer = null;
    }
    pendingMissionEncoded = null;
  };

  const scheduleMissionPush = (encoded: string): void => {
    if (!cloud) return;
    if (encoded.length > CLOUD_VALUE_LIMIT) return;
    pendingMissionEncoded = encoded;
    if (missionTimer !== null) {
      clearTimeout(missionTimer);
    }
    missionTimer = setTimeout(() => {
      missionTimer = null;
      const value = pendingMissionEncoded;
      pendingMissionEncoded = null;
      if (value !== null) {
        enqueueMission(value);
      }
    }, debounceMs);
  };

  const writeLocalCampaign = (data: CampaignData): void => {
    const store = resolveStorage(storage);
    if (!store) return;
    try {
      store.setItem(CAMPAIGN_KEY, JSON.stringify(data));
    } catch (_err) {
      // Ignore
    }
  };

  const clearMetaResetIfNeeded = (): void => {
    const meta = readSyncMeta(storage);
    if (meta.resetAt !== undefined) {
      delete meta.resetAt;
      writeSyncMeta(meta, storage);
    }
  };

  return {
    get hasCloud(): boolean {
      return cloud !== null;
    },
    get status(): CloudSyncState {
      return status;
    },

    loadCampaign(): CampaignData {
      return loadCampaignData(storage);
    },

    saveStar(sectorId: number, starsEarned: number, difficulty: DifficultyId = 'normal'): void {
      if (!Number.isInteger(sectorId) || sectorId < 1 || sectorId > CAMPAIGN_SECTOR_COUNT) return;
      const clamped = Math.max(0, Math.min(3, Math.floor(starsEarned)));
      if (clamped <= 0) return;
      const data = loadCampaignData(storage);
      const byDiff = sanitizeDifficultyStarsMap(
        data.starsByDifficulty,
        data.stars,
        CAMPAIGN_SECTOR_COUNT
      );
      const bucket = byDiff[difficulty] ? { ...byDiff[difficulty] } : {};
      const prev = bucket[sectorId] || 0;
      if (clamped > prev) {
        bucket[sectorId] = clamped;
        byDiff[difficulty] = bucket;
        data.starsByDifficulty = byDiff;
        if (difficulty === 'normal') {
          data.stars[sectorId] = clamped;
        }
        data.updatedAt = now();
        delete data.resetAt;
        writeLocalCampaign(data);
        clearMetaResetIfNeeded();
        campaignEpoch += 1;
        enqueueCampaign(JSON.stringify(data));
      }
    },

    saveDifficultyClear(sectorId: number, difficulty: DifficultyId): void {
      if (!sectorId || sectorId <= 0 || sectorId > CAMPAIGN_SECTOR_COUNT || difficulty === 'normal') return;
      const data = loadCampaignData(storage);
      const clears = sanitizeDifficultyClears(data.difficultyClears);
      const prev = clears[sectorId];
      if (prev === 'insane' || prev === difficulty) return;
      clears[sectorId] = difficulty;
      data.difficultyClears = clears;
      data.updatedAt = now();
      delete data.resetAt;
      writeLocalCampaign(data);
      clearMetaResetIfNeeded();
      campaignEpoch += 1;
      enqueueCampaign(JSON.stringify(data));
    },

    saveClassicStar(mapId: number, starsEarned: number, difficulty: DifficultyId = 'normal'): void {
      if (!Number.isInteger(mapId) || mapId < 1 || mapId > CLASSIC_SECTOR_COUNT) return;
      const clamped = Math.max(0, Math.min(3, Math.floor(starsEarned)));
      if (clamped <= 0) return;
      const data = loadCampaignData(storage);
      const byDiff = sanitizeDifficultyStarsMap(
        data.classicStarsByDifficulty,
        data.classicStars,
        CLASSIC_SECTOR_COUNT
      );
      const bucket = byDiff[difficulty] ? { ...byDiff[difficulty] } : {};
      const prev = bucket[mapId] || 0;
      if (clamped > prev) {
        bucket[mapId] = clamped;
        byDiff[difficulty] = bucket;
        data.classicStarsByDifficulty = byDiff;
        if (difficulty === 'normal') {
          data.classicStars = { ...bucket };
        }
        data.updatedAt = now();
        delete data.resetAt;
        writeLocalCampaign(data);
        clearMetaResetIfNeeded();
        campaignEpoch += 1;
        enqueueCampaign(JSON.stringify(data));
      }
    },

    saveClassicHardClear(mapId: number, difficulty: DifficultyId): void {
      if (
        !Number.isInteger(mapId) ||
        mapId < 1 ||
        mapId > CLASSIC_SECTOR_COUNT ||
        difficulty === 'normal'
      ) {
        return;
      }
      const data = loadCampaignData(storage);
      const clears = sanitizeClassicHardClears(data.classicHardClears);
      const prev = clears[mapId];
      if (prev === 'insane' || prev === difficulty) return;
      clears[mapId] = difficulty;
      data.classicHardClears = clears;
      data.updatedAt = now();
      delete data.resetAt;
      writeLocalCampaign(data);
      clearMetaResetIfNeeded();
      campaignEpoch += 1;
      enqueueCampaign(JSON.stringify(data));
    },

    saveEndlessBest(wave: number): void {
      const data = loadCampaignData(storage);
      if (wave > data.endlessBest) {
        data.endlessBest = wave;
        data.updatedAt = now();
        delete data.resetAt;
        writeLocalCampaign(data);
        clearMetaResetIfNeeded();
        campaignEpoch += 1;
        enqueueCampaign(JSON.stringify(data));
      }
    },

    saveDailyBest(record: DailyBestRecord): boolean {
      const clean = sanitizeDailyBest(record);
      if (!clean) return false;
      const data = loadCampaignData(storage);
      if (!isBetterDailyBest(clean, data.dailyBest)) return false;
      data.dailyBest = clean;
      data.updatedAt = now();
      delete data.resetAt;
      writeLocalCampaign(data);
      clearMetaResetIfNeeded();
      campaignEpoch += 1;
      enqueueCampaign(JSON.stringify(data));
      return true;
    },

    saveWeeklyStageClear(
      weekKey: string,
      stageIndex: number
    ): {
      progress: WeeklyProgressRecord;
      newlyClaimedReward: boolean;
      rewardStarsDelta: number;
      campaign: CampaignData;
    } {
      const data = loadCampaignData(storage);
      const res = applyWeeklyStageClear(data.weeklyProgress, weekKey, stageIndex);
      const prev = data.weeklyProgress;
      const changedProgress = !weeklyProgressEqual(prev, res.next);
      if (changedProgress || res.rewardStarsDelta > 0) {
        data.weeklyProgress = res.next;
        if (res.rewardStarsDelta > 0) {
          data.weeklyBonusStars = getWeeklyBonusStars(
            (data.weeklyBonusStars ?? 0) + res.rewardStarsDelta
          );
        }
        data.updatedAt = now();
        delete data.resetAt;
        writeLocalCampaign(data);
        clearMetaResetIfNeeded();
        campaignEpoch += 1;
        enqueueCampaign(JSON.stringify(data));
      }
      return {
        progress: res.next,
        newlyClaimedReward: res.newlyClaimedReward,
        rewardStarsDelta: res.rewardStarsDelta,
        campaign: data,
      };
    },

    unlockContracts(ids: readonly ContractId[]): ContractId[] {
      const valid = sanitizeContracts(ids);
      if (valid.length === 0) return [];
      const data = loadCampaignData(storage);
      const existing = new Set<ContractId>(sanitizeContracts(data.contracts));
      const added = valid.filter((id) => !existing.has(id));
      if (added.length === 0) return [];
      data.contracts = mergeContracts(data.contracts, added);
      data.updatedAt = now();
      delete data.resetAt;
      writeLocalCampaign(data);
      clearMetaResetIfNeeded();
      campaignEpoch += 1;
      enqueueCampaign(JSON.stringify(data));
      return added;
    },

    addAdBonusStars(amount: number): CampaignData {
      const data = loadCampaignData(storage);
      const delta = Number.isFinite(amount) && amount > 0 ? Math.floor(amount) : 0;
      if (delta <= 0) return data;
      const nextBonus = getAdBonusStars((data.adBonusStars ?? 0) + delta);
      if (nextBonus === getAdBonusStars(data.adBonusStars)) return data;
      data.adBonusStars = nextBonus;
      data.updatedAt = now();
      delete data.resetAt;
      writeLocalCampaign(data);
      clearMetaResetIfNeeded();
      campaignEpoch += 1;
      enqueueCampaign(JSON.stringify(data));
      return data;
    },

    upgradeLabPerk(perkId: LabPerkId): CampaignData | null {
      const current = loadCampaignData(storage);
      const next = upgradeLabPerkData(current, perkId, now());
      if (!next) return null;
      writeLocalCampaign(next);
      clearMetaResetIfNeeded();
      campaignEpoch += 1;
      enqueueCampaign(JSON.stringify(next));
      return next;
    },

    respecLab(): CampaignData {
      const current = loadCampaignData(storage);
      const next = respecLabData(current, now());
      writeLocalCampaign(next);
      clearMetaResetIfNeeded();
      campaignEpoch += 1;
      enqueueCampaign(JSON.stringify(next));
      return next;
    },

    loadMission(): SavedMission | null {
      return loadSavedMission(storage);
    },

    saveMission(payload: SavedMission): void {
      const stamped: SavedMission = {
        ...payload,
        updatedAt: payload.updatedAt ?? now(),
      };
      writeSavedMission(stamped, storage);
      const meta = readSyncMeta(storage);
      if (meta.missionClearedAt !== undefined) {
        delete meta.missionClearedAt;
        writeSyncMeta(meta, storage);
      }
      missionEpoch += 1;
      scheduleMissionPush(serializeMissionForCloud(stamped));
    },

    clearMission(): void {
      cancelPendingMissionTimer();
      clearSavedMission(storage);
      const clearedAt = now();
      const meta = readSyncMeta(storage);
      meta.missionClearedAt = clearedAt;
      writeSyncMeta(meta, storage);
      missionEpoch += 1;
      enqueueMission(JSON.stringify({ clearedAt }));
    },

    resetAll(): void {
      cancelPendingMissionTimer();
      resetAllProgress(storage);
      const ts = now();
      writeSyncMeta({ resetAt: ts, missionClearedAt: ts }, storage);
      campaignEpoch += 1;
      missionEpoch += 1;
      const cleanCampaign: CampaignData = {
        stars: {},
        endlessBest: 1,
        resetAt: ts,
        updatedAt: ts,
      };
      enqueueCampaign(JSON.stringify(cleanCampaign));
      enqueueMission(JSON.stringify({ clearedAt: ts }));
    },

    async flushPending(): Promise<void> {
      if (missionTimer !== null) {
        clearTimeout(missionTimer);
        missionTimer = null;
      }
      if (pendingMissionEncoded !== null) {
        const value = pendingMissionEncoded;
        pendingMissionEncoded = null;
        enqueueMission(value);
      }
      await Promise.allSettled([campaignChain, missionChain]);
    },

    async syncFromCloud(): Promise<{ campaignChanged: boolean; missionChanged: boolean }> {
      if (!cloud) {
        return { campaignChanged: false, missionChanged: false };
      }
      setStatus('syncing');
      const startCampaignEpoch = campaignEpoch;
      const startMissionEpoch = missionEpoch;
      let campaignChanged = false;
      let missionChanged = false;

      try {
        const values = await cloud.getItems([CAMPAIGN_KEY, MISSION_SAVE_KEY]);
        const cloudCampaign = parseCampaignJson(values[CAMPAIGN_KEY]);
        const { mission: cloudMission, clearedAt: cloudClearedAt } = deserializeMissionEnvelope(
          values[MISSION_SAVE_KEY]
        );

        // Reconcile campaign data
        const localCampaign = loadCampaignData(storage);
        const localMeta = readSyncMeta(storage);
        const campaignMerge = mergeCampaignData(
          localCampaign,
          cloudCampaign,
          localMeta.resetAt ?? 0
        );
        if (campaignEpoch === startCampaignEpoch) {
          if (campaignMerge.writeToLocal) {
            writeLocalCampaign(campaignMerge.merged);
            if (campaignMerge.merged.resetAt) {
              writeSyncMeta(
                { ...localMeta, resetAt: campaignMerge.merged.resetAt },
                storage
              );
            } else if (localMeta.resetAt !== undefined) {
              const nextMeta = { ...localMeta };
              delete nextMeta.resetAt;
              writeSyncMeta(nextMeta, storage);
            }
            campaignChanged = true;
          }
          if (campaignMerge.pushToCloud) {
            enqueueCampaign(JSON.stringify(campaignMerge.merged));
          }
        } else {
          // Local campaign changed during fetch: merge monotonically without clobbering newer local reset
          if (campaignMerge.writeToLocal && !localMeta.resetAt) {
            writeLocalCampaign(campaignMerge.merged);
            campaignChanged = true;
          }
          if (campaignMerge.pushToCloud) {
            enqueueCampaign(JSON.stringify(campaignMerge.merged));
          }
        }

        // Reconcile active mission only if no local mission mutation occurred while fetching
        if (missionEpoch === startMissionEpoch) {
          const localMission = loadSavedMission(storage);
          const freshMeta = readSyncMeta(storage);
          const missionRes = reconcileSavedMission(
            localMission,
            freshMeta.missionClearedAt ?? 0,
            cloudMission,
            cloudClearedAt
          );
          if (missionRes.writeToLocal && missionRes.winner) {
            writeSavedMission(missionRes.winner, storage);
            if (freshMeta.missionClearedAt !== undefined) {
              const nextMeta = { ...freshMeta };
              delete nextMeta.missionClearedAt;
              writeSyncMeta(nextMeta, storage);
            }
            missionChanged = true;
          } else if (missionRes.clearLocal) {
            clearSavedMission(storage);
            writeSyncMeta({ ...freshMeta, missionClearedAt: cloudClearedAt }, storage);
            missionChanged = true;
          }
          if (missionRes.pushToCloud && missionRes.winner) {
            enqueueMission(serializeMissionForCloud(missionRes.winner));
          } else if (missionRes.clearCloud) {
            enqueueMission(JSON.stringify({ clearedAt: freshMeta.missionClearedAt ?? now() }));
          }
        }

        await Promise.allSettled([campaignChain, missionChain]);
        if (status === 'syncing') {
          setStatus('synced');
        }
        return { campaignChanged, missionChanged };
      } catch (_err) {
        setStatus('offline');
        return { campaignChanged: false, missionChanged: false };
      }
    },
  };
}
