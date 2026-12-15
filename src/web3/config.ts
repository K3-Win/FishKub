import { defineChain } from 'viem'

export const KUB_RPC_URLS = [
  'https://rpc.bitkubchain.io',
  'https://rpc.kubchain.io',
  'https://lb.routeme.sh/rpc/evm/96',
] as const

export const KUB_MAINNET = defineChain({
  id: 96,
  name: 'KUB Mainnet',
  nativeCurrency: {
    name: 'KUB',
    symbol: 'KUB',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [...KUB_RPC_URLS],
    },
  },
  blockExplorers: {
    default: {
      name: 'KUBScan',
      url: 'https://www.kubscan.com',
    },
  },
})

export const KKUB_ADDRESS = '0x67eBD850304c70d983B2d1b93ea79c7CD6c3F6b5' as const
export const USDT_ADDRESS = '0x21CdC3706B8C7B1836Df0E533Dd884069521350B' as const
export const KUBLERX_ROUTER_ADDRESS = '0x6A37687F06780ee8B1b8634b7f7c053cCc58672a' as const
export const KUBLERX_QUOTER_ADDRESS = '0x63661462C66f13eD121f394Dc57726c1c33672de' as const
export const DURIAN_ENTROPY_V21_ADDRESS = '0xa32236611eC11980B1F15760eB3432f7e25EFdC8' as const
export const DURIAN_KEEPER_URL = 'https://keeper-v21.durianfun.xyz/reveal'

export const FISHKUBX_CONTRACT_ADDRESS: string = (
  import.meta.env.VITE_FISHKUBX_CONTRACT ?? ''
).trim()

export const PRIVY_APP_ID: string = (
  import.meta.env.VITE_PRIVY_APP_ID ?? ''
).trim()

export type SolanaCluster = 'devnet' | 'mainnet-beta'

export const DEFAULT_SOLANA_CLUSTER: SolanaCluster =
  import.meta.env.VITE_SOLANA_CLUSTER === 'mainnet-beta' ? 'mainnet-beta' : 'devnet'

export const SOLANA_RPC_BY_CLUSTER: Record<SolanaCluster, string> = {
  devnet: 'https://api.devnet.solana.com',
  'mainnet-beta': 'https://api.mainnet-beta.solana.com',
}

export function getKubTxUrl(txHash: string): string {
  return `https://www.kubscan.com/tx/${txHash}`
}

export function getKubAddressUrl(address: string): string {
  return `https://www.kubscan.com/address/${address}`
}

export function getSolanaTxUrl(signature: string, cluster: SolanaCluster): string {
  return cluster === 'mainnet-beta'
    ? `https://explorer.solana.com/tx/${signature}`
    : `https://explorer.solana.com/tx/${signature}?cluster=devnet`
}

export function shortenAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`
}
