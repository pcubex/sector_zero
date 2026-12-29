import {
  ABILITY_DEFS,
  ABILITY_IDS,
  AEGIS_DURATION_SEC,
  AEGIS_SHIELD_CHARGES,
  OVERCLOCK_DURATION_SEC,
  OVERCLOCK_RATE_MUL,
  SUPPLY_DROP_BUILD_GOLD,
  SUPPLY_DROP_COMBAT_GOLD,
} from './abilities.ts';
import {
  BARRICADE_DEFS,
  BARRICADE_MAX_EARLY,
  BARRICADE_MAX_LATE,
  BARRICADE_PLACE_COOLDOWN_SEC,
  BARRICADE_TIERS,
} from './barricades.ts';
import {
  CLASSIC_DEBRIS_MAX_COST,
  CLASSIC_DEBRIS_MIN_COST,
  CLASSIC_HIGH_GROUND_RANGE_MUL,
  CLASSIC_HIGH_GROUND_SPLASH_MUL,
  CLASSIC_LOW_GROUND_RANGE_MUL,
  CLASSIC_LOW_GROUND_SPLASH_MUL,
  CLASSIC_MAPS,
  CLASSIC_OVERCHARGE_RATE_MUL,
} from './classic.ts';
import {
  ALL_ENEMY_KINDS,
  BOSS_FREEZE_CONVERT_SLOW,
  BOSS_FREEZE_DUR_MUL,
  BOSS_SLOW_RESIST,
  CLASSIC_EVOLUTION_BASE_COST,
  DRAKE_UNLOCK_WAVE,
  EARLY_WAVE_BONUS_BASE,
  EARLY_WAVE_BONUS_MAX,
  EARLY_WAVE_BONUS_MIN,
  EARLY_WAVE_BONUS_PER_ENEMY,
  EMP_BASE_DMG,
  EMP_FREEZE_SEC,
  EMP_WAVE_DMG_STEP,
  ENDLESS_BOSS_INTERVAL,
  ENEMY_BASE_STATS,
  FUSION_RECIPES,
  POWER_NODE_RATE_MUL,
  TOWER_DEFS,
  WASP_UNLOCK_WAVE,
  getClassicEvolutions,
  getClassicTowerCost,
  makeEnemySpec,
} from './config.ts';
import { DAILY_TOTAL_WAVES } from './daily.ts';
import {
  CAMPAIGN_DIRECTIVE_WAVES,
  DAILY_DIRECTIVE_WAVES,
  DIRECTIVE_DEFS,
  DIRECTIVE_IDS,
  ENDLESS_DIRECTIVE_INTERVAL,
  FIELD_REPAIR_IMMEDIATE_LIVES,
  computeDirectiveModifiers,
  type DirectiveCategory,
} from './directives.ts';
import {
  AEGIS_WALKER_DIRECT_DAMAGE_MUL,
  ARMORED_HUSK_SHELL_RATIO,
  ARMORED_HUSK_STRIPPED_SPEED_MUL,
  BILE_SPORE_DURATION_SEC,
  BILE_SPORE_SLOW_PCT,
  BOSS_DEFS,
  BOSS_KINDS,
  DROP_CARRIER_MAX_TROOPS,
  DROP_CARRIER_MIN_TROOPS,
  PHASE_STALKER_DURATION_SEC,
  PHASE_STALKER_ENERGY_DAMAGE_MUL,
  SHIELD_REGEN_DELAY_SEC,
  SHIELD_WEAVER_SHIELD_RATIO,
  getArchetypeCodexBandLabel,
  getArchetypeFirstUnlockWave,
  isBossKind,
  isMiniBossKind,
} from './enemies.ts';
import { SECTORS } from './levels.ts';
import {
  CONTRACTS_PER_BONUS_STAR,
  LAB_LEVEL_COSTS,
  LAB_MAX_LEVEL,
  LAB_PERK_IDS,
  MAX_CONTRACT_BONUS_STARS,
} from './meta.ts';
import { DIFFICULTY_UNLOCK_STARS } from './progression.ts';
import {
  ENEMY_SPRITE_FRAMES,
  TOWER_SPRITE_FRAMES,
  getBarricadeSpriteUrl,
  getEnemySpriteUrl,
  getTowerSpriteUrl,
} from './sprites.ts';
import {
  SYNERGY_LIST,
  type SynergyId,
  type SynergyStatusId,
} from './synergies.ts';
import {
  BASE_ELEMENTS,
  PODS_PER_DRAFT,
  type AbilityId,
  type BarricadeTier,
  type BaseElement,
  type BossKind,
  type DirectiveId,
  type EnemyKind,
  type FusionId,
  type TargetMode,
  type TowerDef,
  type TowerId,
} from './types.ts';

