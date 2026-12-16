import type { FishSpecies, RarityTier, TierSpec, ZoneId } from '../types/game'

export const TIER_ORDER: RarityTier[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'apex',
]

export const TIER_SPECS: Record<RarityTier, TierSpec> = {
  common: {
    tier: 'common',
    minWeight: 0.3,
    maxWeight: 1.5,
    cutsceneAccent: '#a8a29e',
    safeZoneMultiplier: 1.15,
    pullStrength: 0.45,
    reelDurationSec: 2.6,
    safeZoneDriftSpeed: 0,
    safeZoneDriftRange: 0,
    progressDecayMultiplier: 0.5,
  },
  uncommon: {
    tier: 'uncommon',
    minWeight: 1.5,
    maxWeight: 4.0,
    cutsceneAccent: '#10b981',
    safeZoneMultiplier: 1.0,
    pullStrength: 0.65,
    reelDurationSec: 3.1,
    safeZoneDriftSpeed: 4,
    safeZoneDriftRange: 7,
    progressDecayMultiplier: 0.65,
  },
  rare: {
    tier: 'rare',
    minWeight: 4.0,
    maxWeight: 12.0,
    cutsceneAccent: '#38bdf8',
    safeZoneMultiplier: 0.9,
    pullStrength: 0.85,
    reelDurationSec: 3.8,
    safeZoneDriftSpeed: 8,
    safeZoneDriftRange: 12,
    progressDecayMultiplier: 0.8,
  },
  epic: {
    tier: 'epic',
    minWeight: 12.0,
    maxWeight: 35.0,
    cutsceneAccent: '#a855f7',
    safeZoneMultiplier: 0.8,
    pullStrength: 1.05,
    reelDurationSec: 4.5,
    safeZoneDriftSpeed: 12,
    safeZoneDriftRange: 17,
    progressDecayMultiplier: 0.9,
  },
  legendary: {
    tier: 'legendary',
    minWeight: 35.0,
    maxWeight: 90.0,
    cutsceneAccent: '#fbbf24',
    safeZoneMultiplier: 0.68,
    pullStrength: 1.25,
    reelDurationSec: 5.4,
    safeZoneDriftSpeed: 17,
    safeZoneDriftRange: 22,
    progressDecayMultiplier: 1.0,
  },
  apex: {
    tier: 'apex',
    minWeight: 90.0,
    maxWeight: 200.0,
    cutsceneAccent: '#00D66C',
    safeZoneMultiplier: 0.58,
    pullStrength: 1.45,
    reelDurationSec: 6.4,
    safeZoneDriftSpeed: 24,
    safeZoneDriftRange: 26,
    progressDecayMultiplier: 1.15,
  },
}

export function getTierDisplayLabel(tier: RarityTier, zoneId: ZoneId): string {
  if (tier === 'apex') {
    return zoneId === 'kub-river' ? 'KUB' : 'SOL'
  }
  switch (tier) {
    case 'common':
      return 'Common'
    case 'uncommon':
      return 'Uncommon'
    case 'rare':
      return 'Rare'
    case 'epic':
      return 'Epic'
    case 'legendary':
      return 'Legendary'
  }
}

export function getTierBadgeClasses(tier: RarityTier, zoneId: ZoneId): string {
  if (tier === 'apex') {
    return zoneId === 'kub-river'
      ? 'bg-gradient-to-r from-emerald-800 to-amber-700 text-amber-100 border-amber-400 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
      : 'bg-gradient-to-r from-purple-800 to-cyan-800 text-cyan-100 border-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.45)]'
  }
  switch (tier) {
    case 'common':
      return 'bg-stone-700 text-stone-100 border-stone-500'
    case 'uncommon':
      return 'bg-emerald-800 text-emerald-100 border-emerald-500'
    case 'rare':
      return 'bg-sky-800 text-sky-100 border-sky-400'
    case 'epic':
      return 'bg-violet-800 text-violet-100 border-violet-400'
    case 'legendary':
      return 'bg-amber-700 text-amber-50 border-amber-400'
  }
}

