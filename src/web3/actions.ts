import { Contract, formatUnits, parseEther, type JsonRpcSigner } from 'ethers'
import { ECONOMY_BALANCE, SHINY_BALANCE } from '../data/balance'
import { BAITS } from '../data/baits'
import { FISH_SPECIES, TIER_SPECS } from '../data/fish'
import type { CaughtFish, RarityTier, ZoneId } from '../types/game'
import {
  DURIAN_ENTROPY_ABI,
  FISHKUBX_ARCADE_ABI,
  KUBLERX_QUOTER_ABI,
  KUBLERX_ROUTER_ABI,
  USDT_ABI,
} from './abis'
import {
  DURIAN_ENTROPY_V21_ADDRESS,
  DURIAN_KEEPER_URL,
  FISHKUBX_CONTRACT_ADDRESS,
  getKubTxUrl,
  KKUB_ADDRESS,
  KUBLERX_QUOTER_ADDRESS,
  KUBLERX_ROUTER_ADDRESS,
  USDT_ADDRESS,
} from './config'
import { getLegacyTxOverrides } from './wallet'

const TIER_BY_INDEX: RarityTier[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'apex',
]

function requireArcadeAddress(): string {
  if (!FISHKUBX_CONTRACT_ADDRESS) {
    throw new Error(
      'ยังไม่ได้ตั้งค่า VITE_FISHKUBX_CONTRACT (กรุณา deploy สัญญา FishKubXArcade และใส่ address ใน .env)'
    )
  }
  return FISHKUBX_CONTRACT_ADDRESS
}

export async function buyMythicBaitUsdt(
  signer: JsonRpcSigner,
  ownerAddress: string,
  qty = 1
): Promise<{ txHash: string; explorerUrl: string }> {
  const arcadeAddress = requireArcadeAddress()
  const totalCost = BigInt(qty) * 100_000n // 0.1 USDT (6 decimals)

  const usdt = new Contract(USDT_ADDRESS, USDT_ABI, signer)
  const currentAllowance = (await usdt.allowance(ownerAddress, arcadeAddress)) as bigint

  if (currentAllowance < totalCost) {
    // Legacy Tether trap: non-zero allowance must be reset to 0 before updating
    if (currentAllowance > 0n) {
      const feeReset = await getLegacyTxOverrides(signer)
      const resetTx = await usdt.approve(arcadeAddress, 0n, feeReset)
      await resetTx.wait()
    }
    const feeApprove = await getLegacyTxOverrides(signer)
    const approveTx = await usdt.approve(arcadeAddress, totalCost, feeApprove)
    await approveTx.wait()
  }

  const arcade = new Contract(arcadeAddress, FISHKUBX_ARCADE_ABI, signer)
  const feeBuy = await getLegacyTxOverrides(signer)
  const tx = await arcade.buyMythicBaitWithUSDT(BigInt(qty), feeBuy)
  await tx.wait()

  return {
    txHash: tx.hash as string,
    explorerUrl: getKubTxUrl(tx.hash as string),
  }
}

export async function swapKubToUsdt(
  signer: JsonRpcSigner,
  recipient: string,
  kubAmountEther = '0.05'
): Promise<{ txHash: string; expectedUsdt: string; explorerUrl: string }> {
  const amountIn = parseEther(kubAmountEther)
  const quoter = new Contract(KUBLERX_QUOTER_ADDRESS, KUBLERX_QUOTER_ABI, signer)

  let amountOutMinimum = 0n
  let expectedUsdt = '0.00'
  try {
    const quote = await quoter.quoteExactInputSingle.staticCall({
      tokenIn: KKUB_ADDRESS,
      tokenOut: USDT_ADDRESS,
      amountIn,
      fee: 500,
      sqrtPriceLimitX96: 0n,
    })
    const quotedOut = quote[0] as bigint
    amountOutMinimum = (quotedOut * 995n) / 1000n
    expectedUsdt = Number(formatUnits(quotedOut, 6)).toFixed(4)
  } catch {
    // Allow swap with 0 minOut fallback only if quoter is temporarily throttled
  }

  const router = new Contract(KUBLERX_ROUTER_ADDRESS, KUBLERX_ROUTER_ABI, signer)
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600)
  const feeOverrides = await getLegacyTxOverrides(signer)

  const tx = await router.exactInputSingle(
    {
      tokenIn: KKUB_ADDRESS,
      tokenOut: USDT_ADDRESS,
      fee: 500,
      recipient,
      deadline,
      amountIn,
      amountOutMinimum,
      sqrtPriceLimitX96: 0n,
    },
    {
      value: amountIn,
      ...feeOverrides,
    }
  )
  await tx.wait()

  return {
    txHash: tx.hash as string,
    expectedUsdt,
    explorerUrl: getKubTxUrl(tx.hash as string),
  }
}