export type CodexTab = 'towers' | 'enemies' | 'abilities' | 'directives' | 'mechanics';

export const CODEX_TABS: readonly CodexTab[] = [
  'towers',
  'enemies',
  'abilities',
  'directives',
  'mechanics',
];

export function isCodexTab(val: unknown): val is CodexTab {
  return typeof val === 'string' && (CODEX_TABS as readonly string[]).includes(val);
}

export type CodexDamageTrait =
  | { kind: 'beam' }
  | { kind: 'kinetic' }
  | { kind: 'aoe'; splash: number }
  | { kind: 'slow'; pct: number; dur: number }
  | { kind: 'burn'; dps: number }
  | { kind: 'chain'; count: number }
  | { kind: 'stun'; pct: number }
  | { kind: 'multi'; count: number };

export interface CodexEvoBranch {
  id: FusionId;
  partnerId: BaseElement;
  spriteUrl: string;
  spriteFrames: number;
  color: string;
}

export interface CodexBaseTowerEntry {
  id: BaseElement;
  spriteUrl: string;
  spriteFrames: number;
  color: string;
  targets: TargetMode;
  damage: number;
  fireRate: number;
  range: number;
  classicCost: number;
  upgradeCosts: readonly [number, number];
  damageTraits: CodexDamageTrait[];
  evolutions: CodexEvoBranch[];
}

export interface CodexFusionTowerEntry {
  id: FusionId;
  recipe: readonly [BaseElement, BaseElement];
  spriteUrl: string;
  spriteFrames: number;
  color: string;
  targets: TargetMode;
  damage: number;
  fireRate: number;
  range: number;
  classicEvolutionCost: number;
  upgradeCosts: readonly [number, number];
  damageTraits: CodexDamageTrait[];
}

export interface CodexEnemyTraits {
  armorPct: number;
  flatArmorBase: number;
  armorHpPct: number;
  strippedSpeedPct: number;
  shieldPct: number;
  shieldRegenDelaySec: number;
  dropMin: number;
  dropMax: number;
  regenPct: number;
  healPct: number;
  splits: number;
  phaseDurSec: number;
  phaseEnergyBonusPct: number;
  sporeSlowPct: number;
  sporeDurSec: number;
  frontalBlockPct: number;
}

export interface CodexEnemyEntry {
  kind: Exclude<EnemyKind, BossKind>;
  isMiniBoss: boolean;
  spriteUrl: string;
  spriteFrames: number;
  flying: boolean;
  hp: number;
  speed: number;
  reward: number;
  lifeCost: number;
  unlockWave: number | null;
  introBand: string | null;
  traits: CodexEnemyTraits;
}

export interface CodexBossResist {
  slowResistPct: number;
  freezeSlowPct: number;
  freezeDurPct: number;
}

