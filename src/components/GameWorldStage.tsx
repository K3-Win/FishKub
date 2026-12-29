import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Anchor,
  ArrowUp,
  Backpack,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Fish,
  Play,
  RotateCcw,
  Ship,
  Sparkles,
  Square,
  Store,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
  Zap,
} from 'lucide-react'
import { BAITS } from '../data/baits'
import { DEPTH_BALANCE, REEL_BALANCE, RNG_LOOP_BALANCE } from '../data/balance'
import {
  FISH_BY_ID,
  FISH_SPECIES,
  getTierBadgeClasses,
  getTierDisplayLabel,
  TIER_SPECS,
} from '../data/fish'
import { UI_ASSETS } from '../data/uiAssets'
import { getRodTierInfo, getUpgradeValue } from '../data/upgrades'
import {
  findLandmarkAtWorldPoint,
  findNearbyLandmark,
  GRAVITY,
  JUMP_VELOCITY,
  LANDMARK_BY_ID,
  PLAYER_START_X,
  PLAYER_WALK_SPEED,
  WALK_MAX_X,
  WALK_MIN_X,
  WATER_START_X,
  type LandmarkId,
  type ShopModalId,
} from '../data/world'
import { ZONES } from '../data/zones'
import {
  computeDepthLuckMultiplier,
  computeEffectiveRollSpeed,
  computeMaxDepthFromLuck,
  computeTotalLuck,
  formatOdds,
  getDepthZoneLabel,
  rollFishRng,
} from '../engine/rng'
import { preloadSpeciesSkin, preloadZoneSkins } from '../engine/skinPreloader'
import { sound } from '../engine/sound'
import type {
  BaitId,
  CaughtFish,
  FishpediaEntry,
  FishingPhase,
  RodUpgrades,
  ZoneId,
} from '../types/game'
import { shortenAddress } from '../web3/config'
import {
  WorldCanvas,
  type FerryAnimationState,
  type WorldPointerPayload,
} from './WorldCanvas'

interface GameWorldStageProps {
  zoneId: ZoneId
  gold: number
  selectedBait: BaitId
  baitCount: number
  bagCount: number
  discoveredCount: number
  totalCasts: number
  rarestOdds: number
  autoSellBelowOdds: number
  fishpedia: Record<string, FishpediaEntry>
  upgrades: RodUpgrades
  muted: boolean
  evmAddress: string | null
  hasPendingModal: boolean
  onConsumeBait: (baitId: BaitId) => void
  onCatchSuccess: (fish: CaughtFish) => void
  onAutoSellCatch: (fish: CaughtFish) => void
  onFailFinish: () => void
  onCycleAutoSell: () => void
  onOpenShopModal: (modal: ShopModalId) => void
  onOpenWeb3Hub: () => void
  onSwitchZone: () => void
  onToggleMute: () => void
  onResetSave: () => void
  confirmReset: boolean
  onNotify: (msg: string) => void
}

