import type { TKey } from './locales/en.ts';
import type { Enemy, TowerId } from './types.ts';

export type SynergyId =
  | 'conductive'
  | 'brittle'
  | 'thermal_reaction'
  | 'overheat'
  | 'corrosion'
  | 'singularity';

export type SynergyStatusId = 'frost' | 'burn' | 'acid' | 'gravity';

export type SynergyTargetSnapshot = Pick<
  Enemy,
  'slowTimer' | 'freezeTimer' | 'burnTimer' | 'acidTimer' | 'gravityTimer' | 'armor' | 'armorPct' | 'armorHp'
>;

export interface SynergyDef {
  id: SynergyId;
  icon: string;
  color: string;
  status: SynergyStatusId;
  statusTowers: readonly TowerId[];
  detonators: readonly TowerId[];
  requiresSplash?: boolean;
  requiresArmor?: boolean;
  damageMul: number;
  extraChains: number;
  armorIgnorePct: number;
  burnExtendSec: number;
  maxBurnTimer: number;
  aoeRadius: number;
  aoeDamageMul: number;
  aoeColor?: string;
  floatKey: TKey;
}

export interface SynergyEvalResult {
  id: SynergyId;
  def: SynergyDef;
  color: string;
  floatKey: TKey;
  damageMul: number;
  extraChains: number;
  armorIgnorePct: number;
  burnExtendSec: number;
  maxBurnTimer: number;
  aoeRadius: number;
  aoeDamageMul: number;
  aoeColor?: string;
}

export const ACID_STATUS_DURATION = 4.0;
export const GRAVITY_STATUS_DURATION = 3.0;
export const SYNERGY_FLOAT_COOLDOWN = 0.65;
export const OVERHEAT_MAX_BURN_TIMER = 6.0;

export const SYNERGY_DEFS: Record<SynergyId, SynergyDef> = {
  conductive: {
    id: 'conductive',
    icon: '⚡',
    color: '#c084fc',
    status: 'frost',
    statusTowers: ['cryo', 'frost_shard'],
    detonators: ['tesla_coil', 'ion_beam'],
    damageMul: 1.15,
    extraChains: 1,
    armorIgnorePct: 0,
    burnExtendSec: 0,
    maxBurnTimer: 0,
    aoeRadius: 0,
    aoeDamageMul: 0,
    floatKey: 'synergy.conductive.float',
  },
  brittle: {
    id: 'brittle',
    icon: '❄️',
    color: '#7dd3fc',
    status: 'frost',
    statusTowers: ['cryo', 'frost_shard'],
    detonators: ['railgun', 'mortar', 'seismic_thumper', 'thermite_mortar'],
    requiresArmor: true,
    damageMul: 1.2,
    extraChains: 0,
    armorIgnorePct: 0,
    burnExtendSec: 0,
    maxBurnTimer: 0,
    aoeRadius: 0,
    aoeDamageMul: 0,
    floatKey: 'synergy.brittle.float',
  },
  thermal_reaction: {
    id: 'thermal_reaction',
    icon: '💥',
    color: '#fb923c',
    status: 'burn',
    statusTowers: ['napalm_siege', 'thermite_mortar'],
    detonators: ['acid_mist'],
    damageMul: 1,
    extraChains: 0,
    armorIgnorePct: 0,
    burnExtendSec: 0,
    maxBurnTimer: 0,
    aoeRadius: 1.35,
    aoeDamageMul: 0.35,
    aoeColor: '#fb923c',
    floatKey: 'synergy.thermal_reaction.float',
  },
  overheat: {
    id: 'overheat',
    icon: '🔥',
    color: '#f97316',
    status: 'burn',
    statusTowers: ['napalm_siege', 'thermite_mortar'],
    detonators: ['plasma', 'laser'],
    damageMul: 1.15,
    extraChains: 0,
    armorIgnorePct: 0,
    burnExtendSec: 1.5,
    maxBurnTimer: OVERHEAT_MAX_BURN_TIMER,
    aoeRadius: 0,
    aoeDamageMul: 0,
    floatKey: 'synergy.overheat.float',
  },
  corrosion: {
    id: 'corrosion',
    icon: '🧪',
    color: '#84cc16',
    status: 'acid',
    statusTowers: ['acid_mist'],
    detonators: ['gatling', 'flak_storm', 'sam'],
    damageMul: 1.15,
    extraChains: 0,
    armorIgnorePct: 0.5,
    burnExtendSec: 0,
    maxBurnTimer: 0,
    aoeRadius: 0,
    aoeDamageMul: 0,
    floatKey: 'synergy.corrosion.float',
  },
  singularity: {
    id: 'singularity',
    icon: '🌀',
    color: '#a855f7',
    status: 'gravity',
    statusTowers: ['gravity_well'],
    detonators: ['mortar', 'orbital_strike', 'napalm_siege', 'seismic_thumper', 'thermite_mortar'],
    requiresSplash: true,
    damageMul: 1.15,
    extraChains: 0,
    armorIgnorePct: 0,
    burnExtendSec: 0,
    maxBurnTimer: 0,
    aoeRadius: 0,
    aoeDamageMul: 0,
    floatKey: 'synergy.singularity.float',
  },
};

