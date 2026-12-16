# FishKubX

A 2D walkable waterfront fishing game built with **React, TypeScript, and HTML5 Canvas**, integrated with **KUB Mainnet (`96`)** and **Solana**. Playable immediately off-chain via `localStorage`, with optional on-chain Web3 actions.

## Key Features

- **Walkable 2D Waterfront (`HTML5 Canvas`)**: Walk, jump, visit timber shops (Bait Shop, Rod Smith, Fish Market & Fishpedia), and sail a 7-second ferry between **KUB River** and **Solana Sea**.
- **Core Fishing Loop**: Charge cast depth (`1m–100m`) with an underwater tracking camera, react to a `1.0s` bite window, and reel within a dynamic Safe Zone (`-50%` width for Apex catches).
- **28 Fish Species & Progression**: 14 species per zone across 6 rarity tiers (`Common`, `Uncommon`, `Rare`, `Epic`, `Legendary`, `KUB / SOL Apex`), 4 rod upgrade tracks (8 levels each), 5 bait types, and a Soft-Lock Guard.
- **Web3 Integration (Optional)**:
  - **Wallet**: EIP-6963 (MetaMask / KUB Wallet), Privy, and Phantom (Solana).
  - **KUB Mainnet (`96`)**: On-chain Mystery Crate via **Durian Entropy V2.1**, `0.1 USDT` Mythic Bait purchase (`SafeERC20` + KUBLERX swap), and Trophy recording.
  - **Solana**: Cross-chain Trophy proof via SPL Memo.

## Controls

| Input | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | Walk along the pier |
| `Space` / `W` / `↑` | Jump |
| `E` / `Enter` or Click shop | Open nearby shop / board ferry |
| Hold Left-Click on water or `F` | Cast, hook on bite, and reel |

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, HTML5 Canvas, Web Audio API
- **Web3**: `ethers` v6, `viem`, `@privy-io/react-auth`, `@solana/web3.js`
- **Smart Contract**: Solidity `0.8.24` (`evmVersion: "istanbul"`), Hardhat 2, OpenZeppelin `5.0.2`, Durian Entropy V2.1

## Deployed Contract (KUB Mainnet · Chain ID `96`)

- **Contract (`FishKubXArcade`)**: [`0xceE7eBC1dBD45892E7F6B62A1624dF6119De5fb0`](https://www.kubscan.com/address/0xceE7eBC1dBD45892E7F6B62A1624dF6119De5fb0)
- **Trophy Tx**: [`0x6cdd4fb5...2dbef934`](https://www.kubscan.com/tx/0x6cdd4fb5175a1001b1025e08d21363386db9c2d0328d077bee08455e2dbef934)
- **USDT Mythic Bait Tx**: [`0x6197fd11...29aab9`](https://www.kubscan.com/tx/0x6197fd1119f3fb2563f672eb6c6fd0ee05fa70d52cf62cd86db300602d29aab9)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (optional for Web3 features)
cp .env.example .env
# Set VITE_FISHKUBX_CONTRACT (and optionally VITE_PRIVY_APP_ID)

# 3. Run locally
npm run dev
```

### Scripts

```bash
npm run dev      # Start Vite dev server (localhost:5173)
npm run lint     # Run Oxlint
npm run build    # Type-check & production build
```

### Smart Contract (`blockchain/`)

```bash
cd blockchain
npm install
npm run compile    # Compile FishKubXArcade.sol
npm run check:kub  # Verify Istanbul EVM compatibility & size
npm run deploy:kub # Deploy to KUB Mainnet (requires blockchain/.env)
```

## Project Structure

```text
src/
├── assets/skins/   # Auto-discovered fish PNG skins (kub/ & sol/)
├── canvas/         # Modular 2D Canvas renderers (primitives, landmarks, fishing)
├── components/     # Stage, Canvas, Shop/Catch/Web3 modals, FishArt
├── data/           # Fish roster, baits, rod upgrades, zones, world layout
├── engine/         # RNG, sound synthesizer, localStorage, skin preloader
└── web3/           # KUB/USDT actions, EIP-6963 wallet, Solana memo, Privy
blockchain/         # Isolated Hardhat 2 project (FishKubXArcade.sol)
```
