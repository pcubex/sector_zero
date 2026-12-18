// Registers the service worker for the standalone PWA build.
// Skipped in dev (it would cache HMR files) and inside Telegram (its webview manages updates itself).
type TgWindow = { Telegram?: { WebApp?: { initData?: string } } };

export function registerPwa(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  if ((window as unknown as TgWindow).Telegram?.WebApp?.initData) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Not fatal: the game works online without it.
    });
  });
}
