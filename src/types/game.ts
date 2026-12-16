export type ZoneId = 'kub-river' | 'solana-sea'

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'apex'

export type BaitId = 'basic' | 'speed' | 'rare' | 'epic' | 'kub-sol'

export type RodTrack = 'luck' | 'rollSpeed' | 'pityBonus' | 'shinyLuck'

export type FishingPhase =
  | 'IDLE'
  | 'CHARGING'
  | 'CASTING_ANIM'
  | 'ROLLING'
  | 'REELING'
  | 'CAUGHT_ANIM'
  | 'ESCAPED'

export interface ZoneConfig {
  id: ZoneId
  name: string
  thaiSubtitle: string
  description: string
  apexLabel: 'KUB' | 'SOL'
  accentColor: string
  badgeClass: string
}

export interface TierSpec {
  tier: RarityTier
  minWeight: number
  maxWeight: number
  cutsceneAccent: string
  safeZoneMultiplier: number
  pullStrength: number
  reelDurationSec: number
  safeZoneDriftSpeed: number
  safeZoneDriftRange: number
  progressDecayMultiplier: number
}

export interface FishSpecies {
  id: string
  zoneId: ZoneId
  tier: RarityTier
  thaiName: string
  englishName: string
  lore: string
  baseOdds: number
  baseGold: number
  primaryColor: string
  secondaryColor: string
  accentColor: string
  skinSrc?: string
}

export interface BaitConfig {
  id: BaitId
  name: string
  thaiName: string
  costGold: number
  description: string
  luckAdd: number
  rollSpeedMultiplier: number
  shinyMultiplier: number
  phase2Hook?: string
}

export interface RodUpgrades {
  luck: number
  rollSpeed: number
  pityBonus: number
  shinyLuck: number
}

export interface CaughtFish {
  uid: string
  speciesId: string
  zoneId: ZoneId
  tier: RarityTier
  weightKg: number
  sellGold: number
  baseOdds: number
  displayOdds: number
  luckUsed: number
  wasBonusRoll?: boolean
  isShiny?: boolean
  castDepth?: number
  depthMeters?: number
  baitUsed: BaitId
  caughtAt: number
}

export interface FishpediaEntry {
  speciesId: string
  count: number
  shinyCount?: number
  maxWeightKg: number
  firstCaughtAt: number
}

export interface GameStats {
  totalCasts: number
  totalCaught: number
  totalEarned: number
  rarestOdds?: number
}

export interface GameSaveState {
  version: 1
  gold: number
  zone: ZoneId
  selectedBait: BaitId
  baits: Record<BaitId, number>
  upgrades: RodUpgrades
  autoSellBelowOdds?: number
  bag: CaughtFish[]
  fishpedia: Record<string, FishpediaEntry>
  stats: GameStats
  muted: boolean
}
