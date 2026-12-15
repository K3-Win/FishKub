import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Anchor,
  ArrowUp,
  Backpack,
  BookOpen,
  Coins,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wallet,
  Waves,
} from 'lucide-react'
import { shortenAddress } from '../web3/config'
import { BAITS } from '../data/baits'
import { FISH_BY_ID, FISH_SPECIES, getTierDisplayLabel, TIER_SPECS } from '../data/fish'
import { getRodTierInfo, getUpgradeValue } from '../data/upgrades'
import {
  findLandmarkAtWorldX,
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
import { getDepthLevel, rollFish } from '../engine/rng'
import { sound } from '../engine/sound'
import type {
  BaitId,
  CaughtFish,
  FishingPhase,
  RodUpgrades,
  ZoneId,
} from '../types/game'
import { WorldCanvas, type FerryAnimationState } from './WorldCanvas'

interface GameWorldStageProps {
  zoneId: ZoneId
  gold: number
  selectedBait: BaitId
  baitCount: number
  bagCount: number
  discoveredCount: number
  upgrades: RodUpgrades
  muted: boolean
  evmAddress: string | null
  hasPendingModal: boolean
  onConsumeBait: (baitId: BaitId) => void
  onCatchSuccess: (fish: CaughtFish) => void
  onFailFinish: () => void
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
  upgrades,
  muted,
  evmAddress,
  hasPendingModal,
  onConsumeBait,
  onCatchSuccess,
  onFailFinish,
  onOpenShopModal,
  onOpenWeb3Hub,
  onSwitchZone,
  onToggleMute,
  onResetSave,
  confirmReset,
  onNotify,
}: GameWorldStageProps) {
  const maxDepth = getUpgradeValue('depth', upgrades.depth)
  const baseSafeZone = getUpgradeValue('safeZone', upgrades.safeZone)
  const reelSpeed = getUpgradeValue('reelSpeed', upgrades.reelSpeed)
  const luckBonusPct = getUpgradeValue('luck', upgrades.luck ?? 1)
  const rodTier = getRodTierInfo(upgrades)

  // Player movement & jump state
  const [playerX, setPlayerX] = useState<number>(PLAYER_START_X)
  const [playerY, setPlayerY] = useState<number>(0)
  const [facing, setFacing] = useState<'left' | 'right'>('right')
  const [isWalking, setIsWalking] = useState<boolean>(false)

  // Fishing phase & depth animation state
  const [phase, setPhase] = useState<FishingPhase>('IDLE')
  const [castDepth, setCastDepth] = useState<number>(maxDepth)
  const [castProgress, setCastProgress] = useState<number>(0)
  const [catchAnimProgress, setCatchAnimProgress] = useState<number>(0)
  const [hookDepth, setHookDepth] = useState<number>(0)
  const [biteTimeLeft, setBiteTimeLeft] = useState<number>(1)
  const [tension, setTension] = useState<number>(50)
  const [catchProgress, setCatchProgress] = useState<number>(0)
  const [dangerRatio, setDangerRatio] = useState<number>(0)
  const [failReason, setFailReason] = useState<string>('')
  const [hookedFish, setHookedFish] = useState<CaughtFish | null>(null)
  const [ferryAnim, setFerryAnim] = useState<FerryAnimationState | null>(null)

  const playerXRef = useRef<number>(PLAYER_START_X)
  const playerYRef = useRef<number>(0)
  const playerVyRef = useRef<number>(0)
  const phaseRef = useRef<FishingPhase>('IDLE')
  const ferryActiveRef = useRef<boolean>(false)
  const moveLeftRef = useRef<boolean>(false)
  const moveRightRef = useRef<boolean>(false)
  const autoWalkTargetRef = useRef<number | null>(null)
  const pendingLandmarkRef = useRef<LandmarkId | null>(null)
  const isHoldingRef = useRef<boolean>(false)
  const castStartRef = useRef<number>(0)
  const castDepthRef = useRef<number>(maxDepth)
  const hookedFishRef = useRef<CaughtFish | null>(null)
  const failTimestampRef = useRef<number>(0)

  const updatePhase = useCallback((next: FishingPhase) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  useEffect(() => {
    if (hasPendingModal) {
      moveLeftRef.current = false
      moveRightRef.current = false
      isHoldingRef.current = false
      autoWalkTargetRef.current = null
      pendingLandmarkRef.current = null
    }
  }, [hasPendingModal])

  useEffect(() => {
    if (phaseRef.current === 'IDLE') {
      castDepthRef.current = maxDepth
    }
  }, [maxDepth])

  const triggerJump = useCallback(() => {
    if (hasPendingModal || ferryActiveRef.current) return
    const cur = phaseRef.current
    if (cur !== 'IDLE' && cur !== 'MISSED' && cur !== 'ESCAPED') return
    if (playerYRef.current <= 0.5) {
      if (cur === 'MISSED' || cur === 'ESCAPED') {
        updatePhase('IDLE')
      }
      playerVyRef.current = JUMP_VELOCITY
      sound.play('jump')
    }
  }, [hasPendingModal, updatePhase])

  const triggerLandmarkInteraction = useCallback(
    (landmarkId: LandmarkId) => {
      if (ferryActiveRef.current) return
      if (landmarkId === 'ferry') {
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
      if (
        phaseRef.current !== 'IDLE' &&
        phaseRef.current !== 'MISSED' &&
        phaseRef.current !== 'ESCAPED'
      ) {
        return
      }
      if (phaseRef.current === 'MISSED' || phaseRef.current === 'ESCAPED') {
        updatePhase('IDLE')
      }
      const lm = LANDMARK_BY_ID[landmarkId]
      const dist = Math.abs(playerXRef.current - lm.walkStopX)
      if (dist <= 16) {
        setFacing(landmarkId === 'fishing-spot' ? 'right' : facing)
        if (autoInteract && landmarkId !== 'fishing-spot') {
          triggerLandmarkInteraction(landmarkId)
        }
        return
      }
      autoWalkTargetRef.current = lm.walkStopX
      pendingLandmarkRef.current = autoInteract ? landmarkId : null
    },
    [facing, hasPendingModal, triggerLandmarkInteraction, updatePhase]
  )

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
        (phaseRef.current === 'IDLE' ||
          phaseRef.current === 'MISSED' ||
          phaseRef.current === 'ESCAPED')

      if (canMove) {
        const manualDir =
          (moveRightRef.current ? 1 : 0) - (moveLeftRef.current ? 1 : 0)

        if (manualDir !== 0) {
          autoWalkTargetRef.current = null
          pendingLandmarkRef.current = null
          if (phaseRef.current === 'MISSED' || phaseRef.current === 'ESCAPED') {
            updatePhase('IDLE')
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
          if (phaseRef.current === 'MISSED' || phaseRef.current === 'ESCAPED') {
            updatePhase('IDLE')
          }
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
  }, [hasPendingModal, triggerLandmarkInteraction, updatePhase])

  // Ferry sailing animation loop (7000ms rightward voyage -> horizon transition -> dock)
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

  const startCharging = useCallback(() => {
    if (hasPendingModal || ferryActiveRef.current) return
    if (baitCount <= 0) {
      onNotify('เหยื่อหมดแล้ว! เดินไปซื้อที่ร้านเหยื่อ')
      walkToLandmark('bait-shop', true)
      return
    }
    if (
      phaseRef.current === 'IDLE' ||
      phaseRef.current === 'MISSED' ||
      phaseRef.current === 'ESCAPED'
    ) {
      if (
        (phaseRef.current === 'MISSED' || phaseRef.current === 'ESCAPED') &&
        performance.now() - failTimestampRef.current < 260
      ) {
        return
      }
      autoWalkTargetRef.current = null
      pendingLandmarkRef.current = null
      playerYRef.current = 0
      playerVyRef.current = 0
      setPlayerY(0)
      setFacing('right')
      isHoldingRef.current = true
      castStartRef.current = performance.now()
      castDepthRef.current = 1
      setCastDepth(1)
      setHookDepth(0)
      setCastProgress(0)
      updatePhase('CHARGING_CAST')
    }
  }, [baitCount, hasPendingModal, onNotify, updatePhase, walkToLandmark])

  const releaseCast = useCallback(() => {
    if (phaseRef.current !== 'CHARGING_CAST') return
    isHoldingRef.current = false

    const lockedDepth = Math.max(1, Math.min(maxDepth, Math.round(castDepthRef.current)))
    setCastDepth(lockedDepth)
    castDepthRef.current = lockedDepth

    const rolled = rollFish(zoneId, lockedDepth, selectedBait, luckBonusPct)
    hookedFishRef.current = rolled
    setHookedFish(rolled)

    onConsumeBait(selectedBait)
    setCastProgress(0)
    setHookDepth(0)
    sound.play('cast')
    updatePhase('CASTING_ANIM')
  }, [luckBonusPct, maxDepth, onConsumeBait, selectedBait, updatePhase, zoneId])

  const triggerHook = useCallback(() => {
    if (phaseRef.current !== 'BITE_ALERT') return
    setTension(50)
    setCatchProgress(0)
    setDangerRatio(0)
    isHoldingRef.current = false
    sound.play('reelTick')
    updatePhase('REELING')
  }, [updatePhase])

  // CHARGING_CAST oscillation loop
  useEffect(() => {
    if (phase !== 'CHARGING_CAST') return
    let rafId = 0
    const halfPeriodMs = 1150

    const tick = (now: number) => {
      const elapsed = now - castStartRef.current
      const cycle = (elapsed % (halfPeriodMs * 2)) / halfPeriodMs
      const tri = cycle <= 1 ? cycle : 2 - cycle
      const depth = Math.max(1, Math.min(maxDepth, Math.round(1 + tri * (maxDepth - 1))))
      castDepthRef.current = depth
      setCastDepth(depth)
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [phase, maxDepth])

  // CASTING_ANIM parabolic flight (520ms) -> splash -> WAITING_BITE
  useEffect(() => {
    if (phase !== 'CASTING_ANIM') return
    const start = performance.now()
    const durationMs = 520
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      setCastProgress(progress)
      if (progress >= 1) {
        sound.play('splash')
        setHookDepth(0)
        updatePhase('WAITING_BITE')
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [phase, updatePhase])

  // WAITING_BITE: sink hook smoothly down to castDepth while waiting
  useEffect(() => {
    if (phase !== 'WAITING_BITE') return
    const targetDepth = castDepthRef.current
    const sinkRate = Math.max(11, targetDepth / 1.6)
    let curDepth = 0
    let lastTime = performance.now()
    let rafId = 0

    const sinkTick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      curDepth = Math.min(targetDepth, curDepth + sinkRate * dt)
      setHookDepth(curDepth)
      if (curDepth < targetDepth) {
        rafId = requestAnimationFrame(sinkTick)
      }
    }
    rafId = requestAnimationFrame(sinkTick)

    const multiplier = BAITS[selectedBait].biteTimeMultiplier
    const waitMs = (3000 + Math.random() * 3000) * multiplier
    const timer = window.setTimeout(() => {
      setHookDepth(targetDepth)
      sound.play('biteAlert')
      setBiteTimeLeft(1)
      updatePhase('BITE_ALERT')
    }, waitMs)

    return () => {
      cancelAnimationFrame(rafId)
      window.clearTimeout(timer)
    }
  }, [phase, selectedBait, updatePhase])

  // BITE_ALERT 1.0s reaction window
  useEffect(() => {
    if (phase !== 'BITE_ALERT') return
    const start = performance.now()
    const windowMs = 1000
    let rafId = 0

    const tick = (now: number) => {
      const remaining = Math.max(0, 1 - (now - start) / windowMs)
      setBiteTimeLeft(remaining)
      if (remaining <= 0) {
        sound.play('fail')
        failTimestampRef.current = performance.now()
        setHookDepth(0)
        setFailReason('กดไม่ทัน 1 วินาที ปลาหนีไปแล้ว')
        updatePhase('MISSED')
        onFailFinish()
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [phase, onFailFinish, updatePhase])

  // REELING mini-game loop
  useEffect(() => {
    if (phase !== 'REELING' || !hookedFishRef.current) return

    const fish = hookedFishRef.current
    const spec = TIER_SPECS[fish.tier]
    const safeWidth = Math.max(8, baseSafeZone * spec.safeZoneMultiplier)
    const safeMin = 50 - safeWidth / 2
    const safeMax = 50 + safeWidth / 2
    const targetSeconds = spec.reelDurationSec / reelSpeed
    const startDepth = castDepthRef.current

    let curTension = 50
    let curProgress = 0
    let curDanger = 0
    let lastTime = performance.now()
    let gustTimer = 0
    let gustForce = 0
    let tickSoundAcc = 0
    let rafId = 0

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now

      gustTimer -= dt
      if (gustTimer <= 0) {
        gustTimer = 0.35 + Math.random() * 0.45
        const dir = Math.random() < 0.72 ? -1 : 0.65
        gustForce = dir * spec.pullStrength * (18 + Math.random() * 24)
      }

      const waveForce = Math.sin(now / 180) * spec.pullStrength * 14
      const holdingForce = isHoldingRef.current ? 66 : -44
      curTension = Math.max(
        0,
        Math.min(100, curTension + (holdingForce + gustForce + waveForce) * dt)
      )

      const inSafe = curTension >= safeMin && curTension <= safeMax
      if (inSafe) {
        curProgress = Math.min(100, curProgress + (100 / targetSeconds) * dt)
        curDanger = Math.max(0, curDanger - dt * 1.4)
        tickSoundAcc += dt
        if (tickSoundAcc >= 0.28) {
          tickSoundAcc = 0
          sound.play('reelTick')
        }
      } else {
        const atExtreme = curTension <= 4 || curTension >= 96
        curDanger += dt * (atExtreme ? 1.15 : 0.48)
      }

      setTension(curTension)
      setCatchProgress(curProgress)
      setHookDepth(Math.max(0.5, startDepth * (1 - curProgress / 100)))
      setDangerRatio(Math.min(1, curDanger))

      if (curProgress >= 100) {
        isHoldingRef.current = false
        setHookDepth(0)
        setCatchAnimProgress(0)
        if (fish.tier === 'apex') {
          sound.play('catchApex')
        } else if (fish.tier === 'legendary') {
          sound.play('catchLegendary')
        } else if (fish.tier === 'rare' || fish.tier === 'epic') {
          sound.play('catchRare')
        } else {
          sound.play('catchCommon')
        }
        updatePhase('CAUGHT_ANIM')
        return
      }

      if (curDanger >= 1) {
        isHoldingRef.current = false
        setHookDepth(0)
        sound.play('fail')
        failTimestampRef.current = performance.now()
        setFailReason(
          curTension >= 50
            ? 'สายตึงเกินจนขาด ปล่อยจังหวะให้สายคลายบ้าง'
            : 'สายหย่อนเกิน ปลาสะบัดหลุด'
        )
        updatePhase('ESCAPED')
        onFailFinish()
        return
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [phase, baseSafeZone, reelSpeed, onCatchSuccess, onFailFinish, updatePhase])

  // CAUGHT_ANIM: fish leaps out of water (720ms) -> open frameless catch pop-up
  useEffect(() => {
    if (phase !== 'CAUGHT_ANIM' || !hookedFishRef.current) return
    const caughtFish = hookedFishRef.current
    const start = performance.now()
    const durationMs = 720
    let rafId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs)
      setCatchAnimProgress(progress)
      if (progress >= 1) {
        updatePhase('IDLE')
        onCatchSuccess(caughtFish)
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [phase, onCatchSuccess, updatePhase])

  const handleWorldPointerDown = useCallback(
    (worldX: number) => {
      if (hasPendingModal || ferryActiveRef.current) return
      const cur = phaseRef.current
      if (cur === 'BITE_ALERT') {
        triggerHook()
        return
      }
      if (cur === 'REELING') {
        isHoldingRef.current = true
        return
      }
      if (
        cur === 'WAITING_BITE' ||
        cur === 'CHARGING_CAST' ||
        cur === 'CASTING_ANIM' ||
        cur === 'CAUGHT_ANIM'
      ) {
        return
      }

      const nearby = findNearbyLandmark(playerXRef.current)
      if (worldX >= WATER_START_X) {
        if (nearby?.id === 'fishing-spot') {
          startCharging()
        } else {
          walkToLandmark('fishing-spot', true)
        }
        return
      }

      const hitLandmark = findLandmarkAtWorldX(worldX)
      if (hitLandmark) {
        if (hitLandmark.id === 'fishing-spot') {
          if (nearby?.id === 'fishing-spot') {
            startCharging()
          } else {
            walkToLandmark('fishing-spot', true)
          }
        } else if (nearby?.id === hitLandmark.id) {
          triggerLandmarkInteraction(hitLandmark.id)
        } else {
          walkToLandmark(hitLandmark.id, true)
        }
        return
      }

      if (cur === 'MISSED' || cur === 'ESCAPED') {
        updatePhase('IDLE')
      }
      pendingLandmarkRef.current = null
      autoWalkTargetRef.current = Math.max(WALK_MIN_X, Math.min(WALK_MAX_X, worldX))
    },
    [
      hasPendingModal,
      startCharging,
      triggerHook,
      triggerLandmarkInteraction,
      updatePhase,
      walkToLandmark,
    ]
  )

  const handleWorldPointerUp = useCallback(() => {
    if (phaseRef.current === 'CHARGING_CAST') {
      releaseCast()
    } else if (phaseRef.current === 'REELING') {
      isHoldingRef.current = false
    }
  }, [releaseCast])

  const handleFishKeyDown = useCallback(() => {
    if (hasPendingModal || ferryActiveRef.current) return
    const cur = phaseRef.current
    if (cur === 'BITE_ALERT') {
      triggerHook()
    } else if (cur === 'REELING') {
      isHoldingRef.current = true
    } else if (cur === 'IDLE' || cur === 'MISSED' || cur === 'ESCAPED') {
      const nearby = findNearbyLandmark(playerXRef.current)
      if (nearby?.id === 'fishing-spot') {
        startCharging()
      } else {
        walkToLandmark('fishing-spot', true)
      }
    }
  }, [hasPendingModal, startCharging, triggerHook, walkToLandmark])

  const handleFishKeyUp = useCallback(() => {
    if (phaseRef.current === 'CHARGING_CAST') {
      releaseCast()
    } else if (phaseRef.current === 'REELING') {
      isHoldingRef.current = false
    }
  }, [releaseCast])

  // Keyboard controls: A/D walk, Space/W/ArrowUp = JUMP, E/Enter = interact, F = fish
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
        if (nearby && nearby.id !== 'fishing-spot' && phaseRef.current === 'IDLE') {
          e.preventDefault()
          triggerLandmarkInteraction(nearby.id)
        }
        return
      }
      if (e.code === 'KeyF' && !e.repeat) {
        e.preventDefault()
        handleFishKeyDown()
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        moveLeftRef.current = false
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        moveRightRef.current = false
      } else if (e.code === 'KeyF') {
        e.preventDefault()
        handleFishKeyUp()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [
    handleFishKeyDown,
    handleFishKeyUp,
    hasPendingModal,
    triggerJump,
    triggerLandmarkInteraction,
  ])

  const zone = ZONES[zoneId]
  const currentBait = BAITS[selectedBait]
  const activeSafeWidth =
    phase === 'REELING' && hookedFish
      ? Math.max(8, baseSafeZone * TIER_SPECS[hookedFish.tier].safeZoneMultiplier)
      : baseSafeZone
  const safeMin = 50 - activeSafeWidth / 2
  const safeMax = 50 + activeSafeWidth / 2
  const isTensionInSafe = tension >= safeMin && tension <= safeMax
  const displayDepth =
    phase === 'CHARGING_CAST' || phase === 'CASTING_ANIM' ? castDepth : hookDepth
  const activeDepthLv = getDepthLevel(Math.max(1, Math.round(displayDepth)))
  const nearbyLandmark = findNearbyLandmark(playerX)
  const isFishingBusy =
    phase === 'CHARGING_CAST' ||
    phase === 'CASTING_ANIM' ||
    phase === 'WAITING_BITE' ||
    phase === 'BITE_ALERT' ||
    phase === 'REELING' ||
    phase === 'CAUGHT_ANIM'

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
        castDepth={castDepth}
        maxDepth={maxDepth}
        castProgress={castProgress}
        catchAnimProgress={catchAnimProgress}
        hookDepth={hookDepth}
        tension={tension}
        hookedTier={
          (phase === 'REELING' || phase === 'CAUGHT_ANIM') && hookedFish
            ? hookedFish.tier
            : null
        }
        hookedColor={
          (phase === 'REELING' || phase === 'CAUGHT_ANIM') && hookedFish
            ? (FISH_BY_ID[hookedFish.speciesId]?.primaryColor ?? null)
            : null
        }
        rodColor={rodTier.color}
        ferryAnim={ferryAnim}
        onWorldPointerDown={handleWorldPointerDown}
        onWorldPointerUp={handleWorldPointerUp}
        onWorldPointerLeave={() => {
          if (phaseRef.current === 'REELING') {
            isHoldingRef.current = false
          }
        }}
      />

      {/* Responsive Top HUD Overlay (Zero overlap on mobile & desktop) */}
      <div
        className="pointer-events-none absolute top-2.5 right-2.5 left-2.5 flex flex-wrap items-start justify-between gap-2"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-start gap-1">
          <div className="sdv-wood rounded-md px-2.5 py-1 text-[11px] font-extrabold text-[#fff6df] sm:py-1.5 sm:text-xs">
            {rodTier.thaiName} · {maxDepth}m · Safe {baseSafeZone}% · {reelSpeed.toFixed(2)}x
            {luckBonusPct > 0 ? ` · Luck +${luckBonusPct}%` : ''}
          </div>
          <div className="hidden rounded-sm border border-[#3a1c0a] bg-[#1a110b]/75 px-2 py-0.5 text-[11px] font-semibold text-[#f3d9b1] sm:block">
            A/D เดิน · Space กระโดด · E เข้าร้าน · คลิกผืนน้ำค้าง (หรือ F) ตกปลา
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="sdv-parchment pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-md px-2 py-1.5 sm:px-2.5 sm:py-2">
            <span
              className={`inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-extrabold ${zone.badgeClass}`}
            >
              <Waves className="h-3 w-3" />
              {zone.name} · {zone.apexLabel}
            </span>

            <div className="sdv-card flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-xs font-black">
              <Coins className="h-3.5 w-3.5 text-[#b45309]" />
              <span>{gold.toLocaleString()}G</span>
            </div>

            <div className="sdv-card hidden items-center gap-1 rounded-sm px-2 py-0.5 text-[11px] font-extrabold sm:flex">
              <span>{currentBait.name}</span>
              <span className="font-mono text-[#b45309]">x{baitCount}</span>
            </div>

            <div className="sdv-card hidden items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-[11px] font-extrabold md:flex">
              <Backpack className="h-3 w-3 text-[#0369a1]" />
              <span>{bagCount}</span>
            </div>

            <div className="sdv-card flex items-center gap-1 rounded-sm px-2 py-0.5 font-mono text-[11px] font-extrabold">
              <BookOpen className="h-3 w-3 text-[#15803d]" />
              <span>{discoveredCount}/{FISH_SPECIES.length}</span>
            </div>

            <button
              type="button"
              onClick={onOpenWeb3Hub}
              className={`sdv-btn flex cursor-pointer items-center gap-1 rounded-sm px-2 py-1 text-[11px] font-black ${
                evmAddress ? 'sdv-btn-green' : 'sdv-btn-gold'
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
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

          {isFishingBusy && (
            <div className="sdv-parchment rounded-md px-3 py-1 text-right">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6b3a1e]">
                Depth Lv.{activeDepthLv}
              </div>
              <div className="font-mono text-xs font-black text-[#3b1e0a] sm:text-sm">
                {phase === 'CHARGING_CAST' || phase === 'CASTING_ANIM'
                  ? `${castDepth}m / ${maxDepth}m`
                  : `${hookDepth.toFixed(1)}m / ${castDepth}m`}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Touch-Device-Only Small Corner Jump Button */}
      {!isFishingBusy && !isFerrySailing && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault()
            e.stopPropagation()
            triggerJump()
          }}
          aria-label="Jump"
          className="sdv-btn sdv-btn-gold absolute bottom-4 left-4 hidden h-12 w-12 items-center justify-center rounded-md opacity-85 select-none touch-none [@media(pointer:coarse)]:flex"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      )}

      {/* Ferry Sailing Banner with Progress Bar */}
      {ferryAnim?.active && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2">
          <div className="sdv-parchment w-60 rounded-md px-4 py-2 text-center sm:w-72">
            <div className="text-xs font-extrabold text-[#3b1e0a] sm:text-sm">
              กำลังล่องเรือสู่ {ZONES[ferryAnim.targetZone].name}...
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm border border-[#3a1c0a] bg-[#2a1508]">
              <div
                className={`h-full transition-none ${
                  ferryAnim.targetZone === 'solana-sea'
                    ? 'bg-gradient-to-r from-[#9945FF] via-[#00D1FF] to-[#14F195]'
                    : 'bg-gradient-to-r from-[#00D66C] to-[#FFD700]'
                }`}
                style={{ width: `${Math.round(ferryAnim.progress * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* CHARGING_CAST Depth Gauge */}
      {phase === 'CHARGING_CAST' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
          <div className="sdv-parchment w-64 rounded-md p-3.5">
            <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
              <span>ปล่อยมือเพื่อเหวี่ยง</span>
              <span className="font-mono text-[#b45309]">
                {castDepth}m (Lv.{activeDepthLv})
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-sm border-2 border-[#3a1c0a] bg-[#2a1508]">
              <div
                className="h-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 transition-none"
                style={{ width: `${(castDepth / maxDepth) * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* WAITING_BITE Compact Pill */}
      {phase === 'WAITING_BITE' && (
        <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2">
          <div className="sdv-parchment flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-extrabold">
            <Anchor className="h-3.5 w-3.5 animate-bounce text-[#b45309]" />
            <span>
              จมสู่ระดับ {hookDepth.toFixed(1)}m / {castDepth}m
              {selectedBait === 'speed' ? ' ⚡' : ''}
            </span>
          </div>
        </div>
      )}

      {/* BITE_ALERT Iconic Stardew '!' Alert */}
      {phase === 'BITE_ALERT' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
          <div className="sdv-parchment relative flex flex-col items-center rounded-md px-6 py-4 text-center">
            <span className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-md border-4 border-amber-400" />
            <div className="text-3xl font-black text-[#b45309]">!</div>
            <div className="text-lg font-black text-[#3b1e0a]">ปลากินเบ็ด คลิกเลย!</div>
            <div className="mt-2 h-2.5 w-40 overflow-hidden rounded-sm border-2 border-[#3a1c0a] bg-[#2a1508]">
              <div
                className="h-full bg-gradient-to-r from-rose-500 to-amber-300 transition-none"
                style={{ width: `${biteTimeLeft * 100}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* REELING Docked Left Fishing Box (keeps underwater fish visible) */}
      {phase === 'REELING' && hookedFish && (
        <div className="pointer-events-none absolute top-1/2 left-3 w-64 -translate-y-1/2 sm:left-5 sm:w-72">
          <div className="sdv-parchment space-y-2.5 rounded-md p-3">
            {hookedFish.tier === 'apex' && (
              <div className="flex items-center justify-center gap-1 rounded-sm border border-amber-400 bg-[#3a1c0a] px-2 py-1 text-[11px] font-extrabold text-amber-200">
                <Sparkles className="h-3 w-3 text-amber-300" />
                {getTierDisplayLabel('apex', zoneId)}! Safe Zone -50%
              </div>
            )}
            {dangerRatio > 0.25 && (
              <div className="flex items-center justify-center gap-1 rounded-sm border border-rose-300 bg-rose-900 px-2 py-1 text-[11px] font-extrabold text-rose-100 animate-pulse">
                <AlertTriangle className="h-3 w-3" />
                {tension >= 50 ? 'ตึงเกิน! ปล่อยมือ' : 'หย่อนเกิน! กดค้าง'}
              </div>
            )}

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold">
                <span className="text-[#166534]">
                  ดึงขึ้น ({hookDepth.toFixed(1)}m)
                </span>
                <span className="font-mono">{Math.round(catchProgress)}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm border-2 border-[#3a1c0a] bg-[#2a1508]">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-none"
                  style={{ width: `${catchProgress}%` }}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold">
                <span>แรงตึงสาย</span>
                <span
                  className={`font-mono ${
                    isTensionInSafe ? 'text-[#15803d]' : 'text-[#b91c1c]'
                  }`}
                >
                  {isTensionInSafe ? 'SAFE' : 'DANGER'}
                </span>
              </div>
              <div className="relative h-5 w-full overflow-hidden rounded-sm border-2 border-[#3a1c0a] bg-[#2a1508]">
                <div className="absolute inset-y-0 left-0 w-[10%] bg-rose-500/35" />
                <div className="absolute inset-y-0 right-0 w-[10%] bg-rose-500/35" />
                <div
                  className={`absolute inset-y-0 border-x-2 transition-colors ${
                    isTensionInSafe
                      ? 'border-emerald-300 bg-emerald-500/45'
                      : 'border-amber-300 bg-amber-500/25'
                  }`}
                  style={{ left: `${safeMin}%`, width: `${activeSafeWidth}%` }}
                />
                <div
                  className={`absolute top-0.5 bottom-0.5 w-2.5 -translate-x-1/2 border border-[#3a1c0a] ${
                    isTensionInSafe ? 'bg-[#fef9c3]' : 'bg-rose-400'
                  }`}
                  style={{ left: `${tension}%` }}
                />
              </div>
              <div className="mt-1 text-[10px] font-bold text-[#6b3a1e]">
                กดคลิก/แตะค้าง = ตึงขึ้น · ปล่อย = หย่อน
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MISSED / ESCAPED Compact Parchment Card */}
      {(phase === 'MISSED' || phase === 'ESCAPED') && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 p-4">
          <div className="sdv-parchment max-w-xs rounded-md p-4 text-center">
            <h3 className="text-base font-black text-[#3b1e0a]">
              {phase === 'MISSED' ? 'พลาดจังหวะ' : 'ปลาหลุดไปแล้ว'}
            </h3>
            <p className="mt-1 text-xs font-semibold text-[#6b3a1e]">{failReason}</p>
            <p className="mt-2.5 text-[11px] font-extrabold text-[#166534]">
              คลิกผืนน้ำค้าง (หรือกด F) เพื่อเหวี่ยงใหม่
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
