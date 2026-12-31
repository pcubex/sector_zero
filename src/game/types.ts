export const COLS = 10;
export const ROWS = 15;
export const SPAWN = { c: 5, r: 0 } as const;
export const EXIT = { c: 5, r: 14 } as const;
export const MAX_LIVES = 20;
export const WALL_REMOVE_COST = 3;
export const PODS_PER_DRAFT = 5;
export const DAILY_SECTOR_ID = -1;
export const WEEKLY_SECTOR_ID = -2;
export const CAMPAIGN_SECTOR_COUNT = 15;
export const CLASSIC_SECTOR_COUNT = 20;

export type GameMode = 'maze' | 'classic';

export const CELL_EMPTY = 0;
export const CELL_WALL = 1;
export const CELL_TEMP = 2;
export const CELL_TOWER = 3;
export const CELL_OBSTACLE = 4;

export const MAX_PARTICLES = 200;
export const MAX_FLOATING_TEXT = 64;

export const MISSION_SAVE_KEY = 'sector_zero_mission_v1';
export const CAMPAIGN_KEY = 'sector_zero_campaign_v1';
export const LEGACY_MISSION_SAVE_KEY = 'iron_bastion_mission_v1';
export const LEGACY_CAMPAIGN_KEY = 'iron_bastion_campaign_v1';
export const MUTE_KEY = 'sector_zero_muted_v1';
export const BGM_MUTE_KEY = 'sector_zero_bgm_muted_v1';
export const SFX_MUTE_KEY = 'sector_zero_sfx_muted_v1';
export const SYNC_META_KEY = 'sector_zero_sync_meta_v1';
export const AUTO_WAVE_KEY = 'sector_zero_autowave_v1';
export const TUTORIAL_DONE_KEY = 'sector_zero_tutorial_v1';
export const DIFFICULTY_KEY = 'sector_zero_difficulty_v1';
export const ABILITY_LOADOUT_KEY = 'sector_zero_abilities_v1';
export const PREFERRED_MODE_KEY = 'sector_zero_mode_v1';
export const SEEN_THREATS_KEY = 'sector_zero_seen_threats_v1';
export const AUTO_WAVE_DELAY_SEC = 25;
export const AUTO_WAVE_BOSS_DELAY_SEC = 35;
export const MAX_SIM_STEP = 1 / 60;

export type HubTab = 'play' | 'lab' | 'contracts' | 'codex';
export type ContractCategory = 'campaign' | 'classic' | 'tactics' | 'challenge';

export type GameSpeed = 1 | 2 | 3;
export type DifficultyId = 'normal' | 'hard' | 'insane';
export type HardClearTier = 'hard' | 'insane';
export type AbilityId = 'emp' | 'overclock' | 'supply_drop' | 'aegis_pulse';
export type AbilityLoadout = [AbilityId, AbilityId];

export interface ScreenShake {
  intensity: number;
  timer: number;
  maxTimer: number;
}

export type LabBranchId = 'economy' | 'firepower' | 'defense';

export type LabPerkId =
  | 'starting_gold'
  | 'pod_veteran'
  | 'emp_overclock'
  | 'salvage_ops'
  | 'outpost_armor'
  | 'fusion_yield'
  | 'bounty_protocol'
  | 'synergy_amp'
  | 'terrain_mastery'
  | 'boss_breaker'
  | 'barricade_engineering'
  | 'early_wave_bonus';

export type LabAllocations = Partial<Record<LabPerkId, number>>;

export type ContractId =
  | 'first_clear'
  | 'perfect_defense'
  | 'maze_architect'
  | 'fusion_master'
  | 'no_sell_clear'
  | 'early_bird'
  | 'endless_survivor'
  | 'daily_commander'
  | 'star_collector'
  | 'campaign_veteran'
  | 'classic_first'
  | 'classic_veteran'
  | 'classic_evolver'
  | 'hard_victory'
  | 'insane_victory'
  | 'flawless_hard'
  | 'orbital_commander'
  | 'directive_strategist'
  | 'star_hoarder'
  | 'endless_legend'
  | 'hard_veteran'
  | 'hard_conqueror'
  | 'insane_veteran'
  | 'flawless_insane'
  | 'twin_slayer'
  | 'star_overlord'
  | 'synergy_novice'
  | 'synergy_master'
  | 'barricade_warden'
  | 'fortress_wall'
  | 'tactical_terrain'
  | 'boss_hunter';

