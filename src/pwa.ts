// Registers the service worker (prod only, outside Telegram) and wires
// contextual PWA install controls + Armored HUD guide modal (dev & prod).
import { onLangChange, t } from './game/i18n.ts';
import { isTelegramContext, type TelegramWebApp } from './game/telegram.ts';

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type PwaInstallPlatform = 'native' | 'ios' | 'desktop';

export interface PwaEnvInput {
  isTelegram: boolean;
  inIframe: boolean;
  isStandaloneMedia: boolean;
  isNavigatorStandalone: boolean;
  isInstalled?: boolean;
}

type PwaWindowLike = {
  self?: unknown;
  top?: unknown;
  Telegram?: { WebApp?: TelegramWebApp };
  matchMedia?: (query: string) => { matches: boolean; addEventListener?: (type: string, cb: () => void) => void };
};

type PwaNavigatorLike = {
  standalone?: boolean;
  userAgent?: string;
  maxTouchPoints?: number;
};

export function isTelegramMiniApp(win?: PwaWindowLike | null): boolean {
  const target = win ?? (typeof window !== 'undefined' ? (window as unknown as PwaWindowLike) : null);
  return isTelegramContext(target?.Telegram?.WebApp ?? null);
}

export function isEmbeddedInIframe(win?: PwaWindowLike | null): boolean {
  const target = win ?? (typeof window !== 'undefined' ? (window as unknown as PwaWindowLike) : null);
  if (!target) return false;
  try {
    return target.self !== target.top;
  } catch {
    return true;
  }
}

export function isStandalonePwa(win?: PwaWindowLike | null, nav?: PwaNavigatorLike | null): boolean {
  const targetWin = win ?? (typeof window !== 'undefined' ? (window as unknown as PwaWindowLike) : null);
  const targetNav = nav ?? (typeof navigator !== 'undefined' ? (navigator as unknown as PwaNavigatorLike) : null);
  const mediaStandalone = Boolean(targetWin?.matchMedia?.('(display-mode: standalone)')?.matches);
  const iosStandalone = Boolean(targetNav?.standalone);
  return mediaStandalone || iosStandalone;
}

export function canShowPwaInstallPrompt(env: PwaEnvInput): boolean {
  return (
    !env.isTelegram &&
    !env.inIframe &&
    !env.isStandaloneMedia &&
    !env.isNavigatorStandalone &&
    !env.isInstalled
  );
}

export function detectPwaPlatform(
  userAgent: string,
  maxTouchPoints: number,
  hasDeferredPrompt: boolean
): PwaInstallPlatform {
  if (hasDeferredPrompt) return 'native';
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1)) {
    return 'ios';
  }
  return 'desktop';
}

let installUiInitialized = false;

