// lib/deployer.ts
import { ethers } from 'ethers';
import { ChainConfig } from './chains';
import { sanitizePrivateKey, checkRateLimit } from './security';

export interface DeploymentResult {
  chainId: string;
  chainName: string;
  status: 'success' | 'error' | 'pending';
  contractAddress?: string;
  txHash?: string;
  error?: string;
  gasUsed?: string;
  blockNumber?: number;
}

export interface DeployParams {
  privateKey: string;
  abi: object[];
  bytecode: string;
  constructorArgs?: unknown[];
  chain: ChainConfig;
  onStatus?: (msg: string) => void;
}

/** Deploy a contract to a single chain */
export async function deployToChain(params: DeployParams): Promise<DeploymentResult> {
  const { abi, bytecode, constructorArgs = [], chain, onStatus } = params;

  checkRateLimit();

  let cleanKey: string;
  try {
    cleanKey = sanitizePrivateKey(params.privateKey);
  } catch (e: unknown) {
    return {
      chainId: chain.id,
      chainName: chain.name,
      status: 'error',
      error: e instanceof Error ? e.message : 'Invalid private key',
    };
  }

  try {
    onStatus?.(`Connecting to ${chain.name}...`);
    const provider = new ethers.JsonRpcProvider(chain.rpc);

    // Validate chain ID to prevent chain-switch attacks
    const network = await provider.getNetwork();
    if (Number(network.chainId) !== chain.chainId) {
      throw new Error(
        `Chain ID mismatch: expected ${chain.chainId}, got ${network.chainId}. Possible attack.`
      );
    }

    const wallet = new ethers.Wallet(cleanKey, provider);

    onStatus?.(`Estimating gas on ${chain.name}...`);
    const factory = new ethers.ContractFactory(abi, bytecode, wallet);

    // Get gas price with priority fee optimization (lowest fee)
    const feeData = await provider.getFeeData();
    const gasPrice =
      feeData.maxFeePerGas ?? feeData.gasPrice ?? ethers.parseUnits('1', 'gwei');

    onStatus?.(`Deploying on ${chain.name}...`);
    const contract = await factory.deploy(...constructorArgs, {
      maxFeePerGas: gasPrice,
      maxPriorityFeePerGas: feeData.maxPriorityFeePerGas ?? ethers.parseUnits('0.1', 'gwei'),
    });

    onStatus?.(`Waiting for confirmation on ${chain.name}...`);
    const receipt = await contract.deploymentTransaction()?.wait(1);

    // Clear key from memory immediately after use
    cleanKey = '';

    return {
      chainId: chain.id,
      chainName: chain.name,
      status: 'success',
      contractAddress: await contract.getAddress(),
      txHash: receipt?.hash,
      gasUsed: receipt?.gasUsed?.toString(),
      blockNumber: receipt?.blockNumber,
    };
  } catch (e: unknown) {
    cleanKey = '';
    return {
      chainId: chain.id,
      chainName: chain.name,
      status: 'error',
      error: e instanceof Error ? e.message : 'Unknown deployment error',
    };
  }
}

/** Deploy to multiple chains concurrently */
export async function deployToAllChains(
  privateKey: string,
  abi: object[],
  bytecode: string,
  chains: ChainConfig[],
  constructorArgs: unknown[] = [],
  onStatus?: (chainId: string, msg: string) => void
): Promise<DeploymentResult[]> {
  const deployPromises = chains.map((chain) =>
    deployToChain({
      privateKey,
      abi,
      bytecode,
      constructorArgs,
      chain,
      onStatus: (msg) => onStatus?.(chain.id, msg),
    })
  );

  return Promise.allSettled(deployPromises).then((results) =>
    results.map((r, i) =>
      r.status === 'fulfilled'
        ? r.value
        : {
            chainId: chains[i].id,
            chainName: chains[i].name,
            status: 'error' as const,
            error: 'Promise rejected unexpectedly',
          }
    )
  );
}

/** Parse and validate Solidity ABI + bytecode from compiled artifact JSON */
export function parseContractArtifact(json: string): {
  abi: object[];
  bytecode: string;
  contractName?: string;
} {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('Invalid JSON — paste a compiled contract artifact.');
  }

  // Support both raw ABI+bytecode and Hardhat/Foundry artifact format
  const abi = (parsed.abi as object[] | undefined) ?? (parsed as unknown as object[]);
  const bytecode =
    (parsed.bytecode as string | undefined) ??
    ((parsed.evm as Record<string, unknown>)?.bytecode as Record<string, unknown>)?.object as string ??
    '';

  if (!Array.isArray(abi)) throw new Error('Could not find ABI array in artifact.');
  if (!bytecode || typeof bytecode !== 'string') throw new Error('Could not find bytecode in artifact.');

  const cleanBytecode = bytecode.startsWith('0x') ? bytecode : '0x' + bytecode;
  return { abi, bytecode: cleanBytecode, contractName: parsed.contractName as string | undefined };
}
