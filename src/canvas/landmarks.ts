import { drawTrimmedSpriteBottomCenter, getWorldAsset } from '../engine/worldAssets'
import {
  drawOutlinedNpc,
  drawOutlinedRect,
  drawShopSign,
  OUTLINE,
  roundRect,
} from './primitives'

export function drawFerryLandmark(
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

  const ferryAsset = getWorldAsset('ferry-boat')
  const captainAsset = getWorldAsset('npc-captain')
  if (ferryAsset) {
    drawShopSign(ctx, dockX, dockTopY - 122, 'เรือข้ามโซน', highlighted)
    drawTrimmedSpriteBottomCenter(ctx, ferryAsset, boatX, hullY + 11, 104, {
      flipX: sailDir === 'left',
      glowColor: highlighted ? '#fde047' : undefined,
      glowBlur: 14,
    })
    if (captainAsset) {
      drawTrimmedSpriteBottomCenter(
        ctx,
        captainAsset,
        boatX + (sailDir === 'left' ? 26 : -26),
        hullY - 13,
        48,
        {
          flipX: sailDir === 'left',
          glowColor: highlighted ? '#fde047' : undefined,
          glowBlur: 10,
        }
      )
    }
  } else {
    drawShopSign(ctx, dockX, dockTopY - 96, 'เรือข้ามโซน', highlighted)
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
  }

  ctx.restore()
}

export function drawBaitShopLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  highlighted: boolean
) {
  ctx.save()
  const asset = getWorldAsset('bait-shop')
  const sellerAsset = getWorldAsset('npc-bait-seller')
  if (asset) {
    drawTrimmedSpriteBottomCenter(ctx, asset, x, dockTopY + 2, 102, {
      glowColor: highlighted ? '#fde047' : undefined,
      glowBlur: 14,
    })
    if (sellerAsset) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x - 42, dockTopY - 82, 84, 47)
      ctx.clip()
      drawTrimmedSpriteBottomCenter(ctx, sellerAsset, x - 6, dockTopY - 16, 52)
      ctx.restore()
    }
    drawShopSign(ctx, x, dockTopY - 126, 'ร้านเหยื่อ', highlighted)
    ctx.restore()
    return
  }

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

export function drawRodShopLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  t: number,
  highlighted: boolean
) {
  ctx.save()
  const smokeOffset = (t * 14) % 24
  const asset = getWorldAsset('rod-shop')
  const smithAsset = getWorldAsset('npc-rod-smith')
  if (asset) {
    ctx.fillStyle = `rgba(241, 245, 249, ${0.65 - smokeOffset / 40})`
    ctx.beginPath()
    ctx.arc(x + 30, dockTopY - 114 - smokeOffset, 5 + smokeOffset * 0.2, 0, Math.PI * 2)
    ctx.fill()
    drawTrimmedSpriteBottomCenter(ctx, asset, x, dockTopY + 2, 112, {
      glowColor: highlighted ? '#fde047' : undefined,
      glowBlur: 14,
    })
    if (smithAsset) {
      drawTrimmedSpriteBottomCenter(ctx, smithAsset, x + 13, dockTopY, 48, {
        glowColor: highlighted ? '#fde047' : undefined,
        glowBlur: 8,
      })
    }
    drawShopSign(ctx, x, dockTopY - 138, 'ร้านช่างเบ็ด', highlighted)
    ctx.restore()
    return
  }

  drawOutlinedRect(ctx, x + 22, dockTopY - 96, 12, 26, '#475569', 2)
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

export function drawMarketLandmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  highlighted: boolean
) {
  ctx.save()
  const asset = getWorldAsset('fish-market')
  const merchantAsset = getWorldAsset('npc-fish-merchant')
  if (asset) {
    drawTrimmedSpriteBottomCenter(ctx, asset, x, dockTopY + 2, 102, {
      glowColor: highlighted ? '#fde047' : undefined,
      glowBlur: 14,
    })
    if (merchantAsset) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x - 42, dockTopY - 82, 84, 48)
      ctx.clip()
      drawTrimmedSpriteBottomCenter(ctx, merchantAsset, x, dockTopY - 14, 54)
      ctx.restore()
    }
    drawShopSign(ctx, x, dockTopY - 126, 'ตลาดปลา', highlighted)
    ctx.restore()
    return
  }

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

export function drawFishingSpotMarker(
  ctx: CanvasRenderingContext2D,
  x: number,
  dockTopY: number,
  isKub: boolean,
  t: number,
  highlighted: boolean
) {
  ctx.save()
  const asset = getWorldAsset('fishing-spot-marker')
  if (asset) {
    const bob = Math.sin(t * 3.5) * 2.5
    drawTrimmedSpriteBottomCenter(
      ctx,
      asset,
      x,
      dockTopY + 5 + bob,
      highlighted ? 50 : 44,
      {
        glowColor: highlighted ? (isKub ? '#fde047' : '#c084fc') : undefined,
        glowBlur: 12,
      }
    )
    drawShopSign(ctx, x, dockTopY - 70, 'จุดตกปลา', highlighted)
    ctx.restore()
    return
  }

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