function initPwaInstallUI(): void {
  if (installUiInitialized || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  installUiInitialized = true;

  const win = window as unknown as PwaWindowLike;
  const nav = navigator as unknown as PwaNavigatorLike;

  const footer = document.getElementById('menu-footer');
  const installTag = document.getElementById('menu-footer-install-tag');
  const settingsRow = document.getElementById('settings-pwa-row');
  const settingsBtn = document.getElementById('btn-settings-pwa-install') as HTMLButtonElement | null;
  const dialog = document.getElementById('pwa-install-modal') as HTMLDialogElement | null;
  const closeBtn = document.getElementById('btn-close-pwa-install') as HTMLButtonElement | null;
  const subEl = document.getElementById('pwa-install-sub');
  const iosSteps = document.getElementById('pwa-install-steps-ios');
  const desktopSteps = document.getElementById('pwa-install-steps-desktop');

  let deferredPrompt: BeforeInstallPromptEvent | null = null;
  let isInstalled = false;

  const isEligible = (): boolean =>
    canShowPwaInstallPrompt({
      isTelegram: isTelegramMiniApp(win),
      inIframe: isEmbeddedInIframe(win),
      isStandaloneMedia: Boolean(win.matchMedia?.('(display-mode: standalone)')?.matches),
      isNavigatorStandalone: Boolean(nav.standalone),
      isInstalled,
    });

  const isDialogOpen = (): boolean => Boolean(dialog && dialog.hasAttribute('open'));

  const syncModalContent = (): void => {
    const platform = detectPwaPlatform(nav.userAgent ?? '', nav.maxTouchPoints ?? 0, false);
    const isIos = platform === 'ios';
    if (iosSteps) iosSteps.hidden = !isIos;
    if (desktopSteps) desktopSteps.hidden = isIos;
    if (subEl) subEl.textContent = t(isIos ? 'pwa.install.iosSub' : 'pwa.install.desktopSub');
  };

  const closeModal = (): void => {
    if (!dialog || !isDialogOpen()) return;
    if (typeof dialog.close === 'function') {
      dialog.close();
    } else {
      dialog.removeAttribute('open');
      dialog.returnValue = '';
    }
  };

  const openModal = (): void => {
    if (!dialog) return;
    syncModalContent();
    if (isDialogOpen()) return;
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  };

  const syncInstallUi = (): void => {
    const eligible = isEligible();
    if (footer) {
      footer.classList.toggle('is-installable', eligible);
      if (eligible) {
        const label = t('pwa.install.cta');
        footer.setAttribute('role', 'button');
        footer.setAttribute('tabindex', '0');
        footer.setAttribute('aria-label', label);
        footer.setAttribute('title', label);
      } else {
        footer.removeAttribute('role');
        footer.removeAttribute('tabindex');
        footer.removeAttribute('aria-label');
        footer.removeAttribute('title');
      }
    }
    if (installTag) installTag.hidden = !eligible;
    if (settingsRow) settingsRow.hidden = !eligible;
    if (!eligible) {
      closeModal();
    } else if (isDialogOpen()) {
      syncModalContent();
    }
  };

  const triggerInstall = async (): Promise<void> => {
    if (!isEligible()) return;
    if (deferredPrompt) {
      const promptEvent = deferredPrompt;
      deferredPrompt = null;
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          isInstalled = true;
        }
      } catch {
        // Ignore cancelled or rejected native install prompt.
      }
      syncInstallUi();
      return;
    }
    openModal();
  };

  window.addEventListener('beforeinstallprompt', (event) => {
    if (!isEligible()) return;
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    syncInstallUi();
  });

  window.addEventListener('appinstalled', () => {
    isInstalled = true;
    deferredPrompt = null;
    closeModal();
    syncInstallUi();
  });

  try {
    const standaloneMq = window.matchMedia?.('(display-mode: standalone)');
    if (standaloneMq && typeof standaloneMq.addEventListener === 'function') {
      standaloneMq.addEventListener('change', syncInstallUi);
    }
  } catch {
    // Ignore unsupported matchMedia listeners.
  }

  if (footer) {
    footer.addEventListener('click', () => {
      if (!footer.classList.contains('is-installable')) return;
      void triggerInstall();
    });
    footer.addEventListener('keydown', (event) => {
      if (!footer.classList.contains('is-installable')) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        void triggerInstall();
      }
    });
  }

  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      void triggerInstall();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }

  if (dialog) {
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && isDialogOpen()) {
          e.stopPropagation();
          closeModal();
        }
      },
      true
    );

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });

    // Safari light-dismiss fallback for <dialog closedby="any">
    if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e: PointerEvent): boolean => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) closeModal();
        pressedOutside = false;
      });
    }
  }

  onLangChange(syncInstallUi);
  syncInstallUi();
}

export function registerPwa(): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  initPwaInstallUI();

  const env = (import.meta as { env?: { PROD?: boolean; BASE_URL?: string } }).env;
  if (!env?.PROD || !('serviceWorker' in navigator)) return;
  if (isTelegramMiniApp(window as unknown as PwaWindowLike)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${env.BASE_URL ?? './'}sw.js`).catch(() => {
      // Not fatal: the game works online without it.
    });
  });
}
