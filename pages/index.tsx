// pages/index.tsx
import React, { useState, useRef, useCallback } from 'react';
import Head from 'next/head';
import ChainCard from '../components/ChainCard';
import { CHAINS, CHAIN_ORDER } from '../lib/chains';
import { deployToChain, deployToAllChains, parseContractArtifact, DeploymentResult } from '../lib/deployer';
import { getRateLimitStatus } from '../lib/security';

type Mode = 'single' | 'all';

export default function Home() {
  const [mode, setMode] = useState<Mode>('single');
  const [privateKey, setPrivateKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [contractJson, setContractJson] = useState('');
  const [constructorArgs, setConstructorArgs] = useState('');
  const [selectedChains, setSelectedChains] = useState<Set<string>>(new Set(['arc']));
  const [results, setResults] = useState<Record<string, DeploymentResult>>({});
  const [statusMsgs, setStatusMsgs] = useState<Record<string, string>>({});
  const [isDeploying, setIsDeploying] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [rateLimitInfo, setRateLimitInfo] = useState(getRateLimitStatus());
  const privateKeyRef = useRef(privateKey);
  privateKeyRef.current = privateKey;

  const toggleChain = useCallback((id: string) => {
    if (mode === 'all') return;
    setSelectedChains((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size === 1) return prev; // keep at least one
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, [mode]);

  const setStatus = (chainId: string, msg: string) => {
    setStatusMsgs((prev) => ({ ...prev, [chainId]: msg }));
  };

  const handleDeploy = async () => {
    setGlobalError('');
    if (!privateKey.trim()) { setGlobalError('Private key is required.'); return; }
    if (!contractJson.trim()) { setGlobalError('Contract artifact JSON is required.'); return; }

    let parsed: { abi: object[]; bytecode: string };
    try {
      parsed = parseContractArtifact(contractJson);
    } catch (e: unknown) {
      setGlobalError(e instanceof Error ? e.message : 'Failed to parse contract artifact.');
      return;
    }

    let args: unknown[] = [];
    if (constructorArgs.trim()) {
      try {
        const raw = JSON.parse(constructorArgs);
        args = Array.isArray(raw) ? raw : [raw];
      } catch {
        setGlobalError('Constructor args must be valid JSON array, e.g. ["hello", 42]');
        return;
      }
    }

    setIsDeploying(true);
    setResults({});
    setStatusMsgs({});

    const targetChains =
      mode === 'all'
        ? CHAIN_ORDER.map((id) => CHAINS[id])
        : CHAIN_ORDER.filter((id) => selectedChains.has(id)).map((id) => CHAINS[id]);

    // Set all as pending
    const pending: Record<string, DeploymentResult> = {};
    targetChains.forEach((c) => {
      pending[c.id] = { chainId: c.id, chainName: c.name, status: 'pending' };
    });
    setResults(pending);

    try {
      if (mode === 'all') {
        // Deploy all simultaneously
        const allResults = await deployToAllChains(
          privateKey,
          parsed.abi,
          parsed.bytecode,
          targetChains,
          args,
          setStatus
        );
        const resultMap: Record<string, DeploymentResult> = {};
        allResults.forEach((r) => { resultMap[r.chainId] = r; });
        setResults(resultMap);
      } else {
        // Deploy to selected chains simultaneously
        const deployPromises = targetChains.map((chain) =>
          deployToChain({
            privateKey,
            abi: parsed.abi,
            bytecode: parsed.bytecode,
            constructorArgs: args,
            chain,
            onStatus: (msg) => setStatus(chain.id, msg),
          })
        );
        const allResults = await Promise.all(deployPromises);
        const resultMap: Record<string, DeploymentResult> = {};
        allResults.forEach((r) => { resultMap[r.chainId] = r; });
        setResults(resultMap);
      }
    } catch (e: unknown) {
      setGlobalError(e instanceof Error ? e.message : 'Deployment failed.');
    } finally {
      setIsDeploying(false);
      setStatusMsgs({});
      setRateLimitInfo(getRateLimitStatus());
    }
  };

  const successCount = Object.values(results).filter((r) => r.status === 'success').length;
  const errorCount = Object.values(results).filter((r) => r.status === 'error').length;

  return (
    <>
      <Head>
        <title>MultiDeploy · Cross-Chain Contract Deployer</title>
        <meta name="description" content="Deploy smart contracts to Arc Testnet, Tempo Mainnet, and Base Mainnet" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <header
          style={{
            borderBottom: '1px solid var(--border)',
            background: 'var(--bg2)',
            padding: '1rem 2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'sticky',
            top: 0,
            zIndex: 100,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {/* Logo mark */}
            <div
              style={{
                width: 36,
                height: 36,
                border: '2px solid var(--accent)',
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 12px var(--arc-glow)',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M10 2L18 7V13L10 18L2 13V7L10 2Z" stroke="var(--accent)" strokeWidth="1.5" fill="none" />
                <path d="M10 6L14 8.5V13L10 15.5L6 13V8.5L10 6Z" fill="var(--accent)" opacity="0.3" />
              </svg>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 900, color: 'var(--accent)', letterSpacing: '0.12em' }}>
                MULTIDEPLOY
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--text3)', letterSpacing: '0.08em' }}>
                CROSS-CHAIN CONTRACT DEPLOYER
              </div>
            </div>
          </div>

          {/* Rate limit indicator */}
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.65rem',
              color: rateLimitInfo.remaining < 20 ? 'var(--danger)' : 'var(--text3)',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              padding: '0.3rem 0.6rem',
            }}
          >
            TX LIMIT: {rateLimitInfo.remaining}/{rateLimitInfo.max} remaining
          </div>
        </header>

        <main
          style={{
            flex: 1,
            maxWidth: 900,
            margin: '0 auto',
            width: '100%',
            padding: '2rem 1.5rem',
          }}
          className="grid-bg"
        >
          {/* Security notice */}
          <div
            style={{
              border: '1px solid rgba(0, 245, 196, 0.2)',
              borderLeft: '3px solid var(--accent)',
              background: 'rgba(0, 245, 196, 0.04)',
              borderRadius: 'var(--radius)',
              padding: '0.75rem 1rem',
              marginBottom: '2rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.7rem',
              color: 'var(--text3)',
              animation: 'fadeIn 0.5s ease',
            }}
          >
            <span style={{ color: 'var(--accent)' }}>🔒 SECURITY: </span>
            Your private key never leaves your browser. All transactions are signed client-side. No keys are logged, stored, or transmitted to any server.
          </div>

          {/* Mode Toggle */}
          <section style={{ marginBottom: '2rem', animation: 'fadeIn 0.4s ease' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text3)', marginBottom: '0.6rem', letterSpacing: '0.12em' }}>
              DEPLOYMENT MODE
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              {([['single', 'SINGLE CHAIN', 'Deploy to selected chain(s)'], ['all', 'ALL CHAINS', 'Deploy to all 3 simultaneously']] as const).map(([m, label, desc]) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  style={{
                    flex: 1,
                    padding: '1rem',
                    borderRadius: 'var(--radius2)',
                    border: `1px solid ${mode === m ? 'var(--accent)' : 'var(--border)'}`,
                    background: mode === m ? 'var(--arc-dim)' : 'var(--surface)',
                    color: mode === m ? 'var(--accent)' : 'var(--text2)',
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    boxShadow: mode === m ? '0 0 12px var(--arc-glow)' : 'none',
                    transition: 'all 0.2s ease',
                    textAlign: 'left',
                  }}
                >
                  <div>{m === 'single' ? '◈' : '◉'} {label}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', fontWeight: 400, marginTop: '0.25rem', opacity: 0.7 }}>
                    {desc}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Chain Selection */}
          <section style={{ marginBottom: '2rem', animation: 'fadeIn 0.5s ease' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text3)', marginBottom: '0.6rem', letterSpacing: '0.12em' }}>
              {mode === 'all' ? 'TARGET NETWORKS (ALL SELECTED)' : 'SELECT TARGET NETWORK(S)'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
              {CHAIN_ORDER.map((id) => (
                <ChainCard
                  key={id}
                  chain={CHAINS[id]}
                  selected={mode === 'all' ? true : selectedChains.has(id)}
                  onToggle={() => toggleChain(id)}
                  result={results[id]}
                  statusMsg={statusMsgs[id]}
                />
              ))}
            </div>
          </section>

          {/* Private Key Input */}
          <section style={{ marginBottom: '1.5rem', animation: 'fadeIn 0.6s ease' }}>
            <label
              htmlFor="pk"
              style={{
                display: 'block',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.65rem',
                color: 'var(--text3)',
                marginBottom: '0.5rem',
                letterSpacing: '0.12em',
              }}
            >
              DEPLOYER PRIVATE KEY <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="pk"
                type={showKey ? 'text' : 'password'}
                value={privateKey}
                onChange={(e) => setPrivateKey(e.target.value)}
                placeholder="0x... or raw hex private key"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                style={{ paddingRight: '3rem' }}
              />
              <button
                onClick={() => setShowKey((v) => !v)}
                style={{
                  position: 'absolute',
                  right: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  color: 'var(--text3)',
                  fontSize: '0.75rem',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {showKey ? 'HIDE' : 'SHOW'}
              </button>
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: 'var(--text3)', marginTop: '0.4rem' }}>
              Processed client-side only. Never transmitted. Cleared from memory after deployment.
            </div>
          </section>

          {/* Contract Artifact */}
          <section style={{ marginBottom: '1.5rem', animation: 'fadeIn 0.65s ease' }}>
            <label
              htmlFor="artifact"
              style={{
                display: 'block',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.65rem',
                color: 'var(--text3)',
                marginBottom: '0.5rem',
                letterSpacing: '0.12em',
              }}
            >
              CONTRACT ARTIFACT (JSON) <span style={{ color: 'var(--danger)' }}>*</span>
            </label>
            <textarea
              id="artifact"
              value={contractJson}
              onChange={(e) => setContractJson(e.target.value)}
              rows={8}
              placeholder={`Paste compiled contract artifact JSON here.\nSupports Hardhat artifacts, Foundry artifacts, or raw {"abi":[], "bytecode":"0x..."}`}
              style={{ resize: 'vertical' }}
              autoCorrect="off"
              spellCheck={false}
            />
          </section>

          {/* Constructor Args */}
          <section style={{ marginBottom: '2rem', animation: 'fadeIn 0.7s ease' }}>
            <label
              htmlFor="args"
              style={{
                display: 'block',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.65rem',
                color: 'var(--text3)',
                marginBottom: '0.5rem',
                letterSpacing: '0.12em',
              }}
            >
              CONSTRUCTOR ARGS (JSON ARRAY, OPTIONAL)
            </label>
            <input
              id="args"
              type="text"
              value={constructorArgs}
              onChange={(e) => setConstructorArgs(e.target.value)}
              placeholder='e.g. ["TokenName", "TKN", 1000000]'
              autoCorrect="off"
              spellCheck={false}
            />
          </section>

          {/* Error display */}
          {globalError && (
            <div
              style={{
                border: '1px solid rgba(255,59,92,0.4)',
                background: 'rgba(255,59,92,0.07)',
                borderRadius: 'var(--radius)',
                padding: '0.75rem 1rem',
                marginBottom: '1.5rem',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem',
                color: 'var(--danger)',
                animation: 'fadeIn 0.2s ease',
              }}
            >
              ✗ {globalError}
            </div>
          )}

          {/* Deploy Button */}
          <div style={{ marginBottom: '2rem', animation: 'fadeIn 0.75s ease' }}>
            <button
              onClick={handleDeploy}
              disabled={isDeploying}
              style={{
                width: '100%',
                padding: '1.1rem',
                borderRadius: 'var(--radius2)',
                background: isDeploying
                  ? 'var(--surface)'
                  : 'linear-gradient(135deg, var(--arc-dim) 0%, rgba(0,245,196,0.15) 100%)',
                border: `1px solid ${isDeploying ? 'var(--border)' : 'var(--accent)'}`,
                color: isDeploying ? 'var(--text3)' : 'var(--accent)',
                fontFamily: 'var(--font-display)',
                fontSize: '1rem',
                fontWeight: 900,
                letterSpacing: '0.15em',
                boxShadow: isDeploying ? 'none' : '0 0 24px var(--arc-glow)',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem',
              }}
            >
              {isDeploying ? (
                <>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 16,
                      height: 16,
                      border: '2px solid var(--text3)',
                      borderTopColor: 'var(--accent)',
                      borderRadius: '50%',
                      animation: 'spin 0.8s linear infinite',
                    }}
                  />
                  DEPLOYING...
                </>
              ) : (
                <>
                  ◈ {mode === 'all' ? 'DEPLOY TO ALL CHAINS' : `DEPLOY TO ${selectedChains.size} CHAIN${selectedChains.size > 1 ? 'S' : ''}`}
                </>
              )}
            </button>
          </div>

          {/* Results Summary */}
          {Object.keys(results).length > 0 && !isDeploying && (
            <div
              style={{
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius2)',
                padding: '1.25rem',
                background: 'var(--surface)',
                animation: 'fadeIn 0.3s ease',
                marginBottom: '2rem',
              }}
            >
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '0.75rem', color: 'var(--text)', marginBottom: '0.75rem', letterSpacing: '0.1em' }}>
                DEPLOYMENT SUMMARY
              </div>
              <div style={{ display: 'flex', gap: '1.5rem', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                <span style={{ color: 'var(--success)' }}>✓ {successCount} SUCCESS</span>
                {errorCount > 0 && <span style={{ color: 'var(--danger)' }}>✗ {errorCount} FAILED</span>}
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer
          style={{
            borderTop: '1px solid var(--border)',
            background: 'var(--bg2)',
            padding: '1rem 2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text3)' }}>
            Supported networks:{' '}
            {CHAIN_ORDER.map((id, i) => (
              <span key={id}>
                <a href={CHAINS[id].docsUrl} target="_blank" rel="noopener noreferrer" style={{ color: CHAINS[id].color }}>
                  {CHAINS[id].name}
                </a>
                {i < CHAIN_ORDER.length - 1 && ' · '}
              </span>
            ))}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--text3)' }}>
            Designed by{' '}
            <a
              href="https://t.me/thomas_young"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent)', fontWeight: 700 }}
            >
              THOMAS YOUNG
            </a>
          </div>
        </footer>
      </div>
    </>
  );
}
