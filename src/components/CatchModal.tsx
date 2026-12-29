import { Backpack, Sparkles, Star, Trophy } from 'lucide-react'
import { SHINY_BALANCE } from '../data/balance'
import { FISH_BY_ID, getTierBadgeClasses, getTierDisplayLabel } from '../data/fish'
import { UI_ASSETS } from '../data/uiAssets'
import { ZONES } from '../data/zones'
import { formatOdds } from '../engine/rng'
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

const SHINY_TWINKLES = [
  { id: 0, leftPct: 6, topPct: 14, delaySec: '0.00', sizePx: 14 },
  { id: 1, leftPct: 22, topPct: 4, delaySec: '0.28', sizePx: 11 },
  { id: 2, leftPct: 78, topPct: 6, delaySec: '0.52', sizePx: 15 },
  { id: 3, leftPct: 92, topPct: 22, delaySec: '0.18', sizePx: 12 },
  { id: 4, leftPct: 94, topPct: 68, delaySec: '0.72', sizePx: 14 },
  { id: 5, leftPct: 78, topPct: 88, delaySec: '0.40', sizePx: 11 },
  { id: 6, leftPct: 20, topPct: 86, delaySec: '0.64', sizePx: 15 },
  { id: 7, leftPct: 4, topPct: 62, delaySec: '0.12', sizePx: 12 },
  { id: 8, leftPct: 48, topPct: 2, delaySec: '0.86', sizePx: 13 },
  { id: 9, leftPct: 52, topPct: 92, delaySec: '0.96', sizePx: 12 },
] as const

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

  const isShiny = Boolean(fish.isShiny)
  const isKubApex = fish.tier === 'apex' && fish.zoneId === 'kub-river'
  const isSolApex = fish.tier === 'apex' && fish.zoneId === 'solana-sea'
  const isApex = fish.tier === 'apex'
  const isLegendary = fish.tier === 'legendary'
  const isEpic = fish.tier === 'epic'
  const isRare = fish.tier === 'rare'
  const hasRays = isShiny || isRare || isEpic || isLegendary || isApex
  const hasDoubleRays = isEpic || isLegendary || isApex
  const hasFlash = isLegendary || isApex
  const baseSparkleCount = isApex ? 24 : isLegendary ? 18 : isEpic ? 14 : isRare ? 8 : 0
  const sparkleCount = isShiny ? Math.max(baseSparkleCount, 16) : baseSparkleCount

  const primaryRaysGradient = isKubApex
    ? 'repeating-conic-gradient(from 0deg, rgba(0,214,108,0.42) 0deg 10deg, transparent 10deg 24deg, rgba(255,215,0,0.38) 24deg 32deg, transparent 32deg 45deg)'
    : isSolApex
      ? 'repeating-conic-gradient(from 0deg, rgba(153,69,255,0.45) 0deg 10deg, transparent 10deg 22deg, rgba(0,209,255,0.42) 22deg 30deg, transparent 30deg 42deg, rgba(20,241,149,0.4) 42deg 50deg, transparent 50deg 60deg)'
      : isLegendary
        ? 'repeating-conic-gradient(from 0deg, rgba(251,191,36,0.42) 0deg 12deg, transparent 12deg 30deg)'
        : isEpic
          ? 'repeating-conic-gradient(from 0deg, rgba(168,85,247,0.36) 0deg 12deg, transparent 12deg 30deg)'
          : isRare
            ? 'repeating-conic-gradient(from 0deg, rgba(56,189,248,0.28) 0deg 12deg, transparent 12deg 36deg)'
            : 'repeating-conic-gradient(from 0deg, rgba(255,215,0,0.34) 0deg 10deg, transparent 10deg 28deg)'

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
      : isShiny && !isLegendary && !isEpic
        ? 'radial-gradient(circle, rgba(255,215,0,0.52) 0%, rgba(251,191,36,0.24) 48%, transparent 72%)'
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
      : isLegendary || isShiny
        ? 'border-amber-300 shadow-[0_0_20px_#fbbf24]'
        : isEpic
          ? 'border-violet-400'
          : 'border-sky-300'

  const baseDropShadow = isKubApex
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
  const fishDropShadow = isShiny
    ? `${baseDropShadow} drop-shadow(0 0 22px rgba(255,215,0,0.92))`
    : baseDropShadow

  const titleClass = isKubApex
    ? 'bg-gradient-to-r from-[#00D66C] via-[#FFD700] to-[#34d399] bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(0,214,108,0.7)]'
    : isSolApex
      ? 'bg-gradient-to-r from-[#9945FF] via-[#00D1FF] to-[#14F195] bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(0,209,255,0.75)]'
      : isLegendary || isShiny
        ? 'bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-200 bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(251,191,36,0.65)]'
        : 'text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.9)]'

  const sparkleColors = isKubApex
    ? ['#00D66C', '#FFD700', '#a7f3d0']
    : isSolApex
      ? ['#9945FF', '#00D1FF', '#14F195']
      : isShiny
        ? [...SHINY_BALANCE.sparkleColors]
        : isLegendary
          ? ['#fde047', '#f59e0b', '#fef9c3']
          : isEpic
            ? ['#c084fc', '#e879f9', '#ddd6fe']
            : ['#38bdf8', '#bae6fd', '#7dd3fc']

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto bg-[radial-gradient(circle_at_center,rgba(12,12,22,0.68)_0%,rgba(4,4,10,0.9)_100%)] p-3 backdrop-blur-[2px] sm:p-4">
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
      <div
        className={`${isLegendary || isApex ? 'animate-epic-shake ' : ''}my-auto w-full max-w-lg [@media(max-height:540px)_and_(min-width:540px)]:max-w-2xl`}
      >
        <div className="animate-catch-pop relative flex flex-col items-center text-center [@media(max-height:540px)_and_(min-width:540px)]:flex-row [@media(max-height:540px)_and_(min-width:540px)]:items-center [@media(max-height:540px)_and_(min-width:540px)]:justify-center [@media(max-height:540px)_and_(min-width:540px)]:gap-6 [@media(max-height:540px)_and_(min-width:540px)]:text-left">
          {/* Centered Fish + Sunburst God-Rays, Glow Aura, Shockwave Rings & Sparkles */}
          <div className="order-2 relative my-3 flex h-40 w-64 shrink-0 items-center justify-center sm:h-48 sm:w-80 [@media(max-height:540px)]:my-1 [@media(max-height:540px)]:h-32 [@media(max-height:540px)]:w-48 [@media(max-height:540px)_and_(min-width:540px)]:order-1">
            <div className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 sm:h-[440px] sm:w-[440px] [@media(max-height:540px)]:h-[260px] [@media(max-height:540px)]:w-[260px]">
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
                  className={`animate-shockwave absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 [@media(max-height:540px)]:h-32 [@media(max-height:540px)]:w-32 ${shockRingBorder}`}
                />
              )}

              {(isLegendary || isApex) && (
                <div
                  className={`animate-shockwave absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 [@media(max-height:540px)]:h-32 [@media(max-height:540px)]:w-32 ${shockRingBorder}`}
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

            <div
              className="animate-float-fish relative flex h-full w-full items-center justify-center"
              style={{ filter: fishDropShadow }}
            >
              <FishArt fish={species} className="h-full w-full" />
              {isShiny &&
                SHINY_TWINKLES.map((tw) => (
                  <span
                    key={tw.id}
                    aria-hidden="true"
                    className="animate-shiny-twinkle pointer-events-none absolute leading-none font-black select-none"
                    style={{
                      left: `${tw.leftPct}%`,
                      top: `${tw.topPct}%`,
                      fontSize: `${tw.sizePx}px`,
                      animationDelay: `${tw.delaySec}s`,
                      color: SHINY_BALANCE.sparkleColors[tw.id % SHINY_BALANCE.sparkleColors.length],
                      textShadow: '0 0 8px rgba(255, 215, 0, 0.95)',
                    }}
                  >
                    ✦
                  </span>
                ))}
            </div>
          </div>

          {/* Info + Floating Action Buttons Column */}
          <div className="order-1 contents [@media(max-height:540px)_and_(min-width:540px)]:order-2 [@media(max-height:540px)_and_(min-width:540px)]:flex [@media(max-height:540px)_and_(min-width:540px)]:min-w-0 [@media(max-height:540px)_and_(min-width:540px)]:flex-1 [@media(max-height:540px)_and_(min-width:540px)]:flex-col [@media(max-height:540px)_and_(min-width:540px)]:items-start">
            {/* Floating Tier, 1-in-N Odds & Record Pills */}
            <div className="order-1 relative z-10 mb-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 [@media(max-height:540px)]:mb-1 [@media(max-height:540px)_and_(min-width:540px)]:justify-start">
              <span
                className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-0.5 text-xs font-black uppercase tracking-wider shadow-lg sm:px-3 sm:py-1 ${badgeClass}`}
              >
                {(isApex || isLegendary || isEpic || isRare) && (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {tierLabel}
              </span>

              <span className="inline-flex items-center rounded-sm border border-white/25 bg-black/75 px-2.5 py-0.5 font-mono text-xs font-black tracking-tight text-amber-200 shadow-lg sm:px-3 sm:py-1">
                {formatOdds(fish.displayOdds)}
              </span>

              {fish.wasBonusRoll && fish.tier !== 'common' && (
                <span className="inline-flex items-center gap-1 rounded-sm border border-cyan-300 bg-cyan-900/90 px-2 py-0.5 text-xs font-black text-cyan-100 shadow-lg sm:px-2.5 sm:py-1">
                  <Star className="h-3.5 w-3.5 text-cyan-300" />
                  BONUS ROLL
                </span>
              )}

              {isShiny && (
                <span className="inline-flex items-center gap-1 rounded-sm border border-amber-200 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-50 px-2 py-0.5 text-xs font-black text-[#3b1e0a] shadow-[0_0_16px_rgba(255,215,0,0.7)] sm:px-2.5 sm:py-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  SHINY · x{SHINY_BALANCE.goldMultiplier}
                </span>
              )}

              {isNewSpecies && (
                <span className="inline-flex items-center gap-1 rounded-sm border border-amber-300 bg-amber-600 px-2 py-0.5 text-xs font-black text-white shadow-lg sm:px-2.5 sm:py-1">
                  <Trophy className="h-3.5 w-3.5" />
                  พันธุ์ใหม่!
                </span>
              )}

              {!isNewSpecies && isNewRecordWeight && (
                <span className="inline-flex items-center gap-1 rounded-sm border border-cyan-300 bg-cyan-700 px-2 py-0.5 text-xs font-black text-white shadow-lg sm:px-2.5 sm:py-1">
                  NEW RECORD!
                </span>
              )}
            </div>

            {/* Floating Name, Weight & Gold Value */}
            <h2
              className={`order-3 text-3xl font-black tracking-tight sm:text-4xl [@media(max-height:540px)]:text-2xl ${titleClass}`}
            >
              {species.thaiName}
            </h2>
            <p className="order-4 mt-1 text-xs font-bold text-slate-200/90 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] sm:text-sm [@media(max-height:540px)]:mt-0.5 [@media(max-height:540px)]:text-xs">
              {species.englishName} · {zone.name}
              {fish.depthMeters ? ` · ลึก ${fish.depthMeters}m` : ''}
            </p>

            <div className="order-5 mt-3 flex flex-wrap items-center justify-center gap-2 [@media(max-height:540px)]:mt-2 [@media(max-height:540px)_and_(min-width:540px)]:justify-start">
              <span className="rounded-sm border border-white/20 bg-black/55 px-3 py-1 font-mono text-sm font-black text-white backdrop-blur-xs [@media(max-height:540px)]:px-2.5 [@media(max-height:540px)]:py-0.5 [@media(max-height:540px)]:text-xs">
                {fish.weightKg.toFixed(2)} kg
              </span>
              <span
                className={`rounded-sm border px-3 py-1 font-mono text-sm font-black backdrop-blur-xs [@media(max-height:540px)]:px-2.5 [@media(max-height:540px)]:py-0.5 [@media(max-height:540px)]:text-xs ${
                  isShiny
                    ? 'border-yellow-300 bg-amber-950/75 text-yellow-200 shadow-[0_0_14px_rgba(255,215,0,0.45)]'
                    : 'border-amber-400/40 bg-black/55 text-amber-300'
                }`}
              >
                +{fish.sellGold.toLocaleString()} Gold{isShiny ? ` · x${SHINY_BALANCE.goldMultiplier}` : ''}
              </span>
            </div>

            {/* Floating Action Buttons */}
            <div className="order-6 mt-5 flex w-full max-w-xs items-center justify-center gap-2.5 sm:gap-3 [@media(max-height:540px)]:mt-3 [@media(max-height:540px)_and_(min-width:540px)]:justify-start">
              <button
                type="button"
                onClick={() => onKeepInBag(fish)}
                className="sdv-btn sdv-btn-wood flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 py-2.5 text-xs font-extrabold sm:text-sm [@media(max-height:540px)]:py-2"
              >
                <Backpack className="h-4 w-4 shrink-0 text-[#fde68a]" />
                <span className="whitespace-nowrap">เก็บใส่กระเป๋า</span>
              </button>
              <button
                type="button"
                onClick={() => onSellNow(fish)}
                className="sdv-btn sdv-btn-gold flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 py-2.5 text-xs font-black sm:text-sm [@media(max-height:540px)]:py-2"
              >
                <img src={UI_ASSETS.coinIcon} alt="" className="h-4 w-4 shrink-0 object-contain" />
                <span className="whitespace-nowrap">ขาย (+{fish.sellGold}G)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
