export const ECONOMY_BALANCE = {
  startingGold: 50,
  startingBasicBaits: 5,
  sellWeightMultiplierMin: 0.85,
  sellWeightMultiplierSpan: 0.4,
} as const

export const SHINY_BALANCE = {
  baseOdds: 100,
  rarityMultiplier: 100,
  maxChancePct: 10,
  goldMultiplier: 2,
  sparkleColors: ['#FFD700', '#fef08a', '#f59e0b'] as const,
} as const

export const REEL_BALANCE = {
  baseSafeZonePct: 30,
  minSafeWidthPct: 12,
  holdForce: 68,
  releaseForce: -46,
  gustIntervalMinSec: 0.38,
  gustIntervalSpanSec: 0.48,
  gustDownChance: 0.65,
  gustDownFactor: -1,
  gustUpFactor: 0.72,
  gustForceBase: 16,
  gustForceSpan: 20,
  wavePeriodMs: 195,
  waveForceScale: 13,
  dangerGainOutsidePerSec: 0.38,
  dangerGainExtremePerSec: 0.85,
  dangerDecayInsidePerSec: 1.15,
  extremeLowTension: 4,
  extremeHighTension: 96,
  progressDecayOutsidePerSec: 6,
  safeCenterBoundsPadding: 10,
  safeTargetPauseMinSec: 0.45,
  safeTargetPauseSpanSec: 0.65,
  escapeRetryCooldownMs: 260,
} as const

export const DEPTH_BALANCE = {
  minDepthMeters: 10,
  maxDepthMeters: 100,
  logScalePerDoubleLuck: 18,
  minChargeRatio: 0.25,
  chargeCycleMs: 1150,
  deepBonusThresholdRatio: 0.85,
  shallowLuckMultiplier: 0.85,
  normalLuckMultiplier: 1.0,
  deepLuckMultiplier: 1.15,
  autoWalkChargeRatio: 0.75,
  sinkBaseMs: 950,
  sinkMsPerMeter: 36,
  reelExtraSecPer100m: 1.8,
} as const

export const RNG_LOOP_BALANCE = {
  bonusRollInterval: 10,
  baseCastAnimMs: 480,
  baseRollWaitMs: 1300,
  minCastAnimMs: 200,
  minRollWaitMs: 450,
  biteWaitMinMs: 900,
  biteWaitMaxMs: 1700,
  autoFishSpeedMultiplier: 0.8,
  catchLeapDurationMs: 440,
  autoFishCooldownMs: 500,
  cutsceneMinOdds: 500,
  cutsceneDurationMs: 1750,
  autoSellOptions: [0, 10, 50, 250, 1000] as const,
  autoSellProtectMinOdds: 500,
} as const
