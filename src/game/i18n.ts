// ------------------------------------------------------------------
// Localisation (EN / UK)
//
// - `en` is the source of truth; `uk` must define every key (checked by tsc).
// - Plural forms use the suffixes _one / _few / _many / _other and are read with tn().
// - Static markup uses data-i18n, data-i18n-title and data-i18n-aria attributes.
// ------------------------------------------------------------------

export type Lang = 'en' | 'uk';
export const LANGS: readonly Lang[] = ['en', 'uk'];
export const LANG_KEY = 'sector_zero_lang_v1';

const en = {
  // ---- static markup
  'app.title': 'Sector Zero',
  'hud.wave': 'WAVE',
  'hud.wave.tip': 'Current Wave',
  'hud.lives.tip': 'Outpost Integrity',
  'hud.gold.tip': 'Requisition Credits',
  'btn.speed.aria': 'Toggle Game Speed',
  'btn.speed.tip': 'Toggle 1x / 2x Speed',
  'btn.sound': 'Toggle Sound',
  'btn.save.aria': 'Save or Restart Mission',
  'btn.save.tip': 'Save / Restart',
  'btn.pause': 'Pause',
  'btn.pause.aria': 'Pause Mission',
  'canvas.aria': 'Outpost Tactical Grid',
  'dock.fuse': 'TECH FUSE',
  'drawer.title': 'TECH FUSION ARMORY',
  'drawer.sub': 'Upgrade a Tier 1 turret; partner converts into a Barricade',
  'drawer.close': 'Close Tech Fusion Drawer',
  'sector.aria': 'Sector Command',
  'brand.sub': 'Colonial Outpost Defense vs. Xenos Swarms',
  'deploy.tag': 'DEPLOY ›',
  'endless.title': 'ENDLESS BREACH',
  'pause.title': 'MISSION PAUSED',
  'pause.sub': 'Tactical state auto-saves after every drop phase and wave clear.',
  'pause.resume': 'RESUME',
  'pause.restart': 'RESTART SECTOR',
  'btn.sectors': 'SECTORS',
  'victory.title': 'SECTOR SECURED',
  'victory.stars.aria': 'Stars Earned',
  'stat.lives': 'LIVES LEFT',
  'stat.kills': 'XENOS SLAIN',
  'stat.waves': 'WAVES',
  'stat.best': 'BEST WAVE',
  'gameover.title': 'BASE BREACHED',
  'gameover.sub':
    'Xenos overran the reactor blast door. Adjust barricade chokepoints and fuse earlier.',
  'gameover.retry': 'RETRY SECTOR',
  'lang.name': 'EN',
  'lang.tip': 'Language',

  // ---- sector screen
  'sector.waves_one': '{n} Wave',
  'sector.waves_other': '{n} Waves',
  'sector.boss': 'Boss',
  'sector.dualBoss': 'Dual Boss',
  'sector.stars.aria': '{n} of 3 stars',
  'endless.best': 'BEST WAVE {n}',
  'resume.label': 'RESUME {name} · WAVE {n}',

  // ---- primary CTA
  'cta.tapPreview': 'TAP TILE TO PREVIEW',
  'cta.pick': 'PICK 1 OF {n} PODS',
  'cta.send': 'SEND WAVE {n}',
  'cta.active': 'WAVE {n} ACTIVE',
  'cta.drop': 'DROP {name}',
  'cta.deploy': 'DEPLOY {name}',
  'cta.routeBlocked': 'ROUTE BLOCKED',
  'cta.selectTile': 'SELECT TILE',
  'fuse.btn': 'FUSE',

  // ---- modals
  'victory.cleared': '{name} cleared. Outpost perimeter secured.',
  'victory.nextSector': 'NEXT: SECTOR 0{n}',

  // ---- phase banner
  'phase.drop': 'DROP · Pod {i}/{n}',
  'phase.next': 'Next:',
  'phase.select': 'SELECT 1 TURRET TO DEPLOY',
  'phase.selectSub': 'Other {n} lock as Barricades',
  'phase.ready': 'SECTOR {code} · WAVE {n}',
  'phase.route_one': 'Route: {n} tile',
  'phase.route_other': 'Route: {n} tiles',
  'phase.wave': 'WAVE {n}',
  'phase.matriarch': 'MATRIARCH',
  'phase.left': '{n} Xenos left',

  // ---- inspector
  'insp.dropPreview': 'Drop Preview: {name}',
  'insp.previewStats': '{dmg} DMG · {rng} RNG · {route}',
  'insp.blocked': 'Deployment Blocked',
  'insp.towerStats': '{dmg} DMG · {rate}/s · {role}',
  'tag.pod': 'Drop Pod',
  'tag.mk': 'Mk.{n}',
  'btn.upgrade': 'Upgrade {n}{g}',
  'btn.maxMk': 'MAX MK',
  'btn.salvage': 'Salvage {n}{g}',
  'wall.title': 'Armored Barricade',
  'wall.sub': 'Hazard-plated obstacle · Funnels Xenos',
  'terrain.title': 'Natural Sector Terrain',
  'terrain.sub': 'Permanent impassable obstacle',
  'idle.next': 'Next Drop Pod: {name}',
  'idle.nextSub': 'Tap open ground to preview · {role}',
  'idle.select': 'Select 1 Drop Pod to Activate',
  'idle.selectSub': 'Tap a pulsing pod to inspect, tap again to deploy',
  'idle.ready': 'Kill-Zone Ready',
  'idle.readySub': 'Upgrade turrets, fuse tech modules, or start wave',
  'idle.engaged': 'Wave {n} Engaged',
  'idle.engagedSub': 'Tap any turret to inspect or upgrade',

  // ---- in-world text
  'float.stun': 'STUN',
  'float.split': 'SPLIT',
  'float.life': '-{n} LIFE',
  'float.clear': 'WAVE CLEAR +{n}{g}',
  'float.mk': 'MK.{n}',
  'map.spawn': 'HIVE',
  'map.exit': 'GATE',
  'unit.gold': 'g',
  'unit.dmg': 'DMG',

  // ---- placement errors (matched by their English source text)
  'reason.bounds': 'Out of sector bounds',
  'reason.critical': 'Cannot block Breach or Blast Door',
  'reason.terrain': 'Impassable terrain obstacle',
  'reason.occupied': 'Sector tile occupied',
  'reason.sealed': 'Blocks route from Breach to Blast Door',
  'reason.trap': 'Would trap active Xenos',
  'reason.nopath': 'No valid path',

  // ---- towers
  'tower.plasma.name': 'Plasma Bolter',
  'tower.plasma.short': 'Plasma',
  'tower.plasma.role': 'Twin-barrel high DMG',
  'tower.cryo.name': 'Cryo Emitter',
  'tower.cryo.short': 'Cryo',
  'tower.cryo.role': 'Long range · 30% Cryo Slow',
  'tower.mortar.name': 'Siege Mortar',
  'tower.mortar.short': 'Mortar',
  'tower.mortar.role': 'Explosive Splash AoE',
  'tower.gatling.name': 'Rotary Gatling',
  'tower.gatling.short': 'Gatling',
  'tower.gatling.role': 'Rapid rotary AA · Anti-Swarm',
  'tower.acid_mist.name': 'Acid Mist',
  'tower.acid_mist.short': 'Acid Mist',
  'tower.acid_mist.role': 'Long-range chemical fog + Slow',
  'tower.napalm_siege.name': 'Napalm Siege',
  'tower.napalm_siege.short': 'Napalm',
  'tower.napalm_siege.role': 'Burning craters · AoE + Burn DoT',
  'tower.tesla_coil.name': 'Tesla Coil',
  'tower.tesla_coil.short': 'Tesla',
  'tower.tesla_coil.role': 'High-voltage arc (3 Xenos)',
  'tower.railgun.name': 'Railgun',
  'tower.railgun.short': 'Railgun',
  'tower.railgun.role': 'Hyper-velocity slug · Slow + Stun',
  'tower.gravity_well.name': 'Gravity Well',
  'tower.gravity_well.short': 'Gravity',
  'tower.gravity_well.role': 'Seismic pulse · Wide AoE Slow',
  'tower.flak_storm.name': 'Flak Storm',
  'tower.flak_storm.short': 'Flak',
  'tower.flak_storm.role': 'Sweeping shrapnel (up to 4 Xenos)',

  // ---- sectors
  'sec.0.name': 'Endless Breach',
  'sec.0.sub': 'Unending Xenos Assault',
  'sec.1.name': 'Dust Outpost',
  'sec.1.sub': 'Martian perimeter · 2 rock pillars',
  'sec.2.name': 'Derelict Deck',
  'sec.2.sub': 'Cargo hull · Staggered bulkheads',
  'sec.3.name': 'Cryo Trench',
  'sec.3.sub': 'Glacial fissure · Twin ice ridges',
  'sec.4.name': 'Acid Marsh',
  'sec.4.sub': 'Toxic basin · 4 bio-craters',
  'sec.5.name': 'Hive Core',
  'sec.5.sub': 'Volcanic spire · Tight choke + Dual Boss',
} as const;

