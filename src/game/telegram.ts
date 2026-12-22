export interface TelegramHapticFeedback {
  notificationOccurred(kind: 'error' | 'success' | 'warning'): void;
  impactOccurred(style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft'): void;
}

export interface TelegramWebApp {
  initData?: string;
  ready(): void;
  expand(): void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  HapticFeedback?: TelegramHapticFeedback;
}

export type HapticKind = 'error' | 'success' | 'warning' | 'light' | 'medium' | 'heavy';

export interface TelegramBridge {
  webApp: TelegramWebApp | null;
  isTelegram: boolean;
  haptic: (kind: HapticKind) => void;
}

type TelegramWindow = Window & {
  Telegram?: { WebApp?: TelegramWebApp };
};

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
    isTelegram: Boolean(webApp?.initData),
    haptic: createHaptic(webApp),
  };
}
