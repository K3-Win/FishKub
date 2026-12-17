import { useEffect, useState } from 'react'
import { usePrivy, useWallets } from '@privy-io/react-auth'
import { BrowserProvider, type Eip1193Provider, type JsonRpcSigner } from 'ethers'
import {
  ArrowRightLeft,
  CheckCircle2,
  Coins,
  ExternalLink,
  Sparkles,
  Trophy,
  Wallet,
  X,
} from 'lucide-react'
import { FISH_BY_ID, getTierBadgeClasses, getTierDisplayLabel } from '../data/fish'
import { UI_ASSETS } from '../data/uiAssets'
import { ZONES } from '../data/zones'
import type { CaughtFish, ZoneId } from '../types/game'
import {
  openEntropyMysteryCrate,
  recordCatchOnKub,
  swapKubToUsdt,
} from '../web3/actions'
import {
  FISHKUBX_CONTRACT_ADDRESS,
  getKubAddressUrl,
  PRIVY_APP_ID,
  shortenAddress,
  type SolanaCluster,
} from '../web3/config'
import { connectSolanaWallet, sendSolanaMemoProof } from '../web3/solana'
import {
  connectEip1193Wallet,
  ensureKubMainnet,
  type DiscoveredWallet,
} from '../web3/wallet'

export interface OnChainReceipt {
  id: string
  kind: 'crate' | 'usdt' | 'trophy' | 'solana' | 'swap'
  label: string
  explorerUrl: string
  timestamp: number
}

interface Web3ModalProps {
  zoneId: ZoneId
  bag: CaughtFish[]
  lastCaughtFish: CaughtFish | null
  evmAddress: string | null
  evmSigner: JsonRpcSigner | null
  evmLabel: string | null
  kubBalance: string
  usdtBalance: string
  discoveredWallets: DiscoveredWallet[]
  solanaAddress: string | null
  solanaCluster: SolanaCluster
  receipts: OnChainReceipt[]
  onClose: () => void
  onConnectEvm: (address: string, signer: JsonRpcSigner, label: string) => void
  onDisconnectEvm: () => void
  onSetSolanaAddress: (addr: string | null) => void
  onSetSolanaCluster: (cluster: SolanaCluster) => void
  onRefreshBalances: () => void
  onCrateFishAwarded: (fish: CaughtFish, txHash: string, explorerUrl: string) => void
  onAddReceipt: (receipt: OnChainReceipt) => void
  onNotify: (msg: string) => void
}

function PrivyConnectControls({
  onPrivyReady,
}: {
  onPrivyReady: (address: string, signer: JsonRpcSigner, label: string) => void
}) {
  const { ready, authenticated, user, login, logout } = usePrivy()
  const { wallets } = useWallets()

  const syncPrivyWallet = async () => {
    const embedded =
      wallets.find((w) => w.walletClientType === 'privy') ?? wallets[0]
    if (!embedded) return
    const eip1193 = (await embedded.getEthereumProvider()) as unknown as Eip1193Provider
    await ensureKubMainnet(eip1193)
    const provider = new BrowserProvider(eip1193)
    const signer = await provider.getSigner()
    const addr = await signer.getAddress()
    const label = user?.email?.address
      ? `Privy (${user.email.address})`
      : 'Privy Embedded'
    onPrivyReady(addr, signer, label)
  }

  return (
    <div className="sdv-card flex flex-wrap items-center justify-between gap-2 rounded-sm p-3">
      <div>
        <div className="text-xs font-black text-[#3b1e0a]">
          Privy Embedded Wallet (Email / Google / Passkey)
        </div>
        <div className="text-[11px] font-semibold text-[#6b3a1e]">
          {authenticated
            ? `เข้าสู่ระบบแล้ว (${wallets[0]?.address ? shortenAddress(wallets[0].address) : 'พร้อมใช้งาน'})`
            : 'เล่นแบบไร้ Popup (showWalletUIs: false) บน KUB Mainnet 96'}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {authenticated ? (
          <>
            <button
              type="button"
              onClick={() => void syncPrivyWallet()}
              className="sdv-btn sdv-btn-green cursor-pointer rounded-sm px-2.5 py-1.5 text-xs font-black"
            >
              ใช้กระเป๋า Privy
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="sdv-btn sdv-btn-wood cursor-pointer rounded-sm px-2.5 py-1.5 text-xs font-extrabold"
            >
              ออกจากระบบ
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!ready}
            onClick={() => login()}
            className="sdv-btn sdv-btn-gold cursor-pointer rounded-sm px-3 py-1.5 text-xs font-black disabled:opacity-45"
          >
            Login with Privy
          </button>
        )}
      </div>
    </div>
  )
}

