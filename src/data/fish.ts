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
    baseGold: 20,
    minGold: 15,
    maxGold: 25,
    safeZoneMultiplier: 1.0,
    pullStrength: 0.24,
    reelDurationSec: 5.0,
  },
  uncommon: {
    tier: 'uncommon',
    minWeight: 1.5,
    maxWeight: 4.0,
    baseGold: 42,
    minGold: 35,
    maxGold: 50,
    safeZoneMultiplier: 1.0,
    pullStrength: 0.34,
    reelDurationSec: 5.5,
  },
  rare: {
    tier: 'rare',
    minWeight: 4.0,
    maxWeight: 12.0,
    baseGold: 92,
    minGold: 75,
    maxGold: 110,
    safeZoneMultiplier: 0.95,
    pullStrength: 0.48,
    reelDurationSec: 6.2,
  },
  epic: {
    tier: 'epic',
    minWeight: 12.0,
    maxWeight: 35.0,
    baseGold: 185,
    minGold: 150,
    maxGold: 220,
    safeZoneMultiplier: 0.88,
    pullStrength: 0.62,
    reelDurationSec: 6.8,
  },
  legendary: {
    tier: 'legendary',
    minWeight: 35.0,
    maxWeight: 90.0,
    baseGold: 420,
    minGold: 350,
    maxGold: 500,
    safeZoneMultiplier: 0.8,
    pullStrength: 0.78,
    reelDurationSec: 7.4,
  },
  apex: {
    tier: 'apex',
    minWeight: 90.0,
    maxWeight: 200.0,
    baseGold: 980,
    minGold: 800,
    maxGold: 1200,
    safeZoneMultiplier: 0.5,
    pullStrength: 0.96,
    reelDurationSec: 8.0,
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

export const FISH_SPECIES: FishSpecies[] = [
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
    primaryColor: '#9945FF',
    secondaryColor: '#14F195',
    accentColor: '#00D1FF',
  },
]

export const FISH_BY_ID: Record<string, FishSpecies> = Object.fromEntries(
  FISH_SPECIES.map((fish) => [fish.id, fish])
)

export function getZoneFish(zoneId: ZoneId): FishSpecies[] {
  return FISH_SPECIES.filter((fish) => fish.zoneId === zoneId)
}
