import type { EnemyKind, ObstacleStyle, TowerId } from './types.ts';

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
  acid_mist: 'acid_mist_turret_idle.webp',
  napalm_siege: 'napalm_siege_turret_idle.webp',
  tesla_coil: 'tesla_coil_turret_idle.webp',
  railgun: 'railgun_turret_idle.webp',
  gravity_well: 'gravity_well_turret_idle.webp',
  flak_storm: 'flak_storm_turret_idle.webp',
  ion_beam: 'ion_beam_turret_idle.webp',
  frost_shard: 'frost_shard_turret_idle.webp',
  orbital_strike: 'orbital_strike_turret_idle.webp',
  sky_shield: 'sky_shield_turret_idle.webp',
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
  boss: 'xeno_boss_idle.webp',
};

const OBSTACLE_FILES: Record<ObstacleStyle, string> = {
  rock: 'obstacle_rock.webp',
  bulkhead: 'obstacle_bulkhead.webp',
  ice: 'obstacle_ice.webp',
  crater: 'obstacle_crater.webp',
  hive: 'obstacle_hive.webp',
};

export const TOWER_SPRITE_FRAMES = 16;
export const ENEMY_SPRITE_FRAMES = 16;

function resolveImageUrl(filename: string): string {
  const rel = `${IMAGE_BASE}${filename}`;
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

export function getEnemySpriteFilename(kind: EnemyKind): string {
  return ENEMY_FILES[kind];
}

export function getTowerSpriteUrl(id: TowerId): string {
  return resolveImageUrl(TOWER_FILES[id]);
}

export function getEnemySpriteUrl(kind: EnemyKind): string {
  return resolveImageUrl(ENEMY_FILES[kind]);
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
  img.src = `${IMAGE_BASE}${filename}`;
  return asset;
}

export interface SpriteLibrary {
  towers: Partial<Record<TowerId, SpriteAsset>>;
  enemies: Partial<Record<EnemyKind, SpriteAsset>>;
  obstacles: Record<ObstacleStyle, SpriteAsset>;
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

  const obstacles = {} as Record<ObstacleStyle, SpriteAsset>;
  (Object.keys(OBSTACLE_FILES) as ObstacleStyle[]).forEach((k) => {
    obstacles[k] = loadAsset(OBSTACLE_FILES[k], 1);
  });

  cachedLibrary = {
    towers,
    enemies,
    obstacles,
    barricade: loadAsset('armored_barricade.webp', 1),
    hiveSpawner: loadAsset('hive_spawner_idle.webp', 16),
    exitGate: loadAsset('exit_gate_idle.webp', 16),
  };
  return cachedLibrary;
}