export interface CodexBossEntry {
  kind: BossKind;
  flying: boolean;
  spriteUrl: string;
  spriteFrames: number;
  classicRangeLabel: string;
  mazeRangeLabel: string;
  accent: string;
  hp: number;
  speed: number;
  reward: number;
  lifeCost: number;
  armorPct: number;
  armorLayers: number;
  initialShieldPct: number;
  phase2HpPct: number;
  phase3HpPct: number | null;
  phase2ShieldPct: number;
  phase2ShieldDurSec: number;
  phase2SpeedPermPct: number;
  phase2SurgePct: number;
  phase2SurgeSec: number;
  phase3SurgePct: number;
  phase3SurgeSec: number;
  phase3SpeedPermPct: number;
  phase2AirDrones: number;
  phase2DropTroopers: number;
  phase3DropTroopers: number;
  periodicIntervalSec: number;
  periodicSpawnCount: number;
  empRadius: number;
  empCount: number;
  empStunSec: number;
  phase2EmpRadius: number;
  phase2EmpCount: number;
  phase2EmpStunSec: number;
  phase2EmpIntervalSec: number;
  burrowHpPct: number;
  surfaceHpPct: number;
  exitSurfaceDist: number;
  chronoRewindTiles: number;
  chronoHealPct: number;
  chronoHasteRadius: number;
  chronoHastePct: number;
  chronoHasteSec: number;
}

export interface CodexAbilityEntry {
  id: AbilityId;
  icon: string;
  accent: string;
  cooldownSec: number;
  usableInBuild: boolean;
  usableInCombat: boolean;
  empFreezeSec: number;
  empBaseDmg: number;
  empWaveDmgStep: number;
  overclockPct: number;
  overclockDurSec: number;
  supplyBuildGold: number;
  supplyCombatGold: number;
  aegisCharges: number;
  aegisDurSec: number;
}

export interface CodexDirectiveSchedule {
  campaignWaves: readonly number[];
  dailyWaves: readonly number[];
  endlessInterval: number;
}

export interface CodexDirectiveEntry {
  id: DirectiveId;
  icon: string;
  accent: string;
  category: DirectiveCategory;
  cryoShatterPct: number;
  fortifiedPerWallPct: number;
  fortifiedMaxPct: number;
  fireRatePct: number;
  airRangePct: number;
  airDamagePct: number;
  fusionBonusGold: number;
  bountyKillInterval: number;
  bountyKillGold: number;
  burnDurPct: number;
  burnDpsPct: number;
  empFreezeBonusSec: number;
  fieldRepairImmediateLives: number;
  bossHealLives: number;
  rangePct: number;
}

export interface CodexMechanicsData {
  classicMapCount: number;
  classicMaxStars: number;
  mazeSectorCount: number;
  mazeMaxStars: number;
  totalMaxStars: number;
  podsPerDraft: number;
  classicEvolutionCost: number;
  powerNodePct: number;
  highGroundRangePct: number;
  highGroundSplashPenaltyPct: number;
  lowGroundSplashPct: number;
  lowGroundRangePenaltyPct: number;
  overchargeRatePct: number;
  debrisMinCost: number;
  debrisMaxCost: number;
  barricadeMaxEarly: number;
  barricadeMaxLate: number;
  barricadeCooldownSec: number;
  barricadeTiers: Array<{
    tier: BarricadeTier;
    maxHp: number;
    buildCost: number;
    thornsPct: number;
    spriteUrl: string;
  }>;
  earlyMinGold: number;
  earlyMaxGold: number;
  earlyBaseGold: number;
  earlyPerEnemyGold: number;
  labPerkCount: number;
  labMaxLevel: number;
  labLevelCosts: readonly [number, number, number];
  contractsPerBonusStar: number;
  maxContractBonusStars: number;
  dailyTotalWaves: number;
  endlessBossInterval: number;
  endlessDirectiveInterval: number;
  hardUnlockStars: number;
  insaneUnlockStars: number;
}

function deriveDamageTraits(def: TowerDef): CodexDamageTrait[] {
  const traits: CodexDamageTrait[] = [];
  if (def.projSpeed === 0 && def.chains === 0 && def.splash === 0 && def.multiTarget <= 1) {
    traits.push({ kind: 'beam' });
  }
  if (def.splash > 0) {
    traits.push({ kind: 'aoe', splash: def.splash });
  }
  if (def.chains > 0) {
    traits.push({ kind: 'chain', count: def.chains });
  }
  if (def.multiTarget > 1) {
    traits.push({ kind: 'multi', count: def.multiTarget });
  }
  if (def.slow > 0) {
    traits.push({ kind: 'slow', pct: Math.round(def.slow * 100), dur: def.slowDur });
  }
  if (def.burn > 0) {
    traits.push({ kind: 'burn', dps: def.burn });
  }
  if (def.freezeChance > 0) {
    traits.push({ kind: 'stun', pct: Math.round(def.freezeChance * 100) });
  }
  if (traits.length === 0) {
    traits.push({ kind: 'kinetic' });
  }
  return traits;
}

