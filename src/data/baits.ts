import type { BaitConfig, BaitId } from '../types/game'

export const BAITS: Record<BaitId, BaitConfig> = {
  basic: {
    id: 'basic',
    name: 'Basic Bait',
    thaiName: 'เหยื่อพื้นฐาน',
    costGold: 5,
    description: 'เหยื่อมาตรฐาน ไม่มีโบนัสพิเศษ (แจกฟรี 1 ชิ้นเมื่อ Gold < 5 และเหยื่อหมด)',
    luckAdd: 0,
    rollSpeedMultiplier: 1.0,
    shinyMultiplier: 1.0,
  },
  speed: {
    id: 'speed',
    name: 'Quick Bait',
    thaiName: 'เหยื่อเร่งสปีด',
    costGold: 15,
    description: 'เร่งสปีดสุ่มปลา 1.75x + โชค +0.25x เหมาะกับการฟาร์ม Bonus ไม้ที่ 10',
    luckAdd: 0.25,
    rollSpeedMultiplier: 1.75,
    shinyMultiplier: 1.0,
  },
  rare: {
    id: 'rare',
    name: 'Lucky Bait',
    thaiName: 'เหยื่อนำโชค',
    costGold: 45,
    description: 'บวก Luck +1.5x · Speed 1.1x · Shiny 1.15x ลุ้นปลา Uncommon/Rare ง่ายขึ้น',
    luckAdd: 1.5,
    rollSpeedMultiplier: 1.1,
    shinyMultiplier: 1.15,
  },
  epic: {
    id: 'epic',
    name: 'Fortune Bait',
    thaiName: 'เหยื่อมหาโชค',
    costGold: 150,
    description: 'บวก Luck +5.0x · Speed 1.2x · Shiny 1.35x เจาะปลา Epic/Legendary',
    luckAdd: 5.0,
    rollSpeedMultiplier: 1.2,
    shinyMultiplier: 1.35,
  },
  'kub-sol': {
    id: 'kub-sol',
    name: 'KUB·SOL Heavenly Bait',
    thaiName: 'เหยื่อเทพ KUB·SOL',
    costGold: 500,
    description: 'ระดับ Heavenly Potion! บวก Luck +25.0x · Speed 1.25x · Shiny 2.0x',
    luckAdd: 25.0,
    rollSpeedMultiplier: 1.25,
    shinyMultiplier: 2.0,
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
