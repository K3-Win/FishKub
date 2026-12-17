import { DEPTH_BALANCE } from '../data/balance'
import { CAST_TARGET_X, UNDERWATER_DEPTH_PX } from '../data/world'
import { getCachedSkinImage } from '../engine/skinPreloader'
import { drawTrimmedSpriteBottomCenter, getWorldAsset } from '../engine/worldAssets'
import type { FishingPhase, RarityTier } from '../types/game'
import { drawOutlinedRect, OUTLINE } from './primitives'

export function drawPlayerAndFishing(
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

  const playerAsset = getWorldAsset('player-idle')
  if (playerAsset) {
    ctx.save()
    if (isWalking && !isJumping) {
      ctx.translate(playerX, baseFootY + bobY + 1)
      ctx.rotate(Math.sin(t * 14) * 0.05)
      drawTrimmedSpriteBottomCenter(ctx, playerAsset, 0, 0, 56, {
        flipX: facing === 'left',
      })
    } else {
      drawTrimmedSpriteBottomCenter(ctx, playerAsset, playerX, baseFootY + bobY + 1, 56, {
        flipX: facing === 'left',
      })
    }
    ctx.restore()
  } else {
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
  }

  const handX = playerX + dir * (playerAsset ? 13 : 7)
  const handY = baseFootY - 21 + bobY
  const lineInWater = phase === 'ROLLING' || phase === 'REELING'

  let rodTipX = handX + dir * 24
  let rodTipY = handY - 44
  if (phase === 'CHARGING') {
    rodTipX = handX - 18 - chargeRatio * 22
    rodTipY = handY - 52 + chargeRatio * 10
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
        ? 6 + (tension / 100) * 18 + Math.sin(t * 22) * 3
        : 8 + Math.sin(t * 10) * 4
    rodTipX = handX + 70
    rodTipY = handY - 46 + bend
  }

  if (phase === 'CHARGING') {
    const isDeepGlow = chargeRatio >= DEPTH_BALANCE.deepBonusThresholdRatio
    const glowRadius = 10 + chargeRatio * 14
    const chargeGlow = ctx.createRadialGradient(
      rodTipX,
      rodTipY,
      2,
      rodTipX,
      rodTipY,
      glowRadius
    )
    chargeGlow.addColorStop(
      0,
      isDeepGlow ? 'rgba(253, 224, 71, 0.95)' : 'rgba(56, 189, 248, 0.9)'
    )
    chargeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = chargeGlow
    ctx.beginPath()
    ctx.arc(rodTipX, rodTipY, glowRadius, 0, Math.PI * 2)
    ctx.fill()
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

  const targetWaterX = CAST_TARGET_X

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

  if (phase === 'CAUGHT_ANIM') {
    const p = Math.max(0, Math.min(1, catchAnimProgress))
    const endX = playerX + 18
    const endY = dockTopY - 48
    const fx = targetWaterX + (endX - targetWaterX) * p
    const linearY = waterlineY + (endY - waterlineY) * p
    const arcY = linearY - Math.sin(p * Math.PI) * 118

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
    if (isHighTier || hookedIsShiny) {
      ctx.fillStyle = hookedIsShiny ? 'rgba(255, 215, 0, 0.58)' : auraColor
      ctx.beginPath()
      ctx.arc(0, 0, isApex || hookedIsShiny ? 32 : 22, 0, Math.PI * 2)
      ctx.fill()
    }
    const cachedImg = getCachedSkinImage(hookedSpeciesId)
    if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
      const maxBox = isApex ? 68 : 54
      const ratio = cachedImg.naturalWidth / cachedImg.naturalHeight
      const drawW = ratio >= 1 ? maxBox : maxBox * ratio
      const drawH = ratio >= 1 ? maxBox / ratio : maxBox
      ctx.drawImage(cachedImg, -drawW / 2, -drawH / 2, drawW, drawH)
    } else {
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
    }
    if (hookedIsShiny) {
      for (let i = 0; i < 5; i++) {
        const ang = t * 5 + (i * Math.PI * 2) / 5
        const dist = 24 + Math.sin(t * 9 + i) * 5
        const sx = Math.cos(ang) * dist
        const sy = Math.sin(ang) * dist * 0.72
        const r = 4.5 + Math.sin(t * 12 + i) * 1.5
        ctx.fillStyle = i % 2 === 0 ? '#FFD700' : '#fef08a'
        ctx.beginPath()
        ctx.moveTo(sx, sy - r)
        ctx.lineTo(sx + r * 0.35, sy - r * 0.35)
        ctx.lineTo(sx + r, sy)
        ctx.lineTo(sx + r * 0.35, sy + r * 0.35)
        ctx.lineTo(sx, sy + r)
        ctx.lineTo(sx - r * 0.35, sy + r * 0.35)
        ctx.lineTo(sx - r, sy)
        ctx.lineTo(sx - r * 0.35, sy - r * 0.35)
        ctx.closePath()
        ctx.fill()
      }
    }
    ctx.restore()
  }

  if (lineInWater) {
    const isReeling = phase === 'REELING'
    const bobberX = isReeling
      ? targetWaterX + Math.sin(t * 22) * 14 + ((tension - 50) / 50) * 10
      : targetWaterX + Math.sin(t * 14) * 5
    const bobberY = isReeling
      ? waterlineY + 12 + Math.sin(t * 26) * 5
      : waterlineY + 6 + Math.sin(t * 20) * 4

    ctx.strokeStyle = isReeling ? 'rgba(254, 240, 138, 0.92)' : 'rgba(255, 255, 255, 0.84)'
    ctx.lineWidth = isReeling ? 2 : 1.5
    ctx.beginPath()
    ctx.moveTo(rodTipX, rodTipY)
    if (isReeling) {
      ctx.lineTo(bobberX, bobberY)
    } else {
      ctx.quadraticCurveTo(
        (rodTipX + bobberX) * 0.5,
        Math.max(rodTipY, bobberY) + 14,
        bobberX,
        bobberY
      )
    }
    ctx.stroke()

    const ripplePhase = (t * (isReeling ? 3.8 : 2.4)) % 1
    ctx.strokeStyle = isReeling
      ? `rgba(248, 113, 113, ${0.85 * (1 - ripplePhase)})`
      : `rgba(253, 224, 71, ${0.85 * (1 - ripplePhase)})`
    ctx.lineWidth = isReeling ? 2.5 : 2
    ctx.beginPath()
    ctx.ellipse(
      bobberX,
      waterlineY + 2,
      12 + ripplePhase * (isReeling ? 44 : 34),
      3.5 + ripplePhase * 10,
      0,
      0,
      Math.PI * 2
    )
    ctx.stroke()

    ctx.fillStyle = isReeling ? '#ef4444' : '#facc15'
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

    const depthFrac = Math.max(
      0,
      Math.min(1, currentHookDepthMeters / DEPTH_BALANCE.maxDepthMeters)
    )
    const baseHookY = waterlineY + 38 + depthFrac * (UNDERWATER_DEPTH_PX - 95)
    const hookY = isReeling
      ? baseHookY + Math.sin(t * 9) * 10
      : baseHookY + Math.sin(t * 5) * 6
    const hookX = isReeling
      ? bobberX + Math.cos(t * 12) * 18
      : bobberX + Math.sin(t * 8) * 10
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(bobberX, bobberY + 4)
    ctx.quadraticCurveTo((bobberX + hookX) * 0.5, (bobberY + hookY) * 0.5, hookX, hookY)
    ctx.stroke()

    if (isReeling) {
      const swimDir = Math.sin(t * 12) >= 0 ? -1 : 1
      ctx.save()
      ctx.translate(hookX, hookY)
      ctx.scale(swimDir, 1)

      if (hookedIsShiny) {
        const shinyGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30)
        shinyGlow.addColorStop(0, 'rgba(255, 215, 0, 0.75)')
        shinyGlow.addColorStop(1, 'rgba(255, 215, 0, 0)')
        ctx.fillStyle = shinyGlow
        ctx.beginPath()
        ctx.arc(0, 0, 30, 0, Math.PI * 2)
        ctx.fill()
      } else if (hookedTier === 'apex') {
        const apexGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30)
        apexGlow.addColorStop(
          0,
          isKub ? 'rgba(0, 214, 108, 0.65)' : 'rgba(153, 69, 255, 0.65)'
        )
        apexGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
        ctx.fillStyle = apexGlow
        ctx.beginPath()
        ctx.arc(0, 0, 30, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.fillStyle = hookedIsShiny
        ? '#fde047'
        : hookedColor ?? 'rgba(15, 23, 42, 0.78)'
      ctx.globalAlpha = 0.85
      ctx.beginPath()
      ctx.ellipse(-6, 0, 16, 7.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-20, 0)
      ctx.lineTo(-29, -7)
      ctx.lineTo(-29, 7)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    } else {
      ctx.fillStyle = '#fbbf24'
      ctx.beginPath()
      ctx.arc(hookX, hookY, 4.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.restore()
}
