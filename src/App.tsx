import { useCallback, useEffect, useState } from 'react'
import type { JsonRpcSigner } from 'ethers'
import { BAITS } from './data/baits'
import { FISH_BY_ID } from './data/fish'
import { getNextUpgradeCost, getUpgradeValue, UPGRADE_TRACKS } from './data/upgrades'
import type { ShopModalId } from './data/world'
import { ZONES } from './data/zones'
import { sound } from './engine/sound'
import {
  applySoftLockGuard,
  findAvailableBait,
  loadSaveState,
  persistSaveState,
  resetSaveState,
} from './engine/storage'
import { CatchModal } from './components/CatchModal'
import { GameWorldStage } from './components/GameWorldStage'
import { ShopModals } from './components/ShopModals'
import { Web3Modal, type OnChainReceipt } from './components/Web3Modal'
import { buyMythicBaitUsdt } from './web3/actions'
import { DEFAULT_SOLANA_CLUSTER, type SolanaCluster } from './web3/config'
import {
  discoverEip6963Wallets,
  fetchKubAndUsdtBalances,
  type DiscoveredWallet,
} from './web3/wallet'
import type { BaitId, CaughtFish, GameSaveState, RodTrack } from './types/game'

interface PendingCatchModal {
  fish: CaughtFish
  isNewSpecies: boolean
  isNewRecordWeight: boolean
}

