// ------------------------------------------------------------------
// Localisation (EN / UK / DE / FR / ES / PT-BR)
//
// - `locales/en.ts` is the source of truth; every other locale file is
//   strictly typed as Record<TKey, string> (verified by tsc and unit tests).
// - Plural forms use the suffixes _one / _few / _many / _other and are read with tn().
// - Static markup uses data-i18n, data-i18n-title and data-i18n-aria attributes.
// ------------------------------------------------------------------

import { en, type TKey } from './locales/en.ts';
import { uk } from './locales/uk.ts';
import { de } from './locales/de.ts';
import { fr } from './locales/fr.ts';
import { es } from './locales/es.ts';
import { ptBr } from './locales/pt-br.ts';

export type { TKey };
export type Lang = 'en' | 'uk' | 'de' | 'fr' | 'es' | 'pt-br';
export type Locale = Lang;

export const LANGS: readonly Lang[] = ['en', 'uk', 'de', 'fr', 'es', 'pt-br'];
export const LANG_KEY = 'sector_zero_lang_v1';

export interface LocaleMeta {
  code: Lang;
  short: string;
  label: string;
  htmlLang: string;
}

export const LOCALE_META: Record<Lang, LocaleMeta> = {
  en: { code: 'en', short: 'EN', label: 'English', htmlLang: 'en' },
  uk: { code: 'uk', short: 'УК', label: 'Українська', htmlLang: 'uk' },
  de: { code: 'de', short: 'DE', label: 'Deutsch', htmlLang: 'de' },
  fr: { code: 'fr', short: 'FR', label: 'Français', htmlLang: 'fr' },
  es: { code: 'es', short: 'ES', label: 'Español', htmlLang: 'es' },
  'pt-br': { code: 'pt-br', short: 'PT-BR', label: 'Português (BR)', htmlLang: 'pt-BR' },
};

const DICTS: Record<Lang, Record<TKey, string>> = {
  en,
  uk,
  de,
  fr,
  es,
  'pt-br': ptBr,
};

function isLang(value: string | null | undefined): value is Lang {
  return value != null && (LANGS as readonly string[]).includes(value);
}

export function getTranslationKeys(lang: Lang): string[] {
  return Object.keys(DICTS[lang]);
}

export function getRawTranslation(lang: Lang, key: string): string | undefined {
  return (DICTS[lang] as Record<string, string>)[key];
}

// ------------------------------------------------------------------
// State & Auto-detection
// ------------------------------------------------------------------
type TgWindow = {
  Telegram?: { WebApp?: { initDataUnsafe?: { user?: { language_code?: string } } } };
};

/** Maps a BCP-47 language tag (e.g. "de-AT", "pt_BR", "uk") to a supported locale. */
export function matchLocale(raw: string | null | undefined): Lang | null {
  if (!raw) return null;
  const tag = raw.trim().toLowerCase().replace(/_/g, '-');
  if (!tag) return null;
  if (tag === 'pt-br' || tag.startsWith('pt-br-') || tag === 'pt' || tag.startsWith('pt-')) {
    return 'pt-br';
  }
  const base = tag.split('-')[0];
  if (base === 'uk') return 'uk';
  if (base === 'de') return 'de';
  if (base === 'fr') return 'fr';
  if (base === 'es') return 'es';
  if (base === 'en') return 'en';
  return null;
}

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (isLang(saved)) return saved;
  } catch (_err) {
    // storage unavailable
  }
  const tgLang =
    typeof window !== 'undefined'
      ? (window as unknown as TgWindow).Telegram?.WebApp?.initDataUnsafe?.user?.language_code
      : undefined;
  const navLang = typeof navigator !== 'undefined' ? navigator.language : undefined;
  return matchLocale(tgLang) ?? matchLocale(navLang) ?? 'en';
}

let current: Lang = 'en';
const listeners: Array<() => void> = [];

export function getLang(): Lang {
  return current;
}

export function initLang(): Lang {
  current = detectLang();
  applyStaticTranslations();
  return current;
}

export function setLang(lang: Lang): void {
  if (!isLang(lang) || lang === current) return;
  current = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch (_err) {
    // ignore
  }
  applyStaticTranslations();
  for (const cb of listeners) cb();
}

export function toggleLang(): void {
  const idx = LANGS.indexOf(current);
  setLang(LANGS[(idx + 1) % LANGS.length]);
}

export function onLangChange(cb: () => void): void {
  listeners.push(cb);
}

// ------------------------------------------------------------------
// Lookup helpers
// ------------------------------------------------------------------
type Params = Record<string, string | number>;

function fill(template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in params ? String(params[k]) : m
  );
}

export function t(key: TKey, params?: Params): string {
  const raw = DICTS[current][key] ?? en[key] ?? key;
  return fill(raw, { g: DICTS[current]['unit.gold'] ?? 'g', ...(params || {}) });
}

/** Plural-aware lookup: uses key_one / key_few / key_many / key_other. */
export function tn(base: string, n: number, params?: Params): string {
  const cat = new Intl.PluralRules(LOCALE_META[current].htmlLang).select(n);
  const dict = DICTS[current] as Record<string, string>;
  const raw =
    dict[`${base}_${cat}`] ??
    dict[`${base}_other`] ??
    dict[`${base}_many`] ??
    (en as Record<string, string>)[`${base}_other`] ??
    base;
  return fill(raw, { g: dict['unit.gold'] ?? 'g', n, ...(params || {}) });
}

export function towerName(id: string): string {
  return t(`tower.${id}.name` as TKey);
}
export function towerShort(id: string): string {
  return t(`tower.${id}.short` as TKey);
}
export function towerRole(id: string): string {
  return t(`tower.${id}.role` as TKey);
}
export function targetModeLabel(mode: 'ground' | 'air' | 'both'): string {
  return t(`target.${mode}` as TKey);
}
export function enemyName(id: string): string {
  return t(`enemy.${id}.name` as TKey);
}
export function enemyDesc(id: string): string {
  return t(`enemy.${id}.desc` as TKey);
}
export function sectorName(id: number): string {
  if (id === -1) return t('daily.title');
  return t(`sec.${id}.name` as TKey);
}
export function sectorSub(id: number): string {
  return t(`sec.${id}.sub` as TKey);
}
export function classicMapName(id: number): string {
  return t(`classic.${id}.name` as TKey);
}
export function classicMapSub(id: number): string {
  return t(`classic.${id}.sub` as TKey);
}

const REASON_KEYS: Record<string, TKey> = {
  'Out of sector bounds': 'reason.bounds',
  'Cannot block Breach or Blast Door': 'reason.critical',
  'Impassable terrain obstacle': 'reason.terrain',
  'Sector tile occupied': 'reason.occupied',
  'Blocks route from Breach to Blast Door': 'reason.sealed',
  'Would trap active Xenos': 'reason.trap',
  'No valid path': 'reason.nopath',
};

/** Placement checks return English text; map it to the active language. */
export function translateReason(reason: string): string {
  const key = REASON_KEYS[reason];
  return key ? t(key) : reason;
}

// ------------------------------------------------------------------
// Static markup
// ------------------------------------------------------------------
export function applyStaticTranslations(root?: ParentNode): void {
  if (typeof document === 'undefined') return;
  root = root ?? document;
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as TKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    el.title = t(el.dataset.i18nTitle as TKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria as TKey));
  });
  document.documentElement.lang = LOCALE_META[current].htmlLang;
  document.title = t('app.title');
}
