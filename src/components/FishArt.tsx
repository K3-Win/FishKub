import { useId } from 'react'
import type { FishSpecies } from '../types/game'

interface FishArtProps {
  fish: FishSpecies
  silhouette?: boolean
  className?: string
}

export function FishArt({
  fish,
  silhouette = false,
  className = 'w-24 h-16',
}: FishArtProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const bodyGradId = `body-${uid}`
  const finGradId = `fin-${uid}`
  const auraGradId = `aura-${uid}`

  if (fish.skinSrc) {
    return (
      <img
        src={fish.skinSrc}
        alt={silhouette ? 'Unknown fish' : fish.englishName}
        loading="eager"
        decoding="sync"
        draggable={false}
        className={`${className} object-contain object-center select-none ${
          silhouette ? 'brightness-0 opacity-75' : ''
        }`}
      />
    )
  }

  const stroke = silhouette ? '#0f172a' : '#1b0e05'
  const silBody = '#1e293b'
  const silFin = '#0f172a'

  const renderStandardEye = (cx: number, cy: number, r = 4.6, iris = '#fde047') => {
    if (silhouette) {
      return <circle cx={cx} cy={cy} r={r * 0.75} fill="#334155" />
    }
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill={iris} stroke={stroke} strokeWidth="1.5" />
        <circle cx={cx + 0.6} cy={cy} r={r * 0.54} fill="#090d16" />
        <circle cx={cx - 1} cy={cy - 1.3} r={r * 0.25} fill="#ffffff" />
      </g>
    )
  }

  // 1. SOL Leviathan — Solana Tri-Gradient (#9945FF -> #00D1FF -> #14F195)
  if (fish.id === 'sol-leviathan') {
    return (
      <svg
        viewBox="0 0 180 110"
        className={className}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={silhouette ? 'Unknown fish' : fish.englishName}
      >
        <defs>
          <linearGradient id={bodyGradId} x1="0%" y1="10%" x2="100%" y2="85%">
            <stop offset="0%" stopColor={silhouette ? silBody : '#9945FF'} />
            <stop offset="52%" stopColor={silhouette ? silBody : '#00D1FF'} />
            <stop offset="100%" stopColor={silhouette ? silBody : '#14F195'} />
          </linearGradient>
          <linearGradient id={finGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={silhouette ? silFin : '#14F195'} />
            <stop offset="50%" stopColor={silhouette ? silFin : '#00D1FF'} />
            <stop offset="100%" stopColor={silhouette ? silFin : '#9945FF'} />
          </linearGradient>
          <radialGradient id={auraGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00D1FF" stopOpacity="0.42" />
            <stop offset="60%" stopColor="#9945FF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#14F195" stopOpacity="0" />
          </radialGradient>
        </defs>

        {!silhouette && <ellipse cx="92" cy="56" rx="82" ry="44" fill={`url(#${auraGradId})`} />}

        <path
          d="M8 26 L42 54 L8 86 L24 54 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M52 38 L62 12 L78 32 L92 10 L108 32 L124 16 L134 38"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M66 74 L82 98 L96 76 Z M104 72 L116 90 L126 68 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M32 54 C52 24, 114 20, 158 50 C162 56, 156 64, 146 68 C114 84, 58 84, 32 54 Z"
          fill={`url(#${bodyGradId})`}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {!silhouette && (
          <>
            <path
              d="M64 46 L86 46 L80 54 L102 54 M70 62 L94 62"
              stroke="#ecfeff"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M114 38 C108 48, 108 60, 114 68"
              stroke="#14F195"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </>
        )}
        <path
          d="M148 58 L156 66 L142 64"
          fill={silhouette ? silFin : '#14F195'}
          stroke={stroke}
          strokeWidth="1.6"
        />
        {renderStandardEye(136, 48, 5, '#67e8f9')}
      </svg>
    )
  }

  // 2. Generic SVG fallback for any species without a PNG skin yet
  return (
    <svg
      viewBox="0 0 180 110"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label={silhouette ? 'Unknown fish' : fish.englishName}
    >
      <defs>
        <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={silhouette ? silBody : fish.primaryColor} />
          <stop offset="65%" stopColor={silhouette ? silBody : fish.accentColor} />
          <stop offset="100%" stopColor={silhouette ? silBody : fish.secondaryColor} />
        </linearGradient>
        <linearGradient id={finGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={silhouette ? silFin : fish.accentColor} />
          <stop offset="100%" stopColor={silhouette ? silFin : fish.primaryColor} />
        </linearGradient>
      </defs>

      <path
        d="M12 28 L40 55 L12 82 L24 55 Z"
        fill={`url(#${finGradId})`}
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      <path
        d="M56 36 C72 16, 98 16, 112 36 Z"
        fill={`url(#${finGradId})`}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <path
        d="M78 72 L66 90 L94 74 Z"
        fill={`url(#${finGradId})`}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <path
        d="M32 55 C48 24, 114 22, 152 54 C118 86, 48 86, 32 55 Z"
        fill={`url(#${bodyGradId})`}
        stroke={stroke}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />

      <path
        d="M96 58 L76 70 L98 67 Z"
        fill={silhouette ? silFin : fish.secondaryColor}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {!silhouette && (
        <>
          <path
            d="M118 40 C112 50, 112 60, 118 68"
            stroke={stroke}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path d="M138 60 L150 58" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {renderStandardEye(132, 48, 4.6)}
    </svg>
  )
}
