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

  // 1. KUB Naga — Bitkub Emerald (#00D66C) + Imperial Gold (#FFD700)
  if (fish.id === 'kub-naga') {
    return (
      <svg
        viewBox="0 0 180 110"
        className={className}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={silhouette ? 'Unknown fish' : fish.englishName}
      >
        <defs>
          <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor={silhouette ? silBody : '#00D66C'} />
            <stop offset="55%" stopColor={silhouette ? silBody : '#059669'} />
            <stop offset="100%" stopColor={silhouette ? silBody : '#064e3b'} />
          </linearGradient>
          <linearGradient id={finGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={silhouette ? silFin : '#FFD700'} />
            <stop offset="100%" stopColor={silhouette ? silFin : '#d97706'} />
          </linearGradient>
          <radialGradient id={auraGradId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00D66C" stopOpacity="0.4" />
            <stop offset="65%" stopColor="#FFD700" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#00D66C" stopOpacity="0" />
          </radialGradient>
        </defs>

        {!silhouette && <ellipse cx="92" cy="56" rx="82" ry="44" fill={`url(#${auraGradId})`} />}

        <path
          d="M12 62 C6 46, 18 36, 30 48 C22 58, 30 68, 16 78 C12 72, 16 66, 12 62 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2"
        />
        <path
          d="M44 46 L52 24 L62 40 L74 18 L84 36 L98 16 L108 36 L122 22 L128 40"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M22 60 C38 36, 62 66, 86 42 C108 22, 134 32, 152 48 C156 58, 148 70, 132 72 C110 74, 92 60, 74 72 C52 84, 34 74, 22 60 Z"
          fill={`url(#${bodyGradId})`}
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {!silhouette && (
          <>
            <path
              d="M36 64 C52 76, 70 68, 86 60 C104 54, 122 68, 140 62"
              stroke="#FFD700"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M54 54 Q62 48 68 54 M76 48 Q84 42 90 48 M98 44 Q106 38 112 44"
              stroke="#a7f3d0"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}
        <path
          d="M132 36 L142 12 L139 38 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M122 36 L128 18 L128 38 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M150 54 Q168 58 164 74 M146 58 Q160 68 152 80"
          stroke={silhouette ? silFin : '#FFD700'}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {!silhouette && (
          <circle cx="140" cy="40" r="3" fill="#FFD700" stroke={stroke} strokeWidth="1.2" />
        )}
        {renderStandardEye(138, 49, 4.8, '#fef08a')}
      </svg>
    )
  }

  // 2. SOL Leviathan — Solana Tri-Gradient (#9945FF -> #00D1FF -> #14F195)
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

  // 3. Winged Rays: Giant Freshwater Stingray (kub-stingray) & Giant Manta Ray (sol-manta)
  if (fish.id === 'kub-stingray' || fish.id === 'sol-manta') {
    const isManta = fish.id === 'sol-manta'
    return (
      <svg
        viewBox="0 0 180 110"
        className={className}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={silhouette ? 'Unknown fish' : fish.englishName}
      >
        <defs>
          <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={silhouette ? silBody : fish.primaryColor} />
            <stop offset="65%" stopColor={silhouette ? silBody : fish.accentColor} />
            <stop offset="100%" stopColor={silhouette ? silBody : fish.secondaryColor} />
          </linearGradient>
        </defs>

        {/* Whip tail */}
        <path
          d="M52 56 Q24 54 10 68"
          stroke={silhouette ? silFin : fish.secondaryColor}
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Wide winged body */}
        <path
          d={
            isManta
              ? 'M48 56 L82 14 L126 38 L156 44 L142 54 L156 64 L126 70 L82 96 Z'
              : 'M44 55 C52 22, 108 16, 146 55 C108 94, 52 88, 44 55 Z'
          }
          fill={`url(#${bodyGradId})`}
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />

        {!silhouette && (
          <>
            <path
              d="M72 44 C86 40, 104 42, 118 48 M72 66 C86 70, 104 68, 118 62"
              stroke={fish.secondaryColor}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.7"
            />
            {!isManta && (
              <>
                <circle cx="84" cy="48" r="2.6" fill="#fef08a" opacity="0.6" />
                <circle cx="98" cy="60" r="2.6" fill="#fef08a" opacity="0.6" />
              </>
            )}
          </>
        )}
        {renderStandardEye(126, 48, 4, isManta ? '#67e8f9' : '#fde047')}
      </svg>
    )
  }

  // 4. Black Marlin (sol-marlin)
  if (fish.id === 'sol-marlin') {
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
            <stop offset="0%" stopColor={silhouette ? silBody : '#1e3a8a'} />
            <stop offset="55%" stopColor={silhouette ? silBody : '#0284c7'} />
            <stop offset="100%" stopColor={silhouette ? silBody : '#e0f2fe'} />
          </linearGradient>
          <linearGradient id={finGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={silhouette ? silFin : '#fbbf24'} />
            <stop offset="100%" stopColor={silhouette ? silFin : '#b45309'} />
          </linearGradient>
        </defs>

        <path
          d="M10 26 L36 55 L10 84 L24 55 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M58 40 L74 14 L106 38 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M72 68 L62 90 L86 72 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="1.8"
        />
        <path
          d="M28 55 C48 34, 98 30, 134 48 L172 52 L134 58 C102 74, 52 74, 28 55 Z"
          fill={`url(#${bodyGradId})`}
          stroke={stroke}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        {!silhouette && (
          <path
            d="M56 44 L60 66 M72 42 L76 68 M88 42 L92 67 M104 44 L108 65"
            stroke="#fbbf24"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
        )}
        {renderStandardEye(125, 48, 4.4, '#fde047')}
      </svg>
    )
  }

  // 5. Catfish family: Mekong Giant Catfish (kub-catfish) & Walking Catfish (kub-walking-catfish)
  if (fish.id === 'kub-catfish' || fish.id === 'kub-walking-catfish') {
    const isGiant = fish.id === 'kub-catfish'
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
            <stop offset="55%" stopColor={silhouette ? silBody : fish.accentColor} />
            <stop offset="100%" stopColor={silhouette ? silBody : fish.secondaryColor} />
          </linearGradient>
          <linearGradient id={finGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={silhouette ? silFin : fish.accentColor} />
            <stop offset="100%" stopColor={silhouette ? silFin : fish.primaryColor} />
          </linearGradient>
        </defs>

        {isGiant ? (
          <path
            d="M14 32 L40 56 L14 82 L26 56 Z"
            fill={`url(#${finGradId})`}
            stroke={stroke}
            strokeWidth="2.2"
          />
        ) : (
          <path
            d="M14 56 C14 40, 30 40, 38 56 C30 72, 14 72, 14 56 Z"
            fill={`url(#${finGradId})`}
            stroke={stroke}
            strokeWidth="2.2"
          />
        )}
        <path
          d={isGiant ? 'M72 34 L86 16 L102 36 Z' : 'M44 38 L108 36 L112 44 L42 46 Z'}
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2"
        />
        <path
          d="M66 74 L58 92 L82 78 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="1.8"
        />
        <path
          d="M32 56 C48 28, 114 26, 148 52 C152 60, 148 68, 136 74 C104 86, 52 84, 32 56 Z"
          fill={`url(#${bodyGradId})`}
          stroke={stroke}
          strokeWidth="2.3"
        />
        <path
          d="M145 58 Q166 62 162 82 M140 62 Q156 76 146 90"
          stroke={silhouette ? silFin : '#fde047'}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {!silhouette && (
          <path
            d="M114 42 C108 52, 108 62, 114 70"
            stroke="#fef3c7"
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}
        {renderStandardEye(130, 48, 4.2, '#fef08a')}
      </svg>
    )
  }

  // 6. All remaining 21 species with tailored shapes, fins & markings
  const isFeatherback = fish.id === 'kub-featherback'
  const isSlenderPredator =
    fish.id === 'kub-snakehead' ||
    fish.id === 'kub-giant-snakehead' ||
    fish.id === 'sol-kingfish' ||
    fish.id === 'sol-barracuda' ||
    fish.id === 'sol-shad'
  const isRoundedTail =
    fish.id === 'kub-snakehead' ||
    fish.id === 'kub-giant-snakehead' ||
    fish.id === 'sol-grouper' ||
    fish.id === 'kub-perch'
  const isTuna = fish.id === 'sol-tuna'
  const isTiger = fish.id === 'kub-tigerfish'
  const isGrouper = fish.id === 'sol-grouper'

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

      {isRoundedTail ? (
        <path
          d="M14 55 C14 36, 30 36, 38 55 C30 74, 14 74, 14 55 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2.2"
        />
      ) : (
        <path
          d="M12 28 L40 55 L12 82 L24 55 Z"
          fill={`url(#${finGradId})`}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      <path
        d={
          isTuna
            ? 'M78 34 L88 12 L100 34 Z M48 40 L54 30 L60 40 M62 38 L68 28 L74 38'
            : isFeatherback
              ? 'M76 34 L84 20 L92 34 Z'
              : isTiger
                ? 'M52 38 L60 16 L72 34 L84 18 L96 34 L108 22 L114 38'
                : 'M56 36 C72 16, 98 16, 112 36 Z'
        }
        fill={silhouette ? silFin : isTuna ? '#fde047' : `url(#${finGradId})`}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <path
        d={
          isFeatherback
            ? 'M34 62 C52 84, 96 86, 114 72 L34 62 Z'
            : 'M78 72 L66 90 L94 74 Z'
        }
        fill={silhouette ? silFin : isTuna ? '#fde047' : `url(#${finGradId})`}
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <path
        d={
          isSlenderPredator
            ? 'M28 55 C48 36, 118 34, 158 55 C120 76, 48 74, 28 55 Z'
            : isFeatherback
              ? 'M30 58 C46 28, 108 24, 148 54 C124 78, 52 80, 30 58 Z'
              : 'M32 55 C48 24, 114 22, 152 54 C118 86, 48 86, 32 55 Z'
        }
        fill={`url(#${bodyGradId})`}
        stroke={stroke}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />

      <path
        d="M96 58 L76 70 L98 67 Z"
        fill={silhouette ? silFin : isTuna ? '#fde047' : fish.secondaryColor}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {!silhouette && fish.id === 'kub-featherback' && (
        <>
          <circle cx="52" cy="60" r="4.2" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.2" />
          <circle cx="65" cy="63" r="4" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.2" />
          <circle cx="78" cy="64" r="3.6" fill="#0f172a" stroke="#f8fafc" strokeWidth="1.2" />
        </>
      )}

      {!silhouette && isTiger && (
        <path
          d="M54 36 L58 72 M72 34 L76 74 M92 34 L96 74 M110 38 L114 70"
          stroke="#18181b"
          strokeWidth="5.2"
          strokeLinecap="round"
          opacity="0.82"
        />
      )}

      {!silhouette && isGrouper && (
        <>
          <circle cx="66" cy="48" r="3.2" fill="#431407" opacity="0.55" />
          <circle cx="84" cy="58" r="3.6" fill="#431407" opacity="0.55" />
          <circle cx="96" cy="44" r="3" fill="#431407" opacity="0.55" />
          <circle cx="110" cy="56" r="3.4" fill="#431407" opacity="0.55" />
        </>
      )}

      {!silhouette &&
        (fish.id === 'kub-tilapia' ||
          fish.id === 'kub-snakehead' ||
          fish.id === 'kub-gourami' ||
          fish.id === 'sol-mackerel' ||
          fish.id === 'sol-kingfish' ||
          fish.id === 'sol-barracuda') && (
          <path
            d="M62 42 L66 62 M78 40 L82 64 M94 40 L98 64 M108 43 L112 62"
            stroke="#0f172a"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.38"
          />
        )}

      {!silhouette && fish.id === 'sol-skipjack' && (
        <path
          d="M54 62 Q86 68 118 62 M58 68 Q86 74 114 68"
          stroke="#1e1b4b"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.7"
        />
      )}

      {!silhouette && (fish.id === 'kub-hampala' || fish.id === 'kub-barb') && (
        <circle cx="88" cy="52" r="4.5" fill="#0f172a" opacity="0.7" />
      )}

      {!silhouette && fish.id === 'kub-carp' && (
        <path
          d="M64 48 Q72 42 78 48 M82 54 Q90 48 96 54 M84 42 Q92 36 98 42"
          stroke="#fef3c7"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.7"
        />
      )}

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
