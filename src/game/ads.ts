import { normalizeAdPlacement, trackAdOffered, trackAdWatched } from './analytics.ts';
import { DIRECTIVE_IDS } from './directives.ts';
import type { DirectiveId } from './types.ts';

export const REVIVE_LIVES_RESTORED = 5;
export const REVIVE_EXIT_CLEAR_RADIUS = 5;
export const MIDGAME_AD_COOLDOWN_MS = 4 * 60 * 1000;

export type AdPlatform = 'crazygames' | 'adsgram' | 'debug' | 'none';
export type RewardedPlacement = 'revive' | 'directive_reroll' | 'double_reward';
export type AdPlacement = RewardedPlacement | 'midgame';

export interface RewardedAdResult {
  rewarded: boolean;
  platform: AdPlatform;
  error?: string;
}

interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error?: unknown) => void;
}

export interface CrazyGamesDataModuleLike {
  getItem?: (key: string) => string | null | Promise<string | null>;
  setItem?: (key: string, value: string) => void | Promise<void>;
  removeItem?: (key: string) => void | Promise<void>;
  clear?: () => void | Promise<void>;
}

export interface CrazyGamesSdkLike {
  environment?: 'crazygames' | 'local' | 'disabled' | string;
  init?: () => Promise<void> | void;
  ad?: {
    requestAd?: (type: 'rewarded' | 'midgame', callbacks?: CrazyGamesAdCallbacks) => void;
  };
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
  };
  data?: CrazyGamesDataModuleLike;
}

interface AdsGramControllerLike {
  show: () => Promise<{ done?: boolean; description?: string } | void>;
}

export interface AdsWindowLike {
  location?: {
    search?: string;
    hostname?: string;
  };
  CrazyGames?: {
    SDK?: CrazyGamesSdkLike;
  };
  Telegram?: {
    WebApp?: unknown;
  };
  Adsgram?: {
    init?: (opts: { blockId: string }) => AdsGramControllerLike;
  };
}

export interface AdsControllerOptions {
  windowObj?: AdsWindowLike | null;
  adsgramBlockId?: string;
  isDev?: boolean;
  debugDelayMs?: number;
  midgameCooldownMs?: number;
  now?: () => number;
  onAdStart?: (placement: AdPlacement) => void;
  onAdEnd?: (placement: AdPlacement, result: RewardedAdResult) => void;
}

export interface AdsController {
  readonly platform: AdPlatform;
  isRewardedAvailable(): boolean;
  isMidgameAvailable(): boolean;
  showRewardedAd(placement: RewardedPlacement): Promise<RewardedAdResult>;
  showMidgameAd(completedBattles: number): Promise<RewardedAdResult>;
  notifyGameplayStart(): void;
  notifyGameplayStop(): void;
  notifyHappyTime(): void;
}

