import { MAX_UPGRADE_LEVEL } from '../data/upgrades'
import type { BaitId, GameSaveState, RodUpgrades, ZoneId } from '../types/game'

export const STORAGE_KEY = 'fishkubx_save_v1'

export function createDefaultSaveState(): GameSaveState {
  return {
    version: 1,
    gold: 50,
    zone: 'kub-river',
    selectedBait: 'basic',
    baits: {
      basic: 3,
      speed: 0,
      rare: 0,
      epic: 0,
      'kub-sol': 0,
    },
    upgrades: {
      safeZone: 1,
      reelSpeed: 1,
      depth: 1,
      luck: 1,
    },
    bag: [],
    fishpedia: {},
    stats: {
      totalCasts: 0,
      totalCaught: 0,
      totalEarned: 0,
    },
    muted: false,
  }
}

export function getTotalBaitCount(baits: Record<BaitId, number>): number {
  return (
    (baits.basic ?? 0) +
    (baits.speed ?? 0) +
    (baits.rare ?? 0) +
    (baits.epic ?? 0) +
    (baits['kub-sol'] ?? 0)
  )
}

export function applySoftLockGuard(state: GameSaveState): {
  nextState: GameSaveState
  grantedFreeBait: boolean
} {
  const totalBaits = getTotalBaitCount(state.baits)
  if (state.gold < 5 && totalBaits === 0) {
    return {
      nextState: {
        ...state,
        selectedBait: 'basic',
        baits: {
          ...state.baits,
          basic: 1,
        },
      },
      grantedFreeBait: true,
    }
  }
  return { nextState: state, grantedFreeBait: false }
}

export function findAvailableBait(
  baits: Record<BaitId, number>,
  preferred: BaitId
): BaitId {
  if ((baits[preferred] ?? 0) > 0) return preferred
  const order: BaitId[] = ['basic', 'speed', 'rare', 'epic', 'kub-sol']
  for (const id of order) {
    if ((baits[id] ?? 0) > 0) return id
  }
  return preferred
}

function sanitizeLevel(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 1
  return Math.max(1, Math.min(MAX_UPGRADE_LEVEL, Math.floor(val)))
}

function sanitizeZone(val: unknown): ZoneId {
  return val === 'solana-sea' ? 'solana-sea' : 'kub-river'
}

export function loadSaveState(): GameSaveState {
  const fallback = createDefaultSaveState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<GameSaveState>
    if (!parsed || typeof parsed !== 'object') return fallback

    const baits: Record<BaitId, number> = {
      basic: Math.max(0, Number(parsed.baits?.basic ?? fallback.baits.basic)),
      speed: Math.max(0, Number(parsed.baits?.speed ?? 0)),
      rare: Math.max(0, Number(parsed.baits?.rare ?? 0)),
      epic: Math.max(0, Number(parsed.baits?.epic ?? 0)),
      'kub-sol': Math.max(0, Number(parsed.baits?.['kub-sol'] ?? 0)),
    }

    const upgrades: RodUpgrades = {
      safeZone: sanitizeLevel(parsed.upgrades?.safeZone),
      reelSpeed: sanitizeLevel(parsed.upgrades?.reelSpeed),
      depth: sanitizeLevel(parsed.upgrades?.depth),
      luck: sanitizeLevel(parsed.upgrades?.luck),
    }

    const merged: GameSaveState = {
      version: 1,
      gold: Math.max(0, Math.floor(Number(parsed.gold ?? fallback.gold))),
      zone: sanitizeZone(parsed.zone),
      selectedBait:
        parsed.selectedBait && parsed.selectedBait in baits
          ? parsed.selectedBait
          : 'basic',
      baits,
      upgrades,
      bag: Array.isArray(parsed.bag) ? parsed.bag : [],
      fishpedia:
        parsed.fishpedia && typeof parsed.fishpedia === 'object'
          ? parsed.fishpedia
          : {},
      stats: {
        totalCasts: Math.max(0, Number(parsed.stats?.totalCasts ?? 0)),
        totalCaught: Math.max(0, Number(parsed.stats?.totalCaught ?? 0)),
        totalEarned: Math.max(0, Number(parsed.stats?.totalEarned ?? 0)),
      },
      muted: Boolean(parsed.muted),
    }

    return applySoftLockGuard(merged).nextState
  } catch {
    return fallback
  }
}

export function persistSaveState(state: GameSaveState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function resetSaveState(): GameSaveState {
  const fresh = createDefaultSaveState()
  persistSaveState(fresh)
  return fresh
}
