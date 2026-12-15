import { Connection, PublicKey, Transaction, TransactionInstruction } from '@solana/web3.js'
import type { CaughtFish } from '../types/game'
import { FISH_BY_ID, getTierDisplayLabel } from '../data/fish'
import { getSolanaTxUrl, SOLANA_RPC_BY_CLUSTER, type SolanaCluster } from './config'

const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr')

interface PhantomSolanaProvider {
  isPhantom?: boolean
  publicKey?: { toBase58: () => string; toString: () => string }
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{
    publicKey: { toBase58: () => string; toString: () => string }
  }>
  disconnect?: () => Promise<void>
  signAndSendTransaction: (
    tx: Transaction
  ) => Promise<{ signature: string }>
}

export function getSolanaWalletProvider(): PhantomSolanaProvider | null {
  const win = window as unknown as {
    phantom?: { solana?: PhantomSolanaProvider }
    solana?: PhantomSolanaProvider
  }
  return win.phantom?.solana ?? win.solana ?? null
}

export async function connectSolanaWallet(): Promise<string> {
  const provider = getSolanaWalletProvider()
  if (!provider) {
    throw new Error('ไม่พบ Phantom หรือ Solflare Wallet ในเบราว์เซอร์')
  }
  const resp = await provider.connect()
  return resp.publicKey.toBase58()
}

export async function sendSolanaMemoProof(params: {
  fish: CaughtFish
  kubTxHash?: string
  cluster: SolanaCluster
}): Promise<{ signature: string; explorerUrl: string }> {
  const provider = getSolanaWalletProvider()
  if (!provider) {
    throw new Error('กรุณาติดตั้งและเปิด Phantom Wallet ก่อนส่ง Solana Memo')
  }
  if (!provider.publicKey) {
    await provider.connect()
  }
  const pubkeyStr = provider.publicKey?.toBase58()
  if (!pubkeyStr) {
    throw new Error('ไม่สามารถอ่านที่อยู่ Solana Wallet ได้')
  }

  const feePayer = new PublicKey(pubkeyStr)
  const connection = new Connection(SOLANA_RPC_BY_CLUSTER[params.cluster], 'confirmed')
  const species = FISH_BY_ID[params.fish.speciesId]

  const payload = JSON.stringify({
    app: 'FishKubX',
    zone: params.fish.zoneId,
    tier: getTierDisplayLabel(params.fish.tier, params.fish.zoneId),
    fish: species?.englishName ?? params.fish.speciesId,
    kg: Number(params.fish.weightKg.toFixed(2)),
    kubTx: params.kubTxHash ?? 'offchain-catch',
    ts: Math.floor(Date.now() / 1000),
  })

  const instruction = new TransactionInstruction({
    keys: [{ pubkey: feePayer, isSigner: true, isWritable: true }],
    programId: MEMO_PROGRAM_ID,
    data: new TextEncoder().encode(payload) as unknown as Buffer,
  })

  const { blockhash } = await connection.getLatestBlockhash('confirmed')
  const tx = new Transaction({
    feePayer,
    recentBlockhash: blockhash,
  }).add(instruction)

  const { signature } = await provider.signAndSendTransaction(tx)
  return {
    signature,
    explorerUrl: getSolanaTxUrl(signature, params.cluster),
  }
}