export const SYNERGY_LIST: readonly SynergyDef[] = [
  SYNERGY_DEFS.conductive,
  SYNERGY_DEFS.brittle,
  SYNERGY_DEFS.thermal_reaction,
  SYNERGY_DEFS.overheat,
  SYNERGY_DEFS.corrosion,
  SYNERGY_DEFS.singularity,
];

function hasStatus(status: SynergyStatusId, enemy: SynergyTargetSnapshot): boolean {
  switch (status) {
    case 'frost':
      return enemy.slowTimer > 0 || enemy.freezeTimer > 0;
    case 'burn':
      return enemy.burnTimer > 0;
    case 'acid':
      return (enemy.acidTimer ?? 0) > 0;
    case 'gravity':
      return (enemy.gravityTimer ?? 0) > 0;
  }
}

function hasArmor(enemy: SynergyTargetSnapshot): boolean {
  return enemy.armor > 0 || enemy.armorPct > 0 || enemy.armorHp > 0;
}

export function evaluateTowerSynergy(
  towerType: TowerId,
  enemy: SynergyTargetSnapshot,
  isSplash = false,
  synergyAmpBonus = 0
): SynergyEvalResult | null {
  const amp = Number.isFinite(synergyAmpBonus) && synergyAmpBonus > 0 ? synergyAmpBonus : 0;
  for (let i = 0; i < SYNERGY_LIST.length; i++) {
    const def = SYNERGY_LIST[i];
    if (!def.detonators.includes(towerType)) continue;
    if (def.requiresSplash && !isSplash) continue;
    if (def.requiresArmor && !hasArmor(enemy)) continue;
    if (!hasStatus(def.status, enemy)) continue;

    const extraChains =
      def.id === 'conductive' && towerType === 'tesla_coil' ? def.extraChains : 0;
    const damageMul =
      amp > 0 && def.damageMul > 1
        ? +(1 + (def.damageMul - 1) * (1 + amp)).toFixed(4)
        : def.damageMul;
    const aoeDamageMul =
      amp > 0 && def.aoeDamageMul > 0
        ? +(def.aoeDamageMul * (1 + amp)).toFixed(4)
        : def.aoeDamageMul;

    return {
      id: def.id,
      def,
      color: def.color,
      floatKey: def.floatKey,
      damageMul,
      extraChains,
      armorIgnorePct: def.armorIgnorePct,
      burnExtendSec: def.burnExtendSec,
      maxBurnTimer: def.maxBurnTimer,
      aoeRadius: def.aoeRadius,
      aoeDamageMul,
      aoeColor: def.aoeColor,
    };
  }
  return null;
}

export function applyOverheatBurnExtension(
  currentBurnTimer: number,
  extendSec: number,
  maxBurnTimer = OVERHEAT_MAX_BURN_TIMER
): number {
  if (currentBurnTimer <= 0 || extendSec <= 0) return currentBurnTimer;
  return Math.min(maxBurnTimer, currentBurnTimer + extendSec);
}

export function resolveConductiveChainLimit(
  baseChains: number,
  towerType: TowerId,
  hitTargets: readonly SynergyTargetSnapshot[]
): number {
  for (let i = 0; i < hitTargets.length; i++) {
    const syn = evaluateTowerSynergy(towerType, hitTargets[i], false);
    if (syn && syn.extraChains > 0) {
      return baseChains + syn.extraChains;
    }
  }
  return baseChains;
}
