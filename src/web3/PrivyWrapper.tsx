import type { ReactNode } from 'react'
import { PrivyProvider } from '@privy-io/react-auth'
import { KUB_MAINNET, PRIVY_APP_ID } from './config'

interface PrivyWrapperProps {
  children: ReactNode
}

export function PrivyWrapper({ children }: PrivyWrapperProps) {
  if (!PRIVY_APP_ID) {
    return <>{children}</>
  }

  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        appearance: {
          theme: 'dark',
          walletChainType: 'ethereum-only',
        },
        loginMethods: ['email', 'google', 'passkey'],
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'users-without-wallets',
          },
          showWalletUIs: false,
        },
        defaultChain: KUB_MAINNET,
        supportedChains: [KUB_MAINNET],
      }}
    >
      {children}
    </PrivyProvider>
  )
}
