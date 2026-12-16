import { FISH_BY_ID, getZoneFish } from '../data/fish'
import type { ZoneId } from '../types/game'

const decodedImageCache = new Map<string, HTMLImageElement>()
const inflightCache = new Map<string, Promise<HTMLImageElement | null>>()

export function preloadSkinUrl(src: string | undefined): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null)

  const cached = decodedImageCache.get(src)
  if (cached) return Promise.resolve(cached)

  const inflight = inflightCache.get(src)
  if (inflight) return inflight

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image()
    img.decoding = 'async'

    const finishSuccess = () => {
      decodedImageCache.set(src, img)
      inflightCache.delete(src)
      resolve(img)
    }

    const finishError = () => {
      inflightCache.delete(src)
      resolve(null)
    }

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finishSuccess, finishSuccess)
      } else {
        finishSuccess()
      }
    }
    img.onerror = finishError
    img.src = src

    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img.decode().then(finishSuccess, finishSuccess)
      } else {
        finishSuccess()
      }
    }
  })

  inflightCache.set(src, promise)
  return promise
}

export function preloadSpeciesSkin(speciesId: string): Promise<HTMLImageElement | null> {
  return preloadSkinUrl(FISH_BY_ID[speciesId]?.skinSrc)
}

export function preloadZoneSkins(zoneId: ZoneId): void {
  for (const fish of getZoneFish(zoneId)) {
    if (fish.skinSrc) {
      void preloadSkinUrl(fish.skinSrc)
    }
  }
}

export function getCachedSkinImage(
  speciesId: string | null | undefined
): HTMLImageElement | null {
  if (!speciesId) return null
  const src = FISH_BY_ID[speciesId]?.skinSrc
  return src ? (decodedImageCache.get(src) ?? null) : null
}
