import type { BaitConfig, BaitId } from '../types/game'

export const BAITS: Record<BaitId, BaitConfig> = {
  basic: {
    id: 'basic',
    name: 'Basic Bait',
    thaiName: 'เหยื่อพื้นฐาน',
    costGold: 5,
    description: 'ไม่มีโบนัสพิเศษ (แจกฟรี 1 ชิ้นถ้า Gold < 5 และเหยื่อหมด)',
    biteTimeMultiplier: 1.0,
  },
  speed: {
    id: 'speed',
    name: 'Speed Bait',
    thaiName: 'เหยื่อเร่งด่วน',
    costGold: 15,
    description: 'ลดเวลารอปลากินลง 30% (เหลือ ~2–4 วินาที)',
    biteTimeMultiplier: 0.7,
  },
  rare: {
    id: 'rare',
    name: 'Rare Bait',
    thaiName: 'เหยื่อล่อ Rare',
    costGold: 20,
    description: 'เพิ่มโอกาสติด Rare ขึ้นไปอีก +15% (ดึงจาก Common)',
    biteTimeMultiplier: 1.0,
  },
  epic: {
    id: 'epic',
    name: 'Epic Bait',
    thaiName: 'เหยื่อล่อ Epic',
    costGold: 35,
    description: 'เพิ่มโอกาสติด Epic ขึ้นไปอีก +12% (ดึงจาก Common/Uncommon)',
    biteTimeMultiplier: 1.0,
  },
  'kub-sol': {
    id: 'kub-sol',
    name: 'KUB·SOL Bait',
    thaiName: 'เหยื่อเทพ KUB·SOL',
    costGold: 50,
    description: 'เพิ่มโอกาสติดปลา KUB / SOL เป็น 5% ทันทีใน Phase 1',
    biteTimeMultiplier: 1.0,
    phase2Hook: 'Phase 2: ซื้อด้วย 0.1 USDT (+250 Bonus)',
  },
}

export const BAIT_LIST: BaitConfig[] = [
  BAITS.basic,
  BAITS.speed,
  BAITS.rare,
  BAITS.epic,
  BAITS['kub-sol'],
]
