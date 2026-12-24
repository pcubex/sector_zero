import { getEffectiveEmpCooldown, type LabBonuses } from './meta.ts';
import type { AbilityId, AbilityLoadout, GamePhase } from './types.ts';

export const ABILITY_IDS: readonly AbilityId[] = [
  'emp',
  'overclock',
  'supply_drop',
  'aegis_pulse',
];

export const DEFAULT_ABILITY_LOADOUT: AbilityLoadout = ['emp', 'overclock'];

export const OVERCLOCK_DURATION_SEC = 6;
export const OVERCLOCK_RATE_MUL = 1.5;
export const SUPPLY_DROP_BUILD_GOLD = 25;
export const SUPPLY_DROP_COMBAT_GOLD = 20;
export const AEGIS_DURATION_SEC = 12;
export const AEGIS_SHIELD_CHARGES = 3;

export interface AbilityDef {
  id: AbilityId;
  cooldownSec: number;
  icon: string;
  accent: string;
  usableInBuild: boolean;
  usableInCombat: boolean;
}

export const ABILITY_DEFS: Record<AbilityId, AbilityDef> = {
  emp: {
    id: 'emp',
    cooldownSec: 35,
    icon: '⚡',
    accent: '#38bdf8',
    usableInBuild: false,
    usableInCombat: true,
  },
  overclock: {
    id: 'overclock',
    cooldownSec: 40,
    icon: '»',
    accent: '#f59e0b',
    usableInBuild: false,
    usableInCombat: true,
  },
  supply_drop: {
    id: 'supply_drop',
    cooldownSec: 50,
    icon: '◆',
    accent: '#fbbf24',
    usableInBuild: true,
    usableInCombat: true,
  },
  aegis_pulse: {
    id: 'aegis_pulse',
    cooldownSec: 55,
    icon: '⛨',
    accent: '#22d3ee',
    usableInBuild: false,
    usableInCombat: true,
  },
};

export function isAbilityId(val: unknown): val is AbilityId {
  return typeof val === 'string' && ABILITY_IDS.includes(val as AbilityId);
}

export function sanitizeAbilityLoadout(raw: unknown): AbilityLoadout {
  const unique: AbilityId[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (isAbilityId(item) && !unique.includes(item)) {
        unique.push(item);
        if (unique.length === 2) break;
      }
    }
  }
  for (const fallback of DEFAULT_ABILITY_LOADOUT) {
    if (unique.length >= 2) break;
    if (!unique.includes(fallback)) {
      unique.push(fallback);
    }
  }
  return [unique[0], unique[1]];
}

export function selectAbilityInLoadout(
  current: AbilityLoadout,
  clicked: AbilityId
): AbilityLoadout {
  if (current[0] === clicked || current[1] === clicked) {
    return [current[1], current[0]];
  }
  return [current[1], clicked];
}

export function createZeroAbilityCooldowns(): Record<AbilityId, number> {
  return {
    emp: 0,
    overclock: 0,
    supply_drop: 0,
    aegis_pulse: 0,
  };
}

export function getAbilityCooldown(id: AbilityId, labBonuses?: LabBonuses): number {
  if (id === 'emp' && labBonuses) {
    return getEffectiveEmpCooldown(labBonuses);
  }
  return ABILITY_DEFS[id].cooldownSec;
}

export function canActivateAbility(input: {
  id: AbilityId;
  phase: GamePhase;
  cooldown: number;
  aliveEnemies: number;
}): boolean {
  if (input.cooldown > 0) return false;
  if (input.id === 'supply_drop') {
    return (
      input.phase === 'BUILD_DRAFT' ||
      input.phase === 'KEEP_SELECT' ||
      input.phase === 'BUILD_READY' ||
      input.phase === 'WAVE_COMBAT'
    );
  }
  if (input.phase !== 'WAVE_COMBAT') return false;
  if (input.id === 'emp') {
    return input.aliveEnemies > 0;
  }
  return true;
}

export function getSupplyDropGold(phase: GamePhase): number {
  return phase === 'WAVE_COMBAT' ? SUPPLY_DROP_COMBAT_GOLD : SUPPLY_DROP_BUILD_GOLD;
}

export function getOverclockRateMul(overclockTimer: number): number {
  return overclockTimer > 0 ? OVERCLOCK_RATE_MUL : 1;
}

export function absorbLifeLossWithAegis(
  lifeCost: number,
  shieldCharges: number,
  shieldTimer: number
): { absorbed: number; remainingLifeLoss: number; nextShieldCharges: number } {
  const dmg = Math.max(0, Math.round(lifeCost));
  const charges = Math.max(0, Math.floor(shieldCharges));
  if (dmg <= 0 || shieldTimer <= 0 || charges <= 0) {
    return { absorbed: 0, remainingLifeLoss: dmg, nextShieldCharges: charges };
  }
  const absorbed = Math.min(charges, dmg);
  return {
    absorbed,
    remainingLifeLoss: dmg - absorbed,
    nextShieldCharges: charges - absorbed,
  };
}
