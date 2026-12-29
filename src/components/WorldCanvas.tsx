import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import {
  drawBaitShopLandmark,
  drawFerryLandmark,
  drawFishingSpotMarker,
  drawMarketLandmark,
  drawRodShopLandmark,
} from '../canvas/landmarks'
import { drawPlayerAndFishing } from '../canvas/playerFishing'
import {
  drawBoardwalkDeck,
  drawKelp,
  drawParchmentPrompt,
  drawPierPilings,
  drawShadedCloud,
  getFerryBoatPosition,
  type FerryAnimationState,
} from '../canvas/primitives'
import { DEPTH_BALANCE } from '../data/balance'
import {
  CAST_TARGET_X,
  LANDMARK_BY_ID,
  UNDERWATER_DEPTH_PX,
  WATER_START_X,
  WORLD_WIDTH,
  type LandmarkId,
} from '../data/world'
import { preloadWorldAssets } from '../engine/worldAssets'
import type { FishingPhase, RarityTier, ZoneId } from '../types/game'

export type { FerryAnimationState }

export interface WorldPointerPayload {
  worldX: number
  worldY: number
  dockTopY: number
  pointerType: string
}

interface WorldCanvasProps {
  zoneId: ZoneId
  playerX: number
  playerY: number
  facing: 'left' | 'right'
  isWalking: boolean
  nearbyLandmarkId: LandmarkId | null
  phase: FishingPhase
  castProgress: number
  catchAnimProgress: number
  chargeRatio: number
  currentHookDepthMeters: number
  tension: number
  hookedSpeciesId: string | null
  hookedIsShiny: boolean
  hookedTier: RarityTier | null
  hookedColor: string | null
  rodColor: string
  ferryAnim: FerryAnimationState | null
  isTouchMode: boolean
  onWorldPointerDown: (payload: WorldPointerPayload) => void
  onWorldPointerUp: () => void
  onWorldPointerLeave: () => void
}

interface Bubble {
  x: number
  y: number
  r: number
  speed: number
  alpha: number
}

interface SplashDrop {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
}

interface AmbientFish {
  x: number
  depthY: number
  speed: number
  dir: 1 | -1
  size: number
  alpha: number
}