export type TKey = keyof typeof en;

const uk: Record<TKey, string> & Record<string, string> = {
  'app.title': 'Sector Zero',
  'hud.wave': 'ХВИЛЯ',
  'hud.wave.tip': 'Поточна хвиля',
  'hud.lives.tip': 'Цілісність застави',
  'hud.gold.tip': 'Кредити постачання',
  'btn.speed.aria': 'Змінити швидкість гри',
  'btn.speed.tip': 'Швидкість 1x / 2x',
  'btn.sound': 'Звук',
  'btn.save.aria': 'Зберегти або перезапустити місію',
  'btn.save.tip': 'Зберегти / Перезапуск',
  'btn.pause': 'Пауза',
  'btn.pause.aria': 'Призупинити місію',
  'canvas.aria': 'Тактична сітка застави',
  'dock.fuse': 'ЗЛИТТЯ',
  'drawer.title': 'АРСЕНАЛ ЗЛИТТЯ ТЕХНОЛОГІЙ',
  'drawer.sub': 'Покращує турель 1-го рівня; партнер стає барикадою',
  'drawer.close': 'Закрити арсенал',
  'sector.aria': 'Вибір сектора',
  'brand.sub': 'Оборона колонії від роїв ксеносів',
  'deploy.tag': 'У БІЙ ›',
  'endless.title': 'НЕСКІНЧЕННИЙ ПРОРИВ',
  'pause.title': 'МІСІЮ ПРИЗУПИНЕНО',
  'pause.sub': 'Прогрес автоматично зберігається після кожної висадки та зачищеної хвилі.',
  'pause.resume': 'ПРОДОВЖИТИ',
  'pause.restart': 'ПОЧАТИ СЕКТОР ЗНОВУ',
  'btn.sectors': 'СЕКТОРИ',
  'victory.title': 'СЕКТОР ЗАХИЩЕНО',
  'victory.stars.aria': 'Зароблені зірки',
  'stat.lives': 'ЖИТТІВ ЗАЛИШИЛОСЬ',
  'stat.kills': 'ЗНИЩЕНО КСЕНОСІВ',
  'stat.waves': 'ХВИЛЬ',
  'stat.best': 'НАЙКРАЩА ХВИЛЯ',
  'gameover.title': 'БАЗУ ПРОРВАНО',
  'gameover.sub':
    'Ксеноси прорвалися крізь гермошлюз реактора. Змініть вузькі місця з барикад і зливайте технології раніше.',
  'gameover.retry': 'ПОВТОРИТИ СЕКТОР',
  'lang.name': 'УК',
  'lang.tip': 'Мова',

  'sector.waves_one': '{n} хвиля',
  'sector.waves_few': '{n} хвилі',
  'sector.waves_many': '{n} хвиль',
  'sector.waves_other': '{n} хвиль',
  'sector.boss': 'Бос',
  'sector.dualBoss': 'Два боси',
  'sector.stars.aria': '{n} з 3 зірок',
  'endless.best': 'НАЙКРАЩА ХВИЛЯ {n}',
  'resume.label': 'ПРОДОВЖИТИ {name} · ХВИЛЯ {n}',

  'cta.tapPreview': 'ТАПНИ КЛІТИНКУ ДЛЯ ПЕРЕГЛЯДУ',
  'cta.pick': 'ОБЕРИ 1 ІЗ {n} КАПСУЛ',
  'cta.send': 'ЗАПУСТИТИ ХВИЛЮ {n}',
  'cta.active': 'ХВИЛЯ {n} ТРИВАЄ',
  'cta.drop': 'ВИСАДИТИ: {name}',
  'cta.deploy': 'РОЗГОРНУТИ: {name}',
  'cta.routeBlocked': 'МАРШРУТ ЗАБЛОКОВАНО',
  'cta.selectTile': 'ОБЕРИ КЛІТИНКУ',
  'fuse.btn': 'ЗЛИТИ',

  'victory.cleared': '{name} зачищено. Периметр застави надійно захищено.',
  'victory.nextSector': 'ДАЛІ: СЕКТОР 0{n}',

  'phase.drop': 'ВИСАДКА · Капсула {i}/{n}',
  'phase.next': 'Далі:',
  'phase.select': 'ОБЕРИ 1 ТУРЕЛЬ ДЛЯ РОЗГОРТАННЯ',
  'phase.selectSub': 'Решта ({n}) стануть барикадами',
  'phase.ready': 'СЕКТОР {code} · ХВИЛЯ {n}',
  'phase.route_one': 'Маршрут: {n} клітинка',
  'phase.route_few': 'Маршрут: {n} клітинки',
  'phase.route_many': 'Маршрут: {n} клітинок',
  'phase.route_other': 'Маршрут: {n} клітинки',
  'phase.wave': 'ХВИЛЯ {n}',
  'phase.matriarch': 'МАТКА',
  'phase.left': 'Лишилось ксеносів: {n}',

  'insp.dropPreview': 'Попередній перегляд: {name}',
  'insp.previewStats': '{dmg} УРН · {rng} ДАЛЬН · {route}',
  'insp.blocked': 'Висадка неможлива',
  'insp.towerStats': '{dmg} УРН · {rate}/с · {role}',
  'tag.pod': 'Капсула',
  'tag.mk': 'Мк.{n}',
  'btn.upgrade': 'Покращити {n}{g}',
  'btn.maxMk': 'МАКС. Мк',
  'btn.salvage': 'Розібрати {n}{g}',
  'wall.title': 'Броньована барикада',
  'wall.sub': 'Укріплена перешкода · Спрямовує ксеносів',
  'terrain.title': 'Природний рельєф',
  'terrain.sub': 'Непрохідна перешкода',
  'idle.next': 'Наступна капсула: {name}',
  'idle.nextSub': 'Тапни вільну клітинку для перегляду · {role}',
  'idle.select': 'Обери 1 капсулу для активації',
  'idle.selectSub': 'Тапни капсулу, що пульсує, щоб оглянути; ще раз — щоб розгорнути',
  'idle.ready': 'Зона ураження готова',
  'idle.readySub': 'Покращуй турелі, зливай технології або запускай хвилю',
  'idle.engaged': 'Хвиля {n} триває',
  'idle.engagedSub': 'Тапни турель, щоб оглянути або покращити',

  'float.stun': 'ОГЛУШЕННЯ',
  'float.split': 'РОЗПАД',
  'float.life': '-{n} ♥',
  'float.clear': 'ХВИЛЮ ЗАЧИЩЕНО +{n}{g}',
  'float.mk': 'МК.{n}',
  'map.spawn': 'ВУЛИК',
  'map.exit': 'ШЛЮЗ',
  'unit.gold': 'кр',
  'unit.dmg': 'УРН',

  'reason.bounds': 'За межами сектора',
  'reason.critical': 'Не можна блокувати вулик або гермошлюз',
  'reason.terrain': 'Непрохідна перешкода',
  'reason.occupied': 'Клітинка зайнята',
  'reason.sealed': 'Перекриває шлях від вулика до гермошлюзу',
  'reason.trap': 'Це замурує ксеносів на полі',
  'reason.nopath': 'Немає доступного шляху',

  'tower.plasma.name': 'Плазмовий болтер',
  'tower.plasma.short': 'Плазма',
  'tower.plasma.role': 'Здвоєний ствол · високий урон',
  'tower.cryo.name': 'Кріо-випромінювач',
  'tower.cryo.short': 'Кріо',
  'tower.cryo.role': 'Далекобійний · сповільнення 30%',
  'tower.mortar.name': 'Облоговий міномет',
  'tower.mortar.short': 'Міномет',
  'tower.mortar.role': 'Вибухи по площі',
  'tower.gatling.name': 'Роторний гатлінг',
  'tower.gatling.short': 'Гатлінг',
  'tower.gatling.role': 'Швидкий вогонь · проти роїв',
  'tower.acid_mist.name': 'Кислотний туман',
  'tower.acid_mist.short': 'Кислота',
  'tower.acid_mist.role': 'Хімічна хмара здалеку + сповільнення',
  'tower.napalm_siege.name': 'Напалмова облога',
  'tower.napalm_siege.short': 'Напалм',
  'tower.napalm_siege.role': 'Палаючі кратери · площа + підпал',
  'tower.tesla_coil.name': 'Котушка Тесли',
  'tower.tesla_coil.short': 'Тесла',
  'tower.tesla_coil.role': 'Високовольтна дуга (3 цілі)',
  'tower.railgun.name': 'Рейлган',
  'tower.railgun.short': 'Рейлган',
  'tower.railgun.role': 'Гіперзвуковий снаряд · сповільнення + оглушення',
  'tower.gravity_well.name': 'Гравітаційний колодязь',
  'tower.gravity_well.short': 'Гравітація',
  'tower.gravity_well.role': 'Сейсмічний імпульс · широке сповільнення',
  'tower.flak_storm.name': 'Зенітна буря',
  'tower.flak_storm.short': 'Зеніт',
  'tower.flak_storm.role': 'Шквал осколків (до 4 цілей)',

  'sec.0.name': 'Нескінченний прорив',
  'sec.0.sub': 'Безкінечний штурм ксеносів',
  'sec.1.name': 'Пилова застава',
  'sec.1.sub': 'Марсіанський периметр · 2 скелі',
  'sec.2.name': 'Покинута палуба',
  'sec.2.sub': 'Вантажний трюм · Зміщені переборки',
  'sec.3.name': 'Кріо-траншея',
  'sec.3.sub': 'Льодовикова ущелина · Два крижані хребти',
  'sec.4.name': 'Кислотне болото',
  'sec.4.sub': 'Токсичний басейн · 4 біо-кратери',
  'sec.5.name': 'Ядро вулика',
  'sec.5.sub': 'Вулканічний шпиль · Вузький прохід + два боси',
};

const DICTS: Record<Lang, Record<string, string>> = { en, uk };

// ------------------------------------------------------------------
// State
// ------------------------------------------------------------------
type TgWindow = {
  Telegram?: { WebApp?: { initDataUnsafe?: { user?: { language_code?: string } } } };
};

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'uk') return saved;
  } catch (_err) {
    // storage unavailable
  }
  const tgLang = (window as unknown as TgWindow).Telegram?.WebApp?.initDataUnsafe?.user
    ?.language_code;
  const raw = (tgLang || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en')
    .toLowerCase();
  return raw.startsWith('uk') ? 'uk' : 'en';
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
  if (lang === current) return;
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
  setLang(current === 'en' ? 'uk' : 'en');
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
  const cat = new Intl.PluralRules(current).select(n);
  const dict = DICTS[current];
  const raw =
    dict[`${base}_${cat}`] ??
    dict[`${base}_other`] ??
    dict[`${base}_many`] ??
    en[`${base}_other` as TKey] ??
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
export function sectorName(id: number): string {
  return t(`sec.${id}.name` as TKey);
}
export function sectorSub(id: number): string {
  return t(`sec.${id}.sub` as TKey);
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
  document.documentElement.lang = current;
  document.title = t('app.title');
}