export function buildCodexTowerEntries(): {
  base: CodexBaseTowerEntry[];
  fusions: CodexFusionTowerEntry[];
} {
  const base: CodexBaseTowerEntry[] = BASE_ELEMENTS.map((id) => {
    const def = TOWER_DEFS[id];
    const evolutions: CodexEvoBranch[] = getClassicEvolutions(id).map((evoId) => {
      const recipe = TOWER_DEFS[evoId].recipe!;
      const partnerId: BaseElement = recipe[0] === id ? recipe[1] : recipe[0];
      return {
        id: evoId,
        partnerId,
        spriteUrl: getTowerSpriteUrl(evoId),
        spriteFrames: TOWER_SPRITE_FRAMES,
        color: TOWER_DEFS[evoId].color,
      };
    });
    return {
      id,
      spriteUrl: getTowerSpriteUrl(id),
      spriteFrames: TOWER_SPRITE_FRAMES,
      color: def.color,
      targets: def.targets,
      damage: def.damage,
      fireRate: def.fireRate,
      range: def.range,
      classicCost: getClassicTowerCost(id),
      upgradeCosts: def.upgradeCosts,
      damageTraits: deriveDamageTraits(def),
      evolutions,
    };
  });

  const fusions: CodexFusionTowerEntry[] = FUSION_RECIPES.map((id: TowerId) => {
    const fId = id as FusionId;
    const def = TOWER_DEFS[fId];
    return {
      id: fId,
      recipe: def.recipe!,
      spriteUrl: getTowerSpriteUrl(fId),
      spriteFrames: TOWER_SPRITE_FRAMES,
      color: def.color,
      targets: def.targets,
      damage: def.damage,
      fireRate: def.fireRate,
      range: def.range,
      classicEvolutionCost: CLASSIC_EVOLUTION_BASE_COST,
      upgradeCosts: def.upgradeCosts,
      damageTraits: deriveDamageTraits(def),
    };
  });

  return { base, fusions };
}

export function buildCodexEnemyEntries(): CodexEnemyEntry[] {
  const out: CodexEnemyEntry[] = [];
  for (const kind of ALL_ENEMY_KINDS) {
    if (isBossKind(kind)) continue;
    const base = ENEMY_BASE_STATS[kind];
    const unlockWave =
      kind === 'wasp'
        ? WASP_UNLOCK_WAVE
        : kind === 'drake'
          ? DRAKE_UNLOCK_WAVE
          : getArchetypeFirstUnlockWave(kind);
    const sample = makeEnemySpec(kind, unlockWave ?? 1, 1, 1);
    out.push({
      kind,
      isMiniBoss: isMiniBossKind(kind),
      spriteUrl: getEnemySpriteUrl(kind),
      spriteFrames: ENEMY_SPRITE_FRAMES,
      flying: Boolean(base.flying),
      hp: base.hp,
      speed: base.speed,
      reward: base.reward,
      lifeCost: base.lifeCost,
      unlockWave,
      introBand: getArchetypeCodexBandLabel(kind),
      traits: {
        armorPct: Math.round((sample.armorPct ?? 0) * 100),
        flatArmorBase: sample.armor ?? 0,
        armorHpPct: kind === 'armored' ? Math.round(ARMORED_HUSK_SHELL_RATIO * 100) : 0,
        strippedSpeedPct: kind === 'armored' ? Math.round((ARMORED_HUSK_STRIPPED_SPEED_MUL - 1) * 100) : 0,
        shieldPct: kind === 'shield_weaver' ? Math.round(SHIELD_WEAVER_SHIELD_RATIO * 100) : 0,
        shieldRegenDelaySec: kind === 'shield_weaver' ? SHIELD_REGEN_DELAY_SEC : 0,
        dropMin: kind === 'drop_carrier' ? DROP_CARRIER_MIN_TROOPS : 0,
        dropMax: kind === 'drop_carrier' ? DROP_CARRIER_MAX_TROOPS : 0,
        regenPct: Math.round((sample.regen ?? 0) * 100),
        healPct: Math.round((sample.heal ?? 0) * 100),
        splits: sample.splits ?? 0,
        phaseDurSec: kind === 'phase_stalker' ? PHASE_STALKER_DURATION_SEC : 0,
        phaseEnergyBonusPct:
          kind === 'phase_stalker' ? Math.round((PHASE_STALKER_ENERGY_DAMAGE_MUL - 1) * 100) : 0,
        sporeSlowPct: kind === 'bile_carrier' ? Math.round(BILE_SPORE_SLOW_PCT * 100) : 0,
        sporeDurSec: kind === 'bile_carrier' ? BILE_SPORE_DURATION_SEC : 0,
        frontalBlockPct:
          kind === 'aegis_walker' ? Math.round((1 - AEGIS_WALKER_DIRECT_DAMAGE_MUL) * 100) : 0,
      },
    });
  }
  return out;
}

