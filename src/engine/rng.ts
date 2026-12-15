import { FISH_SPECIES, TIER_ORDER, TIER_SPECS } from '../data/fish'
import type { BaitId, CaughtFish, FishSpecies, RarityTier, ZoneId } from '../types/game'

export type DepthLevel = 1 | 2 | 3 | 4 | 5 | 6

export const BASE_DEPTH_ODDS: Record<DepthLevel, Record<RarityTier, number>> = {
  1: { common: 70, uncommon: 22, rare: 7, epic: 1, legendary: 0, apex: 0 },
  2: { common: 55, uncommon: 28, rare: 12, epic: 4.5, legendary: 0.5, apex: 0 },
  3: { common: 40, uncommon: 30, rare: 19, epic: 9, legendary: 1.9, apex: 0.1 },
  4: { common: 28, uncommon: 28, rare: 25, epic: 14, legendary: 4.5, apex: 0.5 },
  5: { common: 18, uncommon: 24, rare: 28, epic: 19, legendary: 9, apex: 2.0 },
  6: { common: 10, uncommon: 18, rare: 28, epic: 24, legendary: 15, apex: 5.0 },
}

export function getDepthLevel(castDepth: number): DepthLevel {
  if (castDepth <= 10) return 1
  if (castDepth <= 20) return 2
  if (castDepth <= 35) return 3
  if (castDepth <= 55) return 4
  if (castDepth <= 80) return 5
  return 6
}

function deductFromPool(
  dist: Record<RarityTier, number>,
  amount: number,
  sources: RarityTier[]
): number {
  let remaining = amount
  let taken = 0
  for (const tier of sources) {
    if (remaining <= 0) break
    const take = Math.min(dist[tier], remaining)
    dist[tier] -= take
    remaining -= take
    taken += take
  }
  return taken
}

export function computeRarityDistribution(
  castDepth: number,
  baitId: BaitId,
  luckBonusPct = 0
): Record<RarityTier, number> {
  const level = getDepthLevel(castDepth)
  const dist: Record<RarityTier, number> = { ...BASE_DEPTH_ODDS[level] }

  if (luckBonusPct > 0) {
    const shifted = deductFromPool(dist, luckBonusPct, ['common', 'uncommon'])
    dist.rare += shifted * 0.45
    dist.epic += shifted * 0.3
    dist.legendary += shifted * 0.18
    dist.apex += shifted * 0.07
  }

  if (baitId === 'rare') {
    const shifted = deductFromPool(dist, 15, ['common', 'uncommon'])
    dist.rare += shifted * 0.6
    dist.epic += shifted * 0.27
    dist.legendary += shifted * 0.13
  } else if (baitId === 'epic') {
    const shifted = deductFromPool(dist, 12, ['common', 'uncommon'])
    dist.epic += shifted * 0.65
    dist.legendary += shifted * 0.28
    dist.apex += shifted * 0.07
  } else if (baitId === 'kub-sol') {
    const targetApex =
      BASE_DEPTH_ODDS[level].apex >= 2 ? Math.min(10, dist.apex + 5) : Math.max(dist.apex, 5)
    const delta = Math.max(0, targetApex - dist.apex)
    const shifted = deductFromPool(dist, delta, ['common', 'uncommon', 'rare'])
    dist.apex += shifted
  }

  let total = 0
  for (const tier of TIER_ORDER) {
    dist[tier] = Math.max(0, dist[tier])
    total += dist[tier]
  }
  if (total > 0 && Math.abs(total - 100) > 0.001) {
    const factor = 100 / total
    for (const tier of TIER_ORDER) {
      dist[tier] *= factor
    }
  }
  return dist
}

export function pickRarityTier(dist: Record<RarityTier, number>): RarityTier {
  const roll = Math.random() * 100
  let cumulative = 0
  for (const tier of TIER_ORDER) {
    cumulative += dist[tier]
    if (roll <= cumulative) {
      return tier
    }
  }
  return 'common'
}

export function pickSpecies(zoneId: ZoneId, tier: RarityTier): FishSpecies {
  const candidates = FISH_SPECIES.filter(
    (fish) => fish.zoneId === zoneId && fish.tier === tier
  )
  if (candidates.length === 0) {
    return FISH_SPECIES.find((fish) => fish.zoneId === zoneId) ?? FISH_SPECIES[0]
  }
  const index = Math.floor(Math.random() * candidates.length)
  return candidates[index]
}

export function rollFish(
  zoneId: ZoneId,
  castDepth: number,
  baitId: BaitId,
  luckBonusPct = 0
): CaughtFish {
  const dist = computeRarityDistribution(castDepth, baitId, luckBonusPct)
  const tier = pickRarityTier(dist)
  const species = pickSpecies(zoneId, tier)
  const spec = TIER_SPECS[tier]

  const weightRatio = Math.random()
  const rawWeight = spec.minWeight + weightRatio * (spec.maxWeight - spec.minWeight)
  const weightKg = Math.round(rawWeight * 100) / 100

  const multiplier = 0.85 + 0.4 * weightRatio
  const rawGold = Math.round(spec.baseGold * multiplier)
  const sellGold = Math.max(spec.minGold, Math.min(spec.maxGold, rawGold))

  return {
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    speciesId: species.id,
    zoneId,
    tier,
    weightKg,
    sellGold,
    castDepth,
    baitUsed: baitId,
    caughtAt: Date.now(),
  }
}
