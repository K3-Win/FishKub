import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import {
  LANDMARKS,
  MAX_DEPTH_METERS,
  UNDERWATER_DEPTH_PX,
  WATER_START_X,
  WORLD_WIDTH,
  type LandmarkId,
} from '../data/world'
import type { FishingPhase, RarityTier, ZoneId } from '../types/game'

export interface FerryAnimationState {
  active: boolean
  progress: number
  targetZone: ZoneId
}

interface WorldCanvasProps {
  zoneId: ZoneId
  playerX: number
  playerY: number
  facing: 'left' | 'right'
  isWalking: boolean
  nearbyLandmarkId: LandmarkId | null
  phase: FishingPhase
  castDepth: number
  maxDepth: number
  castProgress: number
  catchAnimProgress: number
  hookDepth: number
  tension: number
  hookedTier: RarityTier | null
  hookedColor: string | null
  rodColor: string
  ferryAnim: FerryAnimationState | null
  onWorldPointerDown: (worldX: number) => void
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

const OUTLINE = '#231107'

export function WorldCanvas({
  zoneId,
  playerX,
  playerY,
  facing,
  isWalking,
  nearbyLandmarkId,
  phase,
  castDepth,
  maxDepth,
  castProgress,
  catchAnimProgress,
  hookDepth,
  tension,
  hookedTier,
  hookedColor,
  rodColor,
  ferryAnim,
  onWorldPointerDown,
  onWorldPointerUp,
  onWorldPointerLeave,
}: WorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cameraXRef = useRef<number>(0)
  const cameraYRef = useRef<number>(0)

  const stateRef = useRef({
    zoneId,
    playerX,
    playerY,
    facing,
    isWalking,
    nearbyLandmarkId,
    phase,
    castDepth,
    maxDepth,
    castProgress,
    catchAnimProgress,
    hookDepth,
    tension,
    hookedTier,
    hookedColor,
    rodColor,
    ferryAnim,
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
      castDepth,
      maxDepth,
      castProgress,
      catchAnimProgress,
      hookDepth,
      tension,
      hookedTier,
      hookedColor,
      rodColor,
      ferryAnim,
    }
  })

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
        castDepth: curDepth,
        maxDepth: curMaxDepth,
        castProgress: curCastProg,
        catchAnimProgress: curCatchAnimProg,
        hookDepth: curHookDepth,
        tension: curTension,
        hookedTier: curTier,
        hookedColor: curHookColor,
        rodColor: curRodColor,
        ferryAnim: curFerry,
      } = stateRef.current

      const isKub = curZone === 'kub-river'
      const waterlineY = Math.round(Math.min(h * 0.56, 440))
      const dockTopY = waterlineY - 16
      const totalWorldHeight = waterlineY + UNDERWATER_DEPTH_PX + 70

      if (prevPhase === 'CASTING_ANIM' && curPhase === 'WAITING_BITE') {
        spawnSplash(WATER_START_X + 165, waterlineY, 18)
      } else if (prevPhase === 'WAITING_BITE' && curPhase === 'BITE_ALERT') {
        spawnSplash(WATER_START_X + 165, waterlineY, 10)
      } else if (prevPhase === 'REELING' && curPhase === 'CAUGHT_ANIM') {
        spawnSplash(WATER_START_X + 165, waterlineY, 24)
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
        curPhase === 'CHARGING_CAST' ||
        curPhase === 'CASTING_ANIM' ||
        curPhase === 'WAITING_BITE' ||
        curPhase === 'BITE_ALERT' ||
        curPhase === 'REELING' ||
        curPhase === 'CAUGHT_ANIM'

      const targetCamX = curFerry?.active
        ? curFerry.progress <= 0.5
          ? Math.max(0, Math.min(maxCamX, ferryBoatPos.boatX - w * 0.42))
          : 0
        : fishingLocked
          ? maxCamX
          : Math.max(0, Math.min(maxCamX, curPlayerX - w * 0.45))

      const isUnderwaterCam =
        curPhase === 'WAITING_BITE' ||
        curPhase === 'BITE_ALERT' ||
        curPhase === 'REELING'
      const hookWorldY =
        waterlineY + (curHookDepth / MAX_DEPTH_METERS) * UNDERWATER_DEPTH_PX
      const targetCamY = isUnderwaterCam
        ? Math.max(0, Math.min(maxCamY, hookWorldY - h * 0.56))
        : 0

      if (!initializedCamera) {
        cameraXRef.current = targetCamX
        cameraYRef.current = targetCamY
        initializedCamera = true
      } else if (curFerry?.active && Math.abs(curFerry.progress - 0.5) < 0.03) {
        cameraXRef.current = 0
        cameraYRef.current = 0
      } else {
        cameraXRef.current += (targetCamX - cameraXRef.current) * Math.min(1, dt * 8)
        cameraYRef.current += (targetCamY - cameraYRef.current) * Math.min(1, dt * 5.2)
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

          const chediX = 795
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

      // Depth guide lines & right-side Depth Ruler (10m..100m, 6 levels)
      ctx.save()
      ctx.font = '700 11px ui-monospace, monospace'
      ctx.textAlign = 'right'
      const depthBands = [
        { d: 10, label: '10m · Lv.1' },
        { d: 20, label: '20m · Lv.2' },
        { d: 35, label: '35m · Lv.3' },
        { d: 55, label: '55m · Lv.4' },
        { d: 80, label: '80m · Lv.5' },
        { d: 100, label: '100m · Lv.6' },
      ]
      for (const band of depthBands) {
        const y = waterlineY + (band.d / MAX_DEPTH_METERS) * UNDERWATER_DEPTH_PX
        const unlocked = band.d <= curMaxDepth
        ctx.strokeStyle = unlocked
          ? 'rgba(254, 243, 199, 0.32)'
          : 'rgba(148, 163, 184, 0.14)'
        ctx.setLineDash([6, 6])
        ctx.beginPath()
        ctx.moveTo(WATER_START_X + 12, y)
        ctx.lineTo(WORLD_WIDTH - 12, y)
        ctx.stroke()

        ctx.fillStyle = unlocked ? '#fef08a' : 'rgba(203, 213, 225, 0.45)'
        ctx.fillText(band.label, WORLD_WIDTH - 12, y - 5)
      }
      ctx.restore()

      if (isUnderwaterCam) {
        ctx.save()
        const markerX = WORLD_WIDTH - 6
        ctx.fillStyle = '#fbbf24'
        ctx.strokeStyle = OUTLINE
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(markerX, hookWorldY)
        ctx.lineTo(markerX - 10, hookWorldY - 6)
        ctx.lineTo(markerX - 10, hookWorldY + 6)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }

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
      drawBaitShopLandmark(ctx, 295, dockTopY, curNearby === 'bait-shop')
      drawRodShopLandmark(ctx, 485, dockTopY, t, curNearby === 'rod-shop')
      drawMarketLandmark(ctx, 665, dockTopY, curNearby === 'market')
      drawFishingSpotMarker(ctx, 820, dockTopY, isKub, t, curNearby === 'fishing-spot')

      // Render ferry sailboat (sailing rightward or moored at dock)
      drawFerryLandmark(ctx, {
        dockX: 125,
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
        const lm = LANDMARKS.find((l) => l.id === curNearby)
        if (lm) {
          const badgeY = lm.id === 'fishing-spot' ? dockTopY - 96 : dockTopY - 128
          drawParchmentPrompt(ctx, lm.x, badgeY + Math.sin(t * 4) * 2, lm.promptHint)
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
          castDepth: curDepth,
          maxDepth: curMaxDepth,
          castProgress: 0,
          catchAnimProgress: 0,
          hookDepth: 0,
          tension: 50,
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
          castDepth: curDepth,
          maxDepth: curMaxDepth,
          castProgress: curCastProg,
          catchAnimProgress: curCatchAnimProg,
          hookDepth: curHookDepth,
          tension: curTension,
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

  const clientXToWorldX = (clientX: number): number => {
    const canvas = canvasRef.current
    if (!canvas) return stateRef.current.playerX
    const rect = canvas.getBoundingClientRect()
    return cameraXRef.current + (clientX - rect.left)
  }

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    onWorldPointerDown(clientXToWorldX(e.clientX))
  }

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerUp={(e) => {
        e.preventDefault()
        onWorldPointerUp()
      }}
      onPointerCancel={onWorldPointerUp}
      onPointerLeave={onWorldPointerLeave}
      className="block h-full w-full cursor-pointer select-none touch-none"
      aria-label="2D Stardew Fishing World"
    />
  )
}

function getFerryBoatPosition(ferryAnim: FerryAnimationState | null): {
  boatX: number
  sailDir: 'left' | 'right'
} {
  const dockBoatX = 105
  const exitRightX = 1420
  const enterLeftX = -160
  if (!ferryAnim || !ferryAnim.active) {
    return { boatX: dockBoatX, sailDir: 'right' }
  }
  const p = ferryAnim.progress
  if (p <= 0.5) {
    const tOut = p / 0.5
    const eased = tOut * (0.45 + 0.55 * tOut)
    return {
      boatX: dockBoatX + (exitRightX - dockBoatX) * eased,
      sailDir: 'right',
    }
  }
  const tIn = (p - 0.5) / 0.5
  const eased = 1 - (1 - tIn) * (1 - tIn)
  return {
    boatX: enterLeftX + (dockBoatX - enterLeftX) * eased,
    sailDir: 'right',
  }
}

function drawOutlinedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  lineWidth = 2
) {
  ctx.fillStyle = fill
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = lineWidth
  ctx.strokeRect(x, y, w, h)
}

function drawShadedCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  isKub: boolean
) {
  ctx.save()
  ctx.fillStyle = isKub ? '#d5ebf7' : '#9f78c7'
  ctx.beginPath()
  ctx.arc(x + 2, y + 4, 15, 0, Math.PI * 2)
  ctx.arc(x + 18, y + 1, 19, 0, Math.PI * 2)
  ctx.arc(x + 36, y + 4, 14, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = isKub ? '#fffdf5' : '#e9d5ff'
  ctx.beginPath()
  ctx.arc(x, y, 15, 0, Math.PI * 2)
  ctx.arc(x + 16, y - 3, 19, 0, Math.PI * 2)
  ctx.arc(x + 34, y, 14, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawPierPilings(
  ctx: CanvasRenderingContext2D,
  dockTopY: number,
  waterlineY: number,
  isKub: boolean
) {
  ctx.save()
  const pilingHeight = 135
  for (let px = 45; px <= WATER_START_X - 15; px += 85) {
    drawOutlinedRect(ctx, px, dockTopY + 12, 12, pilingHeight, '#4a2813')
    ctx.fillStyle = '#6b3b1e'
    ctx.fillRect(px + 2, dockTopY + 14, 4, pilingHeight - 4)

    // Diagonal cross-brace timber
    ctx.strokeStyle = '#3d200e'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(px + 12, dockTopY + 18)
    ctx.lineTo(px + 48, dockTopY + 52)
    ctx.stroke()

    // Water tint over submerged lower piling below waterlineY
    const subY = waterlineY + 1
    const subH = dockTopY + 12 + pilingHeight - subY
    if (subH > 0) {
      ctx.fillStyle = isKub ? 'rgba(15, 118, 110, 0.45)' : 'rgba(25, 84, 156, 0.45)'
      ctx.fillRect(px - 1, subY, 14, subH)
    }

    // Waterline ripple ring around piling
    ctx.strokeStyle = isKub ? 'rgba(220, 252, 231, 0.48)' : 'rgba(165, 243, 252, 0.48)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.ellipse(px + 6, waterlineY + 2, 12, 3, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

function drawBoardwalkDeck(
  ctx: CanvasRenderingContext2D,
  dockTopY: number,
  isKub: boolean,
  t: number
) {
  ctx.save()
  drawOutlinedRect(ctx, 0, dockTopY, WATER_START_X, 15, '#a86532', 2)
  ctx.fillStyle = '#cf8c52'
  ctx.fillRect(2, dockTopY + 2, WATER_START_X - 4, 4)
  ctx.fillStyle = '#6e3b1b'
  ctx.fillRect(2, dockTopY + 10, WATER_START_X - 4, 4)

  for (let x = 22; x < WATER_START_X; x += 22) {
    ctx.fillStyle = OUTLINE
    ctx.fillRect(x, dockTopY + 1, 1.5, 13)
    ctx.fillStyle = '#3a1c0a'
    ctx.fillRect(x - 5, dockTopY + 4, 2, 2)
    ctx.fillRect(x - 5, dockTopY + 9, 2, 2)
  }

  for (let px = 60; px <= WATER_START_X - 30; px += 170) {
    drawOutlinedRect(ctx, px - 3, dockTopY - 38, 6, 38, '#582e15')
    drawOutlinedRect(ctx, px - 3, dockTopY - 38, 15, 4, '#582e15')
    const sway = Math.sin(t * 2.2 + px) * 1.5
    const lx = px + 9 + sway
    const ly = dockTopY - 29

    ctx.fillStyle = isKub ? 'rgba(253, 224, 71, 0.28)' : 'rgba(34, 211, 238, 0.28)'
    ctx.beginPath()
    ctx.arc(lx, ly, 18, 0, Math.PI * 2)
    ctx.fill()

    drawOutlinedRect(ctx, lx - 4, ly - 5, 8, 10, isKub ? '#fef08a' : '#67e8f9', 1.5)
  }
  ctx.restore()
}

function drawKelp(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  t: number,
  color: string,
  upright = false
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.globalAlpha = 0.65
  const sway = Math.sin(t * 2.2 + x * 0.05) * 9
  ctx.beginPath()
  ctx.moveTo(x, baseY)
  if (upright) {
    ctx.quadraticCurveTo(x + sway, baseY - 26, x + sway * 1.4, baseY - 52)
  } else {
    ctx.quadraticCurveTo(x + 18 + sway, baseY - 16, x + 28 + sway * 1.2, baseY - 40)
  }
  ctx.stroke()
  ctx.restore()
}

function drawParchmentPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string
) {
  ctx.save()
  ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif'
  const textW = ctx.measureText(text).width
  const boxW = textW + 20
  const boxH = 25
  const rx = Math.round(Math.max(12, Math.min(WORLD_WIDTH - boxW - 12, x - boxW / 2)))
  const ry = Math.round(y)

  ctx.fillStyle = '#3a1c0a'
  roundRect(ctx, rx + 2, ry + 2, boxW, boxH, 5)
  ctx.fill()

  ctx.fillStyle = '#faeccb'
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 2
  roundRect(ctx, rx, ry, boxW, boxH, 5)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#3b1e0a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, rx + boxW / 2, ry + boxH / 2 + 0.5)
  ctx.restore()
}

function drawShopSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  highlighted: boolean
) {
  ctx.save()
  ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif'
  const w = Math.max(82, ctx.measureText(label).width + 18)
  const rx = Math.round(x - w / 2)
  const ry = Math.round(y)

  ctx.fillStyle = highlighted ? '#ffd966' : '#f7e4bc'
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = highlighted ? 2.5 : 2
  roundRect(ctx, rx, ry, w, 21, 4)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#3b1e0a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, x, ry + 11)
  ctx.restore()
}

function drawOutlinedNpc(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  shirtColor: string,
  hatColor: string,
  apron = false
) {
  ctx.save()
  drawOutlinedRect(ctx, x - 5, dockTopY - 6, 4, 6, '#3a1c0a', 1.5)
  drawOutlinedRect(ctx, x + 1, dockTopY - 6, 4, 6, '#3a1c0a', 1.5)
  drawOutlinedRect(ctx, x - 7, dockTopY - 25, 14, 19, shirtColor, 1.8)
  if (apron) {
    drawOutlinedRect(ctx, x - 5, dockTopY - 20, 10, 14, '#78350f', 1.5)
  }
  ctx.fillStyle = '#fde68a'
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.arc(x, dockTopY - 32, 6.8, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = OUTLINE
  ctx.fillRect(x - 3, dockTopY - 33, 1.5, 2)
  ctx.fillRect(x + 1.5, dockTopY - 33, 1.5, 2)
  drawOutlinedRect(ctx, x - 9, dockTopY - 39, 18, 4, hatColor, 1.5)
  drawOutlinedRect(ctx, x - 6, dockTopY - 44, 12, 5, hatColor, 1.5)
  ctx.restore()
}

function drawFerryLandmark(
  ctx: CanvasRenderingContext2D,
  opts: {
    dockX: number
    boatX: number
    dockTopY: number
    waterlineY: number
    isKub: boolean
    t: number
    highlighted: boolean
    isSailing: boolean
    sailDir: 'left' | 'right'
  }
) {
  const {
    dockX,
    boatX,
    dockTopY,
    waterlineY,
    isKub,
    t,
    highlighted,
    isSailing,
    sailDir,
  } = opts
  ctx.save()

  // Pier bollard & dock sign stay on the boardwalk
  drawOutlinedRect(ctx, dockX + 34, dockTopY - 14, 8, 14, '#582e15', 1.5)
  drawShopSign(ctx, dockX, dockTopY - 96, 'เรือข้ามโซน', highlighted)

  // Sailboat floats naturally on the water at waterlineY (and sails horizontally!)
  const bob = Math.sin(t * (isSailing ? 4.5 : 2.2)) * (isSailing ? 2.5 : 2)
  const hullY = waterlineY + bob

  // Trailing water wake foam while sailing
  if (isSailing) {
    const wakeDir = sailDir === 'left' ? 1 : -1
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(boatX + wakeDir * 32, waterlineY + 2)
    ctx.lineTo(boatX + wakeDir * 78, waterlineY + 3)
    ctx.moveTo(boatX + wakeDir * 36, waterlineY + 7)
    ctx.lineTo(boatX + wakeDir * 66, waterlineY + 8)
    ctx.stroke()
  } else {
    // Gentle moored ripple around hull
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.ellipse(boatX, waterlineY + 5, 44, 5, 0, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Planked sailboat hull floating on water
  ctx.fillStyle = isKub ? '#15803d' : '#7e22ce'
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(boatX - 44, hullY - 12)
  ctx.lineTo(boatX + 44, hullY - 12)
  ctx.lineTo(boatX + 31, hullY + 7)
  ctx.lineTo(boatX - 33, hullY + 7)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#fef3c7'
  ctx.fillRect(boatX - 36, hullY - 8, 72, 3)

  // Mast & Sail
  drawOutlinedRect(ctx, boatX - 2, hullY - 66, 5, 54, '#78350f', 1.5)
  ctx.fillStyle = isKub ? '#4ade80' : '#c084fc'
  ctx.beginPath()
  if (sailDir === 'left') {
    ctx.moveTo(boatX - 2, hullY - 63)
    ctx.lineTo(boatX - 38, hullY - 44)
    ctx.lineTo(boatX - 2, hullY - 26)
  } else {
    ctx.moveTo(boatX + 3, hullY - 63)
    ctx.lineTo(boatX + 40, hullY - 44)
    ctx.lineTo(boatX + 3, hullY - 26)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Sailor NPC aboard the boat
  drawOutlinedNpc(ctx, boatX - 18, hullY - 12, '#0284c7', '#f8fafc')

  ctx.restore()
}

function drawBaitShopLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  highlighted: boolean
) {
  ctx.save()
  drawOutlinedRect(ctx, x - 48, dockTopY - 64, 96, 64, '#8c5128', 2)
  drawOutlinedRect(ctx, x - 40, dockTopY - 56, 80, 26, '#fff4d8', 2)
  drawOutlinedRect(ctx, x - 52, dockTopY - 27, 104, 8, '#5c3216', 2)

  for (let i = 0; i < 6; i++) {
    drawOutlinedRect(
      ctx,
      x - 52 + i * 17.3,
      dockTopY - 76,
      17.3,
      15,
      i % 2 === 0 ? '#dc2626' : '#fef3c7',
      1.8
    )
  }

  drawOutlinedRect(ctx, x - 36, dockTopY - 16, 15, 16, '#d97706', 1.8)
  drawOutlinedRect(ctx, x + 21, dockTopY - 16, 15, 16, '#0284c7', 1.8)

  drawOutlinedNpc(ctx, x, dockTopY - 27, '#ea580c', '#fde047')
  drawShopSign(ctx, x, dockTopY - 102, 'ร้านเหยื่อ', highlighted)
  ctx.restore()
}

function drawRodShopLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  t: number,
  highlighted: boolean
) {
  ctx.save()
  drawOutlinedRect(ctx, x + 22, dockTopY - 96, 12, 26, '#475569', 2)
  const smokeOffset = (t * 14) % 24
  ctx.fillStyle = `rgba(241, 245, 249, ${0.65 - smokeOffset / 40})`
  ctx.beginPath()
  ctx.arc(x + 28, dockTopY - 102 - smokeOffset, 5 + smokeOffset * 0.2, 0, Math.PI * 2)
  ctx.fill()

  drawOutlinedRect(ctx, x - 48, dockTopY - 68, 96, 68, '#7c4824', 2)
  drawOutlinedRect(ctx, x - 48, dockTopY - 18, 96, 18, '#64748b', 2)

  ctx.fillStyle = '#b45309'
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x - 56, dockTopY - 66)
  ctx.lineTo(x, dockTopY - 92)
  ctx.lineTo(x + 56, dockTopY - 66)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  drawOutlinedRect(ctx, x - 38, dockTopY - 38, 22, 20, '#1e293b', 1.8)
  ctx.fillStyle = '#f97316'
  ctx.fillRect(x - 34, dockTopY - 28, 14, 8)
  ctx.fillStyle = '#fde047'
  ctx.fillRect(x - 31, dockTopY - 25, 8, 5)

  const rodColors = ['#f59e0b', '#38bdf8', '#fde047']
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = rodColors[i]
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(x - 8 + i * 9, dockTopY - 6)
    ctx.lineTo(x - 2 + i * 9, dockTopY - 46)
    ctx.stroke()
  }

  drawOutlinedRect(ctx, x + 22, dockTopY - 12, 18, 12, '#334155', 1.8)

  drawOutlinedNpc(ctx, x + 10, dockTopY, '#0284c7', '#cbd5e1', true)
  drawShopSign(ctx, x, dockTopY - 112, 'ร้านช่างเบ็ด', highlighted)
  ctx.restore()
}

function drawMarketLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  highlighted: boolean
) {
  ctx.save()
  drawOutlinedRect(ctx, x - 46, dockTopY - 62, 92, 62, '#713f12', 2)
  drawOutlinedRect(ctx, x - 52, dockTopY - 74, 104, 14, '#16a34a', 2)
  for (let i = -44; i <= 40; i += 16) {
    ctx.fillStyle = '#15803d'
    ctx.fillRect(x + i, dockTopY - 72, 8, 10)
  }

  drawOutlinedRect(ctx, x - 38, dockTopY - 26, 76, 12, '#e0f2fe', 2)
  ctx.fillStyle = '#0284c7'
  ctx.beginPath()
  ctx.ellipse(x - 16, dockTopY - 20, 8, 4, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#f59e0b'
  ctx.beginPath()
  ctx.ellipse(x + 12, dockTopY - 20, 9, 4, 0, 0, Math.PI * 2)
  ctx.fill()

  drawOutlinedNpc(ctx, x, dockTopY - 26, '#9333ea', '#86efac', true)
  drawShopSign(ctx, x, dockTopY - 102, 'ตลาดปลา', highlighted)
  ctx.restore()
}

function drawFishingSpotMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  isKub: boolean,
  t: number,
  highlighted: boolean
) {
  ctx.save()
  drawOutlinedRect(ctx, x - 28, dockTopY - 38, 6, 38, '#582e15', 1.8)
  ctx.fillStyle = '#ffd966'
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 2
  roundRect(ctx, x - 44, dockTopY - 54, 54, 18, 4)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#3b1e0a'
  ctx.font = '800 10px ui-sans-serif, system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('จุดตกปลา', x - 17, dockTopY - 45)

  const pulse = 0.5 + 0.5 * Math.sin(t * 4)
  ctx.strokeStyle = highlighted
    ? isKub
      ? `rgba(253, 224, 71, ${0.65 + pulse * 0.35})`
      : `rgba(192, 132, 252, ${0.65 + pulse * 0.35})`
    : 'rgba(255, 255, 255, 0.38)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.ellipse(x, dockTopY + 3, 18, 5, 0, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function drawPlayerAndFishing(
  ctx: CanvasRenderingContext2D,
  opts: {
    playerX: number
    playerY: number
    dockTopY: number
    waterlineY: number
    facing: 'left' | 'right'
    isWalking: boolean
    isKub: boolean
    phase: FishingPhase
    castDepth: number
    maxDepth: number
    castProgress: number
    catchAnimProgress: number
    hookDepth: number
    tension: number
    hookedTier: RarityTier | null
    hookedColor: string | null
    rodColor: string
    t: number
    onBoat: boolean
  }
) {
  const {
    playerX,
    playerY,
    dockTopY,
    waterlineY,
    facing,
    isWalking,
    isKub,
    phase,
    castDepth,
    maxDepth,
    castProgress,
    catchAnimProgress,
    hookDepth,
    tension,
    hookedTier,
    hookedColor,
    rodColor,
    t,
    onBoat,
  } = opts

  const dir = facing === 'right' ? 1 : -1
  const isJumping = playerY > 1
  const stride = isJumping ? 4.5 : isWalking ? Math.sin(t * 14) * 5.5 : 0
  const bobY = isJumping ? 0 : isWalking ? Math.abs(Math.sin(t * 14)) * -2.5 : 0
  const baseFootY = dockTopY - playerY

  ctx.save()
  if (!onBoat) {
    const shadowScale = Math.max(0.45, 1 - playerY / 110)
    ctx.fillStyle = `rgba(0, 0, 0, ${0.34 * shadowScale})`
    ctx.beginPath()
    ctx.ellipse(playerX, dockTopY + 1, 13 * shadowScale, 3.8 * shadowScale, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 6.5
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(playerX - 3.5, baseFootY - 12 + bobY)
  ctx.lineTo(playerX - 3.5 - stride, baseFootY - (isJumping ? 4 : 1))
  ctx.moveTo(playerX + 3.5, baseFootY - 12 + bobY)
  ctx.lineTo(playerX + 3.5 + stride, baseFootY - (isJumping ? 4 : 1))
  ctx.stroke()

  ctx.strokeStyle = '#1d4ed8'
  ctx.lineWidth = 3.5
  ctx.stroke()

  drawOutlinedRect(ctx, playerX - dir * 11 - 3, baseFootY - 28 + bobY, 6, 14, '#92400e', 1.6)

  drawOutlinedRect(
    ctx,
    playerX - 8,
    baseFootY - 30 + bobY,
    16,
    19,
    isKub ? '#16a34a' : '#7e22ce',
    1.8
  )
  drawOutlinedRect(ctx, playerX - 8, baseFootY - 19 + bobY, 16, 8, '#1d4ed8', 1.6)

  ctx.fillStyle = '#fde68a'
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.arc(playerX, baseFootY - 37 + bobY, 7.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = OUTLINE
  ctx.fillRect(playerX + dir * 2.5, baseFootY - 38 + bobY, 2, 2.5)

  drawOutlinedRect(ctx, playerX - 12, baseFootY - 43.5 + bobY, 24, 3.5, '#f59e0b', 1.5)
  drawOutlinedRect(ctx, playerX - 7, baseFootY - 49 + bobY, 14, 5.5, '#f59e0b', 1.5)
  ctx.fillStyle = '#dc2626'
  ctx.fillRect(playerX - 6, baseFootY - 45 + bobY, 12, 2)

  const handX = playerX + dir * 7
  const handY = baseFootY - 21 + bobY
  const lineInWater =
    phase === 'WAITING_BITE' || phase === 'BITE_ALERT' || phase === 'REELING'

  let rodTipX = handX + dir * 24
  let rodTipY = handY - 44
  if (phase === 'CHARGING_CAST') {
    const chargeRatio = castDepth / Math.max(1, maxDepth)
    rodTipX = handX - 24 - chargeRatio * 24
    rodTipY = handY - 44 - chargeRatio * 10
  } else if (phase === 'CASTING_ANIM') {
    const swing = Math.min(1, castProgress * 1.45)
    rodTipX = handX - 30 + swing * 100
    rodTipY = handY - 52 + swing * 12
  } else if (phase === 'CAUGHT_ANIM') {
    rodTipX = handX + 18
    rodTipY = handY - 62
  } else if (lineInWater) {
    const bend =
      phase === 'REELING'
        ? 14 + (tension / 100) * 20
        : phase === 'BITE_ALERT'
          ? 18
          : 4
    rodTipX = handX + 70
    rodTipY = handY - 46 + bend
  }

  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(handX, handY)
  ctx.quadraticCurveTo((handX + rodTipX) * 0.5, handY - 36, rodTipX, rodTipY)
  ctx.stroke()

  ctx.strokeStyle = rodColor
  ctx.lineWidth = 2.6
  ctx.stroke()

  const targetWaterX = WATER_START_X + 165

  if (phase === 'CASTING_ANIM') {
    const p = Math.max(0, Math.min(1, castProgress))
    const bx = rodTipX + (targetWaterX - rodTipX) * p
    const linearY = rodTipY + (waterlineY - rodTipY) * p
    const arcY = linearY - Math.sin(p * Math.PI) * 95

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(rodTipX, rodTipY)
    ctx.quadraticCurveTo((rodTipX + bx) * 0.5, Math.min(rodTipY, arcY) - 24, bx, arcY)
    ctx.stroke()

    ctx.fillStyle = '#ef4444'
    ctx.strokeStyle = OUTLINE
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(bx, arcY, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(bx, arcY + 2, 4.5, 0, Math.PI)
    ctx.fill()
  }

  // Fish leaping out of the water in a parabolic arc on catch!
  if (phase === 'CAUGHT_ANIM') {
    const p = Math.max(0, Math.min(1, catchAnimProgress))
    const endX = playerX + 18
    const endY = dockTopY - 48
    const fx = targetWaterX + (endX - targetWaterX) * p
    const linearY = waterlineY + (endY - waterlineY) * p
    const arcY = linearY - Math.sin(p * Math.PI) * 118

    // Line from rod tip to leaping fish
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(rodTipX, rodTipY)
    ctx.lineTo(fx, arcY)
    ctx.stroke()

    const isApex = hookedTier === 'apex'
    const isHighTier =
      hookedTier === 'rare' ||
      hookedTier === 'epic' ||
      hookedTier === 'legendary' ||
      isApex
    const auraColor = isApex
      ? isKub
        ? 'rgba(0, 214, 108, 0.55)'
        : 'rgba(153, 69, 255, 0.6)'
      : hookedTier === 'legendary'
        ? 'rgba(251, 191, 36, 0.55)'
        : 'rgba(56, 189, 248, 0.45)'

    ctx.save()
    ctx.translate(fx, arcY)
    ctx.rotate(-0.45 + p * 0.65)
    if (isHighTier) {
      ctx.fillStyle = auraColor
      ctx.beginPath()
      ctx.arc(0, 0, isApex ? 30 : 22, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = hookedColor ?? '#38bdf8'
    ctx.strokeStyle = OUTLINE
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(0, 0, isApex ? 22 : 16, isApex ? 10 : 8, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(14, 0)
    ctx.lineTo(24, -8)
    ctx.lineTo(24, 8)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  if (lineInWater) {
    let bobberX = targetWaterX
    let bobberY = waterlineY + Math.sin(t * 3.5) * 3

    if (phase === 'BITE_ALERT') {
      bobberY = waterlineY + 13 + Math.sin(t * 28) * 5
      bobberX = targetWaterX + Math.sin(t * 22) * 4
    } else if (phase === 'REELING') {
      bobberY = waterlineY + 10 + Math.sin(t * 14) * 5
      bobberX = targetWaterX + Math.sin(t * 8) * 18
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.84)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(rodTipX, rodTipY)
    const sag = phase === 'REELING' ? 4 : 18
    ctx.quadraticCurveTo(
      (rodTipX + bobberX) * 0.5,
      Math.max(rodTipY, bobberY) + sag,
      bobberX,
      bobberY
    )
    ctx.stroke()

    if (phase === 'WAITING_BITE' || phase === 'BITE_ALERT') {
      const ripplePhase = (t * (phase === 'BITE_ALERT' ? 3.4 : 1.1)) % 1
      ctx.strokeStyle =
        phase === 'BITE_ALERT'
          ? `rgba(253, 224, 71, ${1 - ripplePhase})`
          : `rgba(255, 255, 255, ${0.5 * (1 - ripplePhase)})`
      ctx.lineWidth = phase === 'BITE_ALERT' ? 2.6 : 1.4
      ctx.beginPath()
      ctx.ellipse(
        bobberX,
        waterlineY + 2,
        10 + ripplePhase * 32,
        3 + ripplePhase * 9,
        0,
        0,
        Math.PI * 2
      )
      ctx.stroke()
    }

    ctx.fillStyle = phase === 'BITE_ALERT' ? '#facc15' : '#ef4444'
    ctx.strokeStyle = OUTLINE
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(bobberX, bobberY, 6.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(bobberX, bobberY + 2.5, 5, 0, Math.PI)
    ctx.fill()

    const hookY = waterlineY + (hookDepth / MAX_DEPTH_METERS) * UNDERWATER_DEPTH_PX
    const hookX =
      phase === 'REELING'
        ? bobberX + Math.sin(t * 11) * 20
        : bobberX + Math.sin(t * 2.1) * 4

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(bobberX, bobberY + 4)
    ctx.quadraticCurveTo((bobberX + hookX) * 0.5, (bobberY + hookY) * 0.5, hookX, hookY)
    ctx.stroke()

    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(hookX, hookY + 4, 4, 0, Math.PI)
    ctx.stroke()
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath()
    ctx.arc(hookX, hookY, 4.2, 0, Math.PI * 2)
    ctx.fill()

    if (phase === 'BITE_ALERT' || phase === 'REELING') {
      const isApex = hookedTier === 'apex'
      const fx = phase === 'BITE_ALERT' ? hookX + 16 : hookX
      const fy = hookY + 4
      ctx.save()
      ctx.translate(fx, fy)
      ctx.rotate(phase === 'REELING' ? Math.sin(t * 12) * 0.28 : 0)
      ctx.fillStyle = isApex
        ? isKub
          ? 'rgba(52, 211, 153, 0.94)'
          : 'rgba(192, 132, 252, 0.96)'
        : 'rgba(15, 23, 42, 0.88)'
      ctx.beginPath()
      ctx.ellipse(0, 0, isApex ? 24 : 16, isApex ? 10 : 7.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-14, 0)
      ctx.lineTo(-26, -7)
      ctx.lineTo(-26, 7)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
  }

  ctx.restore()
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}