export function getCodexBossResist(): CodexBossResist {
  return {
    slowResistPct: Math.round(BOSS_SLOW_RESIST * 100),
    freezeSlowPct: Math.round(BOSS_FREEZE_CONVERT_SLOW * 100),
    freezeDurPct: Math.round(BOSS_FREEZE_DUR_MUL * 100),
  };
}

export function buildCodexBossEntries(): CodexBossEntry[] {
  return BOSS_KINDS.map((kind) => {
    const base = ENEMY_BASE_STATS[kind];
    const def = BOSS_DEFS[kind];
    return {
      kind,
      flying: Boolean(base.flying),
      spriteUrl: getEnemySpriteUrl(kind),
      spriteFrames: ENEMY_SPRITE_FRAMES,
      classicRangeLabel: def.classicRangeLabel,
      mazeRangeLabel: def.mazeRangeLabel,
      accent: def.accent,
      hp: base.hp,
      speed: base.speed,
      reward: base.reward,
      lifeCost: base.lifeCost,
      armorPct: Math.round(def.armorPct * 100),
      armorLayers: def.armorLayers,
      initialShieldPct: Math.round(def.initialShieldRatio * 100),
      phase2HpPct: Math.round(def.phase2HpRatio * 100),
      phase3HpPct: def.phase3HpRatio !== null ? Math.round(def.phase3HpRatio * 100) : null,
      phase2ShieldPct: Math.round(def.phase2ShieldRatio * 100),
      phase2ShieldDurSec: def.phase2ShieldDurSec,
      phase2SpeedPermPct: Math.round((def.phase2SpeedPermMul - 1) * 100),
      phase2SurgePct: Math.round((def.phase2SurgeMul - 1) * 100),
      phase2SurgeSec: def.phase2SurgeSec,
      phase3SurgePct: Math.round((def.phase3SurgeMul - 1) * 100),
      phase3SurgeSec: def.phase3SurgeSec,
      phase3SpeedPermPct: Math.round((def.phase3SpeedPermMul - 1) * 100),
      phase2AirDrones: def.phase2AirDrones,
      phase2DropTroopers: def.phase2DropTroopers,
      phase3DropTroopers: def.phase3DropTroopers,
      periodicIntervalSec: def.periodicIntervalSec,
      periodicSpawnCount: def.periodicSpawnCount,
      empRadius: def.empRadius,
      empCount: def.empCount,
      empStunSec: def.empStunSec,
      phase2EmpRadius: def.phase2EmpRadius,
      phase2EmpCount: def.phase2EmpCount,
      phase2EmpStunSec: def.phase2EmpStunSec,
      phase2EmpIntervalSec: def.phase2EmpIntervalSec,
      burrowHpPct: Math.round((def.burrowHpRatio ?? 0) * 100),
      surfaceHpPct: Math.round((def.surfaceHpRatio ?? 0) * 100),
      exitSurfaceDist: def.exitSurfaceDist ?? 0,
      chronoRewindTiles: def.chronoRewindTiles ?? 0,
      chronoHealPct: Math.round((def.chronoHealRatio ?? 0) * 100),
      chronoHasteRadius: def.chronoHasteRadius ?? 0,
      chronoHastePct: def.chronoHasteMul ? Math.round((def.chronoHasteMul - 1) * 100) : 0,
      chronoHasteSec: def.chronoHasteSec ?? 0,
    };
  });
}

