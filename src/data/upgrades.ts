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
  luck: {
    track: 'luck',
    name: 'Rod Luck',
    thaiName: 'โชคเบ็ดหลัก',
    unit: 'x',
    description: 'เพิ่มพลังโชคให้สุ่มเจอปลาหายากง่ายขึ้น และเพิ่มความลึกสูงสุดที่หย่อนเบ็ดได้ (ยิ่งลัคเยอะ ยิ่งลงลึก!)',
    values: [1.0, 1.5, 2.2, 3.2, 4.6, 6.5, 9.0, 12.0],
    costs: [0, 60, 160, 380, 800, 1600, 3200, 6000],
  },
  rollSpeed: {
    track: 'rollSpeed',
    name: 'Roll Speed',
    thaiName: 'ความเร็วตก',
    unit: 'x',
    description: 'เร่งความเร็วเหวี่ยงเบ็ด รอบสุ่ม และความเร็วดึงปลาขึ้นตอนสู้ปลา',
    values: [1.0, 1.25, 1.5, 1.8, 2.1, 2.4, 2.7, 3.0],
    costs: [0, 50, 130, 300, 650, 1300, 2600, 5000],
  },
  pityBonus: {
    track: 'pityBonus',
    name: '10th Bonus Luck',
    thaiName: 'โบนัสไม้ที่ 10',
    unit: 'x',
    description: 'ตัวคูณโชคพิเศษทุกๆ การเหวี่ยงครั้งที่ 10 (สไตล์ Sol’s RNG)',
    values: [2.0, 2.6, 3.3, 4.2, 5.2, 6.4, 7.8, 10.0],
    costs: [0, 80, 200, 450, 950, 1900, 3600, 6800],
  },
  shinyLuck: {
    track: 'shinyLuck',
    name: 'Shiny Luck',
    thaiName: 'โชคไชนี่',
    unit: 'x',
    description: 'เพิ่มโอกาสติดไชนี่ (พื้นฐาน 1% · เงิน x2 · 1 in N คูณ 100 เท่า)',
    values: [1.0, 1.2, 1.45, 1.75, 2.1, 2.5, 3.0, 3.5],
    costs: [0, 90, 220, 500, 1050, 2100, 4000, 7500],
  },
}

export const UPGRADE_TRACK_LIST: UpgradeTrackSpec[] = [
  UPGRADE_TRACKS.luck,
  UPGRADE_TRACKS.rollSpeed,
  UPGRADE_TRACKS.pityBonus,
  UPGRADE_TRACKS.shinyLuck,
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
    (upgrades.luck ?? 1) +
    (upgrades.rollSpeed ?? 1) +
    (upgrades.pityBonus ?? 1) +
    (upgrades.shinyLuck ?? 1)
  if (total <= 6) return { name: 'Bamboo Rod', thaiName: 'เบ็ดไม้ไผ่', color: '#d97706' }
  if (total <= 11) return { name: 'Oak Rod', thaiName: 'เบ็ดไม้โอ๊ค', color: '#f59e0b' }
  if (total <= 16) return { name: 'Steel Rod', thaiName: 'เบ็ดเหล็กกล้า', color: '#38bdf8' }
  if (total <= 22) return { name: 'Carbon Rod', thaiName: 'เบ็ดคาร์บอน', color: '#a855f7' }
  if (total <= 28) return { name: 'Golden Rod', thaiName: 'เบ็ดทองคำ', color: '#ffd700' }
  return { name: 'Abyssal KUB·SOL Rod', thaiName: 'เบ็ดเทพห้วงลึก', color: '#00d66c' }
}
