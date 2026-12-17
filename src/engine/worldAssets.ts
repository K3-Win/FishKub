export interface TrimRect {
  sx: number
  sy: number
  sw: number
  sh: number
}

export interface LoadedWorldAsset {
  img: HTMLImageElement
  trim: TrimRect
}

const WORLD_ASSET_MODULES = import.meta.glob<string>('../assets/world/*.png', {
  eager: true,
  import: 'default',
})

const WORLD_ASSET_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(WORLD_ASSET_MODULES).flatMap(([filePath, url]) => {
    const match = filePath.match(/\/([^/]+)\.png$/)
    return match ? [[match[1], url]] : []
  })
)

const loadedAssets = new Map<string, LoadedWorldAsset>()
let preloaded = false

function computeOpaqueBounds(img: HTMLImageElement): TrimRect {
  const w = img.naturalWidth
  const h = img.naturalHeight
  const fallback: TrimRect = { sx: 0, sy: 0, sw: w, sh: h }
  if (w <= 0 || h <= 0) return fallback

  try {
    const offscreen = document.createElement('canvas')
    offscreen.width = w
    offscreen.height = h
    const octx = offscreen.getContext('2d')
    if (!octx) return fallback

    octx.drawImage(img, 0, 0)
    const { data } = octx.getImageData(0, 0, w, h)

    let minX = w
    let minY = h
    let maxX = -1
    let maxY = -1

    for (let y = 0; y < h; y++) {
      const rowOffset = y * w * 4
      for (let x = 0; x < w; x++) {
        if (data[rowOffset + x * 4 + 3] > 10) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }

    if (maxX < minX || maxY < minY) return fallback
    return {
      sx: minX,
      sy: minY,
      sw: maxX - minX + 1,
      sh: maxY - minY + 1,
    }
  } catch {
    return fallback
  }
}

export function preloadWorldAssets(): void {
  if (preloaded) return
  preloaded = true

  for (const [key, url] of Object.entries(WORLD_ASSET_URLS)) {
    const img = new Image()
    img.decoding = 'async'

    const register = () => {
      if (!loadedAssets.has(key) && img.naturalWidth > 0) {
        loadedAssets.set(key, {
          img,
          trim: computeOpaqueBounds(img),
        })
      }
    }

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(register, register)
      } else {
        register()
      }
    }
    img.src = url

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img.decode().then(register, register)
      } else {
        register()
      }
    }
  }
}

export function getWorldAsset(key: string): LoadedWorldAsset | null {
  return loadedAssets.get(key) ?? null
}

export function drawTrimmedSpriteBottomCenter(
  ctx: CanvasRenderingContext2D,
  asset: LoadedWorldAsset,
  centerX: number,
  bottomY: number,
  targetHeight: number,
  opts?: {
    flipX?: boolean
    glowColor?: string
    glowBlur?: number
  }
): { width: number; height: number } {
  const { sx, sy, sw, sh } = asset.trim
  const drawW = targetHeight * (sw / Math.max(1, sh))
  const drawH = targetHeight

  ctx.save()
  ctx.translate(centerX, bottomY)
  if (opts?.flipX) {
    ctx.scale(-1, 1)
  }
  if (opts?.glowColor) {
    ctx.shadowColor = opts.glowColor
    ctx.shadowBlur = opts.glowBlur ?? 12
  }
  ctx.drawImage(asset.img, sx, sy, sw, sh, -drawW / 2, -drawH, drawW, drawH)
  ctx.restore()

  return { width: drawW, height: drawH }
}

export function drawHorizontalThreeSlice(
  ctx: CanvasRenderingContext2D,
  asset: LoadedWorldAsset,
  x: number,
  y: number,
  w: number,
  h: number,
  capFraction = 0.14
): void {
  const { sx, sy, sw, sh } = asset.trim
  const srcCapW = Math.max(1, Math.round(sw * capFraction))
  const srcMidW = Math.max(1, sw - srcCapW * 2)
  const aspectCap = h * (srcCapW / Math.max(1, sh))
  const dstCapW = Math.min(w * 0.35, Math.max(6, Math.round(aspectCap)))
  const dstMidW = Math.max(0, w - dstCapW * 2)

  ctx.drawImage(asset.img, sx, sy, srcCapW, sh, x, y, dstCapW, h)
  if (dstMidW > 0) {
    ctx.drawImage(
      asset.img,
      sx + srcCapW,
      sy,
      srcMidW,
      sh,
      x + dstCapW,
      y,
      dstMidW,
      h
    )
  }
  ctx.drawImage(
    asset.img,
    sx + sw - srcCapW,
    sy,
    srcCapW,
    sh,
    x + w - dstCapW,
    y,
    dstCapW,
    h
  )
}
