import { useEffect, useState } from 'react'
import {
  ArrowUpCircle,
  Backpack,
  BookOpen,
  Check,
  Coins,
  Fish,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react'
import { BAIT_LIST } from '../data/baits'
import { SHINY_BALANCE } from '../data/balance'
import {
  FISH_BY_ID,
  FISH_SPECIES,
  getTierBadgeClasses,
  getTierDisplayLabel,
  getZoneFish,
} from '../data/fish'
import {
  getNextUpgradeCost,
  getRodTierInfo,
  getUpgradeValue,
  MAX_UPGRADE_LEVEL,
  UPGRADE_TRACK_LIST,
} from '../data/upgrades'
import type { ShopModalId } from '../data/world'
import { ZONE_LIST } from '../data/zones'
import {
  computeEffectiveOdds,
  computeEffectiveRollSpeed,
  computeMaxDepthFromLuck,
  computeShinyChancePct,
  computeTotalLuck,
  formatOdds,
} from '../engine/rng'
import type {
  BaitId,
  CaughtFish,
  FishpediaEntry,
  RodTrack,
  RodUpgrades,
  ZoneId,
} from '../types/game'
import { FishArt } from './FishArt'

interface ShopModalsProps {
  modal: ShopModalId
  zoneId: ZoneId
  gold: number
  selectedBait: BaitId
  baits: Record<BaitId, number>
  upgrades: RodUpgrades
  bag: CaughtFish[]
  fishpedia: Record<string, FishpediaEntry>
  evmAddress: string | null
  usdtBusy: boolean
  onClose: () => void
  onSelectBait: (baitId: BaitId) => void
  onBuyBait: (baitId: BaitId) => void
  onBuyMythicBaitUsdt: () => void
  onUpgradeRod: (track: RodTrack) => void
  onSellBagFish: (uid: string) => void
  onSellAllBag: () => void
}

export function ShopModals({
  modal,
  zoneId,
  gold,
  selectedBait,
  baits,
  upgrades,
  bag,
  fishpedia,
  evmAddress,
  usdtBusy,
  onClose,
  onSelectBait,
  onBuyBait,
  onBuyMythicBaitUsdt,
  onUpgradeRod,
  onSellBagFish,
  onSellAllBag,
}: ShopModalsProps) {
  const [marketTab, setMarketTab] = useState<'bag' | 'fishpedia'>('bag')

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const rodLuck = getUpgradeValue('luck', upgrades.luck ?? 1)
  const rollSpeed = getUpgradeValue('rollSpeed', upgrades.rollSpeed ?? 1)
  const pityBonus = getUpgradeValue('pityBonus', upgrades.pityBonus ?? 1)
  const shinyLuck = getUpgradeValue('shinyLuck', upgrades.shinyLuck ?? 1)
  const rodTier = getRodTierInfo(upgrades)

  const totalLuck = computeTotalLuck(rodLuck, selectedBait, false, pityBonus)
  const bonusRollLuck = computeTotalLuck(rodLuck, selectedBait, true, pityBonus)
  const effectiveSpeed = computeEffectiveRollSpeed(rollSpeed, selectedBait)
  const shinyChancePct = computeShinyChancePct(selectedBait, shinyLuck)
  const maxDepth = computeMaxDepthFromLuck(totalLuck)
  const zoneOddsPreview = [...getZoneFish(zoneId)].sort((a, b) => b.baseOdds - a.baseOdds)
  const discoveredCount = Object.keys(fishpedia).length
  const totalBagGold = bag.reduce((sum, item) => sum + item.sellGold, 0)

  const modalTitle =
    modal === 'bait-shop'
      ? 'ร้านเหยื่อ (Bait Shop)'
      : modal === 'rod-shop'
        ? 'ร้านช่างเบ็ด (Rod Smith)'
        : 'ตลาดปลา & สมุดปลา (Fish Market)'

  const ModalIcon =
    modal === 'bait-shop'
      ? ShoppingBag
      : modal === 'rod-shop'
        ? ArrowUpCircle
        : Backpack

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="sdv-parchment flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sdv-wood flex items-center justify-between border-x-0 border-t-0 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="sdv-btn sdv-btn-gold flex h-8 w-8 items-center justify-center rounded-sm">
              <ModalIcon className="h-4 w-4 text-[#3b1e0a]" />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#fff8e7] sm:text-base">
                {modalTitle}
              </h2>
              <p className="font-mono text-xs font-bold text-[#fde68a]">
                {gold.toLocaleString()} Gold
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="sdv-btn sdv-btn-wood cursor-pointer rounded-sm p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {modal === 'market' && (
          <div className="grid grid-cols-2 border-b-2 border-[#7d4723] bg-[#e9cf95]">
            <button
              type="button"
              onClick={() => setMarketTab('bag')}
              className={`flex cursor-pointer items-center justify-center gap-2 py-2.5 text-xs font-extrabold transition sm:text-sm ${
                marketTab === 'bag'
                  ? 'border-b-4 border-[#3a1c0a] bg-[#faeccb] text-[#3b1e0a]'
                  : 'text-[#6b3a1e] hover:bg-[#f4deb0]'
              }`}
            >
              <Backpack className="h-4 w-4" />
              กระเป๋า ({bag.length})
            </button>
            <button
              type="button"
              onClick={() => setMarketTab('fishpedia')}
              className={`flex cursor-pointer items-center justify-center gap-2 py-2.5 text-xs font-extrabold transition sm:text-sm ${
                marketTab === 'fishpedia'
                  ? 'border-b-4 border-[#3a1c0a] bg-[#faeccb] text-[#3b1e0a]'
                  : 'text-[#6b3a1e] hover:bg-[#f4deb0]'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              สมุดปลา ({discoveredCount}/{FISH_SPECIES.length})
            </button>
          </div>
        )}

        <div className="overflow-y-auto p-4">
          {modal === 'bait-shop' && (
            <div className="space-y-3">
              <div className="sdv-card space-y-2.5 rounded-sm p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-[#3b1e0a]">
                    พลังสุ่มปัจจุบัน · เหยื่อ:{' '}
                    <strong className="text-[#b45309]">
                      {BAIT_LIST.find((b) => b.id === selectedBait)?.name}
                    </strong>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] font-black">
                    <span className="rounded-sm border border-emerald-600 bg-emerald-100 px-2 py-0.5 text-emerald-900">
                      Luck x{totalLuck.toFixed(2)}
                    </span>
                    <span className="rounded-sm border border-cyan-600 bg-cyan-100 px-2 py-0.5 text-cyan-900">
                      10th Bonus x{bonusRollLuck.toFixed(1)}
                    </span>
                    <span className="rounded-sm border border-sky-600 bg-sky-100 px-2 py-0.5 text-sky-900">
                      Speed {effectiveSpeed.toFixed(2)}x
                    </span>
                    <span className="rounded-sm border border-blue-600 bg-blue-100 px-2 py-0.5 text-blue-900">
                      ลึกสุด {maxDepth}m
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-sm border border-amber-500 bg-amber-100 px-2 py-0.5 text-[#78350f]">
                      <Sparkles className="h-3 w-3 text-amber-600" />
                      ไชนี่ {shinyChancePct.toFixed(1)}% (x{SHINY_BALANCE.goldMultiplier})
                    </span>
                  </div>
                </div>

                <div className="max-h-36 overflow-y-auto rounded-sm border border-[#cfa76a] bg-[#f7e4bc] p-2">
                  <div className="mb-1.5 text-[10px] font-extrabold text-[#6b3a1e]">
                    โอกาสสุ่มติดปลาในโซนนี้ (แสดงเป็นค่าสุทธิหลังหัก Luck ของคุณ)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {zoneOddsPreview.map((species) => (
                      <div
                        key={species.id}
                        className="flex items-center justify-between gap-1.5 rounded-sm border border-[#cfa76a] bg-[#fff9ea] px-2 py-1 text-[11px]"
                      >
                        <div className="flex min-w-0 items-center gap-1">
                          <span
                            className={`shrink-0 rounded-sm border px-1 py-0.2 text-[9px] font-extrabold uppercase ${getTierBadgeClasses(
                              species.tier,
                              zoneId
                            )}`}
                          >
                            {getTierDisplayLabel(species.tier, zoneId)}
                          </span>
                          <span className="truncate font-bold text-[#3b1e0a]">
                            {species.thaiName}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] font-black text-[#b45309]">
                          {formatOdds(computeEffectiveOdds(species.baseOdds, totalLuck))}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {BAIT_LIST.map((bait) => {
                  const owned = baits[bait.id] ?? 0
                  const isSelected = selectedBait === bait.id
                  const canAfford = gold >= bait.costGold
                  const isSpecial = bait.id === 'kub-sol'

                  return (
                    <div
                      key={bait.id}
                      className={`sdv-card flex flex-col justify-between rounded-sm p-3 ${
                        isSelected ? 'ring-2 ring-[#15803d]' : ''
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-black text-[#3b1e0a]">{bait.name}</span>
                              {isSpecial && (
                                <Sparkles className="h-3.5 w-3.5 text-[#b45309]" />
                              )}
                            </div>
                            <div className="text-xs font-semibold text-[#6b3a1e]">
                              {bait.thaiName}
                            </div>
                          </div>
                          <span className="rounded-sm border border-[#7d4723] bg-[#f1d9a7] px-2 py-0.5 font-mono text-xs font-black text-[#3b1e0a]">
                            x{owned}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#5c3216]">
                          {bait.description}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1 font-mono text-[10px] font-extrabold">
                          <span className="rounded-sm bg-emerald-100 px-1.5 py-0.5 text-emerald-900">
                            +{bait.luckAdd}x Luck
                          </span>
                          <span className="rounded-sm bg-sky-100 px-1.5 py-0.5 text-sky-900">
                            {bait.rollSpeedMultiplier}x Speed
                          </span>
                          <span className="rounded-sm bg-amber-100 px-1.5 py-0.5 text-amber-900">
                            {bait.shinyMultiplier}x Shiny
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={owned <= 0}
                            onClick={() => onSelectBait(bait.id)}
                            className={`sdv-btn flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-sm px-2.5 py-1.5 text-xs font-extrabold disabled:cursor-not-allowed disabled:opacity-45 ${
                              isSelected ? 'sdv-btn-green' : 'sdv-btn-wood'
                            }`}
                          >
                            {isSelected ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                กำลังใช้
                              </>
                            ) : (
                              'เลือกใช้'
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyBait(bait.id)}
                            className="sdv-btn sdv-btn-gold flex cursor-pointer items-center gap-1 rounded-sm px-3 py-1.5 text-xs font-black disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            ซื้อ {bait.costGold}G
                          </button>
                        </div>

                        {isSpecial && (
                          <button
                            type="button"
                            disabled={usdtBusy}
                            onClick={onBuyMythicBaitUsdt}
                            className="sdv-btn sdv-btn-green flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-sm px-2.5 py-1.5 text-xs font-black disabled:opacity-45"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            {usdtBusy
                              ? 'กำลังทำธุรกรรม USDT...'
                              : evmAddress
                                ? 'ซื้อบน KUB ด้วย 0.1 USDT (+250 Bonus)'
                                : 'เชื่อมกระเป๋าเพื่อซื้อด้วย 0.1 USDT'}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {modal === 'rod-shop' && (
            <div className="space-y-3">
              <div className="sdv-card flex flex-wrap items-center justify-between gap-2 rounded-sm px-3 py-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#3b1e0a]">
                  <span
                    className="inline-block h-3.5 w-3.5 rounded-xs border border-[#3a1c0a]"
                    style={{ backgroundColor: rodTier.color }}
                  />
                  <span>ระดับเบ็ดปัจจุบัน: {rodTier.thaiName}</span>
                  <span className="text-[#6b3a1e]">({rodTier.name})</span>
                </div>
                <span className="font-mono text-xs font-bold text-[#15803d]">
                  อัปเกรดสูงสุด Lv.{MAX_UPGRADE_LEVEL} · ลึกสุด {maxDepth}m
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {UPGRADE_TRACK_LIST.map((spec) => {
                  const level = upgrades[spec.track] ?? 1
                  const curVal = getUpgradeValue(spec.track, level)
                  const nextVal =
                    level < MAX_UPGRADE_LEVEL ? getUpgradeValue(spec.track, level + 1) : null
                  const cost = getNextUpgradeCost(spec.track, level)
                  const canAfford = cost !== null && gold >= cost

                  return (
                    <div
                      key={spec.track}
                      className="sdv-card flex flex-col justify-between rounded-sm p-3.5"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-black text-[#3b1e0a]">{spec.name}</h3>
                            <p className="text-xs font-semibold text-[#6b3a1e]">
                              {spec.thaiName}
                            </p>
                          </div>
                          <span className="rounded-sm bg-sky-800 px-2 py-0.5 font-mono text-xs font-bold text-sky-100">
                            Lv.{level}/{MAX_UPGRADE_LEVEL}
                          </span>
                        </div>

                        <div className="mt-2.5 grid grid-cols-8 gap-1">
                          {Array.from({ length: MAX_UPGRADE_LEVEL }, (_, i) => i + 1).map(
                            (step) => (
                              <div
                                key={step}
                                className={`h-2 rounded-xs border border-[#3a1c0a] ${
                                  step <= level ? 'bg-[#2d9e4f]' : 'bg-[#e2c992]'
                                }`}
                              />
                            )
                          )}
                        </div>

                        <p className="mt-2.5 text-xs text-[#5c3216]">{spec.description}</p>

                        <div className="mt-2.5 rounded-sm border border-[#7d4723] bg-[#f7e4bc] px-2.5 py-1.5 font-mono text-sm">
                          <span className="font-black text-[#3b1e0a]">
                            {curVal.toFixed(2)}
                            {spec.unit}
                          </span>
                          {nextVal !== null && (
                            <span className="font-extrabold text-[#15803d]">
                              {' '}
                              → {nextVal.toFixed(2)}
                              {spec.unit}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={cost === null || !canAfford}
                        onClick={() => onUpgradeRod(spec.track)}
                        className="sdv-btn sdv-btn-green mt-3.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 py-2 text-xs font-black disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {cost === null ? (
                          'MAX LEVEL'
                        ) : (
                          <>
                            <ArrowUpCircle className="h-4 w-4" />
                            อัปเกรด ({cost.toLocaleString()}G)
                          </>
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {modal === 'market' && marketTab === 'bag' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-bold text-[#3b1e0a]">
                  ปลาในกระเป๋า: <strong>{bag.length} ตัว</strong>{' '}
                  {bag.length > 0 && (
                    <span className="text-[#b45309]">
                      ({totalBagGold.toLocaleString()}G)
                    </span>
                  )}
                </div>
                {bag.length > 0 && (
                  <button
                    type="button"
                    onClick={onSellAllBag}
                    className="sdv-btn sdv-btn-gold flex cursor-pointer items-center gap-1.5 rounded-sm px-3 py-1.5 text-xs font-black"
                  >
                    <Coins className="h-4 w-4" />
                    ขายทั้งหมด (+{totalBagGold.toLocaleString()}G)
                  </button>
                )}
              </div>

              {bag.length === 0 ? (
                <div className="sdv-card rounded-sm py-10 text-center text-sm font-semibold text-[#6b3a1e]">
                  <Fish className="mx-auto mb-2 h-8 w-8 text-[#9c6f44]" />
                  กระเป๋ายังว่าง ตกปลาแล้วเก็บมาขายที่นี่ได้
                </div>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {bag.map((item) => {
                    const species = FISH_BY_ID[item.speciesId]
                    if (!species) return null
                    const isShiny = Boolean(item.isShiny)
                    return (
                      <div
                        key={item.uid}
                        className={`sdv-card flex items-center justify-between gap-3 rounded-sm p-2.5 ${
                          isShiny
                            ? 'ring-2 ring-amber-400 bg-gradient-to-br from-[#fffbeb] to-[#fef3c7]'
                            : ''
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="relative rounded-sm bg-[#1d2e28] p-1">
                            <FishArt fish={species} className="h-10 w-16" />
                            {isShiny && (
                              <span className="pointer-events-none absolute -top-1 -right-1 text-xs leading-none text-yellow-300 drop-shadow-[0_0_4px_rgba(255,215,0,0.95)]">
                                ✦
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-black text-[#3b1e0a]">
                                {species.thaiName}
                              </span>
                              <span
                                className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${getTierBadgeClasses(
                                  item.tier,
                                  item.zoneId
                                )}`}
                              >
                                {getTierDisplayLabel(item.tier, item.zoneId)}
                              </span>
                              {isShiny && (
                                <span className="rounded-sm border border-amber-300 bg-gradient-to-r from-amber-400 to-yellow-300 px-1.5 py-0.5 text-[10px] font-black text-[#3b1e0a]">
                                  ✨ SHINY x{SHINY_BALANCE.goldMultiplier}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 font-mono text-xs font-semibold text-[#6b3a1e]">
                              <span className="font-black text-[#b45309]">
                                {formatOdds(item.displayOdds)}
                              </span>{' '}
                              · {item.weightKg.toFixed(2)} kg
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSellBagFish(item.uid)}
                          className="sdv-btn sdv-btn-gold shrink-0 cursor-pointer rounded-sm px-2.5 py-1.5 text-xs font-black"
                        >
                          ขาย +{item.sellGold}G
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {modal === 'market' && marketTab === 'fishpedia' && (
            <div className="space-y-4">
              {ZONE_LIST.map((zone) => {
                const speciesList = getZoneFish(zone.id)
                const zoneFound = speciesList.filter((s) => Boolean(fishpedia[s.id])).length
                return (
                  <div key={zone.id}>
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className={`rounded-sm border px-2.5 py-0.5 text-xs font-extrabold ${zone.badgeClass}`}
                      >
                        {zone.name}
                      </span>
                      <span className="font-mono text-xs font-black text-[#3b1e0a]">
                        {zoneFound} / {speciesList.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {speciesList.map((species) => {
                        const entry = fishpedia[species.id]
                        const unlocked = Boolean(entry)
                        const hasShiny = (entry?.shinyCount ?? 0) > 0
                        return (
                          <div
                            key={species.id}
                            className={`sdv-card rounded-sm p-2.5 ${
                              unlocked
                                ? hasShiny
                                  ? 'ring-2 ring-amber-400/85'
                                  : ''
                                : 'opacity-75'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-extrabold uppercase ${getTierBadgeClasses(
                                  species.tier,
                                  species.zoneId
                                )}`}
                              >
                                {getTierDisplayLabel(species.tier, species.zoneId)}
                              </span>
                              {unlocked && entry && (
                                <div className="flex items-center gap-1">
                                  {hasShiny && (
                                    <span className="rounded-sm border border-amber-300 bg-yellow-300/90 px-1 py-0.2 font-mono text-[10px] font-black text-[#3b1e0a]">
                                      ✨x{entry.shinyCount}
                                    </span>
                                  )}
                                  <span className="font-mono text-[11px] font-bold text-[#6b3a1e]">
                                    x{entry.count}
                                  </span>
                                </div>
                              )}
                            </div>

                            <div className="my-2 flex justify-center rounded-sm bg-[#1c2b26] py-1">
                              <FishArt
                                fish={species}
                                silhouette={!unlocked}
                                className="h-12 w-20"
                              />
                            </div>

                            <div className="text-center">
                              <div className="font-mono text-[10px] font-black text-[#b45309]">
                                {formatOdds(species.baseOdds)}
                              </div>
                              <div className="text-xs font-black text-[#3b1e0a] sm:text-sm">
                                {unlocked ? species.thaiName : '???'}
                              </div>
                              <div className="text-[10px] font-semibold text-[#6b3a1e]">
                                {unlocked ? species.englishName : 'ยังไม่เคยจับได้'}
                              </div>
                              {unlocked && entry && (
                                <div className="mt-1 font-mono text-[11px] font-extrabold text-[#15803d]">
                                  Max {entry.maxWeightKg.toFixed(2)} kg
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
