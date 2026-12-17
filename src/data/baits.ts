import type { BaitConfig, BaitId } from '../types/game'

export const BAITS: Record<BaitId, BaitConfig> = {
  basic: {
    id: 'basic',
    name: 'Basic Bait',
    thaiName: 'เหยื่อพื้นฐาน',
    costGold: 5,
    description: 'เหยื่อมาตรฐานสำหรับเริ่มต้น หากเงินและเหยื่อหมดระบบแจกฟรีให้ 1 ชิ้น',
    luckAdd: 0,
    rollSpeedMultiplier: 1.0,
    shinyMultiplier: 1.0,
  },
  speed: {
    id: 'speed',
    name: 'Quick Bait',
    thaiName: 'เหยื่อเร่งสปีด',
    costGold: 15,
    description: 'เหยื่อน้ำหนักเบา จมไวและเรียกปลามากินเบ็ดเร็วขึ้น',
    luckAdd: 0.25,
    rollSpeedMultiplier: 1.75,
    shinyMultiplier: 1.0,
  },
  rare: {
    id: 'rare',
    name: 'Lucky Bait',
    thaiName: 'เหยื่อนำโชค',
    costGold: 45,
    description: 'เหยื่อกลิ่นหอมพิเศษ ดึงดูดปลาหายากและปลาไชนี่ได้ดีขึ้น',
    luckAdd: 1.5,
    rollSpeedMultiplier: 1.1,
    shinyMultiplier: 1.15,
  },
  epic: {
    id: 'epic',
    name: 'Fortune Bait',
    thaiName: 'เหยื่อมหาโชค',
    costGold: 150,
    description: 'เหยื่อชั้นเลิศสำหรับล่านักล่าใต้ทะเลลึกและปลาระดับสูง',
    luckAdd: 5.0,
    rollSpeedMultiplier: 1.2,
    shinyMultiplier: 1.35,
  },
  'kub-sol': {
    id: 'kub-sol',
    name: 'KUB·SOL Heavenly Bait',
    thaiName: 'เหยื่อเทพ KUB·SOL',
    costGold: 500,
    description: 'เหยื่อระดับตำนาน พลังดึงดูดสูงสุดสำหรับล่าปลาเทพแห่ง KUB และ SOL',
    luckAdd: 25.0,
    rollSpeedMultiplier: 1.25,
    shinyMultiplier: 2.0,
    phase2Hook: 'ซื้อบนเชน KUB ด้วย 0.1 USDT',
  },
}

export const BAIT_LIST: BaitConfig[] = [
  BAITS.basic,
  BAITS.speed,
  BAITS.rare,
  BAITS.epic,
  BAITS['kub-sol'],
]