export function GameWorldStage({
  zoneId,
  gold,
  selectedBait,
  baitCount,
  bagCount,
  discoveredCount,
  totalCasts,
  rarestOdds,
  autoSellBelowOdds,
  fishpedia,
  upgrades,
  muted,
  evmAddress,
  hasPendingModal,
  onConsumeBait,
  onCatchSuccess,
  onAutoSellCatch,
  onFailFinish,
  onCycleAutoSell,
  onOpenShopModal,
  onOpenWeb3Hub,
  onSwitchZone,
  onToggleMute,
  onResetSave,
  confirmReset,
  onNotify,
}: GameWorldStageProps) {
  const rodLuck = getUpgradeValue('luck', upgrades.luck ?? 1)
  const rollSpeed = getUpgradeValue('rollSpeed', upgrades.rollSpeed ?? 1)
  const pityBonus = getUpgradeValue('pityBonus', upgrades.pityBonus ?? 1)
  const shinyLuck = getUpgradeValue('shinyLuck', upgrades.shinyLuck ?? 1)
  const rodTier = getRodTierInfo(upgrades)

  const castInCycle = totalCasts % RNG_LOOP_BALANCE.bonusRollInterval
  const nextCastIsBonus = castInCycle === RNG_LOOP_BALANCE.bonusRollInterval - 1
  const totalLuck = computeTotalLuck(rodLuck, selectedBait, false, pityBonus)
  const bonusTotalLuck = computeTotalLuck(rodLuck, selectedBait, true, pityBonus)
  const maxDepth = computeMaxDepthFromLuck(totalLuck)
  const bonusMaxDepth = computeMaxDepthFromLuck(bonusTotalLuck)
  const effectiveSpeed = computeEffectiveRollSpeed(rollSpeed, selectedBait)

  const [playerX, setPlayerX] = useState<number>(PLAYER_START_X)
  const [playerY, setPlayerY] = useState<number>(0)
  const [facing, setFacing] = useState<'left' | 'right'>('right')
  const [isWalking, setIsWalking] = useState<boolean>(false)

  const [phase, setPhase] = useState<FishingPhase>('IDLE')
  const [castProgress, setCastProgress] = useState<number>(0)
  const [catchAnimProgress, setCatchAnimProgress] = useState<number>(0)
  const [chargeRatio, setChargeRatio] = useState<number>(DEPTH_BALANCE.minChargeRatio)
  const [castDepthMeters, setCastDepthMeters] = useState<number>(DEPTH_BALANCE.minDepthMeters)
  const [currentHookDepthMeters, setCurrentHookDepthMeters] = useState<number>(0)
  const [rollingStage, setRollingStage] = useState<'SINKING' | 'WAITING' | 'AUTO_REELING'>(
    'SINKING'
  )
  const [tension, setTension] = useState<number>(50)
  const [safeCenter, setSafeCenter] = useState<number>(50)
  const [safeWidth, setSafeWidth] = useState<number>(REEL_BALANCE.baseSafeZonePct)
  const [catchProgress, setCatchProgress] = useState<number>(0)
  const [dangerRatio, setDangerRatio] = useState<number>(0)
  const [escapeReason, setEscapeReason] = useState<string>('')
  const [hookedFish, setHookedFish] = useState<CaughtFish | null>(null)
  const [ferryAnim, setFerryAnim] = useState<FerryAnimationState | null>(null)
  const [autoFish, setAutoFish] = useState<boolean>(false)
  const [lastRollBanner, setLastRollBanner] = useState<{
    fish: CaughtFish
    soldGold: number
  } | null>(null)
  const [isTouchMode, setIsTouchMode] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 767px), (max-height: 540px), (pointer: coarse)').matches
      : false
  )
  const [isLandscapeCompact, setIsLandscapeCompact] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-height: 540px) and (min-width: 560px)').matches
      : false
  )
  const [mobileStatsExpanded, setMobileStatsExpanded] = useState<boolean>(false)
  const [dpadDir, setDpadDir] = useState<'left' | 'right' | null>(null)

  const playerXRef = useRef<number>(PLAYER_START_X)
  const playerYRef = useRef<number>(0)
  const playerVyRef = useRef<number>(0)
  const phaseRef = useRef<FishingPhase>('IDLE')
  const ferryActiveRef = useRef<boolean>(false)
  const moveLeftRef = useRef<boolean>(false)
  const moveRightRef = useRef<boolean>(false)
  const autoWalkTargetRef = useRef<number | null>(null)
  const pendingLandmarkRef = useRef<LandmarkId | null>(null)
  const hookedFishRef = useRef<CaughtFish | null>(null)
  const autoFishRef = useRef<boolean>(false)
  const executeCastRef = useRef<(ratio: number) => void>(() => {})
  const chargeRatioRef = useRef<number>(DEPTH_BALANCE.minChargeRatio)
  const castDepthRef = useRef<number>(DEPTH_BALANCE.minDepthMeters)
  const isHoldingRef = useRef<boolean>(false)
  const tensionRef = useRef<number>(50)
  const safeCenterRef = useRef<number>(50)
  const catchProgressRef = useRef<number>(0)
  const dangerRatioRef = useRef<number>(0)
  const escapeTimeRef = useRef<number>(0)

  const updatePhase = useCallback((next: FishingPhase) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  useEffect(() => {
    const touchMq = window.matchMedia(
      '(max-width: 767px), (max-height: 540px), (pointer: coarse)'
    )
    const landscapeMq = window.matchMedia('(max-height: 540px) and (min-width: 560px)')
    const sync = () => {
      setIsTouchMode(touchMq.matches)
      setIsLandscapeCompact(landscapeMq.matches)
    }
    sync()
    touchMq.addEventListener('change', sync)
    landscapeMq.addEventListener('change', sync)
    return () => {
      touchMq.removeEventListener('change', sync)
      landscapeMq.removeEventListener('change', sync)
    }
  }, [])

  useEffect(() => {
    autoFishRef.current = autoFish
  }, [autoFish])

  useEffect(() => {
    preloadZoneSkins(zoneId)
  }, [zoneId])

  useEffect(() => {
    if (hasPendingModal) {
      moveLeftRef.current = false
      moveRightRef.current = false
      isHoldingRef.current = false
      autoWalkTargetRef.current = null
      pendingLandmarkRef.current = null
      setDpadDir(null)
    }
  }, [hasPendingModal])

  useEffect(() => {
    if (!lastRollBanner) return
    const timer = window.setTimeout(() => setLastRollBanner(null), 2200)
    return () => window.clearTimeout(timer)
  }, [lastRollBanner])

  const triggerJump = useCallback(() => {
    if (hasPendingModal || ferryActiveRef.current) return
    if (phaseRef.current !== 'IDLE' && phaseRef.current !== 'ESCAPED') return
    if (playerYRef.current <= 0.5) {
      playerVyRef.current = JUMP_VELOCITY
      sound.play('jump')
    }
  }, [hasPendingModal])

  const triggerLandmarkInteraction = useCallback(
    (landmarkId: LandmarkId) => {
      if (ferryActiveRef.current) return
      if (landmarkId === 'ferry') {
        setAutoFish(false)
        const targetZone: ZoneId = zoneId === 'kub-river' ? 'solana-sea' : 'kub-river'
        moveLeftRef.current = false
        moveRightRef.current = false
        autoWalkTargetRef.current = null
        pendingLandmarkRef.current = null
        playerYRef.current = 0
        playerVyRef.current = 0
        setPlayerY(0)
        setIsWalking(false)
        ferryActiveRef.current = true
        sound.play('splash')
        setFerryAnim({ active: true, progress: 0, targetZone })
        return
      }
      if (
        landmarkId === 'bait-shop' ||
        landmarkId === 'rod-shop' ||
        landmarkId === 'market'
      ) {
        onOpenShopModal(landmarkId)
      }
    },
    [onOpenShopModal, zoneId]
  )

  const walkToLandmark = useCallback(
    (landmarkId: LandmarkId, autoInteract: boolean) => {
      if (hasPendingModal || ferryActiveRef.current) return
      if (phaseRef.current === 'ESCAPED') {
        setEscapeReason('')
        updatePhase('IDLE')
      } else if (phaseRef.current !== 'IDLE') {
        return
      }
      const lm = LANDMARK_BY_ID[landmarkId]
      const dist = Math.abs(playerXRef.current - lm.walkStopX)
      if (dist <= 16) {
        setFacing(landmarkId === 'fishing-spot' ? 'right' : facing)
        if (landmarkId === 'fishing-spot' && autoInteract) {
          executeCastRef.current(DEPTH_BALANCE.autoWalkChargeRatio)
        } else if (autoInteract && landmarkId !== 'fishing-spot') {
          triggerLandmarkInteraction(landmarkId)
        }
        return
      }
      autoWalkTargetRef.current = lm.walkStopX
      pendingLandmarkRef.current = autoInteract ? landmarkId : null
    },
    [facing, hasPendingModal, triggerLandmarkInteraction, updatePhase]
  )

  const executeCast = useCallback(
    (chargeRatioValue: number) => {
      if (hasPendingModal || ferryActiveRef.current) return
      if (phaseRef.current === 'ESCAPED') {
        if (
          performance.now() - escapeTimeRef.current <
          REEL_BALANCE.escapeRetryCooldownMs
        ) {
          return
        }
        setEscapeReason('')
        updatePhase('IDLE')
      } else if (phaseRef.current !== 'IDLE' && phaseRef.current !== 'CHARGING') {
        return
      }

      if (baitCount <= 0) {
        setAutoFish(false)
        updatePhase('IDLE')
        onNotify('เหยื่อหมดแล้ว! เดินไปซื้อที่ร้านเหยื่อ')
        walkToLandmark('bait-shop', true)
        return
      }

      const nearby = findNearbyLandmark(playerXRef.current)
      if (nearby?.id !== 'fishing-spot') {
        updatePhase('IDLE')
        walkToLandmark('fishing-spot', true)
        return
      }

      autoWalkTargetRef.current = null
      pendingLandmarkRef.current = null
      playerYRef.current = 0
      playerVyRef.current = 0
      setPlayerY(0)
      setFacing('right')

      const isBonus =
        totalCasts % RNG_LOOP_BALANCE.bonusRollInterval ===
        RNG_LOOP_BALANCE.bonusRollInterval - 1
      const baseLuckUsed = computeTotalLuck(rodLuck, selectedBait, isBonus, pityBonus)
      const clampedRatio = Math.max(
        DEPTH_BALANCE.minChargeRatio,
        Math.min(1, chargeRatioValue)
      )
      const effectiveMaxDepth = computeMaxDepthFromLuck(baseLuckUsed)
      const targetDepth = Math.max(1, Math.round(effectiveMaxDepth * clampedRatio))
      const depthLuckMult = computeDepthLuckMultiplier(clampedRatio)
      const finalLuckUsed = Math.round(baseLuckUsed * depthLuckMult * 100) / 100

      const rolled = rollFishRng(
        zoneId,
        selectedBait,
        finalLuckUsed,
        shinyLuck,
        isBonus,
        targetDepth
      )

      castDepthRef.current = targetDepth
      setCastDepthMeters(targetDepth)
      setCurrentHookDepthMeters(0)
      hookedFishRef.current = rolled
      setHookedFish(rolled)
      void preloadSpeciesSkin(rolled.speciesId)

      onConsumeBait(selectedBait)
      setCastProgress(0)
      sound.play(isBonus ? 'upgrade' : 'cast')
      updatePhase('CASTING_ANIM')
    },
    [
      baitCount,
      hasPendingModal,
      onConsumeBait,
      onNotify,
      pityBonus,
      rodLuck,
      selectedBait,
      shinyLuck,
      totalCasts,
      updatePhase,
      walkToLandmark,
      zoneId,
    ]
  )

  useEffect(() => {
    executeCastRef.current = executeCast
  }, [executeCast])

  const beginCharge = useCallback(() => {
    if (hasPendingModal || ferryActiveRef.current) return
    if (phaseRef.current === 'ESCAPED') {
      if (performance.now() - escapeTimeRef.current < REEL_BALANCE.escapeRetryCooldownMs) {
        return
      }
      setEscapeReason('')
      updatePhase('IDLE')
    } else if (phaseRef.current !== 'IDLE') {
      return
    }

    if (baitCount <= 0) {
      setAutoFish(false)
      onNotify('เหยื่อหมดแล้ว! เดินไปซื้อที่ร้านเหยื่อ')
      walkToLandmark('bait-shop', true)
      return
    }

    const nearby = findNearbyLandmark(playerXRef.current)
    if (nearby?.id !== 'fishing-spot') {
      walkToLandmark('fishing-spot', true)
      return
    }

    if (autoFishRef.current) {
      executeCastRef.current(1.0)
      return
    }

    autoWalkTargetRef.current = null
    pendingLandmarkRef.current = null
    playerYRef.current = 0
    playerVyRef.current = 0
    setPlayerY(0)
    setFacing('right')
    chargeRatioRef.current = DEPTH_BALANCE.minChargeRatio
    setChargeRatio(DEPTH_BALANCE.minChargeRatio)
    updatePhase('CHARGING')
  }, [baitCount, hasPendingModal, onNotify, updatePhase, walkToLandmark])

  const releaseCharge = useCallback(() => {
    if (phaseRef.current !== 'CHARGING') return
    executeCastRef.current(chargeRatioRef.current)
  }, [])

  // Continuous 2D movement + jump physics loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      const canMove =
        !hasPendingModal &&
        !ferryActiveRef.current &&
        (phaseRef.current === 'IDLE' || phaseRef.current === 'ESCAPED')

      if (canMove) {
        const manualDir =
          (moveRightRef.current ? 1 : 0) - (moveLeftRef.current ? 1 : 0)

        if (manualDir !== 0) {
          autoWalkTargetRef.current = null
          pendingLandmarkRef.current = null
          if (autoFishRef.current) {
            setAutoFish(false)
          }
          const nextX = Math.max(
            WALK_MIN_X,
            Math.min(WALK_MAX_X, playerXRef.current + manualDir * PLAYER_WALK_SPEED * dt)
          )
          playerXRef.current = nextX
          setPlayerX(nextX)
          setFacing(manualDir > 0 ? 'right' : 'left')
          setIsWalking(true)
        } else if (autoWalkTargetRef.current !== null) {
          const target = autoWalkTargetRef.current
          const delta = target - playerXRef.current
          const step = PLAYER_WALK_SPEED * dt
          if (Math.abs(delta) <= step) {
            playerXRef.current = target
            setPlayerX(target)
            setIsWalking(false)
            autoWalkTargetRef.current = null
            const pending = pendingLandmarkRef.current
            pendingLandmarkRef.current = null
            if (pending === 'fishing-spot') {
              setFacing('right')
              executeCastRef.current(DEPTH_BALANCE.autoWalkChargeRatio)
            } else if (pending) {
              triggerLandmarkInteraction(pending)
            }
          } else {
            const dir = delta > 0 ? 1 : -1
            const nextX = Math.max(
              WALK_MIN_X,
              Math.min(WALK_MAX_X, playerXRef.current + dir * step)
            )
            playerXRef.current = nextX
            setPlayerX(nextX)
            setFacing(dir > 0 ? 'right' : 'left')
            setIsWalking(true)
          }
        } else {
          setIsWalking(false)
        }

        if (playerYRef.current > 0 || playerVyRef.current !== 0) {
          const nextY = playerYRef.current + playerVyRef.current * dt
          const nextVy = playerVyRef.current - GRAVITY * dt
          if (nextY <= 0) {
            playerYRef.current = 0
            playerVyRef.current = 0
            setPlayerY(0)
          } else {
            playerYRef.current = nextY
            playerVyRef.current = nextVy
            setPlayerY(nextY)
          }
        }
      } else {
        setIsWalking(false)
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [hasPendingModal, triggerLandmarkInteraction])

  // Ferry sailing animation loop
  const isFerrySailing = Boolean(ferryAnim?.active)
  const ferryTargetZone = ferryAnim?.targetZone ?? 'solana-sea'

  useEffect(() => {
    if (!isFerrySailing) return
    const start = performance.now()
    const durationMs = 7000
    let switched = false
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      if (progress >= 0.5 && !switched) {
        switched = true
        onSwitchZone()
      }
      if (progress >= 1) {
        ferryActiveRef.current = false
        playerXRef.current = LANDMARK_BY_ID.ferry.walkStopX
        setPlayerX(LANDMARK_BY_ID.ferry.walkStopX)
        setFacing('right')
        setFerryAnim(null)
        sound.play('splash')
        return
      }
      setFerryAnim({ active: true, progress, targetZone: ferryTargetZone })
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [isFerrySailing, ferryTargetZone, onSwitchZone])

  // CHARGING: hold-to-charge target cast depth gauge
  useEffect(() => {
    if (phase !== 'CHARGING') return
    const start = performance.now()
    let rafId = 0

    const tick = (now: number) => {
      const elapsed = now - start
      const halfCycle = DEPTH_BALANCE.chargeCycleMs
      const fullCycle = halfCycle * 2
      const mod = elapsed % fullCycle
      const wave = mod <= halfCycle ? mod / halfCycle : 2 - mod / halfCycle
      const ratio =
        DEPTH_BALANCE.minChargeRatio + wave * (1 - DEPTH_BALANCE.minChargeRatio)
      chargeRatioRef.current = ratio
      setChargeRatio(ratio)
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [phase])

  // CASTING_ANIM parabolic flight -> splash -> ROLLING
  useEffect(() => {
    if (phase !== 'CASTING_ANIM') return
    const start = performance.now()
    const castSpeed = autoFishRef.current
      ? effectiveSpeed * RNG_LOOP_BALANCE.autoFishSpeedMultiplier
      : effectiveSpeed
    const durationMs = Math.max(
      RNG_LOOP_BALANCE.minCastAnimMs,
      Math.round(RNG_LOOP_BALANCE.baseCastAnimMs / castSpeed)
    )
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      setCastProgress(progress)
      if (progress >= 1) {
        sound.play('splash')
        updatePhase('ROLLING')
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [effectiveSpeed, phase, updatePhase])

  // ROLLING: sink hook to target depth, wait for bite -> Auto-Fish Auto-Reels at 0.8x, Manual starts Reeling
  useEffect(() => {
    if (phase !== 'ROLLING' || !hookedFishRef.current) return
    const fish = hookedFishRef.current
    const isAuto = autoFishRef.current
    const speedFactor = Math.sqrt(Math.max(1, effectiveSpeed))
    const autoDurationMult = isAuto ? 1 / RNG_LOOP_BALANCE.autoFishSpeedMultiplier : 1

    const sinkDurationMs = Math.max(
      RNG_LOOP_BALANCE.minRollWaitMs,
      Math.round(
        ((DEPTH_BALANCE.sinkBaseMs +
          castDepthRef.current * DEPTH_BALANCE.sinkMsPerMeter) /
          speedFactor) *
          autoDurationMult
      )
    )
    const biteWaitMs = Math.round(
      ((RNG_LOOP_BALANCE.biteWaitMinMs +
        Math.random() *
          (RNG_LOOP_BALANCE.biteWaitMaxMs - RNG_LOOP_BALANCE.biteWaitMinMs)) /
        speedFactor) *
        autoDurationMult
    )
    const spec = TIER_SPECS[fish.tier]
    const depthExtraSec =
      (castDepthRef.current / DEPTH_BALANCE.maxDepthMeters) *
      DEPTH_BALANCE.reelExtraSecPer100m
    const autoReelMs = isAuto
      ? Math.round(
          ((spec.reelDurationSec + depthExtraSec) / speedFactor) *
            1000 *
            autoDurationMult
        )
      : 0

    const totalMs = sinkDurationMs + biteWaitMs + autoReelMs
    const start = performance.now()
    let stage: 'SINKING' | 'WAITING' | 'AUTO_REELING' = 'SINKING'
    let rafId = 0

    setRollingStage('SINKING')

    const tick = (now: number) => {
      const elapsed = now - start
      if (elapsed < sinkDurationMs) {
        const progress = Math.min(1, elapsed / sinkDurationMs)
        const eased = 1 - Math.pow(1 - progress, 2)
        setCurrentHookDepthMeters(castDepthRef.current * eased)
      } else if (elapsed < sinkDurationMs + biteWaitMs) {
        setCurrentHookDepthMeters(castDepthRef.current)
        if (stage !== 'WAITING') {
          stage = 'WAITING'
          setRollingStage('WAITING')
        }
      } else if (isAuto && elapsed < totalMs) {
        if (stage !== 'AUTO_REELING') {
          stage = 'AUTO_REELING'
          setRollingStage('AUTO_REELING')
        }
        const reelProg = Math.min(
          1,
          (elapsed - sinkDurationMs - biteWaitMs) / Math.max(1, autoReelMs)
        )
        setCurrentHookDepthMeters(Math.max(0, castDepthRef.current * (1 - reelProg)))
      }

      if (elapsed >= totalMs) {
        setRollingStage('SINKING')
        if (isAuto) {
          setCurrentHookDepthMeters(0)
          setCatchAnimProgress(0)
          if (fish.tier === 'apex') {
            sound.play('catchApex')
          } else if (fish.tier === 'legendary') {
            sound.play('catchLegendary')
          } else if (fish.tier === 'rare' || fish.tier === 'epic' || fish.isShiny) {
            sound.play('catchRare')
          } else {
            sound.play('catchCommon')
          }
          updatePhase('CAUGHT_ANIM')
          return
        }

        const width = Math.max(
          REEL_BALANCE.minSafeWidthPct,
          Math.round(REEL_BALANCE.baseSafeZonePct * spec.safeZoneMultiplier)
        )
        tensionRef.current = 50
        safeCenterRef.current = 50
        catchProgressRef.current = 0
        dangerRatioRef.current = 0
        isHoldingRef.current = false
        setTension(50)
        setSafeCenter(50)
        setSafeWidth(width)
        setCatchProgress(0)
        setDangerRatio(0)
        sound.play('biteAlert')
        updatePhase('REELING')
        return
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      setRollingStage('SINKING')
      cancelAnimationFrame(rafId)
    }
  }, [effectiveSpeed, phase, updatePhase])

  // REELING: Lighter Safe-Zone Tension Minigame for Manual Fishing
  useEffect(() => {
    if (phase !== 'REELING' || !hookedFishRef.current) return
    const fish = hookedFishRef.current
    const spec = TIER_SPECS[fish.tier]
    const width = Math.max(
      REEL_BALANCE.minSafeWidthPct,
      Math.round(REEL_BALANCE.baseSafeZonePct * spec.safeZoneMultiplier)
    )
    const halfW = width / 2
    const depthExtraSec =
      (castDepthRef.current / DEPTH_BALANCE.maxDepthMeters) *
      DEPTH_BALANCE.reelExtraSecPer100m
    const targetSeconds =
      (spec.reelDurationSec + depthExtraSec) / Math.sqrt(Math.max(1, effectiveSpeed))

    let last = performance.now()
    let gustForce = 0
    let gustTimer = 0
    let safeTarget = 50
    let safeTargetTimer = 0
    let lastTickSound = 0
    let rafId = 0

    const minCenter = Math.max(
      halfW + REEL_BALANCE.safeCenterBoundsPadding,
      50 - spec.safeZoneDriftRange
    )
    const maxCenter = Math.min(
      100 - halfW - REEL_BALANCE.safeCenterBoundsPadding,
      50 + spec.safeZoneDriftRange
    )

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      gustTimer -= dt
      if (gustTimer <= 0) {
        gustTimer =
          REEL_BALANCE.gustIntervalMinSec +
          Math.random() * REEL_BALANCE.gustIntervalSpanSec
        const dir =
          Math.random() < REEL_BALANCE.gustDownChance
            ? REEL_BALANCE.gustDownFactor
            : REEL_BALANCE.gustUpFactor
        gustForce =
          dir *
          (REEL_BALANCE.gustForceBase + Math.random() * REEL_BALANCE.gustForceSpan) *
          spec.pullStrength
      }

      const waveForce =
        Math.sin(now / REEL_BALANCE.wavePeriodMs) *
        REEL_BALANCE.waveForceScale *
        spec.pullStrength
      const inputForce = isHoldingRef.current
        ? REEL_BALANCE.holdForce
        : REEL_BALANCE.releaseForce
      const nextTension = Math.max(
        0,
        Math.min(100, tensionRef.current + (inputForce + gustForce + waveForce) * dt)
      )
      tensionRef.current = nextTension
      setTension(nextTension)

      if (spec.safeZoneDriftSpeed > 0 && spec.safeZoneDriftRange > 0) {
        safeTargetTimer -= dt
        if (safeTargetTimer <= 0) {
          safeTargetTimer =
            REEL_BALANCE.safeTargetPauseMinSec +
            Math.random() * REEL_BALANCE.safeTargetPauseSpanSec
          safeTarget = minCenter + Math.random() * Math.max(0, maxCenter - minCenter)
        }
        const diff = safeTarget - safeCenterRef.current
        const step = spec.safeZoneDriftSpeed * dt
        const nextCenter =
          Math.abs(diff) <= step
            ? safeTarget
            : safeCenterRef.current + Math.sign(diff) * step
        safeCenterRef.current = nextCenter
        setSafeCenter(nextCenter)
      }

      const inZone = Math.abs(nextTension - safeCenterRef.current) <= halfW
      let nextProg = catchProgressRef.current
      let nextDanger = dangerRatioRef.current

      if (inZone) {
        nextProg = Math.min(100, nextProg + (100 / targetSeconds) * dt)
        nextDanger = Math.max(0, nextDanger - REEL_BALANCE.dangerDecayInsidePerSec * dt)
        if (isHoldingRef.current && now - lastTickSound > 240) {
          lastTickSound = now
          sound.play('reelTick')
        }
      } else {
        const isExtreme =
          nextTension <= REEL_BALANCE.extremeLowTension ||
          nextTension >= REEL_BALANCE.extremeHighTension
        nextProg = Math.max(
          0,
          nextProg -
            REEL_BALANCE.progressDecayOutsidePerSec * spec.progressDecayMultiplier * dt
        )
        nextDanger = Math.min(
          1,
          nextDanger +
            (isExtreme
              ? REEL_BALANCE.dangerGainExtremePerSec
              : REEL_BALANCE.dangerGainOutsidePerSec) *
              dt
        )
      }

      catchProgressRef.current = nextProg
      dangerRatioRef.current = nextDanger
      setCatchProgress(nextProg)
      setDangerRatio(nextDanger)
      setCurrentHookDepthMeters(Math.max(0, castDepthRef.current * (1 - nextProg / 100)))

      if (nextProg >= 100) {
        isHoldingRef.current = false
        setCurrentHookDepthMeters(0)
        setCatchAnimProgress(0)
        if (fish.tier === 'apex') {
          sound.play('catchApex')
        } else if (fish.tier === 'legendary') {
          sound.play('catchLegendary')
        } else if (fish.tier === 'rare' || fish.tier === 'epic' || fish.isShiny) {
          sound.play('catchRare')
        } else {
          sound.play('catchCommon')
        }
        updatePhase('CAUGHT_ANIM')
        return
      }

      if (nextDanger >= 1) {
        isHoldingRef.current = false
        setCurrentHookDepthMeters(0)
        escapeTimeRef.current = now
        sound.play('fail')
        setEscapeReason(
          nextTension >= REEL_BALANCE.extremeHighTension ||
            nextTension > safeCenterRef.current
            ? 'แรงตึงสูงเกิน สายขาด!'
            : 'สายหย่อนเกิน ปลาหลุดไปแล้ว!'
        )
        updatePhase('ESCAPED')
        onFailFinish()
        return
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      isHoldingRef.current = false
      cancelAnimationFrame(rafId)
    }
  }, [effectiveSpeed, onFailFinish, phase, updatePhase])

  // CAUGHT_ANIM: fish leaps out of water -> Auto-Sell (if Auto-Fish ON) or Cutscene/CatchModal
  useEffect(() => {
    if (phase !== 'CAUGHT_ANIM' || !hookedFishRef.current) return
    const caughtFish = hookedFishRef.current
    const start = performance.now()
    const durationMs = RNG_LOOP_BALANCE.catchLeapDurationMs
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      setCatchAnimProgress(progress)
      if (progress >= 1) {
        updatePhase('IDLE')
        const isNewSpecies = !fishpedia[caughtFish.speciesId]
        const canAutoSell =
          autoFishRef.current &&
          autoSellBelowOdds > 0 &&
          caughtFish.displayOdds < autoSellBelowOdds &&
          !caughtFish.isShiny &&
          caughtFish.displayOdds < RNG_LOOP_BALANCE.autoSellProtectMinOdds &&
          !isNewSpecies

        if (canAutoSell) {
          sound.play('coin')
          setLastRollBanner({ fish: caughtFish, soldGold: caughtFish.sellGold })
          onAutoSellCatch(caughtFish)
        } else {
          onCatchSuccess(caughtFish)
        }
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [autoSellBelowOdds, fishpedia, onAutoSellCatch, onCatchSuccess, phase, updatePhase])

  // Auto-Fish loop trigger when IDLE and no modal open
  useEffect(() => {
    if (!autoFish || hasPendingModal || ferryActiveRef.current || phase !== 'IDLE') {
      return
    }
    const timer = window.setTimeout(() => {
      if (autoFishRef.current && phaseRef.current === 'IDLE' && !hasPendingModal) {
        executeCastRef.current(1.0)
      }
    }, RNG_LOOP_BALANCE.autoFishCooldownMs)
    return () => window.clearTimeout(timer)
  }, [autoFish, hasPendingModal, phase])

  const handleWorldPointerDown = useCallback(
    ({ worldX, worldY, dockTopY, pointerType }: WorldPointerPayload) => {
      if (hasPendingModal || ferryActiveRef.current) return
      const touchInput = pointerType === 'touch' || isTouchMode
      if (pointerType === 'touch' && !isTouchMode) {
        setIsTouchMode(true)
      }
      if (mobileStatsExpanded) {
        setMobileStatsExpanded(false)
      }

      if (phaseRef.current === 'REELING') {
        isHoldingRef.current = true
        return
      }
      if (phaseRef.current === 'ESCAPED') {
        if (performance.now() - escapeTimeRef.current < REEL_BALANCE.escapeRetryCooldownMs) {
          return
        }
        setEscapeReason('')
        updatePhase('IDLE')
      } else if (phaseRef.current !== 'IDLE') {
        return
      }

      const nearby = findNearbyLandmark(playerXRef.current)
      if (worldX >= WATER_START_X) {
        if (nearby?.id === 'fishing-spot') {
          beginCharge()
        } else {
          walkToLandmark('fishing-spot', !touchInput)
        }
        return
      }

      const hitLandmark = findLandmarkAtWorldPoint(worldX, worldY, dockTopY)
      if (hitLandmark) {
        setAutoFish(false)
        if (hitLandmark.id === 'fishing-spot') {
          if (nearby?.id === 'fishing-spot') {
            beginCharge()
          } else {
            walkToLandmark('fishing-spot', !touchInput)
          }
          return
        }

        if (nearby?.id === hitLandmark.id) {
          triggerLandmarkInteraction(hitLandmark.id)
          return
        }

        if (!touchInput) {
          walkToLandmark(hitLandmark.id, true)
          return
        }
        // On touch devices, tapping a distant shop only walks toward it without auto-opening
        pendingLandmarkRef.current = null
        autoWalkTargetRef.current = Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, worldX))
        return
      }

      setAutoFish(false)
      pendingLandmarkRef.current = null
      autoWalkTargetRef.current = Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, worldX))
    },
    [
      beginCharge,
      hasPendingModal,
      isTouchMode,
      mobileStatsExpanded,
      triggerLandmarkInteraction,
      updatePhase,
      walkToLandmark,
    ]
  )

  const handleWorldPointerUp = useCallback(() => {
    isHoldingRef.current = false
    if (phaseRef.current === 'CHARGING') {
      releaseCharge()
    }
  }, [releaseCharge])

  // Keyboard controls: A/D walk, Space/W/ArrowUp = JUMP, E/Enter = interact, F = roll fish
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hasPendingModal || ferryActiveRef.current) return
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        moveLeftRef.current = true
        return
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        moveRightRef.current = true
        return
      }
      if ((e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') && !e.repeat) {
        e.preventDefault()
        triggerJump()
        return
      }
      if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
        const nearby = findNearbyLandmark(playerXRef.current)
        if (
          nearby &&
          nearby.id !== 'fishing-spot' &&
          (phaseRef.current === 'IDLE' || phaseRef.current === 'ESCAPED')
        ) {
          e.preventDefault()
          if (phaseRef.current === 'ESCAPED') {
            setEscapeReason('')
            updatePhase('IDLE')
          }
          triggerLandmarkInteraction(nearby.id)
        }
        return
      }
      if (e.code === 'KeyF') {
        e.preventDefault()
        if (phaseRef.current === 'REELING') {
          isHoldingRef.current = true
        } else if (phaseRef.current !== 'CHARGING' && !e.repeat) {
          beginCharge()
        }
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        moveLeftRef.current = false
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        moveRightRef.current = false
      } else if (e.code === 'KeyF') {
        isHoldingRef.current = false
        if (phaseRef.current === 'CHARGING') {
          releaseCharge()
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [
    beginCharge,
    hasPendingModal,
    releaseCharge,
    triggerJump,
    triggerLandmarkInteraction,
    updatePhase,
  ])

  // Safeguard: ensure releasing touch/mouse anywhere ends CHARGING or REELING hold cleanly
  useEffect(() => {
    if (phase !== 'CHARGING' && phase !== 'REELING') return
    const onGlobalPointerEnd = () => {
      isHoldingRef.current = false
      if (phaseRef.current === 'CHARGING') {
        releaseCharge()
      }
    }
    window.addEventListener('pointerup', onGlobalPointerEnd)
    window.addEventListener('pointercancel', onGlobalPointerEnd)
    return () => {
      window.removeEventListener('pointerup', onGlobalPointerEnd)
      window.removeEventListener('pointercancel', onGlobalPointerEnd)
    }
  }, [phase, releaseCharge])

  const startDpadMove = (dir: 'left' | 'right', e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore
    }
    if (phaseRef.current === 'ESCAPED') {
      setEscapeReason('')
      updatePhase('IDLE')
    }
    autoWalkTargetRef.current = null
    pendingLandmarkRef.current = null
    moveLeftRef.current = dir === 'left'
    moveRightRef.current = dir === 'right'
    setDpadDir(dir)
  }

  const stopDpadMove = (dir: 'left' | 'right', e?: React.PointerEvent<HTMLButtonElement>) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId)
        } catch {
          // Ignore
        }
      }
    }
    if (dir === 'left') moveLeftRef.current = false
    if (dir === 'right') moveRightRef.current = false
    setDpadDir((prev) => (prev === dir ? null : prev))
  }

  const zone = ZONES[zoneId]
  const currentBait = BAITS[selectedBait]
  const nearbyLandmark = findNearbyLandmark(playerX)
  const isFishingBusy = phase !== 'IDLE' && phase !== 'ESCAPED'
  const showHookedVisual = (phase === 'CAUGHT_ANIM' || phase === 'REELING') && Boolean(hookedFish)
  const previewMaxDepth = nextCastIsBonus ? bonusMaxDepth : maxDepth
  const previewDepthMeters = Math.max(1, Math.round(previewMaxDepth * chargeRatio))
  const isDeepChargeZone = chargeRatio >= DEPTH_BALANCE.deepBonusThresholdRatio
  const lastBannerSpecies = lastRollBanner
    ? FISH_BY_ID[lastRollBanner.fish.speciesId]
    : null

  return (
    <div className="relative h-full w-full overflow-hidden">
      <WorldCanvas
        zoneId={zoneId}
        playerX={playerX}
        playerY={playerY}
        facing={facing}
        isWalking={isWalking && !hasPendingModal}
        nearbyLandmarkId={nearbyLandmark?.id ?? null}
        phase={phase}
        castProgress={castProgress}
        catchAnimProgress={catchAnimProgress}
        chargeRatio={chargeRatio}
        currentHookDepthMeters={currentHookDepthMeters}
        tension={tension}
        hookedSpeciesId={showHookedVisual && hookedFish ? hookedFish.speciesId : null}
        hookedIsShiny={showHookedVisual && Boolean(hookedFish?.isShiny)}
        hookedTier={showHookedVisual && hookedFish ? hookedFish.tier : null}
        hookedColor={
          showHookedVisual && hookedFish
            ? (FISH_BY_ID[hookedFish.speciesId]?.primaryColor ?? null)
            : null
        }
        rodColor={rodTier.color}
        ferryAnim={ferryAnim}
        isTouchMode={isTouchMode}
        onWorldPointerDown={handleWorldPointerDown}
        onWorldPointerUp={handleWorldPointerUp}
        onWorldPointerLeave={handleWorldPointerUp}
      />

      {/* Compact Mobile Top HUD (Portrait 2-row OR Landscape 1-row) */}
      {isTouchMode && (
        <div
          className="pointer-events-none absolute top-0 right-0 left-0 z-20 flex flex-col gap-1.5 pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))] pt-[max(0.4rem,env(safe-area-inset-top))]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {isLandscapeCompact ? (
            /* Ultra-Slim 1-Row Landscape Top Bar */
            <div className="sdv-wood pointer-events-auto flex items-center justify-between gap-1.5 rounded-md px-1.5 py-1">
              <div className="flex min-w-0 items-center gap-1">
                <span
                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-xs border px-1.5 py-0.5 text-[10px] font-black ${zone.badgeClass}`}
                >
                  <Waves className="h-2.5 w-2.5" />
                  {zoneId === 'kub-river' ? 'KUB' : 'SOL'}
                </span>

                <div className="sdv-card flex shrink-0 items-center gap-0.5 rounded-xs px-1.5 py-0.5 font-mono text-[11px] font-black">
                  <img src={UI_ASSETS.coinIcon} alt="" className="h-3.5 w-3.5 object-contain" />
                  <span>{gold.toLocaleString()}G</span>
                </div>

                <div className="sdv-card flex shrink-0 items-center gap-0.5 rounded-xs px-1.5 py-0.5 font-mono text-[10px] font-black text-[#b45309]">
                  <Fish className="h-3 w-3 text-[#b45309]" />
                  <span>x{baitCount}</span>
                </div>

                <div className="sdv-card flex shrink-0 items-center gap-0.5 rounded-xs px-1.5 py-0.5 font-mono text-[10px] font-extrabold">
                  <img src={UI_ASSETS.fishdexIcon} alt="" className="h-3.5 w-3.5 object-contain" />
                  <span>
                    {discoveredCount}/{FISH_SPECIES.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileStatsExpanded((prev) => !prev)}
                  className={`sdv-card flex shrink-0 cursor-pointer items-center gap-1 rounded-xs px-1.5 py-0.5 text-[10px] font-black ${
                    nextCastIsBonus ? 'ring-1 ring-amber-400' : ''
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-xs border border-[#3a1c0a]"
                    style={{ backgroundColor: rodTier.color }}
                  />
                  <span className="font-mono text-[#15803d]">x{totalLuck.toFixed(1)}</span>
                  <span className="text-[#9a6b3a]">·</span>
                  <span className="font-mono text-[#0369a1]">{maxDepth}m</span>
                  <span className="text-[#9a6b3a]">·</span>
                  <span className="font-mono text-[#b45309]">{effectiveSpeed.toFixed(1)}x</span>
                  <span className="text-[#9a6b3a]">·</span>
                  <span
                    className={`font-mono ${
                      nextCastIsBonus ? 'text-[#b45309]' : 'text-[#0e7490]'
                    }`}
                  >
                    ★{castInCycle}/{RNG_LOOP_BALANCE.bonusRollInterval}
                  </span>
                  {mobileStatsExpanded ? (
                    <ChevronUp className="h-3 w-3 shrink-0 text-[#6b3a1e]" />
                  ) : (
                    <ChevronDown className="h-3 w-3 shrink-0 text-[#6b3a1e]" />
                  )}
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (phaseRef.current === 'ESCAPED') {
                      setEscapeReason('')
                      updatePhase('IDLE')
                    }
                    setAutoFish((prev) => !prev)
                  }}
                  className={`sdv-btn flex cursor-pointer items-center gap-1 rounded-xs px-1.5 py-0.5 text-[10px] font-black ${
                    autoFish ? 'sdv-btn-green' : 'sdv-btn-wood'
                  }`}
                >
                  {autoFish ? (
                    <Square className="h-2.5 w-2.5 fill-current" />
                  ) : (
                    <Play className="h-2.5 w-2.5 fill-current" />
                  )}
                  <span>Auto</span>
                </button>

                <button
                  type="button"
                  onClick={onCycleAutoSell}
                  className={`sdv-btn cursor-pointer rounded-xs px-1.5 py-0.5 text-[10px] font-extrabold ${
                    autoSellBelowOdds > 0 ? 'sdv-btn-gold' : 'sdv-btn-wood'
                  }`}
                >
                  {autoSellBelowOdds > 0 ? `<1/${autoSellBelowOdds}` : 'Sell'}
                </button>

                <button
                  type="button"
                  onClick={onOpenWeb3Hub}
                  title={evmAddress ? shortenAddress(evmAddress) : 'Web3 / Crate'}
                  className={`sdv-btn flex cursor-pointer items-center gap-1 rounded-xs px-1.5 py-0.5 text-[10px] font-black ${
                    evmAddress ? 'sdv-btn-green' : 'sdv-btn-gold'
                  }`}
                >
                  <img src={UI_ASSETS.crateIcon} alt="" className="h-3.5 w-3.5 object-contain" />
                  <span>{evmAddress ? 'Web3' : 'Crate'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMute}
                  title={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                  className="sdv-btn sdv-btn-wood cursor-pointer rounded-xs p-1"
                >
                  {muted ? (
                    <VolumeX className="h-3.5 w-3.5 text-[#d6b793]" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[#fde68a]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onResetSave}
                  title="รีเซ็ตเซฟ"
                  className={`sdv-btn cursor-pointer rounded-xs px-1.5 py-0.5 text-[10px] font-extrabold ${
                    confirmReset ? 'bg-rose-600 text-white' : 'sdv-btn-wood'
                  }`}
                >
                  {confirmReset ? 'Reset?' : <RotateCcw className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          ) : (
            /* Portrait 2-Row Compact Top HUD */
            <>
              <div className="sdv-wood pointer-events-auto flex items-center justify-between gap-1 rounded-md px-1.5 py-1">
                <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
                  <span
                    className={`inline-flex shrink-0 items-center gap-0.5 rounded-xs border px-1.5 py-0.5 text-[10px] font-black ${zone.badgeClass}`}
                  >
                    <Waves className="h-2.5 w-2.5" />
                    {zoneId === 'kub-river' ? 'KUB' : 'SOL'}
                  </span>

                  <div className="sdv-card flex shrink-0 items-center gap-0.5 rounded-xs px-1.5 py-0.5 font-mono text-[11px] font-black">
                    <img src={UI_ASSETS.coinIcon} alt="" className="h-3.5 w-3.5 object-contain" />
                    <span>{gold.toLocaleString()}G</span>
                  </div>

                  <div className="sdv-card flex shrink-0 items-center gap-0.5 rounded-xs px-1.5 py-0.5 font-mono text-[10px] font-black text-[#b45309]">
                    <Fish className="h-3 w-3 text-[#b45309]" />
                    <span>x{baitCount}</span>
                  </div>

                  <div className="sdv-card flex shrink-0 items-center gap-0.5 rounded-xs px-1.5 py-0.5 font-mono text-[10px] font-extrabold">
                    <img src={UI_ASSETS.fishdexIcon} alt="" className="h-3.5 w-3.5 object-contain" />
                    <span>
                      {discoveredCount}/{FISH_SPECIES.length}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={onOpenWeb3Hub}
                    title={evmAddress ? shortenAddress(evmAddress) : 'Web3 / Crate'}
                    className={`sdv-btn flex cursor-pointer items-center gap-1 rounded-xs px-1.5 py-1 text-[10px] font-black ${
                      evmAddress ? 'sdv-btn-green' : 'sdv-btn-gold'
                    }`}
                  >
                    <img src={UI_ASSETS.crateIcon} alt="" className="h-3.5 w-3.5 object-contain" />
                    <span>{evmAddress ? 'Web3' : 'Crate'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleMute}
                    title={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                    className="sdv-btn sdv-btn-wood cursor-pointer rounded-xs p-1"
                  >
                    {muted ? (
                      <VolumeX className="h-3.5 w-3.5 text-[#d6b793]" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[#fde68a]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onResetSave}
                    title="รีเซ็ตเซฟ"
                    className={`sdv-btn cursor-pointer rounded-xs px-1.5 py-1 text-[10px] font-extrabold ${
                      confirmReset ? 'bg-rose-600 text-white' : 'sdv-btn-wood'
                    }`}
                  >
                    {confirmReset ? 'Reset?' : <RotateCcw className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => setMobileStatsExpanded((prev) => !prev)}
                  className={`sdv-parchment pointer-events-auto flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-black ${
                    nextCastIsBonus ? 'ring-1 ring-amber-400' : ''
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-xs border border-[#3a1c0a]"
                    style={{ backgroundColor: rodTier.color }}
                  />
                  <span className="font-mono text-[#15803d]">x{totalLuck.toFixed(1)}</span>
                  <span className="text-[#9a6b3a]">·</span>
                  <span className="font-mono text-[#0369a1]">{maxDepth}m</span>
                  <span className="text-[#9a6b3a]">·</span>
                  <span className="font-mono text-[#b45309]">{effectiveSpeed.toFixed(1)}x</span>
                  <span className="text-[#9a6b3a]">·</span>
                  <span
                    className={`font-mono ${
                      nextCastIsBonus ? 'text-[#b45309]' : 'text-[#0e7490]'
                    }`}
                  >
                    ★{castInCycle}/{RNG_LOOP_BALANCE.bonusRollInterval}
                  </span>
                  {mobileStatsExpanded ? (
                    <ChevronUp className="h-3 w-3 shrink-0 text-[#6b3a1e]" />
                  ) : (
                    <ChevronDown className="h-3 w-3 shrink-0 text-[#6b3a1e]" />
                  )}
                </button>

                <div className="pointer-events-auto flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (phaseRef.current === 'ESCAPED') {
                        setEscapeReason('')
                        updatePhase('IDLE')
                      }
                      setAutoFish((prev) => !prev)
                    }}
                    className={`sdv-btn flex cursor-pointer items-center gap-1 rounded-xs px-2 py-1 text-[10px] font-black ${
                      autoFish ? 'sdv-btn-green' : 'sdv-btn-wood'
                    }`}
                  >
                    {autoFish ? (
                      <>
                        <Square className="h-2.5 w-2.5 fill-current" />
                        Auto
                      </>
                    ) : (
                      <>
                        <Play className="h-2.5 w-2.5 fill-current" />
                        Auto
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onCycleAutoSell}
                    className={`sdv-btn cursor-pointer rounded-xs px-2 py-1 text-[10px] font-extrabold ${
                      autoSellBelowOdds > 0 ? 'sdv-btn-gold' : 'sdv-btn-wood'
                    }`}
                  >
                    {autoSellBelowOdds > 0 ? `<1/${autoSellBelowOdds}` : 'Sell: OFF'}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Expandable Mobile Rod & Bag Details Drawer */}
          {mobileStatsExpanded && (
            <div className="sdv-parchment pointer-events-auto max-w-[360px] rounded-md p-2 shadow-lg">
              <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-[#cfa76a] pb-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs border border-[#3a1c0a]"
                    style={{ backgroundColor: rodTier.color }}
                  />
                  <span className="truncate text-xs font-black text-[#3b1e0a]">
                    {rodTier.thaiName}
                  </span>
                </div>
                {rarestOdds > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xs border border-amber-500/80 bg-amber-100/90 px-1.5 py-0.5 font-mono text-[10px] font-black text-[#78350f]">
                    <Trophy className="h-3 w-3 text-amber-600" />
                    {formatOdds(rarestOdds)}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-extrabold text-[#4a2610]">
                <span>
                  เหยื่อ: <span className="text-[#b45309]">{currentBait.name} x{baitCount}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[#0369a1]">
                  <Backpack className="h-3 w-3" />
                  กระเป๋า {bagCount} ตัว
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Desktop Top HUD Overlay */}
      {!isTouchMode && (
        <div
          className="pointer-events-none absolute top-2.5 right-2.5 left-2.5 flex flex-wrap items-start justify-between gap-2"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex flex-col items-start gap-1.5">
            <div className="sdv-parchment pointer-events-auto w-[368px] rounded-md p-2">
              <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-[#cfa76a] pb-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-xs border border-[#3a1c0a]"
                    style={{ backgroundColor: rodTier.color }}
                  />
                  <span className="truncate text-xs font-black text-[#3b1e0a]">
                    {rodTier.thaiName}
                  </span>
                </div>
                {rarestOdds > 0 && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-amber-500/80 bg-amber-100/90 px-1.5 py-0.5 font-mono text-[10px] font-black text-[#78350f]">
                    <Trophy className="h-3 w-3 text-amber-600" />
                    Best {formatOdds(rarestOdds)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <div className="sdv-card rounded-sm px-2 py-1">
                  <div className="flex items-center gap-1 text-[9px] font-extrabold tracking-wide text-[#6b3a1e] uppercase">
                    <Sparkles className="h-3 w-3 text-[#15803d]" />
                    <span>LUCK</span>
                  </div>
                  <div className="font-mono text-xs font-black text-[#15803d]">
                    x{totalLuck.toFixed(2)}
                  </div>
                </div>

                <div className="sdv-card rounded-sm px-2 py-1">
                  <div className="flex items-center gap-1 text-[9px] font-extrabold tracking-wide text-[#6b3a1e]">
                    <Anchor className="h-3 w-3 text-[#0369a1]" />
                    <span>ลึกสุด</span>
                  </div>
                  <div className="font-mono text-xs font-black text-[#0369a1]">
                    {maxDepth}m
                  </div>
                </div>

                <div className="sdv-card rounded-sm px-2 py-1">
                  <div className="flex items-center gap-1 text-[9px] font-extrabold tracking-wide text-[#6b3a1e] uppercase">
                    <Zap className="h-3 w-3 text-[#b45309]" />
                    <span>SPEED</span>
                  </div>
                  <div className="font-mono text-xs font-black text-[#b45309]">
                    {effectiveSpeed.toFixed(2)}x
                  </div>
                </div>

                <div
                  className={`sdv-card rounded-sm px-2 py-1 ${
                    nextCastIsBonus ? '!border-amber-500 !bg-amber-50 ring-1 ring-amber-400' : ''
                  }`}
                >
                  <div className="text-[9px] font-extrabold tracking-wide text-[#6b3a1e] uppercase">
                    BONUS
                  </div>
                  <div
                    className={`font-mono text-xs font-black ${
                      nextCastIsBonus ? 'text-[#b45309]' : 'text-[#0e7490]'
                    }`}
                  >
                    {castInCycle}/{RNG_LOOP_BALANCE.bonusRollInterval}
                  </div>
                  <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e5cc99]">
                    <div
                      className={`h-full transition-[width] duration-150 ${
                        nextCastIsBonus ? 'bg-amber-500' : 'bg-cyan-600'
                      }`}
                      style={{
                        width: `${Math.round(
                          (castInCycle / RNG_LOOP_BALANCE.bonusRollInterval) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                title={`โหมดตกอัตโนมัติ (ความเร็ว ${RNG_LOOP_BALANCE.autoFishSpeedMultiplier}x)`}
                onClick={() => {
                  if (phaseRef.current === 'ESCAPED') {
                    setEscapeReason('')
                    updatePhase('IDLE')
                  }
                  setAutoFish((prev) => !prev)
                }}
                className={`sdv-btn flex cursor-pointer items-center gap-1 rounded-sm px-2.5 py-1 text-[11px] font-black ${
                  autoFish ? 'sdv-btn-green' : 'sdv-btn-wood'
                }`}
              >
                {autoFish ? (
                  <>
                    <Square className="h-3 w-3 fill-current" />
                    Auto-Fish: ON
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3 fill-current" />
                    Auto-Fish: OFF
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onCycleAutoSell}
                title="ขายอัตโนมัติเฉพาะปลาที่สุ่มง่ายกว่าเกณฑ์ (ยกเว้นพันธุ์ใหม่, ไชนี่ และ 1 in 500+)"
                className={`sdv-btn cursor-pointer rounded-sm px-2.5 py-1 text-[11px] font-extrabold ${
                  autoSellBelowOdds > 0 ? 'sdv-btn-gold' : 'sdv-btn-wood'
                }`}
              >
                {autoSellBelowOdds > 0
                  ? `Auto-Sell < 1 in ${autoSellBelowOdds}`
                  : 'Auto-Sell: OFF'}
              </button>
            </div>

            <div className="rounded-sm border border-[#3a1c0a] bg-[#1a110b]/75 px-2 py-0.5 text-[11px] font-semibold text-[#f3d9b1]">
              A/D เดิน · Space กระโดด · E เข้าร้าน · กดค้างคลิกน้ำ (หรือ F) กะความลึกตกปลา
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <div className="sdv-hud-bar pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-md px-2 py-1">
              <span
                className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-extrabold ${zone.badgeClass}`}
              >
                <Waves className="h-3 w-3" />
                {zone.name} · {zone.apexLabel}
              </span>

              <div className="sdv-card flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-xs font-black">
                <img src={UI_ASSETS.coinIcon} alt="" className="h-4 w-4 object-contain" />
                <span>{gold.toLocaleString()}G</span>
              </div>

              <div className="sdv-card flex items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-extrabold">
                <span>{currentBait.name}</span>
                <span className="font-mono text-[#b45309]">x{baitCount}</span>
              </div>

              <div className="sdv-card flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-[11px] font-extrabold">
                <Backpack className="h-3 w-3 text-[#0369a1]" />
                <span>{bagCount}</span>
              </div>

              <div className="sdv-card flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-[11px] font-extrabold">
                <img src={UI_ASSETS.fishdexIcon} alt="" className="h-4 w-4 object-contain" />
                <span>
                  {discoveredCount}/{FISH_SPECIES.length}
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenWeb3Hub}
                className={`sdv-btn flex cursor-pointer items-center gap-1 rounded-sm px-2 py-1 text-[11px] font-black ${
                  evmAddress ? 'sdv-btn-green' : 'sdv-btn-gold'
                }`}
              >
                <img src={UI_ASSETS.crateIcon} alt="" className="h-4 w-4 object-contain" />
                <span>{evmAddress ? shortenAddress(evmAddress) : 'Web3 / Crate'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                title={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
                className="sdv-btn sdv-btn-wood cursor-pointer rounded-sm p-1"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-[#d6b793]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-[#fde68a]" />
                )}
              </button>

              <button
                type="button"
                onClick={onResetSave}
                title="รีเซ็ตเซฟ"
                className={`sdv-btn cursor-pointer rounded-sm px-1.5 py-1 text-[10px] font-extrabold ${
                  confirmReset ? 'bg-rose-600 text-white' : 'sdv-btn-wood'
                }`}
              >
                {confirmReset ? 'Reset?' : <RotateCcw className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Touch Controls: Left/Right D-Pad + Contextual Action & Jump */}
      {isTouchMode && !isFishingBusy && !isFerrySailing && (
        <div
          className="pointer-events-none fixed right-0 bottom-0 left-0 z-20 flex items-end justify-between pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.65rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Left / Right Walk D-Pad */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="เดินซ้าย"
              onPointerDown={(e) => startDpadMove('left', e)}
              onPointerUp={(e) => stopDpadMove('left', e)}
              onPointerCancel={(e) => stopDpadMove('left', e)}
              className={`sdv-btn flex items-center justify-center rounded-xl select-none touch-none ${
                isLandscapeCompact ? 'h-11 w-11' : 'h-12 w-12'
              } ${
                dpadDir === 'left'
                  ? 'sdv-btn-gold scale-95 opacity-100'
                  : 'sdv-btn-wood opacity-85'
              }`}
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              aria-label="เดินขวา"
              onPointerDown={(e) => startDpadMove('right', e)}
              onPointerUp={(e) => stopDpadMove('right', e)}
              onPointerCancel={(e) => stopDpadMove('right', e)}
              className={`sdv-btn flex items-center justify-center rounded-xl select-none touch-none ${
                isLandscapeCompact ? 'h-11 w-11' : 'h-12 w-12'
              } ${
                dpadDir === 'right'
                  ? 'sdv-btn-gold scale-95 opacity-100'
                  : 'sdv-btn-wood opacity-85'
              }`}
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>

          {/* Contextual Action Button + Jump */}
          <div className="pointer-events-auto flex items-center gap-2">
            {nearbyLandmark && nearbyLandmark.id === 'fishing-spot' && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  beginCharge()
                }}
                className={`sdv-btn sdv-btn-gold flex items-center gap-1.5 rounded-xl px-4 text-xs font-black select-none touch-none shadow-lg ${
                  isLandscapeCompact ? 'h-11' : 'h-12'
                }`}
              >
                <Fish className="h-4 w-4" />
                <span>กดค้างตกปลา</span>
              </button>
            )}

            {nearbyLandmark && nearbyLandmark.id === 'ferry' && (
              <button
                type="button"
                onClick={() => triggerLandmarkInteraction('ferry')}
                className={`sdv-btn sdv-btn-gold flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-black select-none shadow-lg ${
                  isLandscapeCompact ? 'h-11' : 'h-12'
                }`}
              >
                <Ship className="h-4 w-4" />
                <span>ข้ามโซน</span>
              </button>
            )}

            {nearbyLandmark &&
              nearbyLandmark.id !== 'fishing-spot' &&
              nearbyLandmark.id !== 'ferry' && (
                <button
                  type="button"
                  onClick={() => triggerLandmarkInteraction(nearbyLandmark.id)}
                  className={`sdv-btn sdv-btn-gold flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-black select-none shadow-lg ${
                    isLandscapeCompact ? 'h-11' : 'h-12'
                  }`}
                >
                  <Store className="h-4 w-4" />
                  <span>{nearbyLandmark.shortLabel}</span>
                </button>
              )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                triggerJump()
              }}
              aria-label="กระโดด"
              className={`sdv-btn sdv-btn-wood flex items-center justify-center rounded-xl opacity-85 select-none touch-none ${
                isLandscapeCompact ? 'h-11 w-11' : 'h-12 w-12'
              }`}
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Sailing Status Pill */}
      {isFerrySailing && (
        <div
          className={`pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 ${
            isLandscapeCompact ? 'top-14' : isTouchMode ? 'top-24' : 'top-20'
          }`}
        >
          <div className="sdv-parchment flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-black whitespace-nowrap">
            <Waves className="h-4 w-4 text-[#0284c7]" />
            <span>กำลังล่องเรือข้ามไป {ZONES[ferryTargetZone].name}...</span>
          </div>
        </div>
      )}

      {/* CHARGING Cast Depth Gauge HUD */}
      {phase === 'CHARGING' && (
        <div
          className="pointer-events-auto absolute right-3 bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-3 z-20 mx-auto max-w-[340px] md:right-auto md:bottom-5 md:left-4 md:mx-0 md:w-[340px]"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => {
            e.stopPropagation()
            releaseCharge()
          }}
        >
          <div className="sdv-parchment rounded-lg p-3 shadow-xl">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-black">
              <span className="text-[#3b1e0a]">
                กำลังกะความลึก · {getDepthZoneLabel(previewDepthMeters)}
              </span>
              <span className="font-mono text-[#0369a1]">
                {previewDepthMeters}m / {previewMaxDepth}m
              </span>
            </div>

            <div className="relative mb-2 h-5 w-full overflow-hidden rounded-sm border-2 border-[#3a1c0a] bg-[#241309]">
              <div
                className="absolute inset-y-0 right-0 border-l-2 border-amber-200 bg-amber-400/35"
                style={{
                  width: `${Math.round((1 - DEPTH_BALANCE.deepBonusThresholdRatio) * 100)}%`,
                }}
              />
              <div
                className={`h-full transition-[width] duration-75 ${
                  isDeepChargeZone
                    ? 'bg-gradient-to-r from-sky-400 via-amber-300 to-yellow-400'
                    : 'bg-gradient-to-r from-cyan-600 to-sky-400'
                }`}
                style={{ width: `${Math.round(chargeRatio * 100)}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
              <span className="text-[#6b3a1e]">
                {isTouchMode
                  ? 'ปล่อยนิ้วเพื่อเหวี่ยงเบ็ด'
                  : 'ปล่อยคลิก / แตะ / F เพื่อเหวี่ยงเบ็ด'}
              </span>
              {isDeepChargeZone ? (
                <span className="font-black text-amber-700">DEEP CAST!</span>
              ) : (
                <span className="text-[#0369a1]">เล็งแถบทองเพื่อโยนลึกพิเศษ</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ROLLING Status Pill */}
      {phase === 'ROLLING' && hookedFish && (
        <div className="pointer-events-none absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-20 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 md:bottom-6">
          <div
            className={`sdv-parchment flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap ${
              hookedFish.wasBonusRoll ? 'ring-2 ring-cyan-400' : ''
            }`}
          >
            <Sparkles
              className={`h-4 w-4 shrink-0 animate-spin ${
                hookedFish.wasBonusRoll ? 'text-cyan-600' : 'text-[#b45309]'
              }`}
            />
            <span>
              {hookedFish.wasBonusRoll ? '★ BONUS ROLL! ' : ''}
              {rollingStage === 'AUTO_REELING'
                ? `กำลังดึงขึ้น... (${Math.max(1, Math.round(currentHookDepthMeters))}m)`
                : rollingStage === 'WAITING'
                  ? `รอปลากินเหยื่อ... (${castDepthMeters}m)`
                  : `กำลังหย่อนเบ็ด... ${Math.round(currentHookDepthMeters)}m / ${castDepthMeters}m`}
            </span>
          </div>
        </div>
      )}

      {/* REELING Minigame HUD (Centered on mobile with thumb Hold button, Docked Left on desktop) */}
      {phase === 'REELING' && hookedFish && (
        <div
          className="pointer-events-auto absolute right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 z-20 mx-auto max-w-[340px] md:right-auto md:bottom-5 md:left-4 md:mx-0 md:w-[340px]"
          onPointerDown={(e) => {
            e.stopPropagation()
            isHoldingRef.current = true
          }}
          onPointerUp={(e) => {
            e.stopPropagation()
            isHoldingRef.current = false
          }}
          onPointerCancel={() => {
            isHoldingRef.current = false
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== 'touch') {
              isHoldingRef.current = false
            }
          }}
        >
          <div className="sdv-parchment rounded-lg p-3 shadow-xl select-none touch-none">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-black">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  hookedFish.tier === 'apex' || hookedFish.tier === 'legendary'
                    ? 'text-amber-700'
                    : 'text-[#3b1e0a]'
                }`}
              >
                <Fish className="h-3.5 w-3.5" />
                {hookedFish.tier === 'apex' || hookedFish.tier === 'legendary'
                  ? 'แรงดึงมหาศาล!'
                  : 'กำลังสู้ปลา!'}
              </span>
              <span className="font-mono text-[11px] text-[#6b3a1e]">
                ลึก {Math.max(1, Math.round(currentHookDepthMeters))}m
              </span>
            </div>

            <div className="mb-1 text-[11px] font-extrabold text-[#4a2610]">แรงตึงสาย</div>

            {/* Tension Bar with Green Safe Zone */}
            <div className="relative mb-2 h-5 w-full overflow-hidden rounded-sm border-2 border-[#3a1c0a] bg-[#241309]">
              <div
                className="absolute inset-y-0 border-x-2 border-[#bbf7d0] bg-emerald-500/75"
                style={{
                  left: `${Math.max(0, safeCenter - safeWidth / 2)}%`,
                  width: `${safeWidth}%`,
                }}
              />
              <div
                className="absolute top-0 bottom-0 w-1.5 -translate-x-1/2 rounded-xs bg-white shadow-[0_0_6px_rgba(255,255,255,0.95)] ring-1 ring-[#3a1c0a]"
                style={{ left: `${tension}%` }}
              />
            </div>

            {/* Progress & Danger Bars */}
            <div className="mb-2 grid grid-cols-2 gap-2">
              <div>
                <div className="mb-0.5 text-[10px] font-bold text-[#15803d]">ดึงขึ้น</div>
                <div className="h-2 w-full overflow-hidden rounded-full border border-[#3a1c0a] bg-[#2c180c]">
                  <div
                    className="h-full bg-emerald-500 transition-[width] duration-75"
                    style={{ width: `${catchProgress}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-0.5 text-[10px] font-bold text-rose-700">ความตึงสาย</div>
                <div className="h-2 w-full overflow-hidden rounded-full border border-[#3a1c0a] bg-[#2c180c]">
                  <div
                    className="h-full bg-rose-500 transition-[width] duration-75"
                    style={{ width: `${Math.min(100, dangerRatio * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {!isTouchMode ? (
              <div className="text-[10px] font-bold text-[#6b3a1e]">
                กดค้าง (คลิก / แตะ / F) เลี้ยงในแถบเขียว
              </div>
            ) : (
              /* Thumb-friendly Hold-to-Reel button on mobile portrait & landscape */
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId)
                  } catch {
                    // Ignore
                  }
                  isHoldingRef.current = true
                }}
                onPointerUp={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  isHoldingRef.current = false
                }}
                onPointerCancel={() => {
                  isHoldingRef.current = false
                }}
                className="sdv-btn sdv-btn-green mt-1 flex w-full items-center justify-center gap-1.5 rounded-md py-2 text-xs font-black select-none touch-none"
              >
                <Fish className="h-4 w-4" />
                <span>กดค้างดึงสาย (เลี้ยงในแถบเขียว)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ESCAPED Feedback Card */}
      {phase === 'ESCAPED' && (
        <div
          className={`pointer-events-auto absolute z-20 ${
            isTouchMode
              ? 'right-3 bottom-16 left-3 mx-auto max-w-[340px]'
              : 'bottom-5 left-4'
          }`}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="sdv-parchment flex items-center justify-between gap-3 rounded-lg border-rose-500 px-3.5 py-2.5 shadow-xl">
            <div className="flex min-w-0 items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
              <div className="min-w-0">
                <p className="text-xs font-black text-rose-800">ปลาหลุดไปแล้ว!</p>
                <p className="truncate text-[11px] font-bold text-[#5c3018]">
                  {escapeReason || 'ดึงไม่ทัน ปลาสะบัดหลุด'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => executeCast(DEPTH_BALANCE.autoWalkChargeRatio)}
              className="sdv-btn sdv-btn-gold shrink-0 cursor-pointer rounded-sm px-2.5 py-1.5 text-xs font-black"
            >
              {isTouchMode ? 'เหวี่ยงใหม่' : 'เหวี่ยงใหม่ (F)'}
            </button>
          </div>
        </div>
      )}

      {/* Quick Auto-Sell Feed Pill */}
      {lastRollBanner && lastBannerSpecies && (phase === 'IDLE' || phase === 'ESCAPED') && (
        <div
          className={`pointer-events-none absolute left-1/2 z-20 max-w-[calc(100vw-1.5rem)] -translate-x-1/2 ${
            isTouchMode ? 'bottom-16' : 'bottom-14'
          }`}
        >
          <div className="sdv-parchment flex flex-wrap items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-black md:flex-nowrap md:gap-2 md:px-3.5 md:text-xs">
            <span
              className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${getTierBadgeClasses(
                lastRollBanner.fish.tier,
                lastRollBanner.fish.zoneId
              )}`}
            >
              {getTierDisplayLabel(lastRollBanner.fish.tier, lastRollBanner.fish.zoneId)}
            </span>
            <span>{lastBannerSpecies.thaiName}</span>
            <span className="font-mono text-[#6b3a1e]">
              ({formatOdds(lastRollBanner.fish.displayOdds)})
            </span>
            <span className="font-mono text-[#15803d]">
              +{lastRollBanner.soldGold}G
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
