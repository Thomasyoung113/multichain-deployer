// lib/chains.ts
export interface ChainConfig {
  id: string;
  name: string;
  chainId: number;
  rpc: string;
  explorer: string;
  symbol: string;
  color: string;
  badge: string;
  isTestnet?: boolean;
  gasNotes: string;
  docsUrl: string;
}

export const CHAINS: Record<string, ChainConfig> = {
  arc: {
    id: 'arc',
    name: 'Arc Testnet',
    chainId: 5042002,
    rpc: 'https://rpc.testnet.arc.network',
    explorer: 'https://testnet.arcscan.app',
    symbol: 'USDC',
    color: '#00F5C4',
    badge: 'TESTNET',
    isTestnet: true,
    gasNotes: 'Gas paid in USDC · Stable fee design · Post-quantum security',
    docsUrl: 'https://docs.arc.network/arc/concepts/welcome-to-arc',
  },
  tempo: {
    id: 'tempo',
    name: 'Tempo Mainnet',
    chainId: 4217,
    rpc: 'https://rpc.tempo.xyz',
    explorer: 'https://explore.tempo.xyz',
    symbol: 'USD',
    color: '#F5A623',
    badge: 'MAINNET',
    isTestnet: false,
    gasNotes: 'Gas paid in stablecoins · Sub-millidollar fees · Payment-native L1',
    docsUrl: 'https://docs.tempo.xyz/quickstart/connection-details',
  },
  base: {
    id: 'base',
    name: 'Base Mainnet',
    chainId: 8453,
    rpc: 'https://mainnet.base.org',
    explorer: 'https://basescan.org',
    symbol: 'ETH',
    color: '#0052FF',
    badge: 'MAINNET',
    isTestnet: false,
    gasNotes: 'Gas paid in ETH · Optimistic rollup · Coinbase L2',
    docsUrl: 'https://docs.base.org/get-started/base',
  },
};

export const CHAIN_ORDER = ['arc', 'tempo', 'base'];
