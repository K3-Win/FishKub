import { FERRY_BOAT_DOCK_X, WATER_START_X, WORLD_WIDTH } from '../data/world'
import {
  drawHorizontalThreeSlice,
  drawTrimmedSpriteBottomCenter,
  getWorldAsset,
} from '../engine/worldAssets'
import type { ZoneId } from '../types/game'

export interface FerryAnimationState {
  active: boolean
  progress: number
  targetZone: ZoneId
}

export const OUTLINE = '#231107'

export function getFerryBoatPosition(ferryAnim: FerryAnimationState | null): {
  boatX: number
  sailDir: 'left' | 'right'
} {
  const dockBoatX = FERRY_BOAT_DOCK_X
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

export function drawOutlinedRect(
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

export function drawShadedCloud(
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

export function drawPierPilings(
  ctx: CanvasRenderingContext2D,
  dockTopY: number,
  waterlineY: number,
  isKub: boolean
) {
  ctx.save()
  const pilingAsset = getWorldAsset('pier-piling')
  const pilingHeight = 135
  for (let px = 45; px <= WATER_START_X - 15; px += 85) {
    if (pilingAsset) {
      const targetH = 144
      const drawW = targetH * (pilingAsset.trim.sw / Math.max(1, pilingAsset.trim.sh))
      // Anchor vertical post near px (brace sits on right side of sprite)
      const postCenterX = px + drawW * 0.16
      drawTrimmedSpriteBottomCenter(ctx, pilingAsset, postCenterX, dockTopY + 8 + targetH, targetH)

      const subY = waterlineY + 1
      const subH = dockTopY + 8 + targetH - subY
      if (subH > 0) {
        ctx.fillStyle = isKub ? 'rgba(15, 118, 110, 0.34)' : 'rgba(25, 84, 156, 0.34)'
        ctx.fillRect(px - 4, subY, Math.max(18, drawW * 0.4), subH)
      }
    } else {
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

export function drawBoardwalkDeck(
  ctx: CanvasRenderingContext2D,
  dockTopY: number,
  isKub: boolean,
  t: number
) {
  ctx.save()
  const deckAsset = getWorldAsset('pier-deck-tile')
  if (deckAsset) {
    const { sx, sy, sw, sh } = deckAsset.trim
    const deckHeight = 20
    const tileW = Math.max(40, deckHeight * (sw / Math.max(1, sh)))
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, dockTopY - 4, WATER_START_X, deckHeight + 6)
    ctx.clip()
    for (let dx = 0; dx < WATER_START_X; dx += tileW - 1) {
      ctx.drawImage(deckAsset.img, sx, sy, sw, sh, dx, dockTopY - 2, tileW, deckHeight)
    }
    ctx.fillStyle = '#3a1c0a'
    ctx.fillRect(0, dockTopY + deckHeight - 3, WATER_START_X, 2)
    ctx.restore()
  } else {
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
  }

  const lanternAsset = getWorldAsset('pier-lantern')
  for (let px = 60; px <= WATER_START_X - 30; px += 170) {
    if (lanternAsset) {
      const pulse = 0.22 + 0.08 * Math.sin(t * 2.2 + px)
      const lx = px + 8
      const ly = dockTopY - 38
      ctx.fillStyle = isKub
        ? `rgba(253, 224, 71, ${pulse})`
        : `rgba(103, 232, 249, ${pulse})`
      ctx.beginPath()
      ctx.arc(lx, ly, 22, 0, Math.PI * 2)
      ctx.fill()
      drawTrimmedSpriteBottomCenter(ctx, lanternAsset, px, dockTopY + 1, 62)
    } else {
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
  }
  ctx.restore()
}

export function drawKelp(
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

export function drawParchmentPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string
) {
  ctx.save()
  ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif'
  const textW = ctx.measureText(text).width
  const boxW = Math.round(textW + 26)
  const boxH = 29
  const rx = Math.round(Math.max(12, Math.min(WORLD_WIDTH - boxW - 12, x - boxW / 2)))
  const ry = Math.round(y)

  const signAsset = getWorldAsset('sign-parchment')
  if (signAsset) {
    ctx.save()
    ctx.shadowColor = 'rgba(20, 10, 4, 0.45)'
    ctx.shadowBlur = 6
    ctx.shadowOffsetY = 2
    drawHorizontalThreeSlice(ctx, signAsset, rx, ry, boxW, boxH)
    ctx.restore()
  } else {
    ctx.fillStyle = '#3a1c0a'
    roundRect(ctx, rx + 2, ry + 2, boxW, boxH, 5)
    ctx.fill()

    ctx.fillStyle = '#faeccb'
    ctx.strokeStyle = OUTLINE
    ctx.lineWidth = 2
    roundRect(ctx, rx, ry, boxW, boxH, 5)
    ctx.fill()
    ctx.stroke()
  }

  ctx.fillStyle = '#3b1e0a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, rx + boxW / 2, ry + boxH / 2 + 0.5)
  ctx.restore()
}

export function drawShopSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  highlighted: boolean
) {
  ctx.save()
  ctx.font = '800 11px ui-sans-serif, system-ui, sans-serif'
  const w = Math.round(Math.max(90, ctx.measureText(label).width + 24))
  const h = 26
  const rx = Math.round(x - w / 2)
  const ry = Math.round(y)

  const signAsset = getWorldAsset('sign-parchment')
  if (signAsset) {
    ctx.save()
    if (highlighted) {
      ctx.shadowColor = '#fde047'
      ctx.shadowBlur = 10
    } else {
      ctx.shadowColor = 'rgba(20, 10, 4, 0.35)'
      ctx.shadowBlur = 4
      ctx.shadowOffsetY = 2
    }
    drawHorizontalThreeSlice(ctx, signAsset, rx, ry, w, h)
    ctx.restore()
  } else {
    ctx.fillStyle = highlighted ? '#ffd966' : '#f7e4bc'
    ctx.strokeStyle = OUTLINE
    ctx.lineWidth = highlighted ? 2.5 : 2
    roundRect(ctx, rx, ry, w, 21, 4)
    ctx.fill()
    ctx.stroke()
  }

  ctx.fillStyle = '#3b1e0a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, x, ry + h / 2 + 0.5)
  ctx.restore()
}

export function drawOutlinedNpc(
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

export function roundRect(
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
