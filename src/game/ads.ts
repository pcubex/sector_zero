import { DIRECTIVE_IDS } from './directives.ts';
import type { DirectiveId } from './types.ts';

export const REVIVE_LIVES_RESTORED = 5;

export type AdPlatform = 'crazygames' | 'adsgram' | 'debug' | 'none';
export type RewardedPlacement = 'revive' | 'directive_reroll';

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

interface CrazyGamesSdkLike {
  init?: () => Promise<void> | void;
  ad?: {
    requestAd?: (type: 'rewarded' | 'midgame', callbacks?: CrazyGamesAdCallbacks) => void;
  };
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
  };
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
  onAdStart?: (placement: RewardedPlacement) => void;
  onAdEnd?: (placement: RewardedPlacement, result: RewardedAdResult) => void;
}

export interface AdsController {
  readonly platform: AdPlatform;
  isRewardedAvailable(): boolean;
  showRewardedAd(placement: RewardedPlacement): Promise<RewardedAdResult>;
  notifyGameplayStart(): void;
  notifyGameplayStop(): void;
  notifyHappyTime(): void;
}

export function isDebugAdsAllowed(hostname: string, isDev = false): boolean {
  if (isDev) return true;
  const host = hostname.toLowerCase();
  return host === '' || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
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
  if (win?.CrazyGames?.SDK?.ad?.requestAd || win?.CrazyGames?.SDK) {
    return 'crazygames';
  }
  if (win?.Telegram?.WebApp && win?.Adsgram?.init && opts.adsgramBlockId) {
    return 'adsgram';
  }
  return 'none';
}

export function canUseRevive(reviveUsed: boolean, rewardedAvailable: boolean): boolean {
  return !reviveUsed && rewardedAvailable;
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
  const platform = detectAdPlatform({ windowObj: win, adsgramBlockId: blockId, isDev });

  let sdkInitPromise: Promise<void> | null = null;
  let showing = false;
  let gameplayActive = false;

  const ensureCrazyGamesInit = (): Promise<void> => {
    const sdk = win?.CrazyGames?.SDK;
    if (!sdk?.init) return Promise.resolve();
    if (!sdkInitPromise) {
      try {
        const res = sdk.init();
        sdkInitPromise = Promise.resolve(res).catch(() => {});
      } catch (_err) {
        sdkInitPromise = Promise.resolve();
      }
    }
    return sdkInitPromise;
  };

  if (platform === 'crazygames') {
    void ensureCrazyGamesInit();
  }

  const notifyGameplayStart = (): void => {
    if (gameplayActive) return;
    gameplayActive = true;
    if (platform === 'crazygames') {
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
    if (platform === 'crazygames') {
      try {
        win?.CrazyGames?.SDK?.game?.gameplayStop?.();
      } catch (_err) {
        // Ignore SDK failures
      }
    }
  };

  const notifyHappyTime = (): void => {
    if (platform === 'crazygames') {
      try {
        win?.CrazyGames?.SDK?.game?.happytime?.();
      } catch (_err) {
        // Ignore SDK failures
      }
    }
  };

  const showRewardedAd = async (placement: RewardedPlacement): Promise<RewardedAdResult> => {
    if (platform === 'none' || showing) {
      return { rewarded: false, platform, error: showing ? 'busy' : 'unavailable' };
    }
    showing = true;
    const wasGameplayActive = gameplayActive;
    if (wasGameplayActive) {
      notifyGameplayStop();
    }
    options.onAdStart?.(placement);

    let result: RewardedAdResult = { rewarded: false, platform };
    try {
      if (platform === 'debug') {
        if (debugDelayMs > 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, debugDelayMs));
        }
        result = { rewarded: true, platform };
      } else if (platform === 'crazygames') {
        await ensureCrazyGamesInit();
        const requestAd = win?.CrazyGames?.SDK?.ad?.requestAd;
        if (!requestAd) {
          result = { rewarded: false, platform, error: 'sdk_missing' };
        } else {
          result = await new Promise<RewardedAdResult>((resolve) => {
            let settled = false;
            const finish = (res: RewardedAdResult): void => {
              if (settled) return;
              settled = true;
              resolve(res);
            };
            try {
              requestAd('rewarded', {
                adStarted: () => {},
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
        }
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
      options.onAdEnd?.(placement, result);
      if (wasGameplayActive) {
        notifyGameplayStart();
      }
    }
    return result;
  };

  return {
    platform,
    isRewardedAvailable: () => platform !== 'none',
    showRewardedAd,
    notifyGameplayStart,
    notifyGameplayStop,
    notifyHappyTime,
  };
}
