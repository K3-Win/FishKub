import { useEffect } from 'react'
import { RNG_LOOP_BALANCE } from '../data/balance'
import { getTierDisplayLabel, TIER_SPECS } from '../data/fish'
import { sound } from '../engine/sound'
import type { CaughtFish } from '../types/game'

interface RngCutsceneProps {
  fish: CaughtFish
  onComplete: () => void
}

export function RngCutscene({ fish, onComplete }: RngCutsceneProps) {
  useEffect(() => {
    if (fish.tier === 'apex') {
      sound.play('catchApex')
    } else if (fish.tier === 'legendary') {
      sound.play('catchLegendary')
    } else {
      sound.play('catchRare')
    }

    const timer = window.setTimeout(onComplete, RNG_LOOP_BALANCE.cutsceneDurationMs)
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault()
        onComplete()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [fish.tier, onComplete])

  const isKubApex = fish.tier === 'apex' && fish.zoneId === 'kub-river'
  const isSolApex = fish.tier === 'apex' && fish.zoneId === 'solana-sea'
  const accent = isKubApex
    ? '#00D66C'
    : isSolApex
      ? '#00D1FF'
      : fish.isShiny
        ? '#FFD700'
        : TIER_SPECS[fish.tier].cutsceneAccent

  const secondaryAccent = isKubApex
    ? '#FFD700'
    : isSolApex
      ? '#9945FF'
      : accent

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onComplete}
      className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#05050b] select-none"
      aria-label="Rare catch cutscene"
    >
      <div
        className="pointer-events-none absolute h-[520px] w-[520px] rounded-full opacity-45 blur-3xl"
        style={{
          background: `radial-gradient(circle, ${accent} 0%, ${secondaryAccent}55 45%, transparent 72%)`,
        }}
      />

      <div
        className="animate-shockwave pointer-events-none absolute h-52 w-52 rounded-full border-4"
        style={{
          borderColor: accent,
          boxShadow: `0 0 36px ${accent}`,
        }}
      />
      <div
        className="animate-shockwave pointer-events-none absolute h-52 w-52 rounded-full border-2"
        style={{
          borderColor: secondaryAccent,
          animationDelay: '0.32s',
        }}
      />

      <div
        className="animate-cutscene-star pointer-events-none text-[130px] leading-none font-black sm:text-[170px]"
        style={{
          color: accent,
          textShadow: `0 0 38px ${accent}, 0 0 72px ${secondaryAccent}`,
        }}
      >
        ✦
      </div>

      <div className="pointer-events-none mt-4 text-center">
        <div
          className="font-mono text-xs font-black tracking-[0.35em] uppercase sm:text-sm"
          style={{ color: secondaryAccent }}
        >
          {fish.isShiny ? '✨ SHINY ' : ''}
          {getTierDisplayLabel(fish.tier, fish.zoneId)} DETECTED
        </div>
        <div className="mt-1 font-mono text-2xl font-black text-white drop-shadow-[0_0_16px_rgba(255,255,255,0.6)] sm:text-3xl">
          1 in ???
        </div>
        <div className="mt-4 text-[11px] font-bold text-slate-400">
          คลิกหรือกด Space เพื่อข้าม
        </div>
      </div>
    </div>
  )
}
