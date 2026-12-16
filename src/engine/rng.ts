import { BAITS } from '../data/baits'
import { DEPTH_BALANCE, ECONOMY_BALANCE, SHINY_BALANCE } from '../data/balance'
import { FISH_SPECIES, getZoneFish, TIER_SPECS } from '../data/fish'
import type { BaitId, CaughtFish, ZoneId } from '../types/game'

export function formatOdds(odds: number): string {
  return `1 in ${Math.max(1, Math.round(odds)).toLocaleString()}`
}

export function computeTotalLuck(
  rodLuck: number,
  baitId: BaitId,
  isBonusRoll = false,
  bonusMultiplier = 1
): number {
  const baseLuck = rodLuck + BAITS[baitId].luckAdd
  const total = isBonusRoll ? baseLuck * bonusMultiplier : baseLuck
  return Math.round(total * 100) / 100
}

export function computeEffectiveOdds(baseOdds: number, totalLuck: number): number {
  return Math.max(1, Math.round(baseOdds / Math.max(0.1, totalLuck)))
}

export function computeEffectiveRollSpeed(rodSpeed: number, baitId: BaitId): number {
  return Math.round(rodSpeed * BAITS[baitId].rollSpeedMultiplier * 100) / 100
}

export function computeShinyChancePct(baitId: BaitId, shinyLuckMultiplier = 1): number {
  const basePct = 100 / SHINY_BALANCE.baseOdds
  const raw = basePct * shinyLuckMultiplier * BAITS[baitId].shinyMultiplier
  return Math.min(SHINY_BALANCE.maxChancePct, Math.round(raw * 10) / 10)
}

export function computeMaxDepthFromLuck(totalLuck: number): number {
  const raw =
    DEPTH_BALANCE.minDepthMeters +
    DEPTH_BALANCE.logScalePerDoubleLuck * Math.log2(Math.max(1, totalLuck))
  return Math.max(
    DEPTH_BALANCE.minDepthMeters,
    Math.min(DEPTH_BALANCE.maxDepthMeters, Math.round(raw))
  )
}

export function computeDepthLuckMultiplier(chargeRatio: number): number {
  const clamped = Math.max(DEPTH_BALANCE.minChargeRatio, Math.min(1, chargeRatio))
  if (clamped >= DEPTH_BALANCE.deepBonusThresholdRatio) {
    return DEPTH_BALANCE.deepLuckMultiplier
  }
  const span = Math.max(
    0.01,
    DEPTH_BALANCE.deepBonusThresholdRatio - DEPTH_BALANCE.minChargeRatio
  )
  const t = (clamped - DEPTH_BALANCE.minChargeRatio) / span
  return (
    DEPTH_BALANCE.shallowLuckMultiplier +
    (DEPTH_BALANCE.normalLuckMultiplier - DEPTH_BALANCE.shallowLuckMultiplier) * t
  )
}

export function getDepthZoneLabel(depthMeters: number): string {
  if (depthMeters <= 20) return 'น้ำตื้น'
  if (depthMeters <= 45) return 'น้ำกลาง'
  if (depthMeters <= 70) return 'น้ำลึก'
  if (depthMeters <= 90) return 'ร่องลึก'
  return 'เหวใต้ทะเล'
}

export function rollFishRng(
  zoneId: ZoneId,
  baitId: BaitId,
  totalLuck: number,
  shinyLuckMultiplier = 1,
  wasBonusRoll = false,
  depthMeters?: number
): CaughtFish {
  const sorted = [...getZoneFish(zoneId)].sort((a, b) => b.baseOdds - a.baseOdds)
  let species = sorted[sorted.length - 1] ?? FISH_SPECIES[0]

  for (const candidate of sorted) {
    const effectiveDenom = Math.max(1, candidate.baseOdds / Math.max(0.1, totalLuck))
    if (Math.random() < 1 / effectiveDenom) {
      species = candidate
      break
    }
  }

  const spec = TIER_SPECS[species.tier]
  const weightRatio = Math.random()
  const rawWeight = spec.minWeight + weightRatio * (spec.maxWeight - spec.minWeight)
  const weightKg = Math.round(rawWeight * 100) / 100

  const goldMultiplier =
    ECONOMY_BALANCE.sellWeightMultiplierMin +
    ECONOMY_BALANCE.sellWeightMultiplierSpan * weightRatio
  const baseSellGold = Math.max(1, Math.round(species.baseGold * goldMultiplier))
  const isShiny = Math.random() * 100 < computeShinyChancePct(baitId, shinyLuckMultiplier)
  const sellGold = isShiny
    ? Math.round(baseSellGold * SHINY_BALANCE.goldMultiplier)
    : baseSellGold
  const displayOdds = isShiny
    ? species.baseOdds * SHINY_BALANCE.rarityMultiplier
    : species.baseOdds

  return {
    uid: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    speciesId: species.id,
    zoneId,
    tier: species.tier,
    weightKg,
    sellGold,
    baseOdds: species.baseOdds,
    displayOdds,
    luckUsed: totalLuck,
    wasBonusRoll,
    isShiny,
    depthMeters,
    baitUsed: baitId,
    caughtAt: Date.now(),
  }
}
