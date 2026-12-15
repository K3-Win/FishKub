import type { ZoneConfig, ZoneId } from '../types/game'

export const ZONES: Record<ZoneId, ZoneConfig> = {
  'kub-river': {
    id: 'kub-river',
    name: 'KUB River',
    thaiSubtitle: 'แม่น้ำเจ้าพระยา-โขง · น้ำจืดไทย',
    description: 'สายน้ำมรกตแห่งลุ่มน้ำไทย ถิ่นพญานาค KUB Naga',
    apexLabel: 'KUB',
    accentColor: '#10b981',
    badgeClass: 'bg-emerald-800 text-emerald-100 border-emerald-400',
  },
  'solana-sea': {
    id: 'solana-sea',
    name: 'Solana Sea',
    thaiSubtitle: 'ทะเลโซลานา · น้ำลึกนีออน',
    description: 'ห้วงสมุทรคลื่นแสงสีม่วง-ฟ้า ถิ่นอสูร SOL Leviathan',
    apexLabel: 'SOL',
    accentColor: '#a855f7',
    badgeClass: 'bg-purple-800 text-purple-100 border-purple-300',
  },
}

export const ZONE_LIST: ZoneConfig[] = [ZONES['kub-river'], ZONES['solana-sea']]