export interface DailyBestRecord {
  date: string;
  wave: number;
  stars: number;
  pathLen: number;
}

export type WeeklyMutatorId = 'splash_fortress' | 'twin_bosses' | 'blitz_waves';

export interface WeeklyProgressRecord {
  weekKey: string; // 'YYYY-Www'
  clearedStages: number; // 0..3
  rewardClaimed: boolean;
}

export type DirectiveId =
  | 'cryo_shatter'
  | 'fortified_fire'
  | 'kinetic_overdrive'
  | 'sky_watch'
  | 'fusion_rebate'
  | 'bounty_hunter'
  | 'thermal_burn'
  | 'emp_surge'
  | 'field_repair'
  | 'range_optics';

export type CellValue =
  | typeof CELL_EMPTY
  | typeof CELL_WALL
  | typeof CELL_TEMP
  | typeof CELL_TOWER
  | typeof CELL_OBSTACLE;

export type BaseElement =
  | 'plasma'
  | 'cryo'
  | 'mortar'
  | 'gatling'
  | 'laser'
  | 'sam'
  | 'seismic_thumper';
export type FusionId =
  | 'acid_mist'
  | 'napalm_siege'
  | 'thermite_mortar'
  | 'tesla_coil'
  | 'railgun'
  | 'gravity_well'
  | 'flak_storm'
  | 'ion_beam'
  | 'frost_shard'
  | 'orbital_strike'
  | 'sky_shield';
export type TowerId = BaseElement | FusionId;
export type TargetMode = 'ground' | 'air' | 'both';

export const MAZE_DRAFT_ELEMENTS: readonly BaseElement[] = [
  'plasma',
  'cryo',
  'mortar',
  'gatling',
  'laser',
  'sam',
];
export const BASE_ELEMENTS: BaseElement[] = [
  'plasma',
  'cryo',
  'mortar',
  'gatling',
  'laser',
  'sam',
  'seismic_thumper',
];
export const CLASSIC_BUILD_ORDER: readonly BaseElement[] = [
  'gatling',
  'laser',
  'cryo',
  'mortar',
  'sam',
  'plasma',
  'seismic_thumper',
];

export type BossKind =
  | 'boss_titan'
  | 'boss_matriarch'
  | 'boss_emp'
  | 'boss_leviathan'
  | 'boss_dread_burrower'
  | 'boss_sky_dreadnought'
  | 'boss_chrono_weaver';

export type MiniBossKind = 'phase_stalker' | 'bile_carrier' | 'aegis_walker';

export type EnemyKind =
  | 'normal'
  | 'swarm'
  | 'fast'
  | 'tank'
  | 'armored'
  | 'regen'
  | 'splitter'
  | 'medic'
  | 'burrower'
  | 'juggernaut'
  | 'wasp'
  | 'drake'
  | 'drop_carrier'
  | 'shield_weaver'
  | MiniBossKind
  | BossKind;

export type EnemySpriteVariant =
  | 'armored_stripped'
  | 'dropling'
  | 'boss_titan_stripped'
  | 'boss_leviathan_p2'
  | 'boss_leviathan_p3';

export type EnemySpriteKey = EnemyKind | EnemySpriteVariant;

export type ThreatKind =
  | 'armored'
  | 'drop_carrier'
  | 'shield_weaver'
  | 'splitter'
  | MiniBossKind
  | BossKind;