export function App() {
  const [save, setSave] = useState<GameSaveState>(() => loadSaveState())
  const [activeShopModal, setActiveShopModal] = useState<ShopModalId | null>(null)
  const [web3Open, setWeb3Open] = useState<boolean>(false)
  const [pendingCatch, setPendingCatch] = useState<PendingCatchModal | null>(null)
  const [lastCaughtFish, setLastCaughtFish] = useState<CaughtFish | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState<boolean>(false)

  // Phase 2 Web3 State
  const [discoveredWallets, setDiscoveredWallets] = useState<DiscoveredWallet[]>([])
  const [evmAddress, setEvmAddress] = useState<string | null>(null)
  const [evmSigner, setEvmSigner] = useState<JsonRpcSigner | null>(null)
  const [evmLabel, setEvmLabel] = useState<string | null>(null)
  const [kubBalance, setKubBalance] = useState<string>('0.0000')
  const [usdtBalance, setUsdtBalance] = useState<string>('0.00')
  const [solanaAddress, setSolanaAddress] = useState<string | null>(null)
  const [solanaCluster, setSolanaCluster] = useState<SolanaCluster>(DEFAULT_SOLANA_CLUSTER)
  const [receipts, setReceipts] = useState<OnChainReceipt[]>([])
  const [usdtBusy, setUsdtBusy] = useState<boolean>(false)

  useEffect(() => {
    return discoverEip6963Wallets(setDiscoveredWallets)
  }, [])

  const refreshBalances = useCallback(() => {
    if (!evmAddress) return
    void fetchKubAndUsdtBalances(evmAddress)
      .then((b) => {
        setKubBalance(b.kub)
        setUsdtBalance(b.usdt)
      })
      .catch(() => {
        // Ignore transient RPC rate-limit errors
      })
  }, [evmAddress])

  useEffect(() => {
    refreshBalances()
  }, [refreshBalances])

  useEffect(() => {
    sound.setMuted(save.muted)
    persistSaveState(save)
  }, [save])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  const handleAddReceipt = useCallback((receipt: OnChainReceipt) => {
    setReceipts((prev) => [receipt, ...prev].slice(0, 12))
  }, [])

  const handleConnectEvm = useCallback(
    (address: string, signer: JsonRpcSigner, label: string) => {
      setEvmAddress(address)
      setEvmSigner(signer)
      setEvmLabel(label)
    },
    []
  )

  const handleDisconnectEvm = useCallback(() => {
    setEvmAddress(null)
    setEvmSigner(null)
    setEvmLabel(null)
    setKubBalance('0.0000')
    setUsdtBalance('0.00')
  }, [])

  const handleSwitchZone = useCallback(() => {
    sound.play('splash')
    setSave((prev) => {
      const nextZone = prev.zone === 'kub-river' ? 'solana-sea' : 'kub-river'
      const z = ZONES[nextZone]
      showToast(`ข้ามมา ${z.name} (Apex: ${z.apexLabel})`)
      return { ...prev, zone: nextZone }
    })
  }, [showToast])

  const handleConsumeBait = useCallback((baitId: BaitId) => {
    setSave((prev) => {
      const nextCount = Math.max(0, (prev.baits[baitId] ?? 0) - 1)
      const nextBaits = { ...prev.baits, [baitId]: nextCount }
      const nextSelected =
        nextCount > 0 ? prev.selectedBait : findAvailableBait(nextBaits, prev.selectedBait)
      return {
        ...prev,
        selectedBait: nextSelected,
        baits: nextBaits,
        stats: {
          ...prev.stats,
          totalCasts: prev.stats.totalCasts + 1,
        },
      }
    })
  }, [])

  const handleFailFinish = useCallback(() => {
    setSave((prev) => {
      const { nextState, grantedFreeBait } = applySoftLockGuard(prev)
      if (grantedFreeBait) {
        showToast('เงินและเหยื่อหมด แจก Basic Bait ฟรี 1 ชิ้น')
      }
      return nextState
    })
  }, [showToast])

  const recordFishCatchState = useCallback((fish: CaughtFish) => {
    let isNewSpecies = false
    let isNewRecordWeight = false

    setSave((prev) => {
      const existing = prev.fishpedia[fish.speciesId]
      isNewSpecies = !existing
      isNewRecordWeight = !existing || fish.weightKg > existing.maxWeightKg

      const nextEntry = existing
        ? {
            ...existing,
            count: existing.count + 1,
            maxWeightKg: Math.max(existing.maxWeightKg, fish.weightKg),
          }
        : {
            speciesId: fish.speciesId,
            count: 1,
            maxWeightKg: fish.weightKg,
            firstCaughtAt: fish.caughtAt,
          }

      return {
        ...prev,
        fishpedia: {
          ...prev.fishpedia,
          [fish.speciesId]: nextEntry,
        },
        stats: {
          ...prev.stats,
          totalCaught: prev.stats.totalCaught + 1,
        },
      }
    })

    setLastCaughtFish(fish)
    setPendingCatch({ fish, isNewSpecies, isNewRecordWeight })
  }, [])

  const handleCatchSuccess = useCallback(
    (fish: CaughtFish) => {
      recordFishCatchState(fish)
    },
    [recordFishCatchState]
  )

  const handleCrateFishAwarded = useCallback(
    (fish: CaughtFish) => {
      setWeb3Open(false)
      if (fish.tier === 'apex') {
        sound.play('catchApex')
      } else if (fish.tier === 'legendary') {
        sound.play('catchLegendary')
      } else {
        sound.play('catchRare')
      }
      recordFishCatchState(fish)
      showToast('เปิด Durian Entropy Mystery Crate สำเร็จ!')
    },
    [recordFishCatchState, showToast]
  )

  const handleSellNow = useCallback(
    (fish: CaughtFish) => {
      sound.play('coin')
      const species = FISH_BY_ID[fish.speciesId]
      setSave((prev) => ({
        ...prev,
        gold: prev.gold + fish.sellGold,
        stats: {
          ...prev.stats,
          totalEarned: prev.stats.totalEarned + fish.sellGold,
        },
      }))
      setPendingCatch(null)
      showToast(`ขาย ${species?.thaiName ?? 'ปลา'} +${fish.sellGold}G`)
    },
    [showToast]
  )

  const handleKeepInBag = useCallback(
    (fish: CaughtFish) => {
      const species = FISH_BY_ID[fish.speciesId]
      setSave((prev) => {
        const updated: GameSaveState = {
          ...prev,
          bag: [fish, ...prev.bag],
        }
        const { nextState, grantedFreeBait } = applySoftLockGuard(updated)
        if (grantedFreeBait) {
          showToast('เงินและเหยื่อหมด แจก Basic Bait ฟรี 1 ชิ้น')
        } else {
          showToast(`เก็บ ${species?.thaiName ?? 'ปลา'} ลงกระเป๋า`)
        }
        return nextState
      })
      setPendingCatch(null)
    },
    [showToast]
  )

  const handleSelectBait = useCallback((baitId: BaitId) => {
    setSave((prev) => {
      if ((prev.baits[baitId] ?? 0) <= 0) return prev
      return { ...prev, selectedBait: baitId }
    })
  }, [])

  const handleBuyBait = useCallback(
    (baitId: BaitId) => {
      const bait = BAITS[baitId]
      setSave((prev) => {
        if (prev.gold < bait.costGold) return prev
        sound.play('coin')
        return {
          ...prev,
          gold: prev.gold - bait.costGold,
          selectedBait: baitId,
          baits: {
            ...prev.baits,
            [baitId]: (prev.baits[baitId] ?? 0) + 1,
          },
        }
      })
      showToast(`ซื้อ ${bait.name} (+1)`)
    },
    [showToast]
  )

  const handleBuyMythicBaitUsdt = useCallback(() => {
    if (!evmSigner || !evmAddress) {
      setActiveShopModal(null)
      setWeb3Open(true)
      showToast('กรุณาเชื่อมต่อกระเป๋า KUB Mainnet ก่อนซื้อด้วย 0.1 USDT')
      return
    }
    setUsdtBusy(true)
    void buyMythicBaitUsdt(evmSigner, evmAddress, 1)
      .then((res) => {
        sound.play('catchApex')
        setSave((prev) => ({
          ...prev,
          selectedBait: 'kub-sol',
          baits: {
            ...prev.baits,
            'kub-sol': (prev.baits['kub-sol'] ?? 0) + 1,
          },
        }))
        handleAddReceipt({
          id: `usdt-${res.txHash}`,
          kind: 'usdt',
          label: 'ซื้อ KUB·SOL Bait (0.1 USDT)',
          explorerUrl: res.explorerUrl,
          timestamp: Date.now(),
        })
        refreshBalances()
        showToast('ซื้อ KUB·SOL Bait ด้วย 0.1 USDT สำเร็จ (+1)')
      })
      .catch((err: unknown) => {
        showToast(err instanceof Error ? err.message : 'ซื้อด้วย USDT ไม่สำเร็จ')
      })
      .finally(() => {
        setUsdtBusy(false)
      })
  }, [evmAddress, evmSigner, handleAddReceipt, refreshBalances, showToast])

  const handleUpgradeRod = useCallback(
    (track: RodTrack) => {
      setSave((prev) => {
        const curLevel = prev.upgrades[track] ?? 1
        const cost = getNextUpgradeCost(track, curLevel)
        if (cost === null || prev.gold < cost) return prev
        sound.play('upgrade')
        const nextLevel = curLevel + 1
        const nextVal = getUpgradeValue(track, nextLevel)
        const spec = UPGRADE_TRACKS[track]
        showToast(
          `อัปเกรด ${spec.name} Lv.${nextLevel} (${
            track === 'reelSpeed' ? nextVal.toFixed(2) : nextVal
          }${spec.unit})`
        )
        return {
          ...prev,
          gold: prev.gold - cost,
          upgrades: {
            ...prev.upgrades,
            [track]: nextLevel,
          },
        }
      })
    },
    [showToast]
  )

  const handleSellBagFish = useCallback(
    (uid: string) => {
      setSave((prev) => {
        const target = prev.bag.find((f) => f.uid === uid)
        if (!target) return prev
        sound.play('coin')
        showToast(`ขายปลา +${target.sellGold}G`)
        return {
          ...prev,
          gold: prev.gold + target.sellGold,
          bag: prev.bag.filter((f) => f.uid !== uid),
          stats: {
            ...prev.stats,
            totalEarned: prev.stats.totalEarned + target.sellGold,
          },
        }
      })
    },
    [showToast]
  )

  const handleSellAllBag = useCallback(() => {
    setSave((prev) => {
      if (prev.bag.length === 0) return prev
      const total = prev.bag.reduce((sum, f) => sum + f.sellGold, 0)
      const count = prev.bag.length
      sound.play('coin')
      showToast(`ขายปลา ${count} ตัว +${total.toLocaleString()}G`)
      return {
        ...prev,
        gold: prev.gold + total,
        bag: [],
        stats: {
          ...prev.stats,
          totalEarned: prev.stats.totalEarned + total,
        },
      }
    })
  }, [showToast])

  const handleToggleMute = useCallback(() => {
    setSave((prev) => ({ ...prev, muted: !prev.muted }))
  }, [])

  const handleResetSave = useCallback(() => {
    if (!confirmReset) {
      setConfirmReset(true)
      window.setTimeout(() => setConfirmReset(false), 3000)
      return
    }
    const fresh = resetSaveState()
    setSave(fresh)
    setPendingCatch(null)
    setActiveShopModal(null)
    setConfirmReset(false)
    showToast('รีเซ็ตเซฟแล้ว (50G + 3 Basic Bait)')
  }, [confirmReset, showToast])

  const activeBaitCount = save.baits[save.selectedBait] ?? 0
  const discoveredCount = Object.keys(save.fishpedia).length

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#1a110b]">
      <GameWorldStage
        zoneId={save.zone}
        gold={save.gold}
        selectedBait={save.selectedBait}
        baitCount={activeBaitCount}
        bagCount={save.bag.length}
        discoveredCount={discoveredCount}
        upgrades={save.upgrades}
        muted={save.muted}
        evmAddress={evmAddress}
        hasPendingModal={Boolean(pendingCatch || activeShopModal || web3Open)}
        onConsumeBait={handleConsumeBait}
        onCatchSuccess={handleCatchSuccess}
        onFailFinish={handleFailFinish}
        onOpenShopModal={(modal) => setActiveShopModal(modal)}
        onOpenWeb3Hub={() => setWeb3Open(true)}
        onSwitchZone={handleSwitchZone}
        onToggleMute={handleToggleMute}
        onResetSave={handleResetSave}
        confirmReset={confirmReset}
        onNotify={showToast}
      />

      {activeShopModal && (
        <ShopModals
          modal={activeShopModal}
          zoneId={save.zone}
          gold={save.gold}
          selectedBait={save.selectedBait}
          baits={save.baits}
          upgrades={save.upgrades}
          bag={save.bag}
          fishpedia={save.fishpedia}
          evmAddress={evmAddress}
          usdtBusy={usdtBusy}
          onClose={() => setActiveShopModal(null)}
          onSelectBait={handleSelectBait}
          onBuyBait={handleBuyBait}
          onBuyMythicBaitUsdt={handleBuyMythicBaitUsdt}
          onUpgradeRod={handleUpgradeRod}
          onSellBagFish={handleSellBagFish}
          onSellAllBag={handleSellAllBag}
        />
      )}

      {web3Open && (
        <Web3Modal
          zoneId={save.zone}
          bag={save.bag}
          lastCaughtFish={lastCaughtFish}
          evmAddress={evmAddress}
          evmSigner={evmSigner}
          evmLabel={evmLabel}
          kubBalance={kubBalance}
          usdtBalance={usdtBalance}
          discoveredWallets={discoveredWallets}
          solanaAddress={solanaAddress}
          solanaCluster={solanaCluster}
          receipts={receipts}
          onClose={() => setWeb3Open(false)}
          onConnectEvm={handleConnectEvm}
          onDisconnectEvm={handleDisconnectEvm}
          onSetSolanaAddress={setSolanaAddress}
          onSetSolanaCluster={setSolanaCluster}
          onRefreshBalances={refreshBalances}
          onCrateFishAwarded={handleCrateFishAwarded}
          onAddReceipt={handleAddReceipt}
          onNotify={showToast}
        />
      )}

      {pendingCatch && (
        <CatchModal
          fish={pendingCatch.fish}
          isNewSpecies={pendingCatch.isNewSpecies}
          isNewRecordWeight={pendingCatch.isNewRecordWeight}
          onSellNow={handleSellNow}
          onKeepInBag={handleKeepInBag}
        />
      )}

      {toast && (
        <div className="sdv-parchment pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md px-4 py-1.5 text-xs font-extrabold">
          {toast}
        </div>
      )}
    </main>
  )
}

export default App