export function isDebugAdsAllowed(hostname: string, isDev = false): boolean {
  if (isDev) return true;
  const host = hostname.toLowerCase();
  return host === '' || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export function isCrazyGamesSdkActive(win?: AdsWindowLike | null): boolean {
  const sdk = win?.CrazyGames?.SDK;
  if (!sdk) return false;
  if (sdk.environment !== undefined && sdk.environment !== 'crazygames') {
    return false;
  }
  return true;
}

export function detectAdPlatform(opts: {
  windowObj?: AdsWindowLike | null;
  adsgramBlockId?: string;
  isDev?: boolean;
}): AdPlatform {
  const win = opts.windowObj;
  const search = win?.location?.search ?? '';
  const hostname = win?.location?.hostname ?? '';
  let debugParam = false;
  try {
    const params = new URLSearchParams(search);
    debugParam = params.get('debugAds') === '1';
  } catch (_err) {
    debugParam = false;
  }
  if (debugParam && isDebugAdsAllowed(hostname, Boolean(opts.isDev))) {
    return 'debug';
  }
  if (isCrazyGamesSdkActive(win)) {
    return 'crazygames';
  }
  if (win?.Telegram?.WebApp && win?.Adsgram?.init && opts.adsgramBlockId) {
    return 'adsgram';
  }
  return 'none';
}

export function computeReviveLives(maxLives: number): number {
  if (!Number.isFinite(maxLives) || maxLives <= 0) return REVIVE_LIVES_RESTORED;
  return Math.max(1, Math.ceil(maxLives * 0.5));
}

export function filterEnemiesAfterRevive<T extends { x: number; y: number }>(
  enemies: readonly T[],
  exits: readonly { c: number; r: number }[],
  radius = REVIVE_EXIT_CLEAR_RADIUS
): { kept: T[]; cleared: T[] } {
  const kept: T[] = [];
  const cleared: T[] = [];
  if (exits.length === 0) {
    return { kept: enemies.slice(), cleared };
  }
  const maxDistSq = radius * radius;
  for (let i = 0; i < enemies.length; i++) {
    const enemy = enemies[i];
    let nearExit = false;
    for (let j = 0; j < exits.length; j++) {
      const dx = enemy.x - (exits[j].c + 0.5);
      const dy = enemy.y - (exits[j].r + 0.5);
      if (dx * dx + dy * dy <= maxDistSq) {
        nearExit = true;
        break;
      }
    }
    if (nearExit) cleared.push(enemy);
    else kept.push(enemy);
  }
  return { kept, cleared };
}

export function canUseRevive(reviveUsed: boolean, rewardedAvailable: boolean): boolean {
  return !reviveUsed && rewardedAvailable;
}

export function canDoubleVictoryReward(
  doubleUsed: boolean,
  rewardedAvailable: boolean,
  starsEarned: number
): boolean {
  return !doubleUsed && rewardedAvailable && starsEarned > 0;
}

export function canShowMidgameAd(params: {
  available: boolean;
  completedBattles: number;
  nowMs: number;
  lastMidgameAtMs: number | null;
  cooldownMs?: number;
}): boolean {
  if (!params.available) return false;
  if (params.completedBattles <= 1) return false;
  const cooldown = params.cooldownMs ?? MIDGAME_AD_COOLDOWN_MS;
  if (params.lastMidgameAtMs !== null && params.nowMs - params.lastMidgameAtMs < cooldown) {
    return false;
  }
  return true;
}

export function canRerollDirectives(
  rerollUsed: boolean,
  rewardedAvailable: boolean,
  taken: readonly DirectiveId[],
  currentChoices: readonly DirectiveId[]
): boolean {
  if (rerollUsed || !rewardedAvailable) return false;
  const takenSet = new Set(taken);
  const currentSet = new Set(currentChoices);
  return DIRECTIVE_IDS.some((id) => !takenSet.has(id) && !currentSet.has(id));
}

export function rerollDirectiveChoices(
  taken: readonly DirectiveId[],
  previousChoices: readonly DirectiveId[],
  count = 3,
  rng: () => number = Math.random
): DirectiveId[] {
  const takenSet = new Set(taken);
  const prevSet = new Set(previousChoices);
  const shuffle = (list: DirectiveId[]): DirectiveId[] => {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };
  const fresh = shuffle(DIRECTIVE_IDS.filter((id) => !takenSet.has(id) && !prevSet.has(id)));
  const fallback = shuffle(DIRECTIVE_IDS.filter((id) => !takenSet.has(id) && prevSet.has(id)));
  return [...fresh, ...fallback].slice(0, Math.max(0, count));
}

function readEnvBlockId(): string {
  try {
    const env = (import.meta as { env?: Record<string, unknown> }).env;
    const raw = env?.VITE_ADSGRAM_BLOCK_ID;
    return typeof raw === 'string' ? raw.trim() : '';
  } catch (_err) {
    return '';
  }
}

function readEnvIsDev(): boolean {
  try {
    const env = (import.meta as { env?: Record<string, unknown> }).env;
    return env?.DEV === true;
  } catch (_err) {
    return false;
  }
}

export function createAdsController(options: AdsControllerOptions = {}): AdsController {
  const win =
    options.windowObj !== undefined
      ? options.windowObj
      : typeof window !== 'undefined'
        ? (window as unknown as AdsWindowLike)
        : null;
  const blockId = options.adsgramBlockId ?? readEnvBlockId();
  const isDev = options.isDev ?? readEnvIsDev();
  const debugDelayMs = options.debugDelayMs ?? 60;
  const midgameCooldownMs = options.midgameCooldownMs ?? MIDGAME_AD_COOLDOWN_MS;
  const now = options.now ?? (() => Date.now());
  const platform = detectAdPlatform({ windowObj: win, adsgramBlockId: blockId, isDev });

  let sdkInitPromise: Promise<boolean> | null = null;
  let sdkInitFailed = false;
  let showing = false;
  let gameplayActive = false;
  let lastMidgameAtMs: number | null = null;

  const ensureCrazyGamesInit = (): Promise<boolean> => {
    const sdk = win?.CrazyGames?.SDK;
    if (!sdk?.init) return Promise.resolve(true);
    if (!sdkInitPromise) {
      try {
        const res = sdk.init();
        sdkInitPromise = Promise.resolve(res)
          .then(() => true)
          .catch(() => {
            sdkInitFailed = true;
            return false;
          });
      } catch (_err) {
        sdkInitFailed = true;
        sdkInitPromise = Promise.resolve(false);
      }
    }
    return sdkInitPromise;
  };

  if (platform === 'crazygames') {
    void ensureCrazyGamesInit();
  }

  const isRewardedAvailable = (): boolean => {
    if (platform === 'none') return false;
    if (platform === 'crazygames' && sdkInitFailed) return false;
    return true;
  };

  const isMidgameAvailable = (): boolean => {
    if (platform === 'crazygames') return !sdkInitFailed;
    return platform === 'debug';
  };

  const notifyGameplayStart = (): void => {
    if (gameplayActive) return;
    gameplayActive = true;
    if (platform === 'crazygames' && !sdkInitFailed) {
      try {
        win?.CrazyGames?.SDK?.game?.gameplayStart?.();
      } catch (_err) {
        // Ignore SDK failures
      }
    }
  };

  const notifyGameplayStop = (): void => {
    if (!gameplayActive) return;
    gameplayActive = false;
    if (platform === 'crazygames' && !sdkInitFailed) {
      try {
        win?.CrazyGames?.SDK?.game?.gameplayStop?.();
      } catch (_err) {
        // Ignore SDK failures
      }
    }
  };

  const notifyHappyTime = (): void => {
    if (platform === 'crazygames' && !sdkInitFailed) {
      try {
        win?.CrazyGames?.SDK?.game?.happytime?.();
      } catch (_err) {
        // Ignore SDK failures
      }
    }
  };

  const requestCrazyGamesAd = async (
    adType: 'rewarded' | 'midgame',
    onStarted?: () => void
  ): Promise<RewardedAdResult> => {
    const ready = await ensureCrazyGamesInit();
    if (!ready) {
      return { rewarded: false, platform, error: 'sdk_init_failed' };
    }
    const requestAd = win?.CrazyGames?.SDK?.ad?.requestAd;
    if (!requestAd) {
      return { rewarded: false, platform, error: 'sdk_missing' };
    }
    return new Promise<RewardedAdResult>((resolve) => {
      let settled = false;
      const finish = (res: RewardedAdResult): void => {
        if (settled) return;
        settled = true;
        resolve(res);
      };
      try {
        requestAd(adType, {
          adStarted: () => {
            onStarted?.();
          },
          adFinished: () => finish({ rewarded: true, platform }),
          adError: (err) =>
            finish({
              rewarded: false,
              platform,
              error: typeof err === 'string' ? err : 'ad_error',
            }),
        });
      } catch (err) {
        finish({
          rewarded: false,
          platform,
          error: err instanceof Error ? err.message : 'ad_exception',
        });
      }
    });
  };

  const showRewardedAd = async (placement: RewardedPlacement): Promise<RewardedAdResult> => {
    if (!isRewardedAvailable() || showing) {
      return { rewarded: false, platform, error: showing ? 'busy' : 'unavailable' };
    }
    showing = true;
    const wasGameplayActive = gameplayActive;
    if (wasGameplayActive) {
      notifyGameplayStop();
    }
    let adStartNotified = false;
    const notifyAdStartOnce = (): void => {
      if (adStartNotified) return;
      adStartNotified = true;
      options.onAdStart?.(placement);
    };
    notifyAdStartOnce();

    let result: RewardedAdResult = { rewarded: false, platform };
    try {
      if (platform === 'debug') {
        if (debugDelayMs > 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, debugDelayMs));
        }
        result = { rewarded: true, platform };
      } else if (platform === 'crazygames') {
        result = await requestCrazyGamesAd('rewarded', notifyAdStartOnce);
      } else if (platform === 'adsgram') {
        const initFn = win?.Adsgram?.init;
        if (!initFn || !blockId) {
          result = { rewarded: false, platform, error: 'adsgram_missing' };
        } else {
          const adCtrl = initFn({ blockId });
          const res = await adCtrl.show();
          const done = res === undefined || res?.done !== false;
          result = done
            ? { rewarded: true, platform }
            : { rewarded: false, platform, error: res?.description || 'dismissed' };
        }
      }
    } catch (err) {
      result = {
        rewarded: false,
        platform,
        error: err instanceof Error ? err.message : 'ad_exception',
      };
    } finally {
      showing = false;
      if (result.rewarded) {
        trackAdWatched({ placement: normalizeAdPlacement(placement) });
      }
      options.onAdEnd?.(placement, result);
      if (wasGameplayActive) {
        notifyGameplayStart();
      }
    }
    return result;
  };

  const showMidgameAd = async (completedBattles: number): Promise<RewardedAdResult> => {
    if (
      showing ||
      !canShowMidgameAd({
        available: isMidgameAvailable(),
        completedBattles,
        nowMs: now(),
        lastMidgameAtMs,
        cooldownMs: midgameCooldownMs,
      })
    ) {
      return { rewarded: false, platform, error: showing ? 'busy' : 'ineligible' };
    }
    showing = true;
    trackAdOffered({ placement: 'midgame' });
    const wasGameplayActive = gameplayActive;
    if (wasGameplayActive) {
      notifyGameplayStop();
    }
    let adStartNotified = false;
    const notifyAdStartOnce = (): void => {
      if (adStartNotified) return;
      adStartNotified = true;
      options.onAdStart?.('midgame');
    };
    notifyAdStartOnce();

    let result: RewardedAdResult = { rewarded: false, platform };
    try {
      if (platform === 'debug') {
        if (debugDelayMs > 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, debugDelayMs));
        }
        lastMidgameAtMs = now();
        result = { rewarded: true, platform };
      } else if (platform === 'crazygames') {
        result = await requestCrazyGamesAd('midgame', () => {
          lastMidgameAtMs = now();
          notifyAdStartOnce();
        });
        if (result.rewarded) {
          lastMidgameAtMs = now();
        }
      }
    } catch (err) {
      result = {
        rewarded: false,
        platform,
        error: err instanceof Error ? err.message : 'ad_exception',
      };
    } finally {
      showing = false;
      if (result.rewarded) {
        trackAdWatched({ placement: 'midgame' });
      }
      options.onAdEnd?.('midgame', result);
      if (wasGameplayActive) {
        notifyGameplayStart();
      }
    }
    return result;
  };

  return {
    platform,
    isRewardedAvailable,
    isMidgameAvailable,
    showRewardedAd,
    showMidgameAd,
    notifyGameplayStart,
    notifyGameplayStop,
    notifyHappyTime,
  };
}