const RAW_FISH_SPECIES: FishSpecies[] = [
  // ========================
  // Zone 1: KUB River (14)
  // ========================
  // Common (3)
  {
    id: 'kub-tilapia',
    zoneId: 'kub-river',
    tier: 'common',
    thaiName: 'ปลานิล',
    englishName: 'Nile Tilapia',
    lore: 'ปลาน้ำจืดคู่ครัวไทย พบได้ทั่วไปตามตลิ่ง KUB River',
    baseOdds: 2,
    baseGold: 13,
    primaryColor: '#64748b',
    secondaryColor: '#cbd5e1',
    accentColor: '#94a3b8',
  },
  {
    id: 'kub-barb',
    zoneId: 'kub-river',
    tier: 'common',
    thaiName: 'ปลาตะเพียน',
    englishName: 'Java Barb',
    lore: 'เกล็ดเงินแวววาวครีบส้มแดง ชอบว่ายรวมฝูงผิวน้ำ',
    baseOdds: 3,
    baseGold: 16,
    primaryColor: '#94a3b8',
    secondaryColor: '#f8fafc',
    accentColor: '#f97316',
  },
  {
    id: 'kub-perch',
    zoneId: 'kub-river',
    tier: 'common',
    thaiName: 'ปลาหมอ',
    englishName: 'Climbing Perch',
    lore: 'ปลาอึดแห่งลำน้ำ เกล็ดเขียวมะกอกครีบคม',
    baseOdds: 5,
    baseGold: 20,
    primaryColor: '#65a30d',
    secondaryColor: '#d9f99d',
    accentColor: '#4d7c0f',
  },
  // Uncommon (3)
  {
    id: 'kub-snakehead',
    zoneId: 'kub-river',
    tier: 'uncommon',
    thaiName: 'ปลาช่อน',
    englishName: 'Striped Snakehead',
    lore: 'นักล่าลายพรางแห่งพงหญ้าใต้น้ำ พุ่งฮุบเหยื่อไว',
    baseOdds: 10,
    baseGold: 34,
    primaryColor: '#4d7c0f',
    secondaryColor: '#bef264',
    accentColor: '#eab308',
  },
  {
    id: 'kub-walking-catfish',
    zoneId: 'kub-river',
    tier: 'uncommon',
    thaiName: 'ปลาดุก',
    englishName: 'Walking Catfish',
    lore: 'หนวดยาวไวต่อสัมผัส หากินตามพื้นโคลนน้ำขุ่น',
    baseOdds: 16,
    baseGold: 42,
    primaryColor: '#78350f',
    secondaryColor: '#fde68a',
    accentColor: '#b45309',
  },
  {
    id: 'kub-gourami',
    zoneId: 'kub-river',
    tier: 'uncommon',
    thaiName: 'ปลาสลิด',
    englishName: 'Snakeskin Gourami',
    lore: 'ตัวแบนลายพาดเฉียงสีเงินอมเขียว ขวัญใจสายชิล',
    baseOdds: 25,
    baseGold: 52,
    primaryColor: '#0f766e',
    secondaryColor: '#99f6e4',
    accentColor: '#5eead4',
  },
  // Rare (3)
  {
    id: 'kub-featherback',
    zoneId: 'kub-river',
    tier: 'rare',
    thaiName: 'ปลากราย',
    englishName: 'Giant Featherback',
    lore: 'ลำตัวแบนสีเงินสะท้อนแสงจันทร์ มีจุดดำเรียงสวยงาม',
    baseOdds: 48,
    baseGold: 82,
    primaryColor: '#0284c7',
    secondaryColor: '#bae6fd',
    accentColor: '#38bdf8',
  },
  {
    id: 'kub-giant-snakehead',
    zoneId: 'kub-river',
    tier: 'rare',
    thaiName: 'ปลาชะโด',
    englishName: 'Giant Snakehead',
    lore: 'นักล่าดุดันลายเขียวเข้มอมฟ้า กระชากสายแรงตั้งแต่ต้น',
    baseOdds: 80,
    baseGold: 105,
    primaryColor: '#047857',
    secondaryColor: '#a7f3d0',
    accentColor: '#0ea5e9',
  },
  {
    id: 'kub-hampala',
    zoneId: 'kub-river',
    tier: 'rare',
    thaiName: 'ปลากระสูบ',
    englishName: 'Hampala Barb',
    lore: 'นักซิ่งน้ำเชี่ยว หางแดงเพลิงคาดแถบดำกลางตัว',
    baseOdds: 135,
    baseGold: 135,
    primaryColor: '#334155',
    secondaryColor: '#f1f5f9',
    accentColor: '#ef4444',
  },
  // Epic (2)
  {
    id: 'kub-carp',
    zoneId: 'kub-river',
    tier: 'epic',
    thaiName: 'กระโห้',
    englishName: 'Giant Carp',
    lore: 'ยักษ์ใหญ่แห่งลุ่มน้ำ เกล็ดโตสีทองแดงทรงพลัง',
    baseOdds: 350,
    baseGold: 225,
    primaryColor: '#9333ea',
    secondaryColor: '#f59e0b',
    accentColor: '#e879f9',
  },
  {
    id: 'kub-tigerfish',
    zoneId: 'kub-river',
    tier: 'epic',
    thaiName: 'เสือตอ',
    englishName: 'Siamese Tigerfish',
    lore: 'ลายเสือสีดำพาดบนตัวทองอร่าม ดุเดือดและหายากยิ่ง',
    baseOdds: 750,
    baseGold: 320,
    primaryColor: '#d97706',
    secondaryColor: '#fef08a',
    accentColor: '#f59e0b',
  },
  // Legendary (2)
  {
    id: 'kub-catfish',
    zoneId: 'kub-river',
    tier: 'legendary',
    thaiName: 'ปลาบึก',
    englishName: 'Mekong Giant Catfish',
    lore: 'ราชาปลาน้ำจืดไร้เกล็ด แรงดึงมหาศาลแทบฉุดลงน้ำ',
    baseOdds: 2000,
    baseGold: 620,
    primaryColor: '#d97706',
    secondaryColor: '#fef08a',
    accentColor: '#fbbf24',
  },
  {
    id: 'kub-stingray',
    zoneId: 'kub-river',
    tier: 'legendary',
    thaiName: 'กระเบนราหู',
    englishName: 'Giant Freshwater Stingray',
    lore: 'จ้าวแห่งก้นบึ้งน้ำลึก ปีกแผ่กว้างกดแนบพื้นแม่น้ำ',
    baseOdds: 5000,
    baseGold: 980,
    primaryColor: '#78350f',
    secondaryColor: '#fde68a',
    accentColor: '#f59e0b',
  },
  // Apex KUB (1)
  {
    id: 'kub-naga',
    zoneId: 'kub-river',
    tier: 'apex',
    thaiName: 'KUB Naga',
    englishName: 'KUB Naga',
    lore: 'พญานาคมรกตผู้พิทักษ์ KUB River เกล็ดเรืองแสงทองคำ',
    baseOdds: 25000,
    baseGold: 2700,
    primaryColor: '#00D66C',
    secondaryColor: '#FFD700',
    accentColor: '#34d399',
  },

  // ========================
  // Zone 2: Solana Sea (14)
  // ========================
  // Common (3)
  {
    id: 'sol-mackerel',
    zoneId: 'solana-sea',
    tier: 'common',
    thaiName: 'ปลาทู',
    englishName: 'Indian Mackerel',
    lore: 'ปลาทูหน้างอคอหักขวัญใจนักตกปลาทะเลตื้น',
    baseOdds: 2,
    baseGold: 13,
    primaryColor: '#475569',
    secondaryColor: '#e2e8f0',
    accentColor: '#38bdf8',
  },
  {
    id: 'sol-shad',
    zoneId: 'solana-sea',
    tier: 'common',
    thaiName: 'ปลาสลาด',
    englishName: 'Slender Shad',
    lore: 'ลำตัวเพรียวสีเงินสะท้อนคลื่นแสงริมชายฝั่ง',
    baseOdds: 3,
    baseGold: 16,
    primaryColor: '#64748b',
    secondaryColor: '#f8fafc',
    accentColor: '#22d3ee',
  },
  {
    id: 'sol-scad',
    zoneId: 'solana-sea',
    tier: 'common',
    thaiName: 'ปลาสีกุน',
    englishName: 'Yellowtail Scad',
    lore: 'แถบข้างสีเหลืองสด ว่ายเป็นฝูงตามแนวทุ่น',
    baseOdds: 5,
    baseGold: 20,
    primaryColor: '#0284c7',
    secondaryColor: '#e0f2fe',
    accentColor: '#facc15',
  },
  // Uncommon (3)
  {
    id: 'sol-snapper',
    zoneId: 'solana-sea',
    tier: 'uncommon',
    thaiName: 'กะพงแดง',
    englishName: 'Mangrove Red Snapper',
    lore: 'สีแดงเพลิงว่องไว มักซ่อนตัวตามแนวปะการังน้ำลึก',
    baseOdds: 10,
    baseGold: 34,
    primaryColor: '#dc2626',
    secondaryColor: '#fca5a5',
    accentColor: '#fb923c',
  },
  {
    id: 'sol-barramundi',
    zoneId: 'solana-sea',
    tier: 'uncommon',
    thaiName: 'กะพงขาว',
    englishName: 'Barramundi',
    lore: 'นักสู้ปากกว้างสีเงินมุก ชอบกระโดดสบัดเบ็ด',
    baseOdds: 16,
    baseGold: 42,
    primaryColor: '#475569',
    secondaryColor: '#f1f5f9',
    accentColor: '#7dd3fc',
  },
  {
    id: 'sol-kingfish',
    zoneId: 'solana-sea',
    tier: 'uncommon',
    thaiName: 'ปลาอินทรี',
    englishName: 'Spanish Mackerel',
    lore: 'ลำตัวยาวเพรียวลายบั้ง ไล่ล่าเหยื่อความเร็วสูง',
    baseOdds: 25,
    baseGold: 52,
    primaryColor: '#0369a1',
    secondaryColor: '#bae6fd',
    accentColor: '#38bdf8',
  },
  // Rare (3)
  {
    id: 'sol-trevally',
    zoneId: 'solana-sea',
    tier: 'rare',
    thaiName: 'กะมง',
    englishName: 'Giant Trevally',
    lore: 'นักสู้แห่งเกลียวคลื่น ชอบกระชากสายเบ็ดด้วยความเร็วสูง',
    baseOdds: 48,
    baseGold: 82,
    primaryColor: '#0369a1',
    secondaryColor: '#7dd3fc',
    accentColor: '#22d3ee',
  },
  {
    id: 'sol-skipjack',
    zoneId: 'solana-sea',
    tier: 'rare',
    thaiName: 'ปลาโอ',
    englishName: 'Skipjack Tuna',
    lore: 'ตอร์ปิโดกลางสมุทร ริ้วท้องสีม่วงครามโดดเด่น',
    baseOdds: 80,
    baseGold: 105,
    primaryColor: '#3730a3',
    secondaryColor: '#c7d2fe',
    accentColor: '#38bdf8',
  },
  {
    id: 'sol-barracuda',
    zoneId: 'solana-sea',
    tier: 'rare',
    thaiName: 'ปลาน้ำดอกไม้',
    englishName: 'Great Barracuda',
    lore: 'เขี้ยวคมยาวดั่งหอกเงิน พุ่งโจมตีจากเงามืด',
    baseOdds: 135,
    baseGold: 135,
    primaryColor: '#334155',
    secondaryColor: '#e2e8f0',
    accentColor: '#06b6d4',
  },
  // Epic (2)
  {
    id: 'sol-tuna',
    zoneId: 'solana-sea',
    tier: 'epic',
    thaiName: 'ทูน่าครีบเหลือง',
    englishName: 'Yellowfin Tuna',
    lore: 'ตอร์ปิโดแห่งทะเลโซลานา ครีบเหลืองเรืองแสงตัดน้ำลึก',
    baseOdds: 350,
    baseGold: 225,
    primaryColor: '#4338ca',
    secondaryColor: '#facc15',
    accentColor: '#818cf8',
  },
  {
    id: 'sol-grouper',
    zoneId: 'solana-sea',
    tier: 'epic',
    thaiName: 'ปลาเก๋ายักษ์',
    englishName: 'Giant Grouper',
    lore: 'ยักษ์ใหญ่เจ้าถิ่นร่องน้ำลึก หนักอึ้งดึงขึ้นแทบไม่ไหว',
    baseOdds: 750,
    baseGold: 320,
    primaryColor: '#7c2d12',
    secondaryColor: '#fed7aa',
    accentColor: '#f59e0b',
  },
  // Legendary (2)
  {
    id: 'sol-marlin',
    zoneId: 'solana-sea',
    tier: 'legendary',
    thaiName: 'กระโทงแทงดำ',
    englishName: 'Black Marlin',
    lore: 'จะงอยดาบแหวกคลื่น ราชาแห่งการกระโดดสะบัดเบ็ด',
    baseOdds: 2000,
    baseGold: 620,
    primaryColor: '#b45309',
    secondaryColor: '#38bdf8',
    accentColor: '#fbbf24',
  },
  {
    id: 'sol-manta',
    zoneId: 'solana-sea',
    tier: 'legendary',
    thaiName: 'กระเบนมันตา',
    englishName: 'Giant Manta Ray',
    lore: 'ราชาปีกกว้างแห่งทะเลลึก โบยบินกลางกระแสน้ำเชี่ยว',
    baseOdds: 5000,
    baseGold: 980,
    primaryColor: '#1e1b4b',
    secondaryColor: '#67e8f9',
    accentColor: '#a855f7',
  },
  // Apex SOL (1)
  {
    id: 'sol-leviathan',
    zoneId: 'solana-sea',
    tier: 'apex',
    thaiName: 'SOL Leviathan',
    englishName: 'SOL Leviathan',
    lore: 'อสูรสมุทรคราม-ม่วงแห่ง Solana Sea พลังคลื่นความเร็วแสง',
    baseOdds: 25000,
    baseGold: 2700,
    primaryColor: '#9945FF',
    secondaryColor: '#14F195',
    accentColor: '#00D1FF',
  },
]

const SKIN_MODULES = import.meta.glob<string>('../assets/skins/*/*.png', {
  eager: true,
  import: 'default',
})

const SKIN_BY_ID: Record<string, string> = Object.fromEntries(
  Object.entries(SKIN_MODULES).flatMap(([filePath, url]) => {
    const match = filePath.match(/\/([^/]+)\.png$/)
    return match ? [[match[1], url]] : []
  })
)

export const FISH_SPECIES: FishSpecies[] = RAW_FISH_SPECIES.map((fish) => ({
  ...fish,
  skinSrc: SKIN_BY_ID[fish.id],
}))

export const FISH_BY_ID: Record<string, FishSpecies> = Object.fromEntries(
  FISH_SPECIES.map((fish) => [fish.id, fish])
)

export function getZoneFish(zoneId: ZoneId): FishSpecies[] {
  return FISH_SPECIES.filter((fish) => fish.zoneId === zoneId)
}
