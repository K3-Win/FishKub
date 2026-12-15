import { Backpack, Coins, Sparkles, Trophy } from 'lucide-react'
import { FISH_BY_ID, getTierBadgeClasses, getTierDisplayLabel } from '../data/fish'
import { ZONES } from '../data/zones'
import type { CaughtFish } from '../types/game'
import { FishArt } from './FishArt'

interface CatchModalProps {
  fish: CaughtFish
  isNewSpecies: boolean
  isNewRecordWeight: boolean
  onSellNow: (fish: CaughtFish) => void
  onKeepInBag: (fish: CaughtFish) => void
}

const SPARKLES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  leftPct: 10 + ((idx * 37) % 80),
  bottomPct: 12 + ((idx * 23) % 45),
  delaySec: ((idx * 0.17) % 1.6).toFixed(2),
  sizePx: 6 + (idx % 4) * 3,
}))

export function CatchModal({
  fish,
  isNewSpecies,
  isNewRecordWeight,
  onSellNow,
  onKeepInBag,
}: CatchModalProps) {
  const species = FISH_BY_ID[fish.speciesId]
  const zone = ZONES[fish.zoneId]
  const tierLabel = getTierDisplayLabel(fish.tier, fish.zoneId)
  const badgeClass = getTierBadgeClasses(fish.tier, fish.zoneId)

  if (!species) return null

  const isKubApex = fish.tier === 'apex' && fish.zoneId === 'kub-river'
  const isSolApex = fish.tier === 'apex' && fish.zoneId === 'solana-sea'
  const isApex = fish.tier === 'apex'
  const isLegendary = fish.tier === 'legendary'
  const isEpic = fish.tier === 'epic'
  const isRare = fish.tier === 'rare'
  const hasRays = isRare || isEpic || isLegendary || isApex
  const hasDoubleRays = isEpic || isLegendary || isApex
  const hasFlash = isLegendary || isApex
  const sparkleCount = isApex ? 24 : isLegendary ? 18 : isEpic ? 14 : isRare ? 8 : 0

  const primaryRaysGradient = isKubApex
    ? 'repeating-conic-gradient(from 0deg, rgba(0,214,108,0.42) 0deg 10deg, transparent 10deg 24deg, rgba(255,215,0,0.38) 24deg 32deg, transparent 32deg 45deg)'
    : isSolApex
      ? 'repeating-conic-gradient(from 0deg, rgba(153,69,255,0.45) 0deg 10deg, transparent 10deg 22deg, rgba(0,209,255,0.42) 22deg 30deg, transparent 30deg 42deg, rgba(20,241,149,0.4) 42deg 50deg, transparent 50deg 60deg)'
      : isLegendary
        ? 'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.42) 0deg 12deg, transparent 12deg 30deg)'
        : isEpic
          ? 'repeating-conic-gradient(from 0deg, rgba(168,85,247,0.36) 0deg 12deg, transparent 12deg 30deg)'
          : 'repeating-conic-gradient(from 0deg, rgba(56,189,248,0.28) 0deg 12deg, transparent 12deg 36deg)'

  const secondaryRaysGradient = isKubApex
    ? 'repeating-conic-gradient(from 15deg, rgba(255,215,0,0.32) 0deg 8deg, transparent 8deg 28deg)'
    : isSolApex
      ? 'repeating-conic-gradient(from 18deg, rgba(20,241,149,0.32) 0deg 8deg, transparent 8deg 28deg)'
      : isLegendary
        ? 'repeating-conic-gradient(from 15deg, rgba(245,158,11,0.28) 0deg 8deg, transparent 8deg 28deg)'
        : 'repeating-conic-gradient(from 15deg, rgba(232,121,249,0.24) 0deg 8deg, transparent 8deg 28deg)'

  const coreGlowColor = isKubApex
    ? 'radial-gradient(circle, rgba(0,214,108,0.52) 0%, rgba(255,215,0,0.24) 45%, transparent 72%)'
    : isSolApex
      ? 'radial-gradient(circle, rgba(0,209,255,0.52) 0%, rgba(153,69,255,0.32) 45%, transparent 72%)'
      : isLegendary
        ? 'radial-gradient(circle, rgba(251,191,36,0.48) 0%, rgba(245,158,11,0.22) 45%, transparent 72%)'
        : isEpic
          ? 'radial-gradient(circle, rgba(168,85,247,0.42) 0%, transparent 70%)'
          : isRare
            ? 'radial-gradient(circle, rgba(56,189,248,0.36) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(255,255,255,0.16) 0%, transparent 65%)'

  const shockRingBorder = isKubApex
    ? 'border-[#00D66C] shadow-[0_0_24px_#FFD700]'
    : isSolApex
      ? 'border-[#00D1FF] shadow-[0_0_24px_#9945FF]'
      : isLegendary
        ? 'border-amber-300 shadow-[0_0_20px_#fbbf24]'
        : isEpic
          ? 'border-violet-400'
          : 'border-sky-300'

  const fishDropShadow = isKubApex
    ? 'drop-shadow(0 0 26px rgba(0,214,108,0.85)) drop-shadow(0 0 12px rgba(255,215,0,0.8))'
    : isSolApex
      ? 'drop-shadow(0 0 28px rgba(0,209,255,0.9)) drop-shadow(0 0 14px rgba(153,69,255,0.85))'
      : isLegendary
        ? 'drop-shadow(0 0 22px rgba(251,191,36,0.85))'
        : isEpic
          ? 'drop-shadow(0 0 18px rgba(168,85,247,0.75))'
          : isRare
            ? 'drop-shadow(0 0 14px rgba(56,189,248,0.7))'
            : 'drop-shadow(0 10px 18px rgba(0,0,0,0.75))'

  const titleClass = isKubApex
    ? 'bg-gradient-to-r from-[#00D66C] via-[#FFD700] to-[#34d399] bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(0,214,108,0.7)]'
    : isSolApex
      ? 'bg-gradient-to-r from-[#9945FF] via-[#00D1FF] to-[#14F195] bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(0,209,255,0.75)]'
      : isLegendary
        ? 'bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-200 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(251,191,36,0.65)]'
        : 'text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]'

  const sparkleColors = isKubApex
    ? ['#00D66C', '#FFD700', '#a7f3d0']
    : isSolApex
      ? ['#9945FF', '#00D1FF', '#14F195']
      : isLegendary
        ? ['#fde047', '#f59e0b', '#fef9c3']
        : isEpic
          ? ['#c084fc', '#e879f9', '#ddd6fe']
          : ['#38bdf8', '#bae6fd', '#7dd3fc']

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,rgba(12,12,22,0.68)_0%,rgba(4,4,10,0.9)_100%)] p-4 backdrop-blur-[2px]">
      {/* Brief Full-Screen Tier Flash for Legendary / KUB / SOL */}
      {hasFlash && (
        <div
          className={`animate-flash-fade pointer-events-none fixed inset-0 ${
            isKubApex
              ? 'bg-gradient-to-tr from-[#00D66C]/50 via-[#FFD700]/45 to-[#00D66C]/50'
              : isSolApex
                ? 'bg-gradient-to-tr from-[#9945FF]/55 via-[#00D1FF]/45 to-[#14F195]/55'
                : 'bg-amber-300/40'
          }`}
        />
      )}

      {/* Frameless Floating Pop-Up Hero Container */}
      <div className={isLegendary || isApex ? 'animate-epic-shake w-full max-w-lg' : 'w-full max-w-lg'}>
        <div className="animate-catch-pop relative flex flex-col items-center text-center">
        {/* Background Sunburst God-Rays, Glow Aura, Shockwave Rings & Rising Sparkles */}
        <div className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 sm:h-[440px] sm:w-[440px]">
          <div
            className="absolute inset-0 rounded-full"
            style={{ background: coreGlowColor }}
          />

          {hasRays && (
            <div
              className="animate-spin-slow absolute inset-2 rounded-full opacity-90"
              style={{
                background: primaryRaysGradient,
                maskImage: 'radial-gradient(circle, black 20%, transparent 70%)',
                WebkitMaskImage: 'radial-gradient(circle, black 20%, transparent 70%)',
              }}
            />
          )}

          {hasDoubleRays && (
            <div
              className="animate-spin-reverse absolute inset-6 rounded-full opacity-85"
              style={{
                background: secondaryRaysGradient,
                maskImage: 'radial-gradient(circle, black 15%, transparent 68%)',
                WebkitMaskImage: 'radial-gradient(circle, black 15%, transparent 68%)',
              }}
            />
          )}

          {hasRays && (
            <div
              className={`animate-shockwave absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 ${shockRingBorder}`}
            />
          )}

          {(isLegendary || isApex) && (
            <div
              className={`animate-shockwave absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${shockRingBorder}`}
              style={{ animationDelay: '0.24s' }}
            />
          )}

          {sparkleCount > 0 &&
            SPARKLES.slice(0, sparkleCount).map((sp) => (
              <span
                key={sp.id}
                className="animate-sparkle-rise absolute rotate-45"
                style={{
                  left: `${sp.leftPct}%`,
                  bottom: `${sp.bottomPct}%`,
                  width: `${sp.sizePx}px`,
                  height: `${sp.sizePx}px`,
                  animationDelay: `${sp.delaySec}s`,
                  backgroundColor: sparkleColors[sp.id % sparkleColors.length],
                  boxShadow: `0 0 10px ${sparkleColors[sp.id % sparkleColors.length]}`,
                }}
              />
            ))}
        </div>

        {/* Floating Tier & New Record Pills */}
        <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-sm border px-3 py-1 text-xs font-black uppercase tracking-wider shadow-lg ${badgeClass}`}
          >
            {(isApex || isLegendary || isEpic || isRare) && (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {tierLabel}
          </span>

          {isNewSpecies && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-600 px-2.5 py-1 text-xs font-black text-white shadow-lg">
              <Trophy className="h-3.5 w-3.5" />
              พันธุ์ใหม่!
            </span>
          )}

          {!isNewSpecies && isNewRecordWeight && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-cyan-300 bg-cyan-700 px-2.5 py-1 text-xs font-black text-white shadow-lg">
              NEW RECORD!
            </span>
          )}
        </div>

        {/* Frameless Giant Floating Fish Model */}
        <div
          className="animate-float-fish my-2 flex items-center justify-center"
          style={{ filter: fishDropShadow }}
        >
          <FishArt fish={species} className="h-36 w-60 sm:h-44 sm:w-72" />
        </div>

        {/* Floating Name, Weight & Gold Value (No enclosing box!) */}
        <h2 className={`text-3xl font-black tracking-tight sm:text-4xl ${titleClass}`}>
          {species.thaiName}
        </h2>
        <p className="mt-1 text-xs font-bold text-slate-200/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] sm:text-sm">
          {species.englishName} · {zone.name} ({fish.castDepth}m)
        </p>

        <div className="mt-3 flex items-center justify-center gap-2.5">
          <span className="rounded-sm border border-white/20 bg-black/55 px-3 py-1 font-mono text-sm font-black text-white backdrop-blur-xs">
            {fish.weightKg.toFixed(2)} kg
          </span>
          <span className="rounded-sm border border-amber-400/40 bg-black/55 px-3 py-1 font-mono text-sm font-black text-amber-300 backdrop-blur-xs">
            +{fish.sellGold.toLocaleString()} Gold
          </span>
        </div>

        {/* Floating Action Buttons */}
        <div className="mt-5 flex w-full max-w-xs items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onKeepInBag(fish)}
            className="sdv-btn sdv-btn-wood flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 py-2.5 text-xs font-extrabold sm:text-sm"
          >
            <Backpack className="h-4 w-4 text-[#fde68a]" />
            เก็บใส่กระเป๋า
          </button>
          <button
            type="button"
            onClick={() => onSellNow(fish)}
            className="sdv-btn sdv-btn-gold flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 py-2.5 text-xs font-black sm:text-sm"
          >
            <Coins className="h-4 w-4" />
            ขาย (+{fish.sellGold}G)
          </button>
        </div>
        </div>
      </div>
    </div>
  )
}