export function buildCodexAbilityEntries(): CodexAbilityEntry[] {
  return ABILITY_IDS.map((id) => {
    const def = ABILITY_DEFS[id];
    return {
      id,
      icon: def.icon,
      accent: def.accent,
      cooldownSec: def.cooldownSec,
      usableInBuild: def.usableInBuild,
      usableInCombat: def.usableInCombat,
      empFreezeSec: EMP_FREEZE_SEC,
      empBaseDmg: EMP_BASE_DMG,
      empWaveDmgStep: EMP_WAVE_DMG_STEP,
      overclockPct: Math.round((OVERCLOCK_RATE_MUL - 1) * 100),
      overclockDurSec: OVERCLOCK_DURATION_SEC,
      supplyBuildGold: SUPPLY_DROP_BUILD_GOLD,
      supplyCombatGold: SUPPLY_DROP_COMBAT_GOLD,
      aegisCharges: AEGIS_SHIELD_CHARGES,
      aegisDurSec: AEGIS_DURATION_SEC,
    };
  });
}

export function getCodexDirectiveSchedule(): CodexDirectiveSchedule {
  return {
    campaignWaves: CAMPAIGN_DIRECTIVE_WAVES,
    dailyWaves: DAILY_DIRECTIVE_WAVES,
    endlessInterval: ENDLESS_DIRECTIVE_INTERVAL,
  };
}

export function buildCodexDirectiveEntries(): CodexDirectiveEntry[] {
  return DIRECTIVE_IDS.map((id) => {
    const def = DIRECTIVE_DEFS[id];
    const mods = computeDirectiveModifiers([id]);
    return {
      id,
      icon: def.icon,
      accent: def.accent,
      category: def.category,
      cryoShatterPct: Math.round((mods.cryoShatterMul - 1) * 100),
      fortifiedPerWallPct: Math.round(mods.fortifiedWallDmgPerWall * 100),
      fortifiedMaxPct: Math.round(mods.fortifiedWallMaxBonus * 100),
      fireRatePct: Math.round((mods.fireRateMul - 1) * 100),
      airRangePct: Math.round((mods.airRangeMul - 1) * 100),
      airDamagePct: Math.round((mods.airDamageMul - 1) * 100),
      fusionBonusGold: mods.fusionBonusGold,
      bountyKillInterval: mods.bountyKillInterval,
      bountyKillGold: mods.bountyKillGold,
      burnDurPct: Math.round((mods.burnDurMul - 1) * 100),
      burnDpsPct: Math.round((mods.burnDpsMul - 1) * 100),
      empFreezeBonusSec: mods.empFreezeBonusSec,
      fieldRepairImmediateLives: id === 'field_repair' ? FIELD_REPAIR_IMMEDIATE_LIVES : 0,
      bossHealLives: mods.bossHealLives,
      rangePct: Math.round((mods.rangeMul - 1) * 100),
    };
  });
}

