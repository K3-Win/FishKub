import { BAITS } from '../data/baits'
import { ECONOMY_BALANCE } from '../data/balance'
import { FISH_BY_ID } from '../data/fish'
import { MAX_UPGRADE_LEVEL } from '../data/upgrades'
import type { BaitId, CaughtFish, GameSaveState, RodUpgrades, ZoneId } from '../types/game'

export const STORAGE_KEY = 'fishkubx_save_v1'

export function createDefaultSaveState(): GameSaveState {
  return {
    version: 1,
    gold: ECONOMY_BALANCE.startingGold,
    zone: 'kub-river',
    selectedBait: 'basic',
    baits: {
      basic: ECONOMY_BALANCE.startingBasicBaits,
      speed: 0,
      rare: 0,
      epic: 0,
      'kub-sol': 0,
    },
    upgrades: {
      luck: 1,
      rollSpeed: 1,
      pityBonus: 1,
      shinyLuck: 1,
    },
    autoSellBelowOdds: 0,
    bag: [],
    fishpedia: {},
    stats: {
      totalCasts: 0,
      totalCaught: 0,
      totalEarned: 0,
      rarestOdds: 0,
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
  if (state.gold < BAITS.basic.costGold && totalBaits === 0) {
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

function sanitizeBagFish(raw: unknown): CaughtFish | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as Partial<CaughtFish>
  if (!item.speciesId || typeof item.speciesId !== 'string') return null
  const species = FISH_BY_ID[item.speciesId]
  const baseOdds =
    typeof item.baseOdds === 'number' && Number.isFinite(item.baseOdds)
      ? item.baseOdds
      : (species?.baseOdds ?? 2)
  const displayOdds =
    typeof item.displayOdds === 'number' && Number.isFinite(item.displayOdds)
      ? item.displayOdds
      : baseOdds
  const luckUsed =
    typeof item.luckUsed === 'number' && Number.isFinite(item.luckUsed) ? item.luckUsed : 1
  return {
    uid: item.uid ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    speciesId: item.speciesId,
    zoneId: sanitizeZone(item.zoneId),
    tier: item.tier ?? species?.tier ?? 'common',
    weightKg: Number(item.weightKg ?? 1),
    sellGold: Number(item.sellGold ?? species?.baseGold ?? 10),
    baseOdds,
    displayOdds,
    luckUsed,
    wasBonusRoll: Boolean(item.wasBonusRoll),
    isShiny: Boolean(item.isShiny),
    castDepth: item.castDepth,
    baitUsed: item.baitUsed ?? 'basic',
    caughtAt: Number(item.caughtAt ?? Date.now()),
  }
}

export function loadSaveState(): GameSaveState {
  const fallback = createDefaultSaveState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<GameSaveState> & {
      upgrades?: Record<string, unknown>
    }
    if (!parsed || typeof parsed !== 'object') return fallback

    const baits: Record<BaitId, number> = {
      basic: Math.max(0, Number(parsed.baits?.basic ?? fallback.baits.basic)),
      speed: Math.max(0, Number(parsed.baits?.speed ?? 0)),
      rare: Math.max(0, Number(parsed.baits?.rare ?? 0)),
      epic: Math.max(0, Number(parsed.baits?.epic ?? 0)),
      'kub-sol': Math.max(0, Number(parsed.baits?.['kub-sol'] ?? 0)),
    }

    const rawUpgrades = (parsed.upgrades ?? {}) as Record<string, unknown>
    const upgrades: RodUpgrades = {
      luck: sanitizeLevel(rawUpgrades.luck),
      rollSpeed: sanitizeLevel(rawUpgrades.rollSpeed ?? rawUpgrades.reelSpeed),
      pityBonus: sanitizeLevel(rawUpgrades.pityBonus ?? rawUpgrades.safeZone),
      shinyLuck: sanitizeLevel(rawUpgrades.shinyLuck ?? rawUpgrades.depth),
    }

    const sanitizedBag = Array.isArray(parsed.bag)
      ? parsed.bag.map(sanitizeBagFish).filter((f): f is CaughtFish => f !== null)
      : []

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
      autoSellBelowOdds: Math.max(0, Number(parsed.autoSellBelowOdds ?? 0)),
      bag: sanitizedBag,
      fishpedia:
        parsed.fishpedia && typeof parsed.fishpedia === 'object'
          ? parsed.fishpedia
          : {},
      stats: {
        totalCasts: Math.max(0, Number(parsed.stats?.totalCasts ?? 0)),
        totalCaught: Math.max(0, Number(parsed.stats?.totalCaught ?? 0)),
        totalEarned: Math.max(0, Number(parsed.stats?.totalEarned ?? 0)),
        rarestOdds: Math.max(0, Number(parsed.stats?.rarestOdds ?? 0)),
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