export type GameScreen = 'title' | 'sectors' | 'playing' | 'paused' | 'victory' | 'gameover';
export type GamePhase = 'BUILD_DRAFT' | 'KEEP_SELECT' | 'BUILD_READY' | 'WAVE_COMBAT';
export type ObstacleStyle = 'rock' | 'bulkhead' | 'ice' | 'crater' | 'hive';

export interface GridPoint {
  c: number;
  r: number;
}

export type ClassicPadType = 'normal' | 'high_ground' | 'low_ground' | 'overcharge' | 'debris';

export interface ClassicBuildPad {
  c: number;
  r: number;
  type?: ClassicPadType;
  clearCost?: number;
  revealedType?: 'normal' | 'high_ground' | 'low_ground' | 'overcharge';
  powerNode?: boolean;
}

export type BarricadeTier = 'steel' | 'titanium' | 'energy';

export interface ClassicBarricade {
  c: number;
  r: number;
  tier: BarricadeTier;
  hp: number;
  maxHp: number;
  hitFlash?: number;
}

export interface SavedBarricade {
  c: number;
  r: number;
  tier: BarricadeTier;
  hp: number;
}

export interface SectorConfig {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  wavesBeforeBoss: number;
  totalWaves: number;
  doubleBoss: boolean;
  hpMult: number;
  startGold: number;
  bgColor: string;
  plateColor: string;
  gridLine: string;
  accent: string;
  obstacleStyle: ObstacleStyle;
  obstacles: GridPoint[];
}

export interface ClassicMapConfig extends SectorConfig {
  paths: GridPoint[][];
  buildPads: ClassicBuildPad[];
}

export interface TowerDef {
  id: TowerId;
  name: string;
  shortName: string;
  tier: 1 | 2;
  classicOnly?: boolean;
  targets: TargetMode;
  recipe?: [BaseElement, BaseElement];
  color: string;
  shape: TowerId;
  damage: number;
  range: number;
  fireRate: number;
  projSpeed: number;
  splash: number;
  slow: number;
  slowDur: number;
  burn: number;
  chains: number;
  freezeChance: number;
  multiTarget: number;
  role: string;
  upgradeCosts: [number, number];
}

export interface TowerStats extends TowerDef {
  level: number;
  nextUpgradeCost: number | null;
}

export type TargetPriority = 'first' | 'strong' | 'close' | 'last';

export interface Tower {
  c: number;
  r: number;
  type: TowerId;
  level: number;
  isTemp: boolean;
  cooldown: number;
  totalDamage: number;
  kills: number;
  priority?: TargetPriority;
  angle?: number;
  targetAngle?: number;
  recoil?: number;
  muzzleFlash?: number;
  fireAnimTimer?: number;
  fireAnimDur?: number;
  stunTimer?: number;
  sporeSlowTimer?: number;
  investedGold?: number;
}

