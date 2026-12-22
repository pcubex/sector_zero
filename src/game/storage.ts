import {
  CAMPAIGN_KEY,
  LEGACY_CAMPAIGN_KEY,
  LEGACY_MISSION_SAVE_KEY,
  MISSION_SAVE_KEY,
  ROWS,
  type CampaignData,
  type SavedMission,
} from './types.ts';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function resolveStorage(storage?: StorageLike): StorageLike | null {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch (_err) {
    return null;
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
    if (!raw) return { stars: {}, endlessBest: 1 };
    const parsed = JSON.parse(raw) as Partial<CampaignData>;
    return {
      stars: parsed.stars || {},
      endlessBest: Number.isFinite(parsed.endlessBest) ? (parsed.endlessBest as number) : 1,
    };
  } catch (_err) {
    return { stars: {}, endlessBest: 1 };
  }
}

export function saveCampaignStar(
  sectorId: number,
  starsEarned: number,
  storage?: StorageLike
): void {
  if (!sectorId || sectorId <= 0) return;
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    const data = loadCampaignData(store);
    const prev = data.stars[sectorId] || 0;
    if (starsEarned > prev) {
      data.stars[sectorId] = starsEarned;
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
      store.setItem(CAMPAIGN_KEY, JSON.stringify(data));
    }
  } catch (_err) {
    // Ignore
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
    store.setItem(MISSION_SAVE_KEY, JSON.stringify(payload));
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

export function resetAllProgress(storage?: StorageLike): void {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    store.removeItem(CAMPAIGN_KEY);
    store.removeItem(LEGACY_CAMPAIGN_KEY);
    store.removeItem(MISSION_SAVE_KEY);
    store.removeItem(LEGACY_MISSION_SAVE_KEY);
  } catch (_err) {
    // Ignore
  }
}
