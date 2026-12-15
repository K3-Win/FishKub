export type ZoneId = 'kub-river' | 'solana-sea'

export type RarityTier = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'apex'

export type BaitId = 'basic' | 'speed' | 'rare' | 'epic' | 'kub-sol'

export type RodTrack = 'safeZone' | 'reelSpeed' | 'depth' | 'luck'

export type FishingPhase =
  | 'IDLE'
  | 'CHARGING_CAST'
  | 'CASTING_ANIM'
  | 'WAITING_BITE'
  | 'BITE_ALERT'
  | 'REELING'
  | 'CAUGHT_ANIM'
  | 'MISSED'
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
  baseGold: number
  minGold: number
  maxGold: number
  safeZoneMultiplier: number
  pullStrength: number
  reelDurationSec: number
}

export interface FishSpecies {
  id: string
  zoneId: ZoneId
  tier: RarityTier
  thaiName: string
  englishName: string
  lore: string
  primaryColor: string
  secondaryColor: string
  accentColor: string
}

export interface BaitConfig {
  id: BaitId
  name: string
  thaiName: string
  costGold: number
  description: string
  biteTimeMultiplier: number
  phase2Hook?: string
}

export interface RodUpgrades {
  safeZone: number
  reelSpeed: number
  depth: number
  luck: number
}

export interface CaughtFish {
  uid: string
  speciesId: string
  zoneId: ZoneId
  tier: RarityTier
  weightKg: number
  sellGold: number
  castDepth: number
  baitUsed: BaitId
  caughtAt: number
}

export interface FishpediaEntry {
  speciesId: string
  count: number
  maxWeightKg: number
  firstCaughtAt: number
}

export interface GameStats {
  totalCasts: number
  totalCaught: number
  totalEarned: number
}

export interface GameSaveState {
  version: 1
  gold: number
  zone: ZoneId
  selectedBait: BaitId
  baits: Record<BaitId, number>
  upgrades: RodUpgrades
  bag: CaughtFish[]
  fishpedia: Record<string, FishpediaEntry>
  stats: GameStats
  muted: boolean
}