export interface EnemySpec {
  kind: EnemyKind;
  hp: number;
  speed: number;
  reward: number;
  lifeCost: number;
  radius: number;
  interval: number;
  flying?: boolean;
  /** Flat damage subtracted from every direct hit (burn ignores it). */
  armor?: number;
  /** Fraction (0..1) of direct hit damage reduced (burn ignores it). */
  armorPct?: number;
  /** Fraction of max HP restored per second. */
  regen?: number;
  /** Fraction of max HP restored per second to OTHER enemies nearby. */
  heal?: number;
  /** Number of swarmlings released on death. */
  splits?: number;
  /** HP of each released swarmling. */
  splitHp?: number;
  /** Breakable outer carapace shell HP (Armored Husk). */
  armorHp?: number;
  /** Speed multiplier once breakable carapace shatters. */
  strippedSpeedMul?: number;
  /** Number of visual armor layers (Titan = 1, Leviathan = 2). */
  armorLayers?: number;
  /** Energy shield HP (Shield Weaver, EMP Disruptor). */
  shield?: number;
  /** Seconds without damage before energy shield starts regenerating. */
  shieldRegenDelay?: number;
  /** Fraction of maxShield restored per second once delay elapses. */
  shieldRegenRate?: number;
  /** Number of ground Drop Troopers spawned on death (Drop Carrier). */
  dropCount?: number;
  /** HP of each deployed Drop Trooper. */
  dropHp?: number;
  /** Alternate sprite strip variant (e.g. dropling). */
  visualVariant?: EnemySpriteVariant;
  /** Pre-assigned Classic TD path index matching pre-wave portal preview. */
  classicPathIndex?: number;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  heading: number;
  hp: number;
  maxHp: number;
  speed: number;
  reward: number;
  lifeCost: number;
  radius: number;
  flying: boolean;
  slowTimer: number;
  slowFactor: number;
  freezeTimer: number;
  burnTimer: number;
  burnDps: number;
  burnSource?: Tower;
  acidTimer?: number;
  gravityTimer?: number;
  synergyFloatCd?: number;
  hitFlash: number;
  dead: boolean;
  armor: number;
  armorPct: number;
  regen: number;
  heal: number;
  splits: number;
  splitHp: number;
  armorHp: number;
  maxArmorHp: number;
  armorBroken?: boolean;
  strippedSpeedMul?: number;
  armorLayer?: number;
  shield: number;
  maxShield: number;
  shieldDelayTimer: number;
  shieldRegenDelay: number;
  shieldRegenRate: number;
  shieldExpireTimer?: number;
  shieldFlash?: number;
  dropCount: number;
  dropHp: number;
  bossAbilityTimer?: number;
  empPulseCount?: number;
  empPulseRadius?: number;
  empPulseStunSec?: number;
  empPulseInterval?: number;
  phase2Triggered?: boolean;
  phase3Triggered?: boolean;
  enrageTimer?: number;
  phaseActive?: boolean;
  phaseTimer?: number;
  sporeThresholdsTriggered?: number;
  burrowed?: boolean;
  burrowTriggered?: boolean;
  burrowSurfaced?: boolean;
  chronoRewindCount?: number;
  chronoHasteTimer?: number;
  visualVariant?: EnemySpriteVariant;
  pathIndex?: number;
  waypointIndex?: number;
}

export interface Projectile {
  x: number;
  y: number;
  target: Enemy;
  lastX: number;
  lastY: number;
  speed: number;
  stats: TowerStats;
  sourceTower?: Tower;
  trail?: Array<{ x: number; y: number }>;
}

export type VisualEffect =
  | {
      type: 'ring';
      x: number;
      y: number;
      maxRadius: number;
      color: string;
      life: number;
      maxLife: number;
      seismic?: boolean;
      spore?: boolean;
      chrono?: boolean;
    }
  | {
      type: 'vortex';
      x: number;
      y: number;
      radius: number;
      color: string;
      life: number;
      maxLife: number;
    }
  | {
      type: 'lightning';
      points: Array<{ x: number; y: number }>;
      color: string;
      life: number;
      maxLife: number;
    }
  | {
      type: 'beam';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      width: number;
      color: string;
      life: number;
      maxLife: number;
    };

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PlacementCheck {
  valid: boolean;
  reason: string;
  dist: number[][] | null;
  path: GridPoint[] | null;
}

export interface PreviewCell {
  c: number;
  r: number;
  valid: boolean;
  reason: string;
  path: GridPoint[] | null;
}

export interface FlashInvalid {
  c: number;
  r: number;
  timer: number;
}

export interface FusionPair {
  host: Tower;
  partner: Tower;
}

export interface AvailableFusion {
  id: FusionId;
  pair: FusionPair;
}

export interface FusionResult {
  host: Tower;
  consumedWall: GridPoint;
  refundGold: number;
}

export interface SavedTower {
  c: number;
  r: number;
  type: TowerId;
  level: number;
  isTemp: boolean;
  priority?: TargetPriority;
  totalDamage?: number;
  kills?: number;
}

