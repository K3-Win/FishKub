import type { RodTrack, RodUpgrades } from '../types/game'

export const MAX_UPGRADE_LEVEL = 8

export interface UpgradeTrackSpec {
  track: RodTrack
  name: string
  thaiName: string
  unit: string
  description: string
  values: number[]
  costs: number[]
}

export const UPGRADE_TRACKS: Record<RodTrack, UpgradeTrackSpec> = {
  depth: {
    track: 'depth',
    name: 'Max Depth',
    thaiName: 'ความลึกสูงสุด',
    unit: 'm',
    description: 'เหวี่ยงลึกสุดถึง 100m เพื่อเปิดโซนน้ำลึก 6 ระดับ',
    values: [10, 20, 30, 45, 60, 75, 90, 100],
    costs: [0, 30, 80, 180, 350, 600, 950, 1400],
  },
  safeZone: {
    track: 'safeZone',
    name: 'Safe Zone',
    thaiName: 'ขนาดแถบตึง',
    unit: '%',
    description: 'ขยายแถบ Safe Zone ตอนสู้ปลาให้เลี้ยงง่ายขึ้น',
    values: [20, 24, 28, 32, 36, 40, 44, 48],
    costs: [0, 30, 80, 180, 350, 600, 950, 1400],
  },
  reelSpeed: {
    track: 'reelSpeed',
    name: 'Reel Speed',
    thaiName: 'ความเร็วดึง',
    unit: 'x',
    description: 'เร่งความเร็วหลอดจับปลาให้ดึงปลาตัวใหญ่ขึ้นไวขึ้น',
    values: [1.0, 1.18, 1.36, 1.55, 1.75, 1.95, 2.2, 2.5],
    costs: [0, 30, 80, 180, 350, 600, 950, 1400],
  },
  luck: {
    track: 'luck',
    name: 'Rod Luck',
    thaiName: 'โชคเบ็ด',
    unit: '%',
    description: 'เพิ่มโอกาสเจอปลา Rare, Epic, Legendary และ KUB/SOL',
    values: [0, 3, 6, 10, 14, 18, 23, 30],
    costs: [0, 40, 100, 220, 420, 700, 1100, 1600],
  },
}

export const UPGRADE_TRACK_LIST: UpgradeTrackSpec[] = [
  UPGRADE_TRACKS.depth,
  UPGRADE_TRACKS.safeZone,
  UPGRADE_TRACKS.reelSpeed,
  UPGRADE_TRACKS.luck,
]

export function getUpgradeValue(track: RodTrack, level: number): number {
  const idx = Math.max(0, Math.min(MAX_UPGRADE_LEVEL - 1, level - 1))
  return UPGRADE_TRACKS[track].values[idx]
}

export function getNextUpgradeCost(track: RodTrack, level: number): number | null {
  if (level >= MAX_UPGRADE_LEVEL) return null
  return UPGRADE_TRACKS[track].costs[level]
}

export interface RodTierInfo {
  name: string
  thaiName: string
  color: string
}

export function getRodTierInfo(upgrades: RodUpgrades): RodTierInfo {
  const total =
    upgrades.depth + upgrades.safeZone + upgrades.reelSpeed + (upgrades.luck ?? 1)
  if (total <= 6) return { name: 'Bamboo Rod', thaiName: 'เบ็ดไม้ไผ่', color: '#d97706' }
  if (total <= 11) return { name: 'Oak Rod', thaiName: 'เบ็ดไม้โอ๊ค', color: '#f59e0b' }
  if (total <= 16) return { name: 'Steel Rod', thaiName: 'เบ็ดเหล็กกล้า', color: '#38bdf8' }
  if (total <= 22) return { name: 'Carbon Rod', thaiName: 'เบ็ดคาร์บอน', color: '#a855f7' }
  if (total <= 28) return { name: 'Golden Rod', thaiName: 'เบ็ดทองคำ', color: '#ffd700' }
  return { name: 'Abyssal KUB·SOL Rod', thaiName: 'เบ็ดเทพห้วงลึก', color: '#00d66c' }
}
