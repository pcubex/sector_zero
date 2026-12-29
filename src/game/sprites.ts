import type {
  BarricadeTier,
  EnemyKind,
  EnemySpriteKey,
  EnemySpriteVariant,
  ObstacleStyle,
  TowerId,
} from './types.ts';

export interface SpriteAsset {
  img: HTMLImageElement;
  loaded: boolean;
  frames: number;
  frameSize: number;
}

const IMAGE_BASE = './assets/images/';

const TOWER_FILES: Record<TowerId, string> = {
  plasma: 'plasma_turret_idle.webp',
  cryo: 'cryo_turret_idle.webp',
  mortar: 'mortar_turret_idle.webp',
  gatling: 'gatling_turret_idle.webp',
  laser: 'laser_turret_idle.webp',
  sam: 'sam_turret_idle.webp',
  seismic_thumper: 'seismic_thumper_turret_idle.webp',
  acid_mist: 'acid_mist_turret_idle.webp',
  napalm_siege: 'napalm_siege_turret_idle.webp',
  thermite_mortar: 'thermite_mortar_turret_idle.webp',
  tesla_coil: 'tesla_coil_turret_idle.webp',
  railgun: 'railgun_turret_idle.webp',
  gravity_well: 'gravity_well_turret_idle.webp',
  flak_storm: 'flak_storm_turret_idle.webp',
  ion_beam: 'ion_beam_turret_idle.webp',
  frost_shard: 'frost_shard_turret_idle.webp',
  orbital_strike: 'orbital_strike_turret_idle.webp',
  sky_shield: 'sky_shield_turret_idle.webp',
};

const BARRICADE_FILES: Record<BarricadeTier, string> = {
  steel: 'steel_barricade.webp',
  titanium: 'armored_barricade.webp',
  energy: 'energy_barricade.webp',
};

const ENEMY_FILES: Record<EnemyKind, string> = {
  normal: 'xeno_normal_idle.webp',
  swarm: 'xeno_swarm_idle.webp',
  fast: 'xeno_fast_idle.webp',
  tank: 'xeno_tank_idle.webp',
  armored: 'xeno_armored_idle.webp',
  regen: 'xeno_regen_idle.webp',
  splitter: 'xeno_splitter_idle.webp',
  medic: 'xeno_medic_idle.webp',
  burrower: 'xeno_burrower_idle.webp',
  juggernaut: 'xeno_juggernaut_idle.webp',
  wasp: 'xeno_wasp_idle.webp',
  drake: 'xeno_drake_idle.webp',
  drop_carrier: 'xeno_drop_carrier_idle.webp',
  shield_weaver: 'xeno_shield_weaver_idle.webp',
  boss_titan: 'xeno_boss_titan_idle.webp',
  boss_matriarch: 'xeno_boss_matriarch_idle.webp',
  boss_emp: 'xeno_boss_emp_idle.webp',
  boss_leviathan: 'xeno_boss_leviathan_idle.webp',
  phase_stalker: 'xeno_phase_stalker_idle.webp',
  bile_carrier: 'xeno_bile_carrier_idle.webp',
  aegis_walker: 'xeno_aegis_walker_idle.webp',
  boss_dread_burrower: 'xeno_boss_dread_burrower_idle.webp',
  boss_sky_dreadnought: 'xeno_boss_sky_dreadnought_idle.webp',
  boss_chrono_weaver: 'xeno_boss_chrono_weaver_idle.webp',
};

const ENEMY_VARIANT_FILES: Record<EnemySpriteVariant, string> = {
  armored_stripped: 'xeno_armored_stripped_idle.webp',
  dropling: 'xeno_dropling_idle.webp',
  boss_titan_stripped: 'xeno_boss_titan_stripped_idle.webp',
  boss_leviathan_p2: 'xeno_boss_leviathan_p2_idle.webp',
  boss_leviathan_p3: 'xeno_boss_leviathan_p3_idle.webp',
};

export const ALL_ENEMY_VARIANT_KEYS: readonly EnemySpriteVariant[] = [
  'armored_stripped',
  'dropling',
  'boss_titan_stripped',
  'boss_leviathan_p2',
  'boss_leviathan_p3',
];

const OBSTACLE_FILES: Record<ObstacleStyle, string> = {
  rock: 'obstacle_rock.webp',
  bulkhead: 'obstacle_bulkhead.webp',
  ice: 'obstacle_ice.webp',
  crater: 'obstacle_crater.webp',
  hive: 'obstacle_hive.webp',
};

export const TOWER_SPRITE_FRAMES = 16;
export const ENEMY_SPRITE_FRAMES = 16;

function getImageBaseUrl(): string {
  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.BASE_URL
      : undefined;
  if (typeof envBase === 'string' && envBase.length > 0) {
    return `${envBase.replace(/\/+$/, '')}/assets/images/`;
  }
  return IMAGE_BASE;
}

