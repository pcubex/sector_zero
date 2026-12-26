export type AnalyticsAdPlacement = 'revive' | 'x2_reward' | 'reroll_directive' | 'midgame';

export interface LevelStartParams {
  mode: string;
  mapId: number;
  difficulty: string;
}

export interface LevelWinParams {
  mode: string;
  mapId: number;
  difficulty: string;
  stars: number;
  wave: number;
}

export interface LevelLoseParams {
  mode: string;
  mapId: number;
  difficulty: string;
  wave: number;
}

export interface AdEventParams {
  placement: AnalyticsAdPlacement;
}

export interface AnalyticsEventMap {
  level_start: LevelStartParams;
  level_win: LevelWinParams;
  level_lose: LevelLoseParams;
  ad_offered: AdEventParams;
  ad_watched: AdEventParams;
}

export type AnalyticsEventName = keyof AnalyticsEventMap;

export type AnalyticsProvider = 'ga4' | 'plausible' | 'both' | 'none';

export interface AnalyticsScriptElementLike {
  async: boolean;
  defer?: boolean;
  src: string;
  setAttribute(name: string, value: string): void;
}

export interface AnalyticsDocumentLike {
  head?: {
    appendChild(node: unknown): unknown;
  } | null;
  createElement?(tagName: string): AnalyticsScriptElementLike;
  querySelector?(selector: string): unknown;
}

export interface AnalyticsWindowLike {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  plausible?: ((eventName: string, options?: { props?: Record<string, unknown> }) => void) & {
    q?: unknown[][];
  };
  document?: AnalyticsDocumentLike | null;
}

export interface AnalyticsServiceOptions {
  gaMeasurementId?: string;
  plausibleDomain?: string;
  windowObj?: AnalyticsWindowLike | null;
  documentObj?: AnalyticsDocumentLike | null;
}

export interface AnalyticsService {
  readonly provider: AnalyticsProvider;
  readonly enabled: boolean;
  init(): void;
  track<K extends AnalyticsEventName>(event: K, params: AnalyticsEventMap[K]): void;
  trackLevelStart(params: LevelStartParams): void;
  trackLevelWin(params: LevelWinParams): void;
  trackLevelLose(params: LevelLoseParams): void;
  trackAdOffered(params: AdEventParams): void;
  trackAdWatched(params: AdEventParams): void;
}

function readEnvVar(key: string): string {
  try {
    const env = (import.meta as { env?: Record<string, unknown> }).env;
    const raw = env?.[key];
    return typeof raw === 'string' ? raw.trim() : '';
  } catch (_err) {
    return '';
  }
}

export function normalizeAdPlacement(placement: string): AnalyticsAdPlacement {
  if (placement === 'double_reward' || placement === 'x2_reward') return 'x2_reward';
  if (placement === 'directive_reroll' || placement === 'reroll_directive') {
    return 'reroll_directive';
  }
  if (placement === 'midgame') return 'midgame';
  return 'revive';
}

function resolveProvider(gaId: string, plausibleDomain: string): AnalyticsProvider {
  if (gaId && plausibleDomain) return 'both';
  if (gaId) return 'ga4';
  if (plausibleDomain) return 'plausible';
  return 'none';
}