export async function recordCatchOnKub(
  signer: JsonRpcSigner,
  fish: CaughtFish
): Promise<{ txHash: string; explorerUrl: string }> {
  const arcadeAddress = requireArcadeAddress()
  const arcade = new Contract(arcadeAddress, FISHKUBX_ARCADE_ABI, signer)
  const zoneIdx = fish.zoneId === 'kub-river' ? 0 : 1
  const tierIdx = Math.max(0, TIER_BY_INDEX.indexOf(fish.tier))
  const weightCg = Math.max(1, Math.round(fish.weightKg * 100))

  const feeOverrides = await getLegacyTxOverrides(signer)
  const tx = await arcade.recordTrophy(fish.speciesId, zoneIdx, tierIdx, weightCg, feeOverrides)
  await tx.wait()

  return {
    txHash: tx.hash as string,
    explorerUrl: getKubTxUrl(tx.hash as string),
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

export async function openEntropyMysteryCrate(
  signer: JsonRpcSigner,
  zoneId: ZoneId,
  onStatus?: (msg: string) => void
): Promise<{
  fish: CaughtFish
  txHash: string
  requestId: string
  explorerUrl: string
}> {
  const arcadeAddress = requireArcadeAddress()
  const entropy = new Contract(DURIAN_ENTROPY_V21_ADDRESS, DURIAN_ENTROPY_ABI, signer)
  const arcade = new Contract(arcadeAddress, FISHKUBX_ARCADE_ABI, signer)

  onStatus?.('กำลังอ่านค่าธรรมเนียม Durian Entropy V2.1...')
  const cbGas = 150_000
  const baseFee = (await entropy.fee(cbGas)) as bigint
  const valueWithHeadroom = baseFee * 2n
  const zoneIdx = zoneId === 'kub-river' ? 0 : 1

  onStatus?.('กรุณายืนยันธุรกรรมเปิด Mystery Crate...')
  const feeOverrides = await getLegacyTxOverrides(signer)
  const tx = await arcade.openMysteryCrate(zoneIdx, {
    value: valueWithHeadroom,
    ...feeOverrides,
  })
  const receipt = await tx.wait()

  let requestId: bigint | null = null
  for (const log of receipt.logs ?? []) {
    try {
      const parsed = arcade.interface.parseLog(log)
      if (parsed?.name === 'CrateRequested') {
        requestId = parsed.args[0] as bigint
        break
      }
    } catch {
      // Ignore unrelated logs
    }
  }

  if (requestId === null) {
    throw new Error('ไม่พบ CrateRequested event จากธุรกรรม')
  }

  onStatus?.(`ส่งคำขอสุ่ม #${requestId.toString()} แล้ว · เรียก Keeper...`)
  try {
    await fetch(DURIAN_KEEPER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: requestId.toString() }),
    })
  } catch {
    // Keeper fallback handled via polling + self-reveal below
  }

  let settledRoll: {
    settled: boolean
    tier: number
    weightRatioBps: number
    speciesSeed: number
  } | null = null

  for (let attempt = 1; attempt <= 6; attempt++) {
    await sleep(4_000)
    const crate = await arcade.crates(requestId)
    const isSettled = Boolean(crate[2])
    if (isSettled) {
      settledRoll = {
        settled: true,
        tier: Number(crate[3]),
        weightRatioBps: Number(crate[4]),
        speciesSeed: Number(crate[5]),
      }
      break
    }

    onStatus?.(`กำลังรอผลสุ่มบน KUB Mainnet... (${attempt}/6)`)
    if (attempt === 3) {
      try {
        const status = Number(await entropy.status(requestId))
        if (status === 2) {
          onStatus?.('Keeper ช้า · กำลัง self-reveal ผลสุ่ม...')
          const revOverrides = await getLegacyTxOverrides(signer)
          const revTx = await entropy.reveal(requestId, revOverrides)
          await revTx.wait()
        } else if (status === 4) {
          const setOverrides = await getLegacyTxOverrides(signer)
          const setTx = await arcade.settle(requestId, setOverrides)
          await setTx.wait()
        }
      } catch {
        // Keep polling if another keeper revealed simultaneously
      }
    }
  }

  if (!settledRoll) {
    throw new Error('รอผล Durian Entropy นานเกินไป (ลองกดตรวจสอบอีกครั้งในภายหลัง)')
  }

  const tier = TIER_BY_INDEX[settledRoll.tier] ?? 'rare'
  const candidates = FISH_SPECIES.filter(
    (f) => f.zoneId === zoneId && f.tier === tier
  )
  const species =
    candidates[settledRoll.speciesSeed % Math.max(1, candidates.length)] ??
    FISH_SPECIES[0]
  const spec = TIER_SPECS[tier]

  const weightRatio = Math.max(0, Math.min(1, settledRoll.weightRatioBps / 10_000))
  const weightKg =
    Math.round((spec.minWeight + weightRatio * (spec.maxWeight - spec.minWeight)) * 100) /
    100
  const goldMultiplier =
    ECONOMY_BALANCE.sellWeightMultiplierMin +
    ECONOMY_BALANCE.sellWeightMultiplierSpan * weightRatio
  const baseSellGold = Math.max(1, Math.round(species.baseGold * goldMultiplier))
  const shinyChancePct = (100 / SHINY_BALANCE.baseOdds) * BAITS['kub-sol'].shinyMultiplier
  const isShiny = (settledRoll.speciesSeed + settledRoll.weightRatioBps) % 100 < shinyChancePct
  const sellGold = isShiny
    ? Math.round(baseSellGold * SHINY_BALANCE.goldMultiplier)
    : baseSellGold
  const displayOdds = isShiny
    ? species.baseOdds * SHINY_BALANCE.rarityMultiplier
    : species.baseOdds

  const fish: CaughtFish = {
    uid: `entropy-${requestId.toString()}-${Date.now()}`,
    speciesId: species.id,
    zoneId,
    tier,
    weightKg,
    sellGold,
    baseOdds: species.baseOdds,
    displayOdds,
    luckUsed: 25,
    isShiny,
    baitUsed: 'kub-sol',
    caughtAt: Date.now(),
  }

  return {
    fish,
    txHash: tx.hash as string,
    requestId: requestId.toString(),
    explorerUrl: getKubTxUrl(tx.hash as string),
  }
}
