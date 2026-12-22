export interface TelegramHapticFeedback {
  notificationOccurred(kind: 'error' | 'success' | 'warning'): void;
  impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void;
}

export interface TelegramCloudStorage {
  setItem(key: string, value: string, callback?: (error: Error | string | null, stored?: boolean) => void): void;
  getItem(key: string, callback: (error: Error | string | null, value?: string) => void): void;
  getItems(keys: string[], callback: (error: Error | string | null, values?: Record<string, string>) => void): void;
  removeItem(key: string, callback?: (error: Error | string | null, removed?: boolean) => void): void;
  removeItems?: (keys: string[], callback?: (error: Error | string | null, removed?: boolean) => void) => void;
}

export interface CloudStorageLike {
  getItems(keys: string[]): Promise<Record<string, string>>;
  setItem(key: string, value: string): Promise<boolean>;
  removeItems(keys: string[]): Promise<boolean>;
}

export interface TelegramSafeAreaInset {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface TelegramInsets {
  safeTop: number;
  contentTop: number;
  safeBottom: number;
  contentBottom: number;
  safeLeft: number;
  safeRight: number;
}

export interface TelegramWebApp {
  initData?: string;
  version?: string;
  platform?: string;
  isFullscreen?: boolean;
  viewportHeight?: number;
  viewportStableHeight?: number;
  safeAreaInset?: TelegramSafeAreaInset;
  contentSafeAreaInset?: TelegramSafeAreaInset;
  isVersionAtLeast?: (version: string) => boolean;
  initDataUnsafe?: {
    user?: {
      id?: number;
      first_name?: string;
      username?: string;
      language_code?: string;
    };
  };
  ready(): void;
  expand(): void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  onEvent?: (eventType: string, eventHandler: () => void) => void;
  offEvent?: (eventType: string, eventHandler: () => void) => void;
  HapticFeedback?: TelegramHapticFeedback;
  CloudStorage?: TelegramCloudStorage;
}

export type HapticKind = 'error' | 'success' | 'warning' | 'light' | 'medium' | 'heavy';

export interface TelegramBridge {
  webApp: TelegramWebApp | null;
  isTelegram: boolean;
  haptic: (kind: HapticKind) => void;
  cloudStorage: CloudStorageLike | null;
  bindViewport: (onLayoutChange?: () => void) => () => void;
}

type TelegramWindow = Window & {
  Telegram?: { WebApp?: TelegramWebApp };
};

const VIEWPORT_EVENTS = [
  'safeAreaChanged',
  'contentSafeAreaChanged',
  'fullscreenChanged',
  'viewportChanged',
] as const;

export function isTelegramContext(tg: TelegramWebApp | null): boolean {
  return Boolean(tg && (tg.initData || (tg.platform && tg.platform !== 'unknown')));
}

function clampInset(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

export function computeTelegramInsets(tg: TelegramWebApp | null): TelegramInsets {
  if (!isTelegramContext(tg) || !tg) {
    return {
      safeTop: 0,
      contentTop: 0,
      safeBottom: 0,
      contentBottom: 0,
      safeLeft: 0,
      safeRight: 0,
    };
  }
  const safeTop = clampInset(tg.safeAreaInset?.top);
  let contentTop = clampInset(tg.contentSafeAreaInset?.top);
  if (tg.isFullscreen && contentTop === 0) {
    contentTop = 46;
  }
  return {
    safeTop,
    contentTop,
    safeBottom: clampInset(tg.safeAreaInset?.bottom),
    contentBottom: clampInset(tg.contentSafeAreaInset?.bottom),
    safeLeft: clampInset(tg.safeAreaInset?.left),
    safeRight: clampInset(tg.safeAreaInset?.right),
  };
}

export function applyTelegramViewport(tg: TelegramWebApp | null): string {
  const insets = computeTelegramInsets(tg);
  const inTg = isTelegramContext(tg);
  const isFullscreen = Boolean(inTg && tg?.isFullscreen);
  const stableH =
    inTg &&
    typeof tg?.viewportStableHeight === 'number' &&
    Number.isFinite(tg.viewportStableHeight) &&
    tg.viewportStableHeight > 0
      ? Math.round(tg.viewportStableHeight)
      : 0;

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.style.setProperty('--tg-safe-top', `${insets.safeTop}px`);
    root.style.setProperty('--tg-content-top', `${insets.contentTop}px`);
    root.style.setProperty('--tg-safe-bottom', `${insets.safeBottom}px`);
    root.style.setProperty('--tg-content-bottom', `${insets.contentBottom}px`);
    root.style.setProperty('--tg-safe-left', `${insets.safeLeft}px`);
    root.style.setProperty('--tg-safe-right', `${insets.safeRight}px`);
    if (stableH > 0) {
      root.style.setProperty('--app-height', `${stableH}px`);
    } else {
      root.style.removeProperty('--app-height');
    }
    root.classList.toggle('tg-app', inTg);
    root.classList.toggle('tg-fullscreen', isFullscreen);
  }

  return `${inTg ? 1 : 0}|${isFullscreen ? 1 : 0}|${insets.safeTop}|${insets.contentTop}|${insets.safeBottom}|${insets.contentBottom}|${insets.safeLeft}|${insets.safeRight}|${stableH}`;
}

export function bindTelegramViewport(
  tg: TelegramWebApp | null,
  onLayoutChange?: () => void
): () => void {
  let lastKey = applyTelegramViewport(tg);
  if (!tg || !isTelegramContext(tg)) {
    return () => {};
  }

  const sync = (): void => {
    const nextKey = applyTelegramViewport(tg);
    if (nextKey !== lastKey) {
      lastKey = nextKey;
      onLayoutChange?.();
    }
  };

  if (typeof tg.onEvent === 'function') {
    for (const ev of VIEWPORT_EVENTS) {
      try {
        tg.onEvent(ev, sync);
      } catch (_err) {
        // Ignore unsupported events
      }
    }
  }

  const rafId =
    typeof requestAnimationFrame === 'function' ? requestAnimationFrame(sync) : null;
  const timerId = setTimeout(sync, 250);

  return () => {
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    clearTimeout(timerId);
    if (typeof tg.offEvent === 'function') {
      for (const ev of VIEWPORT_EVENTS) {
        try {
          tg.offEvent(ev, sync);
        } catch (_err) {
          // Ignore
        }
      }
    }
  };
}

export function isCloudStorageSupported(tg: TelegramWebApp | null): boolean {
  if (!isTelegramContext(tg) || !tg?.CloudStorage) return false;
  if (
    typeof tg.CloudStorage.getItems !== 'function' ||
    typeof tg.CloudStorage.setItem !== 'function'
  ) {
    return false;
  }
  if (typeof tg.isVersionAtLeast === 'function' && !tg.isVersionAtLeast('6.9')) {
    return false;
  }
  return true;
}

function withTimeout<T>(
  run: (resolve: (value: T) => void, reject: (err: unknown) => void) => void,
  timeoutMs: number
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error(`Telegram CloudStorage timeout after ${timeoutMs}ms`));
    }, timeoutMs);

    const safeResolve = (value: T): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const safeReject = (err: unknown): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    };

    try {
      run(safeResolve, safeReject);
    } catch (err) {
      safeReject(err);
    }
  });
}