export function Web3Modal({
  zoneId,
  bag,
  lastCaughtFish,
  evmAddress,
  evmSigner,
  evmLabel,
  kubBalance,
  usdtBalance,
  discoveredWallets,
  solanaAddress,
  solanaCluster,
  receipts,
  onClose,
  onConnectEvm,
  onDisconnectEvm,
  onSetSolanaAddress,
  onSetSolanaCluster,
  onRefreshBalances,
  onCrateFishAwarded,
  onAddReceipt,
  onNotify,
}: Web3ModalProps) {
  const [tab, setTab] = useState<'crate' | 'proof' | 'wallet'>('crate')
  const [busyMsg, setBusyMsg] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [selectedFishUid, setSelectedFishUid] = useState<string>('')
  const [lastKubTrophyTx, setLastKubTrophyTx] = useState<string>('')

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && !busyMsg) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [busyMsg, onClose])

  const trophyCandidates: CaughtFish[] = (() => {
    const list: CaughtFish[] = []
    if (lastCaughtFish) list.push(lastCaughtFish)
    for (const f of bag) {
      if (!list.some((x) => x.uid === f.uid)) list.push(f)
    }
    return list
  })()

  const activeFish =
    trophyCandidates.find((f) => f.uid === selectedFishUid) ??
    trophyCandidates[0] ??
    null

  const handleConnectEip6963 = async (wallet: DiscoveredWallet) => {
    setErrorMsg(null)
    setBusyMsg(`กำลังเชื่อมต่อ ${wallet.name}...`)
    try {
      const { address, signer } = await connectEip1193Wallet(wallet.provider)
      onConnectEvm(address, signer, wallet.name)
      onNotify(`เชื่อมต่อ ${wallet.name} (${shortenAddress(address)}) สำเร็จ`)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เชื่อมต่อกระเป๋าไม่สำเร็จ')
    } finally {
      setBusyMsg(null)
    }
  }

  const handleConnectSolana = async () => {
    setErrorMsg(null)
    setBusyMsg('กำลังเชื่อมต่อ Phantom / Solana...')
    try {
      const addr = await connectSolanaWallet()
      onSetSolanaAddress(addr)
      onNotify(`เชื่อมต่อ Solana (${shortenAddress(addr)}) สำเร็จ`)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เชื่อมต่อ Solana ไม่สำเร็จ')
    } finally {
      setBusyMsg(null)
    }
  }

  const handleOpenCrate = async () => {
    if (!evmSigner) {
      setTab('wallet')
      setErrorMsg('กรุณาเชื่อมต่อกระเป๋า KUB Mainnet (MetaMask / KUB Wallet / Privy) ก่อน')
      return
    }
    setErrorMsg(null)
    setBusyMsg('กำลังเตรียมเปิด Mystery Crate...')
    try {
      const result = await openEntropyMysteryCrate(evmSigner, zoneId, (msg) =>
        setBusyMsg(msg)
      )
      onAddReceipt({
        id: `crate-${result.requestId}`,
        kind: 'crate',
        label: `Durian Entropy Crate #${result.requestId}`,
        explorerUrl: result.explorerUrl,
        timestamp: Date.now(),
      })
      onRefreshBalances()
      onCrateFishAwarded(result.fish, result.txHash, result.explorerUrl)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เปิด Mystery Crate ไม่สำเร็จ')
    } finally {
      setBusyMsg(null)
    }
  }

  const handleSwapKubToUsdt = async () => {
    if (!evmSigner || !evmAddress) {
      setErrorMsg('กรุณาเชื่อมต่อกระเป๋า KUB Mainnet ก่อน')
      return
    }
    setErrorMsg(null)
    setBusyMsg('กำลัง Swap 0.05 KUB → USDT ผ่าน KUBLERX...')
    try {
      const res = await swapKubToUsdt(evmSigner, evmAddress, '0.05')
      onAddReceipt({
        id: `swap-${res.txHash}`,
        kind: 'swap',
        label: `Swap 0.05 KUB → ~${res.expectedUsdt} USDT`,
        explorerUrl: res.explorerUrl,
        timestamp: Date.now(),
      })
      onRefreshBalances()
      onNotify('Swap KUB → USDT สำเร็จ!')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Swap KUB → USDT ไม่สำเร็จ')
    } finally {
      setBusyMsg(null)
    }
  }

  const handleRecordKubTrophy = async () => {
    if (!activeFish) {
      setErrorMsg('ยังไม่มีปลาที่ตกได้ กรุณาตกปลาอย่างน้อย 1 ตัวก่อน')
      return
    }
    if (!evmSigner) {
      setTab('wallet')
      setErrorMsg('กรุณาเชื่อมต่อกระเป๋า KUB Mainnet ก่อน')
      return
    }
    setErrorMsg(null)
    setBusyMsg('กำลังบันทึก Trophy ลง KUB Mainnet (96)...')
    try {
      const res = await recordCatchOnKub(evmSigner, activeFish)
      setLastKubTrophyTx(res.txHash)
      onAddReceipt({
        id: `trophy-${res.txHash}`,
        kind: 'trophy',
        label: `KUB Trophy: ${FISH_BY_ID[activeFish.speciesId]?.thaiName ?? activeFish.speciesId}`,
        explorerUrl: res.explorerUrl,
        timestamp: Date.now(),
      })
      onRefreshBalances()
      onNotify('บันทึก Trophy บน KUB Mainnet สำเร็จ!')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'บันทึก Trophy ไม่สำเร็จ')
    } finally {
      setBusyMsg(null)
    }
  }

  const handleSendSolanaProof = async () => {
    if (!activeFish) {
      setErrorMsg('ยังไม่มีปลาที่ตกได้ กรุณาตกปลาอย่างน้อย 1 ตัวก่อน')
      return
    }
    setErrorMsg(null)
    setBusyMsg(`กำลังส่ง SPL Memo ลง Solana (${solanaCluster})...`)
    try {
      const res = await sendSolanaMemoProof({
        fish: activeFish,
        kubTxHash: lastKubTrophyTx || undefined,
        cluster: solanaCluster,
      })
      onAddReceipt({
        id: `sol-${res.signature}`,
        kind: 'solana',
        label: `Solana Memo Proof (${solanaCluster})`,
        explorerUrl: res.explorerUrl,
        timestamp: Date.now(),
      })
      onNotify('บันทึก Cross-Chain Proof บน Solana สำเร็จ!')
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ส่ง Solana Memo ไม่สำเร็จ')
    } finally {
      setBusyMsg(null)
    }
  }

  const currentZone = ZONES[zoneId]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-5"
      onClick={() => !busyMsg && onClose()}
    >
      <div
        className="sdv-parchment flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sdv-wood flex items-center justify-between border-x-0 border-t-0 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="sdv-btn sdv-btn-gold flex h-8 w-8 items-center justify-center rounded-sm">
              <img src={UI_ASSETS.crateIcon} alt="" className="h-5 w-5 object-contain" />
            </div>
            <div>
              <h2 className="text-sm font-black text-[#fff8e7] sm:text-base">
                On-Chain Arcade Hub · KUB (96) × Solana
              </h2>
              <p className="font-mono text-[11px] font-bold text-[#fde68a]">
                {evmAddress
                  ? `${evmLabel ?? 'KUB'}: ${shortenAddress(evmAddress)} · ${kubBalance} KUB · ${usdtBalance} USDT`
                  : 'ยังไม่ได้เชื่อมกระเป๋า KUB Mainnet'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={Boolean(busyMsg)}
            onClick={onClose}
            aria-label="Close Web3 Hub"
            className="sdv-btn sdv-btn-wood cursor-pointer rounded-sm p-1.5 disabled:opacity-45"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b-2 border-[#7d4723] bg-[#e9cf95]">
          <button
            type="button"
            onClick={() => setTab('crate')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold sm:text-sm ${
              tab === 'crate'
                ? 'border-b-4 border-[#3a1c0a] bg-[#faeccb] text-[#3b1e0a]'
                : 'text-[#6b3a1e] hover:bg-[#f4deb0]'
            }`}
          >
            <img src={UI_ASSETS.crateIcon} alt="" className="h-4 w-4 object-contain" />
            <span>Durian Crate</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('proof')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold sm:text-sm ${
              tab === 'proof'
                ? 'border-b-4 border-[#3a1c0a] bg-[#faeccb] text-[#3b1e0a]'
                : 'text-[#6b3a1e] hover:bg-[#f4deb0]'
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span>Trophy & Solana</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('wallet')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold sm:text-sm ${
              tab === 'wallet'
                ? 'border-b-4 border-[#3a1c0a] bg-[#faeccb] text-[#3b1e0a]'
                : 'text-[#6b3a1e] hover:bg-[#f4deb0]'
            }`}
          >
            <Wallet className="h-4 w-4" />
            <span>Wallet & Swap</span>
          </button>
        </div>

        {/* Body */}
        <div className="space-y-3 overflow-y-auto p-4">
          {!FISHKUBX_CONTRACT_ADDRESS && (
            <div className="rounded-sm border-2 border-amber-700 bg-amber-100 px-3 py-2 text-xs font-bold text-amber-950">
              หมายเหตุ: ยังไม่ได้ใส่ <code className="font-mono">VITE_FISHKUBX_CONTRACT</code>{' '}
              — สามารถเชื่อมต่อกระเป๋า, Swap KUB→USDT และส่ง Solana Memo ได้เลย ส่วนฟีเจอร์ที่เรียกสัญญา
              FishKubXArcade จะทำงานทันทีหลัง deploy ในโฟลเดอร์ <code className="font-mono">blockchain/</code>
            </div>
          )}

          {busyMsg && (
            <div className="rounded-sm border-2 border-sky-700 bg-sky-100 px-3 py-2 text-xs font-extrabold text-sky-950">
              ⏳ {busyMsg}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-sm border-2 border-rose-700 bg-rose-100 px-3 py-2 text-xs font-extrabold text-rose-950">
              ⚠️ {errorMsg}
            </div>
          )}

          {/* Tab 1: Durian Entropy Mystery Crate */}
          {tab === 'crate' && (
            <div className="space-y-3">
              <div className="sdv-card rounded-sm p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-[#3b1e0a]">
                      Durian Entropy V2.1 Mystery Crate ({currentZone.name})
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-[#6b3a1e]">
                      สุ่มปลาหายากบนเชน KUB Mainnet (96) แบบ Provably-Fair · เซ็นครั้งเดียวรอผล ~6–9 วินาที
                    </p>
                  </div>
                  <span className={`rounded-sm border px-2.5 py-0.5 text-xs font-extrabold ${currentZone.badgeClass}`}>
                    Apex: {currentZone.apexLabel}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-sm border border-[#7d4723] bg-[#f7e4bc] p-2 text-center">
                    <div className="text-[10px] font-extrabold text-[#6b3a1e]">RARE</div>
                    <div className="font-mono text-sm font-black text-sky-800">40%</div>
                  </div>
                  <div className="rounded-sm border border-[#7d4723] bg-[#f7e4bc] p-2 text-center">
                    <div className="text-[10px] font-extrabold text-[#6b3a1e]">EPIC</div>
                    <div className="font-mono text-sm font-black text-violet-800">30%</div>
                  </div>
                  <div className="rounded-sm border border-[#7d4723] bg-[#f7e4bc] p-2 text-center">
                    <div className="text-[10px] font-extrabold text-[#6b3a1e]">LEGENDARY</div>
                    <div className="font-mono text-sm font-black text-amber-700">20%</div>
                  </div>
                  <div className="rounded-sm border border-[#7d4723] bg-[#f7e4bc] p-2 text-center">
                    <div className="text-[10px] font-extrabold text-[#6b3a1e]">
                      {currentZone.apexLabel}
                    </div>
                    <div className="font-mono text-sm font-black text-emerald-800">10%</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#6b3a1e]">
                    ค่าสุ่ม Entropy ~0.016–0.019 KUB (ส่ง 2x headroom และคืนส่วนต่างอัตโนมัติ)
                  </span>
                  <button
                    type="button"
                    disabled={Boolean(busyMsg)}
                    onClick={() => void handleOpenCrate()}
                    className="sdv-btn sdv-btn-gold flex cursor-pointer items-center gap-1.5 rounded-sm px-4 py-2 text-xs font-black disabled:opacity-45"
                  >
                    <Sparkles className="h-4 w-4" />
                    เปิด Mystery Crate บนเชน
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: KUB Trophy & Solana SPL Memo Proof */}
          {tab === 'proof' && (
            <div className="space-y-3">
              <div className="sdv-card rounded-sm p-3.5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-[#3b1e0a]">
                    1. เลือกปลาเพื่อบันทึกบน KUB Mainnet & Solana
                  </h3>
                  <div className="flex items-center gap-1 text-xs font-bold">
                    <span className="text-[#6b3a1e]">Solana Network:</span>
                    {(['devnet', 'mainnet-beta'] as SolanaCluster[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onSetSolanaCluster(c)}
                        className={`cursor-pointer rounded-sm border px-2 py-0.5 text-[11px] font-extrabold ${
                          solanaCluster === c
                            ? 'border-[#3a1c0a] bg-purple-700 text-white'
                            : 'border-[#7d4723] bg-[#f7e4bc] text-[#3b1e0a]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {trophyCandidates.length === 0 ? (
                  <p className="text-xs font-semibold text-[#6b3a1e]">
                    ยังไม่มีปลาที่จับได้ — ลองตกปลา 1 ตัวหรือเปิด Mystery Crate ก่อนครับ
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    <select
                      value={activeFish?.uid ?? ''}
                      onChange={(e) => setSelectedFishUid(e.target.value)}
                      className="w-full rounded-sm border-2 border-[#7d4723] bg-[#faeccb] px-2.5 py-2 text-xs font-bold text-[#3b1e0a]"
                    >
                      {trophyCandidates.map((f) => {
                        const sp = FISH_BY_ID[f.speciesId]
                        return (
                          <option key={f.uid} value={f.uid}>
                            [{getTierDisplayLabel(f.tier, f.zoneId)}] {sp?.thaiName ?? f.speciesId}{' '}
                            ({f.weightKg.toFixed(2)} kg · {ZONES[f.zoneId].name})
                          </option>
                        )
                      })}
                    </select>

                    {activeFish && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#c4955a] bg-[#f7e4bc] px-3 py-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-sm border px-2 py-0.5 text-[10px] font-extrabold uppercase ${getTierBadgeClasses(
                              activeFish.tier,
                              activeFish.zoneId
                            )}`}
                          >
                            {getTierDisplayLabel(activeFish.tier, activeFish.zoneId)}
                          </span>
                          <span className="font-black">
                            {FISH_BY_ID[activeFish.speciesId]?.thaiName}
                          </span>
                          <span className="font-mono text-[#6b3a1e]">
                            {activeFish.weightKg.toFixed(2)} kg
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="grid gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        disabled={Boolean(busyMsg) || !activeFish}
                        onClick={() => void handleRecordKubTrophy()}
                        className="sdv-btn sdv-btn-green flex cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 py-2 text-xs font-black disabled:opacity-45"
                      >
                        <Trophy className="h-4 w-4" />
                        บันทึก Trophy บน KUB (96)
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(busyMsg) || !activeFish}
                        onClick={() => void handleSendSolanaProof()}
                        className="sdv-btn sdv-btn-gold flex cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 py-2 text-xs font-black disabled:opacity-45"
                      >
                        <Sparkles className="h-4 w-4" />
                        ส่ง Solana SPL Memo Proof
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: Wallet Connections & KUB->USDT Swap */}
          {tab === 'wallet' && (
            <div className="space-y-3">
              {PRIVY_APP_ID && (
                <PrivyConnectControls onPrivyReady={onConnectEvm} />
              )}

              {/* EIP-6963 KUB Mainnet Wallets */}
              <div className="sdv-card rounded-sm p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-black text-[#3b1e0a]">
                    KUB Mainnet (96) — MetaMask / KUB Wallet (EIP-6963)
                  </h3>
                  {evmAddress && (
                    <button
                      type="button"
                      onClick={onDisconnectEvm}
                      className="cursor-pointer text-[11px] font-extrabold text-rose-700 underline"
                    >
                      ตัดการเชื่อมต่อ
                    </button>
                  )}
                </div>

                {evmAddress ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#7d4723] bg-[#f7e4bc] px-3 py-2 text-xs">
                      <div className="flex items-center gap-1.5 font-mono font-bold">
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        <span>{shortenAddress(evmAddress)}</span>
                        <a
                          href={getKubAddressUrl(evmAddress)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-700 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                      <div className="font-mono font-black text-[#3b1e0a]">
                        {kubBalance} KUB · {usdtBalance} USDT
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#6b3a1e]">
                        ไม่มี USDT? กด Swap 0.05 KUB → USDT ผ่าน KUBLERX เพื่อใช้ซื้อเหยื่อ 0.1 USDT
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(busyMsg)}
                        onClick={() => void handleSwapKubToUsdt()}
                        className="sdv-btn sdv-btn-gold flex cursor-pointer items-center gap-1 rounded-sm px-3 py-1.5 text-xs font-black disabled:opacity-45"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Swap 0.05 KUB → USDT
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {discoveredWallets.length === 0 ? (
                      <p className="text-xs font-semibold text-[#6b3a1e]">
                        ไม่พบ Browser Wallet (กรุณาเปิด MetaMask หรือ KUB Wallet extension)
                      </p>
                    ) : (
                      discoveredWallets.map((w) => (
                        <button
                          key={w.uuid}
                          type="button"
                          disabled={Boolean(busyMsg)}
                          onClick={() => void handleConnectEip6963(w)}
                          className="sdv-btn sdv-btn-wood flex cursor-pointer items-center gap-2 rounded-sm px-3 py-1.5 text-xs font-extrabold"
                        >
                          <Coins className="h-3.5 w-3.5 text-[#fde68a]" />
                          <span>เชื่อมต่อ {w.name}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Solana Phantom Wallet */}
              <div className="sdv-card flex flex-wrap items-center justify-between gap-2 rounded-sm p-3.5">
                <div>
                  <div className="text-xs font-black text-[#3b1e0a]">
                    Solana Wallet (Phantom / Solflare)
                  </div>
                  <div className="font-mono text-[11px] font-semibold text-[#6b3a1e]">
                    {solanaAddress
                      ? `Connected: ${shortenAddress(solanaAddress)} (${solanaCluster})`
                      : 'ใช้ส่ง SPL Memo Proof เพื่อเก็บโบนัส Solana (+250 pts)'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(busyMsg)}
                  onClick={() => void handleConnectSolana()}
                  className="sdv-btn sdv-btn-gold cursor-pointer rounded-sm px-3 py-1.5 text-xs font-black disabled:opacity-45"
                >
                  {solanaAddress ? 'เชื่อมแล้ว' : 'Connect Phantom'}
                </button>
              </div>
            </div>
          )}

          {/* Recent On-Chain Receipts */}
          {receipts.length > 0 && (
            <div className="sdv-card rounded-sm p-3">
              <div className="mb-1.5 text-xs font-black text-[#3b1e0a]">
                ประวัติธุรกรรมล่าสุด (On-Chain Proofs)
              </div>
              <div className="space-y-1">
                {receipts.slice(0, 5).map((r) => (
                  <a
                    key={r.id}
                    href={r.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-sm border border-[#c4955a] bg-[#f7e4bc] px-2.5 py-1 text-xs font-bold text-[#3b1e0a] hover:bg-[#ffe8b5]"
                  >
                    <span className="truncate">{r.label}</span>
                    <span className="ml-2 inline-flex shrink-0 items-center gap-1 text-sky-800">
                      Explorer <ExternalLink className="h-3 w-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
