import { BrowserProvider, Contract, formatEther, formatUnits, type Eip1193Provider, type JsonRpcSigner } from 'ethers'
import { createPublicClient, fallback, http } from 'viem'
import { KUB_MAINNET, KUB_RPC_URLS, USDT_ADDRESS } from './config'
import { USDT_ABI } from './abis'

export interface DiscoveredWallet {
  uuid: string
  name: string
  rdns: string
  icon: string
  provider: Eip1193Provider
}

interface Eip6963AnnounceDetail {
  info: {
    uuid: string
    name: string
    rdns: string
    icon: string
  }
  provider: Eip1193Provider
}

// Rate-limit safe viem public client for KUB Mainnet (96)
export const kubPublicClient = createPublicClient({
  chain: KUB_MAINNET,
  transport: fallback(
    KUB_RPC_URLS.map((url) => http(url, { batch: true, retryCount: 2 })),
    { rank: false }
  ),
  pollingInterval: 12_000,
})

export function discoverEip6963Wallets(
  onUpdate: (wallets: DiscoveredWallet[]) => void
): () => void {
  const map = new Map<string, DiscoveredWallet>()

  const emit = () => {
    onUpdate(Array.from(map.values()))
  }

  const handler = (event: Event) => {
    const custom = event as CustomEvent<Eip6963AnnounceDetail>
    if (!custom.detail?.info || !custom.detail?.provider) return
    const { info, provider } = custom.detail
    map.set(info.rdns || info.uuid, {
      uuid: info.uuid,
      name: info.name,
      rdns: info.rdns,
      icon: info.icon,
      provider,
    })
    emit()
  }

  window.addEventListener('eip6963:announceProvider', handler)
  window.dispatchEvent(new Event('eip6963:requestProvider'))

  const fallbackTimer = window.setTimeout(() => {
    const eth = (window as unknown as { ethereum?: Eip1193Provider }).ethereum
    if (map.size === 0 && eth) {
      map.set('injected', {
        uuid: 'injected-ethereum',
        name: 'Browser Wallet',
        rdns: 'injected.ethereum',
        icon: '',
        provider: eth,
      })
      emit()
    }
  }, 200)

  return () => {
    window.clearTimeout(fallbackTimer)
    window.removeEventListener('eip6963:announceProvider', handler)
  }
}

export async function ensureKubMainnet(provider: Eip1193Provider): Promise<void> {
  const chainIdHex = '0x60'
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: chainIdHex }],
    })
  } catch (err: unknown) {
    const code = (err as { code?: number })?.code
    if (code === 4902) {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: chainIdHex,
            chainName: 'KUB Mainnet',
            nativeCurrency: { name: 'KUB', symbol: 'KUB', decimals: 18 },
            rpcUrls: [...KUB_RPC_URLS],
            blockExplorerUrls: ['https://www.kubscan.com'],
          },
        ],
      })
      return
    }
    throw err
  }
}

export async function connectEip1193Wallet(
  eip1193: Eip1193Provider
): Promise<{ address: string; signer: JsonRpcSigner }> {
  await eip1193.request({ method: 'eth_requestAccounts' })
  await ensureKubMainnet(eip1193)
  const browserProvider = new BrowserProvider(eip1193)
  const signer = await browserProvider.getSigner()
  const address = await signer.getAddress()
  return { address, signer }
}

export async function getLegacyTxOverrides(
  signer: JsonRpcSigner
): Promise<{ type: 0; gasPrice: bigint }> {
  const provider = signer.provider
  if (provider) {
    try {
      const feeData = await provider.getFeeData()
      if (feeData.gasPrice && feeData.gasPrice > 0n) {
        return { type: 0, gasPrice: feeData.gasPrice }
      }
    } catch {
      // Fallback below
    }
  }
  const rpcGasPrice = await kubPublicClient.getGasPrice()
  return { type: 0, gasPrice: rpcGasPrice > 0n ? rpcGasPrice : 30_000_000_000n }
}

export async function fetchKubAndUsdtBalances(
  address: string
): Promise<{ kub: string; usdt: string }> {
  const [kubWei, usdtRaw] = await Promise.all([
    kubPublicClient.getBalance({ address: address as `0x${string}` }),
    (async () => {
      try {
        const roProvider = new BrowserProvider({
          request: ({ method, params }) =>
            kubPublicClient.request({
              method: method as never,
              params: params as never,
            }),
        })
        const usdt = new Contract(USDT_ADDRESS, USDT_ABI, roProvider)
        return (await usdt.balanceOf(address)) as bigint
      } catch {
        return 0n
      }
    })(),
  ])

  const kubNum = Number(formatEther(kubWei))
  const usdtNum = Number(formatUnits(usdtRaw, 6))
  return {
    kub: kubNum.toFixed(4),
    usdt: usdtNum.toFixed(2),
  }
}