export function WorldCanvas({
  zoneId,
  playerX,
  playerY,
  facing,
  isWalking,
  nearbyLandmarkId,
  phase,
  castProgress,
  catchAnimProgress,
  chargeRatio,
  currentHookDepthMeters,
  tension,
  hookedSpeciesId,
  hookedIsShiny,
  hookedTier,
  hookedColor,
  rodColor,
  ferryAnim,
  isTouchMode,
  onWorldPointerDown,
  onWorldPointerUp,
  onWorldPointerLeave,
}: WorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cameraXRef = useRef<number>(0)
  const cameraYRef = useRef<number>(0)
  const dockTopYRef = useRef<number>(360)

  const stateRef = useRef({
    zoneId,
    playerX,
    playerY,
    facing,
    isWalking,
    nearbyLandmarkId,
    phase,
    castProgress,
    catchAnimProgress,
    chargeRatio,
    currentHookDepthMeters,
    tension,
    hookedSpeciesId,
    hookedIsShiny,
    hookedTier,
    hookedColor,
    rodColor,
    ferryAnim,
    isTouchMode,
  })

  useEffect(() => {
    stateRef.current = {
      zoneId,
      playerX,
      playerY,
      facing,
      isWalking,
      nearbyLandmarkId,
      phase,
      castProgress,
      catchAnimProgress,
      chargeRatio,
      currentHookDepthMeters,
      tension,
      hookedSpeciesId,
      hookedIsShiny,
      hookedTier,
      hookedColor,
      rodColor,
      ferryAnim,
      isTouchMode,
    }
  })

  useEffect(() => {
    preloadWorldAssets()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const bubbles: Bubble[] = Array.from({ length: 64 }, () => ({
      x: 24 + Math.random() * (WORLD_WIDTH - 48),
      y: Math.random() * UNDERWATER_DEPTH_PX,
      r: 1.8 + Math.random() * 3.2,
      speed: 22 + Math.random() * 34,
      alpha: 0.16 + Math.random() * 0.34,
    }))

    const ambientFish: AmbientFish[] = Array.from({ length: 28 }, (_, idx) => ({
      x: 40 + ((idx * 137) % (WORLD_WIDTH - 80)),
      depthY: 65 + ((idx * 68) % (UNDERWATER_DEPTH_PX - 110)),
      speed: 18 + (idx % 4) * 9,
      dir: idx % 2 === 0 ? 1 : -1,
      size: 10 + (idx % 3) * 5,
      alpha: 0.18 + (idx % 3) * 0.08,
    }))

    const splashes: SplashDrop[] = []
    let prevPhase: FishingPhase = stateRef.current.phase
    let prevPlayerY = stateRef.current.playerY
    let rafId = 0
    let lastTime = performance.now()
    let initializedCamera = false

    const spawnSplash = (x: number, y: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7)
        const speed = 75 + Math.random() * 130
        splashes.push({
          x: x + (Math.random() - 0.5) * 14,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
          size: 2 + Math.random() * 2.8,
        })
      }
    }

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      const t = now / 1000

      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = Math.max(300, Math.floor(rect.width))
      const h = Math.max(260, Math.floor(rect.height))
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr)
        canvas.height = Math.floor(h * dpr)
      }

      const {
        zoneId: curZone,
        playerX: curPlayerX,
        playerY: curPlayerY,
        facing: curFacing,
        isWalking: curWalking,
        nearbyLandmarkId: curNearby,
        phase: curPhase,
        castProgress: curCastProg,
        catchAnimProgress: curCatchAnimProg,
        chargeRatio: curChargeRatio,
        currentHookDepthMeters: curHookDepth,
        tension: curTension,
        hookedSpeciesId: curSpeciesId,
        hookedIsShiny: curIsShiny,
        hookedTier: curTier,
        hookedColor: curHookColor,
        rodColor: curRodColor,
        ferryAnim: curFerry,
        isTouchMode: curTouchMode,
      } = stateRef.current

      const isKub = curZone === 'kub-river'
      const waterlineY =
        h <= 460 ? Math.round(h * 0.68) : Math.round(Math.min(h * 0.56, 440))
      const dockTopY = waterlineY - 16
      dockTopYRef.current = dockTopY
      const totalWorldHeight = Math.max(h, waterlineY + UNDERWATER_DEPTH_PX + 40)

      if (prevPhase === 'CASTING_ANIM' && curPhase === 'ROLLING') {
        spawnSplash(CAST_TARGET_X, waterlineY, 18)
      } else if (
        (prevPhase === 'ROLLING' || prevPhase === 'REELING') &&
        curPhase === 'CAUGHT_ANIM'
      ) {
        spawnSplash(CAST_TARGET_X, waterlineY, 24)
      }
      if (prevPlayerY > 2 && curPlayerY === 0) {
        spawnSplash(curPlayerX, dockTopY, 6)
      }
      prevPhase = curPhase
      prevPlayerY = curPlayerY

      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i]
        s.life += dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.vy += 420 * dt
        if (s.life >= s.maxLife) {
          splashes.splice(i, 1)
        }
      }

      // 2D Camera tracking (follow boat rightward on departure, reset behind veil at 0.5)
      const ferryBoatPos = getFerryBoatPosition(curFerry)
      const maxCamX = Math.max(0, WORLD_WIDTH - w)
      const maxCamY = Math.max(0, totalWorldHeight - h)
      const fishingLocked =
        curPhase === 'CHARGING' ||
        curPhase === 'CASTING_ANIM' ||
        curPhase === 'ROLLING' ||
        curPhase === 'REELING' ||
        curPhase === 'CAUGHT_ANIM'

      const fishingCenterX = (curPlayerX + CAST_TARGET_X) * 0.5
      const fishingCamX = Math.max(0, Math.min(maxCamX, fishingCenterX - w * 0.48))

      const targetCamX = curFerry?.active
        ? curFerry.progress <= 0.5
          ? Math.max(0, Math.min(maxCamX, ferryBoatPos.boatX - w * 0.42))
          : 0
        : fishingLocked
          ? fishingCamX
          : Math.max(0, Math.min(maxCamX, curPlayerX - w * 0.45))

      let targetCamY = 0
      if (!curFerry?.active && (curPhase === 'ROLLING' || curPhase === 'REELING')) {
        const depthFrac = Math.max(
          0,
          Math.min(1, curHookDepth / DEPTH_BALANCE.maxDepthMeters)
        )
        const hookWorldY = waterlineY + 38 + depthFrac * (UNDERWATER_DEPTH_PX - 95)
        targetCamY = Math.max(0, Math.min(maxCamY, hookWorldY - h * 0.58))
      }

      if (!initializedCamera) {
        cameraXRef.current = targetCamX
        cameraYRef.current = targetCamY
        initializedCamera = true
      } else if (curFerry?.active && Math.abs(curFerry.progress - 0.5) < 0.03) {
        cameraXRef.current = 0
        cameraYRef.current = 0
      } else {
        cameraXRef.current += (targetCamX - cameraXRef.current) * Math.min(1, dt * 8)
        cameraYRef.current += (targetCamY - cameraYRef.current) * Math.min(1, dt * 5.5)
      }

      const camX = Math.round(cameraXRef.current)
      const camY = Math.round(cameraYRef.current)

      ctx.save()
      ctx.scale(dpr, dpr)

      // === WORLD SPACE TRANSFORM ===
      ctx.save()
      ctx.translate(-camX, -camY)

      // 1. Sky above waterline
      if (camY < waterlineY + 10) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, waterlineY)
        if (isKub) {
          skyGrad.addColorStop(0, '#3a8fc9')
          skyGrad.addColorStop(0.55, '#86cef0')
          skyGrad.addColorStop(1, '#fbe28c')
        } else {
          skyGrad.addColorStop(0, '#220f4a')
          skyGrad.addColorStop(0.55, '#6a31c2')
          skyGrad.addColorStop(1, '#f59e0b')
        }
        ctx.fillStyle = skyGrad
        ctx.fillRect(camX, 0, w, waterlineY)

        if (!isKub) {
          ctx.fillStyle = 'rgba(255, 250, 235, 0.75)'
          for (let i = 0; i < 30; i++) {
            const sx = (i * 173) % WORLD_WIDTH
            const sy = 16 + ((i * 53) % Math.max(40, waterlineY - 75))
            const pulse = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + i))
            ctx.globalAlpha = pulse * 0.75
            ctx.fillRect(sx, sy, 2, 2)
          }
          ctx.globalAlpha = 1
        }

        for (let i = 0; i < 5; i++) {
          const cx = ((i * 270 + t * (6 + i * 1.4)) % (WORLD_WIDTH + 180)) - 90
          const cy = 44 + (i % 3) * 32
          drawShadedCloud(ctx, cx, cy, isKub)
        }

        const sunX = camX + w * 0.82
        const sunY = waterlineY * 0.32
        const sunGrad = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 54)
        if (isKub) {
          sunGrad.addColorStop(0, '#fff9d6')
          sunGrad.addColorStop(0.4, 'rgba(253, 224, 71, 0.6)')
          sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)')
        } else {
          sunGrad.addColorStop(0, '#fde68a')
          sunGrad.addColorStop(0.4, 'rgba(192, 132, 252, 0.5)')
          sunGrad.addColorStop(1, 'rgba(168, 85, 247, 0)')
        }
        ctx.fillStyle = sunGrad
        ctx.beginPath()
        ctx.arc(sunX, sunY, 54, 0, Math.PI * 2)
        ctx.fill()

        const hillParallax = Math.round(camX * 0.3)
        ctx.save()
        ctx.translate(hillParallax, 0)
        if (isKub) {
          ctx.fillStyle = '#3b8c52'
          ctx.beginPath()
          ctx.moveTo(-120, waterlineY)
          ctx.quadraticCurveTo(180, waterlineY - 58, 460, waterlineY - 14)
          ctx.quadraticCurveTo(760, waterlineY - 64, 1120, waterlineY - 12)
          ctx.lineTo(1120, waterlineY)
          ctx.closePath()
          ctx.fill()

          ctx.fillStyle = '#2a6b3f'
          ctx.beginPath()
          ctx.moveTo(40, waterlineY)
          ctx.quadraticCurveTo(320, waterlineY - 38, 620, waterlineY - 6)
          ctx.quadraticCurveTo(880, waterlineY - 40, 1120, waterlineY)
          ctx.closePath()
          ctx.fill()

          for (let tx = 80; tx < 950; tx += 115) {
            const ty = waterlineY - 22 - (tx % 16)
            ctx.fillStyle = '#1e5230'
            ctx.beginPath()
            ctx.moveTo(tx - 10, ty)
            ctx.lineTo(tx, ty - 24)
            ctx.lineTo(tx + 10, ty)
            ctx.closePath()
            ctx.fill()
          }

          const chediX = 960
          ctx.fillStyle = '#eab308'
          ctx.strokeStyle = '#854d0e'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(chediX - 18, waterlineY - 10)
          ctx.lineTo(chediX - 10, waterlineY - 32)
          ctx.lineTo(chediX, waterlineY - 68)
          ctx.lineTo(chediX + 10, waterlineY - 32)
          ctx.lineTo(chediX + 18, waterlineY - 10)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        } else {
          ctx.fillStyle = '#28154d'
          ctx.beginPath()
          ctx.moveTo(60, waterlineY)
          ctx.quadraticCurveTo(320, waterlineY - 48, 560, waterlineY)
          ctx.quadraticCurveTo(820, waterlineY - 58, 1140, waterlineY - 8)
          ctx.lineTo(1140, waterlineY)
          ctx.closePath()
          ctx.fill()

          const lx = 835
          ctx.fillStyle = '#f8fafc'
          ctx.fillRect(lx - 5, waterlineY - 58, 10, 26)
          ctx.fillStyle = '#ef4444'
          ctx.fillRect(lx - 6, waterlineY - 48, 12, 6)
          ctx.fillStyle = '#fef08a'
          ctx.beginPath()
          ctx.arc(lx, waterlineY - 62, 5, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      // 2. Continuous Layered Underwater Backdrop across the entire world (0..WORLD_WIDTH)
      const waterGrad = ctx.createLinearGradient(0, waterlineY, 0, totalWorldHeight)
      if (isKub) {
        waterGrad.addColorStop(0, '#1fa58d')
        waterGrad.addColorStop(0.25, '#0f766e')
        waterGrad.addColorStop(0.55, '#0c4a52')
        waterGrad.addColorStop(0.85, '#072a36')
        waterGrad.addColorStop(1, '#041720')
      } else {
        waterGrad.addColorStop(0, '#128bb8')
        waterGrad.addColorStop(0.25, '#19549c')
        waterGrad.addColorStop(0.55, '#1c2b73')
        waterGrad.addColorStop(0.85, '#131347')
        waterGrad.addColorStop(1, '#0a0726')
      }
      ctx.fillStyle = waterGrad
      ctx.fillRect(camX, waterlineY, w, totalWorldHeight - waterlineY)

      // Subtle cool pier shadow directly beneath the boardwalk (0..WATER_START_X)
      const pierShadowGrad = ctx.createLinearGradient(0, waterlineY, 0, waterlineY + 120)
      pierShadowGrad.addColorStop(0, 'rgba(3, 12, 24, 0.36)')
      pierShadowGrad.addColorStop(1, 'rgba(3, 12, 24, 0)')
      ctx.fillStyle = pierShadowGrad
      ctx.fillRect(0, waterlineY, WATER_START_X, 120)

      // Sunbeams in open water (and faint filtered beams near pier edge)
      ctx.save()
      for (let i = 0; i < 4; i++) {
        const bx = WATER_START_X + 20 + i * 88 + Math.sin(t * 0.6 + i) * 12
        const beamGrad = ctx.createLinearGradient(bx, waterlineY, bx + 40, waterlineY + 340)
        beamGrad.addColorStop(
          0,
          isKub ? 'rgba(254, 240, 138, 0.16)' : 'rgba(103, 232, 249, 0.16)'
        )
        beamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = beamGrad
        ctx.beginPath()
        ctx.moveTo(bx, waterlineY)
        ctx.lineTo(bx + 36, waterlineY)
        ctx.lineTo(bx + 85, waterlineY + 340)
        ctx.lineTo(bx + 20, waterlineY + 340)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()

      // Seabed rocks, kelp & glowing crystals across full width at 40m
      const seabedY = waterlineY + UNDERWATER_DEPTH_PX
      ctx.save()
      ctx.fillStyle = isKub ? '#091f1f' : '#110a2e'
      ctx.fillRect(0, seabedY, WORLD_WIDTH, 80)
      for (let cx = 35; cx < WORLD_WIDTH - 20; cx += 72) {
        ctx.fillStyle = isKub ? '#34d399' : '#c084fc'
        ctx.globalAlpha = 0.5 + 0.35 * Math.sin(t * 2.5 + cx)
        ctx.beginPath()
        ctx.moveTo(cx - 8, seabedY + 4)
        ctx.lineTo(cx, seabedY - 22)
        ctx.lineTo(cx + 8, seabedY + 4)
        ctx.closePath()
        ctx.fill()
      }
      ctx.globalAlpha = 1

      for (let kx = 40; kx < WORLD_WIDTH - 30; kx += 90) {
        drawKelp(ctx, kx, seabedY + 2, t + kx * 0.01, isKub ? '#059669' : '#7e22ce', true)
      }
      ctx.restore()

      // Ambient swimming fish across the whole continuous water body
      ctx.save()
      for (const af of ambientFish) {
        af.x += af.dir * af.speed * dt
        if (af.x < 25) {
          af.x = 25
          af.dir = 1
        } else if (af.x > WORLD_WIDTH - 25) {
          af.x = WORLD_WIDTH - 25
          af.dir = -1
        }
        const fy = waterlineY + af.depthY
        ctx.save()
        ctx.translate(af.x, fy)
        ctx.scale(af.dir, 1)
        ctx.fillStyle = isKub
          ? `rgba(167, 243, 208, ${af.alpha})`
          : `rgba(192, 132, 252, ${af.alpha})`
        ctx.beginPath()
        ctx.ellipse(0, 0, af.size, af.size * 0.45, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(-af.size + 2, 0)
        ctx.lineTo(-af.size - 6, -5)
        ctx.lineTo(-af.size - 6, 5)
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()

      // Rising bubbles across the whole water
      ctx.save()
      for (const b of bubbles) {
        b.y -= b.speed * dt
        if (b.y < 8) {
          b.y = UNDERWATER_DEPTH_PX - 12
          b.x = 24 + Math.random() * (WORLD_WIDTH - 48)
        }
        ctx.fillStyle = isKub
          ? `rgba(209, 250, 229, ${b.alpha})`
          : `rgba(224, 231, 255, ${b.alpha})`
        ctx.beginPath()
        ctx.arc(b.x, waterlineY + b.y, b.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      // Underwater depth strata guides (10m..100m) along open water right margin
      const depthMarkers = [
        { meters: 10, label: '10m น้ำตื้น' },
        { meters: 25, label: '25m น้ำกลาง' },
        { meters: 50, label: '50m น้ำลึก' },
        { meters: 75, label: '75m ร่องลึก' },
        { meters: 100, label: '100m เหวใต้ทะเล' },
      ]
      ctx.save()
      ctx.font = 'bold 11px ui-monospace, SFMono-Regular, monospace'
      ctx.textAlign = 'right'
      for (const dm of depthMarkers) {
        const y =
          waterlineY +
          38 +
          (dm.meters / DEPTH_BALANCE.maxDepthMeters) * (UNDERWATER_DEPTH_PX - 95)
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)'
        ctx.setLineDash([6, 8])
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(WATER_START_X + 20, y)
        ctx.lineTo(WORLD_WIDTH - 12, y)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = 'rgba(226, 232, 240, 0.45)'
        ctx.fillText(dm.label, WORLD_WIDTH - 14, y - 5)
      }
      ctx.restore()

      // 3. Pier Pilings submerged in water (drawn behind surface wave)
      drawPierPilings(ctx, dockTopY, waterlineY, isKub)

      // 4. Surface Wave across full world (continuous water under pier!)
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(0, waterlineY)
      for (let x = 0; x <= WORLD_WIDTH; x += 14) {
        const wave = Math.sin(x * 0.025 + t * 2.4) * 3.2 + Math.cos(x * 0.015 - t * 1.6) * 1.8
        ctx.lineTo(x, waterlineY + wave)
      }
      ctx.strokeStyle = isKub ? 'rgba(220, 252, 231, 0.85)' : 'rgba(165, 243, 252, 0.85)'
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.restore()

      // 5. Boardwalk Deck & Lanterns (above water)
      drawBoardwalkDeck(ctx, dockTopY, isKub, t)

      // 6. Handcrafted Timber Shops & NPCs + Floating Ferry Sailboat
      drawBaitShopLandmark(
        ctx,
        LANDMARK_BY_ID['bait-shop'].x,
        dockTopY,
        curNearby === 'bait-shop'
      )
      drawRodShopLandmark(
        ctx,
        LANDMARK_BY_ID['rod-shop'].x,
        dockTopY,
        t,
        curNearby === 'rod-shop'
      )
      drawMarketLandmark(ctx, LANDMARK_BY_ID.market.x, dockTopY, curNearby === 'market')
      drawFishingSpotMarker(
        ctx,
        LANDMARK_BY_ID['fishing-spot'].x,
        dockTopY,
        isKub,
        t,
        curNearby === 'fishing-spot'
      )

      // Render ferry sailboat (sailing rightward or moored at dock)
      drawFerryLandmark(ctx, {
        dockX: LANDMARK_BY_ID.ferry.x,
        boatX: ferryBoatPos.boatX,
        dockTopY,
        waterlineY,
        isKub,
        t,
        highlighted: curNearby === 'ferry',
        isSailing: Boolean(curFerry?.active),
        sailDir: ferryBoatPos.sailDir,
      })

      // Floating prompt above nearby landmark (hidden while sailing)
      if (curNearby && curPhase === 'IDLE' && !curFerry?.active) {
        const lm = LANDMARK_BY_ID[curNearby]
        if (lm) {
          const badgeY = lm.id === 'fishing-spot' ? dockTopY - 104 : dockTopY - 160
          drawParchmentPrompt(
            ctx,
            lm.x,
            badgeY + Math.sin(t * 4) * 2,
            curTouchMode ? lm.touchPromptHint : lm.promptHint
          )
        }
      }

      // 7. Outlined Angler (aboard boat during ferryAnim, or on pier otherwise)
      if (curFerry?.active) {
        const boatBob = Math.sin(t * 4.5) * 2.5
        drawPlayerAndFishing(ctx, {
          playerX: ferryBoatPos.boatX + 8,
          playerY: 0,
          dockTopY: waterlineY - 12 + boatBob,
          waterlineY,
          facing: ferryBoatPos.sailDir,
          isWalking: false,
          isKub,
          phase: 'IDLE',
          castProgress: 0,
          catchAnimProgress: 0,
          chargeRatio: 0,
          currentHookDepthMeters: 0,
          tension: 50,
          hookedSpeciesId: null,
          hookedIsShiny: false,
          hookedTier: null,
          hookedColor: null,
          rodColor: curRodColor,
          t,
          onBoat: true,
        })
      } else {
        drawPlayerAndFishing(ctx, {
          playerX: curPlayerX,
          playerY: curPlayerY,
          dockTopY,
          waterlineY,
          facing: curFacing,
          isWalking: curWalking,
          isKub,
          phase: curPhase,
          castProgress: curCastProg,
          catchAnimProgress: curCatchAnimProg,
          chargeRatio: curChargeRatio,
          currentHookDepthMeters: curHookDepth,
          tension: curTension,
          hookedSpeciesId: curSpeciesId,
          hookedIsShiny: curIsShiny,
          hookedTier: curTier,
          hookedColor: curHookColor,
          rodColor: curRodColor,
          t,
          onBoat: false,
        })
      }

      // 8. Splash & Dust Particles
      ctx.save()
      for (const s of splashes) {
        const alpha = Math.max(0, 1 - s.life / s.maxLife)
        ctx.fillStyle = `rgba(224, 247, 250, ${alpha})`
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      ctx.restore() // end world transform

      // Sea-horizon transition veil peaking at ferryAnim midpoint (0.5)
      if (curFerry?.active) {
        const distFromMid = Math.abs(curFerry.progress - 0.5)
        if (distFromMid < 0.14) {
          const fadeAlpha = (1 - distFromMid / 0.14) * 0.92
          const veilGrad = ctx.createLinearGradient(0, 0, 0, h)
          if (curFerry.targetZone === 'solana-sea') {
            veilGrad.addColorStop(0, `rgba(30, 16, 61, ${fadeAlpha})`)
            veilGrad.addColorStop(1, `rgba(15, 61, 94, ${fadeAlpha})`)
          } else {
            veilGrad.addColorStop(0, `rgba(6, 59, 47, ${fadeAlpha})`)
            veilGrad.addColorStop(1, `rgba(22, 94, 68, ${fadeAlpha})`)
          }
          ctx.fillStyle = veilGrad
          ctx.fillRect(0, 0, w, h)
        }
      }

      ctx.restore() // end dpr

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [])

  const clientToWorldPoint = (
    clientX: number,
    clientY: number
  ): { worldX: number; worldY: number } => {
    const canvas = canvasRef.current
    if (!canvas) {
      return { worldX: stateRef.current.playerX, worldY: dockTopYRef.current }
    }
    const rect = canvas.getBoundingClientRect()
    return {
      worldX: cameraXRef.current + (clientX - rect.left),
      worldY: cameraYRef.current + (clientY - rect.top),
    }
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary) return
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // Ignore if pointer capture is unsupported
    }
    const { worldX, worldY } = clientToWorldPoint(e.clientX, e.clientY)
    onWorldPointerDown({
      worldX,
      worldY,
      dockTopY: dockTopYRef.current,
      pointerType: e.pointerType,
    })
  }

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary) return
    e.preventDefault()
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId)
      } catch {
        // Ignore
      }
    }
    onWorldPointerUp()
  }

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={onWorldPointerUp}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') {
          onWorldPointerLeave()
        }
      }}
      className="block h-full w-full cursor-pointer select-none touch-none"
      aria-label="2D Stardew Fishing World"
    />
  )
}
