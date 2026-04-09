# MultiDeploy — Cross-Chain Smart Contract Deployer

Deploy smart contracts to **Arc Testnet**, **Tempo Mainnet**, and **Base Mainnet** from a single interface.

Designed by [THOMAS YOUNG](https://t.me/thomas_young)

---

## Features

- **Single chain or all-chains-at-once** deployment modes
- **100 transactions per minute** rate limiting (enforced client-side)
- **Private key never leaves your browser** — all signing is done client-side via ethers.js
- Optimized gas: always uses lowest available fee per chain
- Chain ID validation guards against chain-switch attacks
- Content Security Policy locks RPC access to only the 3 target chains
- Cyberpunk terminal aesthetic — built for power users

---

## Supported Chains

| Chain | Type | Chain ID | RPC | Gas |
|---|---|---|---|---|
| Arc Testnet | Testnet | 5042002 | `https://rpc.testnet.arc.network` | USDC |
| Tempo Mainnet | Mainnet | 4217 | `https://rpc.tempo.xyz` | Stablecoins |
| Base Mainnet | Mainnet | 8453 | `https://mainnet.base.org` | ETH |

---

## Setup

### Prerequisites
- Node.js 18+
- npm or yarn

### Install & Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Build for Production

```bash
npm run build
npm start
```

---

## Deploy to Vercel

### Option 1 — Vercel CLI

```bash
npm i -g vercel
vercel --prod
```

### Option 2 — GitHub + Vercel Dashboard

1. Push this folder to a GitHub repo
2. Go to [vercel.com](https://vercel.com), import the repo
3. Framework: **Next.js** (auto-detected)
4. Click **Deploy**

No environment variables required.

---

## How to Use

1. **Select Mode** — Single Chain (choose which) or All Chains at once
2. **Select Chains** — click chain cards to include/exclude (Single mode only)
3. **Paste your private key** — 64-char hex or `0x`-prefixed
4. **Paste contract artifact JSON** — supports Hardhat/Foundry artifacts or raw `{"abi": [], "bytecode": "0x..."}`
5. **Add constructor args** (optional) — JSON array e.g. `["MyToken", "MTK", 1000000]`
6. **Click Deploy** — results appear in real-time on each chain card

---

## Security Notes

- Private key is held **only in browser memory** during the transaction window
- Key is **overwritten immediately** after deployment completes
- No backend server — fully static/client-side app
- CSP headers restrict `connect-src` to only the 3 official RPC endpoints
- Rate limit: **100 tx/minute** enforced to prevent abuse
- Chain ID validated on connection to prevent chain-switch attacks

---

## Contract Artifact Format

Works with any of these formats:

**Hardhat artifact:**
```json
{
  "contractName": "MyContract",
  "abi": [...],
  "bytecode": "0x6080..."
}
```

**Foundry artifact:**
```json
{
  "abi": [...],
  "bytecode": { "object": "6080..." }
}
```

**Raw format:**
```json
{
  "abi": [...],
  "bytecode": "0x6080..."
}
```

---

## License

MIT — Free to use, modify, and deploy.