export function createAnalyticsService(options: AnalyticsServiceOptions = {}): AnalyticsService {
  const gaMeasurementId = (options.gaMeasurementId ?? readEnvVar('VITE_GA_MEASUREMENT_ID')).trim();
  const plausibleDomain = (options.plausibleDomain ?? readEnvVar('VITE_PLAUSIBLE_DOMAIN')).trim();
  const provider = resolveProvider(gaMeasurementId, plausibleDomain);
  const enabled = provider !== 'none';

  const win =
    options.windowObj !== undefined
      ? options.windowObj
      : typeof window !== 'undefined'
        ? (window as unknown as AnalyticsWindowLike)
        : null;

  const doc =
    options.documentObj !== undefined
      ? options.documentObj
      : win?.document !== undefined
        ? win.document
        : typeof document !== 'undefined'
          ? (document as unknown as AnalyticsDocumentLike)
          : null;

  let initialized = false;

  const ensureGaInitialized = (): void => {
    if (!gaMeasurementId || !win) return;
    try {
      if (!Array.isArray(win.dataLayer)) {
        win.dataLayer = [];
      }
      if (typeof win.gtag !== 'function') {
        win.gtag = (...args: unknown[]) => {
          win.dataLayer?.push(args);
        };
      }
      win.gtag('js', new Date());
      win.gtag('config', gaMeasurementId, { send_page_view: true });

      const scriptSrc = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`;
      if (doc?.head && doc.createElement && !doc.querySelector?.(`script[src="${scriptSrc}"]`)) {
        const script = doc.createElement('script');
        script.async = true;
        script.src = scriptSrc;
        doc.head.appendChild(script);
      }
    } catch (_err) {
      // Never block offline execution or throw analytics errors
    }
  };

  const ensurePlausibleInitialized = (): void => {
    if (!plausibleDomain || !win) return;
    try {
      if (typeof win.plausible !== 'function') {
        const stub = Object.assign(
          (...args: unknown[]) => {
            stub.q.push(args);
          },
          { q: [] as unknown[][] }
        );
        win.plausible = stub;
      }

      const scriptSrc = 'https://plausible.io/js/script.js';
      if (doc?.head && doc.createElement && !doc.querySelector?.(`script[src="${scriptSrc}"]`)) {
        const script = doc.createElement('script');
        script.async = true;
        script.defer = true;
        script.src = scriptSrc;
        script.setAttribute('data-domain', plausibleDomain);
        doc.head.appendChild(script);
      }
    } catch (_err) {
      // Never block offline execution or throw analytics errors
    }
  };

  const init = (): void => {
    if (!enabled || initialized) return;
    initialized = true;
    if (gaMeasurementId) ensureGaInitialized();
    if (plausibleDomain) ensurePlausibleInitialized();
  };

  const track = <K extends AnalyticsEventName>(event: K, params: AnalyticsEventMap[K]): void => {
    if (!enabled || !win) return;
    if (!initialized) init();
    const props = { ...params } as Record<string, unknown>;
    if (gaMeasurementId) {
      try {
        win.gtag?.('event', event, props);
      } catch (_err) {
        // Silent no-op on runtime error
      }
    }
    if (plausibleDomain) {
      try {
        win.plausible?.(event, { props });
      } catch (_err) {
        // Silent no-op on runtime error
      }
    }
  };

  return {
    provider,
    enabled,
    init,
    track,
    trackLevelStart: (params) => track('level_start', params),
    trackLevelWin: (params) => track('level_win', params),
    trackLevelLose: (params) => track('level_lose', params),
    trackAdOffered: (params) => track('ad_offered', params),
    trackAdWatched: (params) => track('ad_watched', params),
  };
}

let defaultService: AnalyticsService | null = null;

function getDefaultAnalytics(): AnalyticsService {
  if (!defaultService) {
    defaultService = createAnalyticsService();
  }
  return defaultService;
}

export function initAnalytics(): void {
  getDefaultAnalytics().init();
}

export function trackLevelStart(params: LevelStartParams): void {
  getDefaultAnalytics().trackLevelStart(params);
}

export function trackLevelWin(params: LevelWinParams): void {
  getDefaultAnalytics().trackLevelWin(params);
}

export function trackLevelLose(params: LevelLoseParams): void {
  getDefaultAnalytics().trackLevelLose(params);
}

export function trackAdOffered(params: AdEventParams): void {
  getDefaultAnalytics().trackAdOffered(params);
}

export function trackAdWatched(params: AdEventParams): void {
  getDefaultAnalytics().trackAdWatched(params);
}