export interface SavedMission {
  sectorId: number;
  dailyDate?: string;
  weeklyWeek?: string;
  weeklyStage?: number;
  phase: GamePhase;
  wave: number;
  lives: number;
  gold: number;
  kills: number;
  speed: GameSpeed;
  grid: CellValue[][];
  towers: SavedTower[];
  draftQueue: BaseElement[];
  draftIndex: number;
  updatedAt?: number;
  fusionsCount?: number;
  totalDamageDealt?: number;
  draftStartPathLen?: number;
  maxLives?: number;
  directives?: DirectiveId[];
  pendingDirectives?: DirectiveId[];
  earlyCalls?: number;
  draftLevels?: number[];
  soldTowersCount?: number;
  difficulty?: DifficultyId;
  abilities?: AbilityLoadout;
  abilityCooldowns?: Partial<Record<AbilityId, number>>;
  reviveUsed?: boolean;
  mode?: GameMode;
  classicSectorId?: number;
  abilitiesUsed?: number;
  classicEvolutionsCount?: number;
  barricades?: SavedBarricade[];
  barricadeCooldown?: number;
  synergyTriggers?: number;
  barricadesBuilt?: number;
  upgradedEnergyBarricade?: boolean;
  defeatedBosses?: BossKind[];
}

export type DifficultyStarsMap = Partial<Record<DifficultyId, Record<number, number>>>;

export interface CampaignData {
  stars: Record<number, number>;
  endlessBest: number;
  updatedAt?: number;
  resetAt?: number;
  lab?: LabAllocations;
  labUpdatedAt?: number;
  dailyBest?: DailyBestRecord;
  weeklyProgress?: WeeklyProgressRecord;
  weeklyBonusStars?: number;
  contracts?: ContractId[];
  difficultyClears?: Record<number, HardClearTier>;
  classicStars?: Record<number, number>;
  classicHardClears?: Record<number, HardClearTier>;
  adBonusStars?: number;
  starsByDifficulty?: DifficultyStarsMap;
  classicStarsByDifficulty?: DifficultyStarsMap;
}

export interface CanvasLayout {
  cell: number;
  width: number;
  height: number;
  dpr: number;
}

export interface GameState {
  screen: GameScreen;
  mode: GameMode;
  sectorId: number;
  classicSectorId: number;
  classicPreviewTower: BaseElement | null;
  dailyDate?: string;
  weeklyWeek?: string;
  weeklyStage?: number;
  phase: GamePhase;
  wave: number;
  lives: number;
  maxLives: number;
  gold: number;
  kills: number;
  speed: GameSpeed;
  grid: CellValue[][];
  towers: Tower[];
  barricades: ClassicBarricade[];
  barricadeCooldown: number;
  distField: number[][] | null;
  currentPath: GridPoint[];
  draftQueue: BaseElement[];
  draftLevels: number[];
  draftIndex: number;
  draftStartPathLen: number;
  draftStack: GridPoint[];
  directives: DirectiveId[];
  pendingDirectives: DirectiveId[];
  earlyCalls: number;
  soldTowersCount: number;
  tutorialDone: boolean;
  autoWave: boolean;
  autoWaveTimer: number;
  autoWaveCancelled: boolean;
  fusionsCount: number;
  totalDamageDealt: number;
  screenShake: ScreenShake | null;
  previewCell: PreviewCell | null;
  selectedCell: GridPoint | null;
  flashInvalid: FlashInvalid | null;
  enemies: Enemy[];
  spawnQueue: EnemySpec[];
  spawnTimer: number;
  projectiles: Projectile[];
  effects: VisualEffect[];
  drawerOpen: boolean;
  animTime: number;
  difficulty: DifficultyId;
  abilities: AbilityLoadout;
  abilityCooldowns: Record<AbilityId, number>;
  overclockTimer: number;
  aegisShieldCharges: number;
  aegisShieldTimer: number;
  reviveUsed: boolean;
  directiveRerollUsed: boolean;
  abilitiesUsed: number;
  classicEvolutionsCount: number;
  synergyTriggers: number;
  barricadesBuilt: number;
  upgradedEnergyBarricade: boolean;
  defeatedBosses: BossKind[];
  activeThreatBanner: ThreatKind | null;
}