export function getCodexMechanicsData(): CodexMechanicsData {
  const classicMaxStars = CLASSIC_MAPS.length * 3;
  const mazeMaxStars = SECTORS.length * 3;
  return {
    classicMapCount: CLASSIC_MAPS.length,
    classicMaxStars,
    mazeSectorCount: SECTORS.length,
    mazeMaxStars,
    totalMaxStars: classicMaxStars + mazeMaxStars,
    podsPerDraft: PODS_PER_DRAFT,
    classicEvolutionCost: CLASSIC_EVOLUTION_BASE_COST,
    powerNodePct: Math.round((POWER_NODE_RATE_MUL - 1) * 100),
    highGroundRangePct: Math.round((CLASSIC_HIGH_GROUND_RANGE_MUL - 1) * 100),
    highGroundSplashPenaltyPct: Math.round((1 - CLASSIC_HIGH_GROUND_SPLASH_MUL) * 100),
    lowGroundSplashPct: Math.round((CLASSIC_LOW_GROUND_SPLASH_MUL - 1) * 100),
    lowGroundRangePenaltyPct: Math.round((1 - CLASSIC_LOW_GROUND_RANGE_MUL) * 100),
    overchargeRatePct: Math.round((CLASSIC_OVERCHARGE_RATE_MUL - 1) * 100),
    debrisMinCost: CLASSIC_DEBRIS_MIN_COST,
    debrisMaxCost: CLASSIC_DEBRIS_MAX_COST,
    barricadeMaxEarly: BARRICADE_MAX_EARLY,
    barricadeMaxLate: BARRICADE_MAX_LATE,
    barricadeCooldownSec: BARRICADE_PLACE_COOLDOWN_SEC,
    barricadeTiers: BARRICADE_TIERS.map((tier) => ({
      tier,
      maxHp: BARRICADE_DEFS[tier].maxHp,
      buildCost: BARRICADE_DEFS[tier].buildCost,
      thornsPct: Math.round(BARRICADE_DEFS[tier].thornsPct * 100),
      spriteUrl: getBarricadeSpriteUrl(tier),
    })),
    earlyMinGold: EARLY_WAVE_BONUS_MIN,
    earlyMaxGold: EARLY_WAVE_BONUS_MAX,
    earlyBaseGold: EARLY_WAVE_BONUS_BASE,
    earlyPerEnemyGold: EARLY_WAVE_BONUS_PER_ENEMY,
    labPerkCount: LAB_PERK_IDS.length,
    labMaxLevel: LAB_MAX_LEVEL,
    labLevelCosts: LAB_LEVEL_COSTS,
    contractsPerBonusStar: CONTRACTS_PER_BONUS_STAR,
    maxContractBonusStars: MAX_CONTRACT_BONUS_STARS,
    dailyTotalWaves: DAILY_TOTAL_WAVES,
    endlessBossInterval: ENDLESS_BOSS_INTERVAL,
    endlessDirectiveInterval: ENDLESS_DIRECTIVE_INTERVAL,
    hardUnlockStars: DIFFICULTY_UNLOCK_STARS.hard,
    insaneUnlockStars: DIFFICULTY_UNLOCK_STARS.insane,
  };
}

export interface CodexSynergyEntry {
  id: SynergyId;
  icon: string;
  color: string;
  status: SynergyStatusId;
  statusTowers: readonly TowerId[];
  detonators: readonly TowerId[];
  damageBonusPct: number;
  extraChains: number;
  armorIgnorePct: number;
  burnExtendSec: number;
  maxBurnTimer: number;
  aoeRadius: number;
  aoeDamagePct: number;
  requiresSplash: boolean;
  requiresArmor: boolean;
}

export function buildCodexSynergyEntries(): CodexSynergyEntry[] {
  return SYNERGY_LIST.map((def) => ({
    id: def.id,
    icon: def.icon,
    color: def.color,
    status: def.status,
    statusTowers: def.statusTowers,
    detonators: def.detonators,
    damageBonusPct: Math.round((def.damageMul - 1) * 100),
    extraChains: def.extraChains,
    armorIgnorePct: Math.round(def.armorIgnorePct * 100),
    burnExtendSec: def.burnExtendSec,
    maxBurnTimer: def.maxBurnTimer,
    aoeRadius: def.aoeRadius,
    aoeDamagePct: Math.round(def.aoeDamageMul * 100),
    requiresSplash: Boolean(def.requiresSplash),
    requiresArmor: Boolean(def.requiresArmor),
  }));
}

