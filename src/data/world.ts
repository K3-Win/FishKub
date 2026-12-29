export const WORLD_WIDTH = 1200
export const WALK_MIN_X = 70
export const WALK_MAX_X = 835
export const PIER_FISH_X = 770
export const WATER_START_X = 845
export const PLAYER_START_X = 640
export const PLAYER_WALK_SPEED = 240
export const UNDERWATER_DEPTH_PX = 1080
export const JUMP_VELOCITY = 420
export const GRAVITY = 1280

export type LandmarkId =
  | 'ferry'
  | 'bait-shop'
  | 'rod-shop'
  | 'market'
  | 'fishing-spot'

export type ShopModalId = 'bait-shop' | 'rod-shop' | 'market'

export interface WorldLandmark {
  id: LandmarkId
  x: number
  width: number
  interactRadius: number
  walkStopX: number
  name: string
  shortLabel: string
  promptHint: string
  touchPromptHint: string
}

export const LANDMARKS: WorldLandmark[] = [
  {
    id: 'ferry',
    x: 125,
    width: 110,
    interactRadius: 70,
    walkStopX: 135,
    name: 'ท่าเรือข้ามโซน',
    shortLabel: 'เรือข้ามโซน',
    promptHint: '[E] สลับโซน KUB ↔ SOL',
    touchPromptHint: 'เรือข้ามโซน KUB ↔ SOL',
  },
  {
    id: 'bait-shop',
    x: 295,
    width: 120,
    interactRadius: 75,
    walkStopX: 295,
    name: 'ร้านเหยื่อ',
    shortLabel: 'ร้านเหยื่อ',
    promptHint: '[E] เปิดร้านเหยื่อ',
    touchPromptHint: 'ร้านเหยื่อ',
  },
  {
    id: 'rod-shop',
    x: 485,
    width: 120,
    interactRadius: 75,
    walkStopX: 485,
    name: 'ร้านช่างเบ็ด',
    shortLabel: 'ช่างเบ็ด',
    promptHint: '[E] อัปเกรดเบ็ด',
    touchPromptHint: 'ร้านช่างเบ็ด',
  },
  {
    id: 'market',
    x: 665,
    width: 115,
    interactRadius: 70,
    walkStopX: 665,
    name: 'ตลาดปลา & สมุดปลา',
    shortLabel: 'ตลาดปลา',
    promptHint: '[E] ขายปลา / สมุดปลา',
    touchPromptHint: 'ตลาดปลา & สมุดปลา',
  },
  {
    id: 'fishing-spot',
    x: 820,
    width: 75,
    interactRadius: 75,
    walkStopX: 815,
    name: 'จุดตกปลา',
    shortLabel: 'จุดตกปลา',
    promptHint: '[คลิกน้ำ / F] ตกปลา',
    touchPromptHint: 'กดค้างปุ่มตกปลา / แตะน้ำ',
  },
]

export const LANDMARK_BY_ID: Record<LandmarkId, WorldLandmark> = Object.fromEntries(
  LANDMARKS.map((lm) => [lm.id, lm])
) as Record<LandmarkId, WorldLandmark>

export const CAST_TARGET_X = WATER_START_X + 165
export const FERRY_BOAT_DOCK_X = LANDMARK_BY_ID.ferry.x - 20

export function findNearbyLandmark(playerX: number): WorldLandmark | null {
  if (playerX >= PIER_FISH_X) {
    return LANDMARK_BY_ID['fishing-spot']
  }

  let best: WorldLandmark | null = null
  let bestDist = Infinity
  for (const lm of LANDMARKS) {
    if (lm.id === 'fishing-spot') continue
    const dist = Math.abs(playerX - lm.x)
    if (dist <= lm.interactRadius && dist < bestDist) {
      best = lm
      bestDist = dist
    }
  }
  return best
}

export function findLandmarkAtWorldX(worldX: number): WorldLandmark | null {
  for (const lm of LANDMARKS) {
    if (Math.abs(worldX - lm.x) <= lm.width / 2 + 10) {
      return lm
    }
  }
  return null
}

export function findLandmarkAtWorldPoint(
  worldX: number,
  worldY: number,
  dockTopY: number
): WorldLandmark | null {
  for (const lm of LANDMARKS) {
    const halfW = lm.width / 2
    if (Math.abs(worldX - lm.x) > halfW) continue
    const topY = lm.id === 'fishing-spot' ? dockTopY - 115 : dockTopY - 148
    const bottomY = lm.id === 'ferry' ? dockTopY + 34 : dockTopY + 8
    if (worldY >= topY && worldY <= bottomY) {
      return lm
    }
  }
  return null
}
