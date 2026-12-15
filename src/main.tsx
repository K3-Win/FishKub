import { Buffer } from 'buffer'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { PrivyWrapper } from './web3/PrivyWrapper.tsx'

if (typeof globalThis.Buffer === 'undefined') {
  globalThis.Buffer = Buffer
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PrivyWrapper>
      <App />
    </PrivyWrapper>
  </StrictMode>
)