function resolveImageUrl(filename: string): string {
  const rel = `${getImageBaseUrl()}${filename}`;
  try {
    if (typeof document !== 'undefined' && document.baseURI) {
      return new URL(rel, document.baseURI).href;
    }
  } catch {
    // Fallback to relative path in non-browser contexts
  }
  return rel;
}

export function getTowerSpriteFilename(id: TowerId): string {
  return TOWER_FILES[id];
}

export function getBarricadeSpriteFilename(tier: BarricadeTier): string {
  return BARRICADE_FILES[tier];
}

export function getEnemySpriteFilename(key: EnemySpriteKey): string {
  if (key in ENEMY_VARIANT_FILES) {
    return ENEMY_VARIANT_FILES[key as EnemySpriteVariant];
  }
  return ENEMY_FILES[key as EnemyKind];
}

export function getTowerIconUrl(type: TowerId | 'wall'): string | null {
  if (type === 'wall') return null;
  const file = TOWER_FILES[type];
  if (!file) return null;
  return `${getImageBaseUrl()}${file}`;
}

export function getBarricadeIconUrl(tier: BarricadeTier): string {
  return `${getImageBaseUrl()}${BARRICADE_FILES[tier]}`;
}

export function getTowerSpriteUrl(id: TowerId): string {
  return resolveImageUrl(TOWER_FILES[id]);
}

export function getBarricadeSpriteUrl(tier: BarricadeTier): string {
  return resolveImageUrl(BARRICADE_FILES[tier]);
}

export function getEnemySpriteUrl(key: EnemySpriteKey): string {
  return resolveImageUrl(getEnemySpriteFilename(key));
}

function loadAsset(filename: string, frames: number): SpriteAsset {
  const img = new Image();
  const asset: SpriteAsset = {
    img,
    loaded: false,
    frames,
    frameSize: 128,
  };
  img.decoding = 'async';
  img.onload = () => {
    asset.loaded = img.naturalWidth > 0 && img.naturalHeight > 0;
    asset.frameSize = frames > 1 ? img.naturalWidth / frames : img.naturalWidth;
  };
  img.src = `${getImageBaseUrl()}${filename}`;
  return asset;
}

export interface SpriteLibrary {
  towers: Partial<Record<TowerId, SpriteAsset>>;
  enemies: Partial<Record<EnemyKind, SpriteAsset>>;
  enemyVariants: Partial<Record<EnemySpriteVariant, SpriteAsset>>;
  obstacles: Record<ObstacleStyle, SpriteAsset>;
  barricades: Record<BarricadeTier, SpriteAsset>;
  barricade: SpriteAsset;
  hiveSpawner: SpriteAsset;
  exitGate: SpriteAsset;
}

let cachedLibrary: SpriteLibrary | null = null;

export function getSprites(): SpriteLibrary | null {
  if (typeof Image === 'undefined') return null;
  if (cachedLibrary) return cachedLibrary;

  const towers: Partial<Record<TowerId, SpriteAsset>> = {};
  (Object.keys(TOWER_FILES) as TowerId[]).forEach((k) => {
    const file = TOWER_FILES[k];
    if (file) towers[k] = loadAsset(file, TOWER_SPRITE_FRAMES);
  });

  const enemies: Partial<Record<EnemyKind, SpriteAsset>> = {};
  (Object.keys(ENEMY_FILES) as EnemyKind[]).forEach((k) => {
    const file = ENEMY_FILES[k];
    if (file) enemies[k] = loadAsset(file, ENEMY_SPRITE_FRAMES);
  });

  const enemyVariants: Partial<Record<EnemySpriteVariant, SpriteAsset>> = {};
  (Object.keys(ENEMY_VARIANT_FILES) as EnemySpriteVariant[]).forEach((k) => {
    const file = ENEMY_VARIANT_FILES[k];
    if (file) enemyVariants[k] = loadAsset(file, ENEMY_SPRITE_FRAMES);
  });

  const obstacles = {} as Record<ObstacleStyle, SpriteAsset>;
  (Object.keys(OBSTACLE_FILES) as ObstacleStyle[]).forEach((k) => {
    obstacles[k] = loadAsset(OBSTACLE_FILES[k], 1);
  });

  const barricades: Record<BarricadeTier, SpriteAsset> = {
    steel: loadAsset(BARRICADE_FILES.steel, 1),
    titanium: loadAsset(BARRICADE_FILES.titanium, 1),
    energy: loadAsset(BARRICADE_FILES.energy, 1),
  };

  cachedLibrary = {
    towers,
    enemies,
    enemyVariants,
    obstacles,
    barricades,
    barricade: barricades.titanium,
    hiveSpawner: loadAsset('hive_spawner_idle.webp', 16),
    exitGate: loadAsset('exit_gate_idle.webp', 16),
  };
  return cachedLibrary;
}