export function createCloudStorageAdapter(
  tg: TelegramWebApp | null,
  timeoutMs = 6000
): CloudStorageLike | null {
  if (!isCloudStorageSupported(tg) || !tg?.CloudStorage) return null;
  const cs = tg.CloudStorage;

  return {
    getItems(keys: string[]): Promise<Record<string, string>> {
      return withTimeout<Record<string, string>>((resolve, reject) => {
        cs.getItems(keys, (error, values) => {
          if (error) reject(error);
          else resolve(values ?? {});
        });
      }, timeoutMs);
    },
    setItem(key: string, value: string): Promise<boolean> {
      return withTimeout<boolean>((resolve, reject) => {
        cs.setItem(key, value, (error, stored) => {
          if (error) reject(error);
          else resolve(stored !== false);
        });
      }, timeoutMs);
    },
    async removeItems(keys: string[]): Promise<boolean> {
      if (keys.length === 0) return true;
      if (typeof cs.removeItems === 'function') {
        return withTimeout<boolean>((resolve, reject) => {
          cs.removeItems!(keys, (error, removed) => {
            if (error) reject(error);
            else resolve(removed !== false);
          });
        }, timeoutMs);
      }
      for (const key of keys) {
        await withTimeout<boolean>((resolve, reject) => {
          cs.removeItem(key, (error, removed) => {
            if (error) reject(error);
            else resolve(removed !== false);
          });
        }, timeoutMs);
      }
      return true;
    },
  };
}

export function initTelegram(): TelegramWebApp | null {
  const tg =
    typeof window !== 'undefined' ? (window as TelegramWindow).Telegram?.WebApp ?? null : null;
  try {
    if (tg) {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === 'function') tg.disableVerticalSwipes();
      if (typeof tg.setHeaderColor === 'function') tg.setHeaderColor('#0d1116');
      if (typeof tg.setBackgroundColor === 'function') tg.setBackgroundColor('#0d1116');
      if (typeof tg.setBottomBarColor === 'function') tg.setBottomBarColor('#090d11');
      applyTelegramViewport(tg);
    }
  } catch (_err) {
    // Safe fallback outside Telegram
  }
  return tg;
}

export function createHaptic(tg: TelegramWebApp | null): (kind: HapticKind) => void {
  return (kind: HapticKind): void => {
    try {
      const hf = tg?.HapticFeedback;
      if (!hf) {
        // PWA / plain browser fallback (Android; iOS Safari ignores vibrate)
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(kind === 'heavy' || kind === 'error' ? 30 : kind === 'medium' ? 18 : 8);
        }
        return;
      }
      if (kind === 'error' || kind === 'success' || kind === 'warning') {
        hf.notificationOccurred(kind);
      } else {
        hf.impactOccurred(kind || 'light');
      }
    } catch (_err) {
      // Ignore
    }
  };
}

export function createTelegramBridge(): TelegramBridge {
  const webApp = initTelegram();
  return {
    webApp,
    isTelegram: isTelegramContext(webApp),
    haptic: createHaptic(webApp),
    cloudStorage: createCloudStorageAdapter(webApp),
    bindViewport: (onLayoutChange) => bindTelegramViewport(webApp, onLayoutChange),
  };
}
