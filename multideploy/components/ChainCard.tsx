// components/ChainCard.tsx
import React from 'react';
import { ChainConfig } from '../lib/chains';
import { DeploymentResult } from '../lib/deployer';

interface Props {
  chain: ChainConfig;
  selected: boolean;
  onToggle: () => void;
  result?: DeploymentResult;
  statusMsg?: string;
}

export default function ChainCard({ chain, selected, onToggle, result, statusMsg }: Props) {
  const isSuccess = result?.status === 'success';
  const isError = result?.status === 'error';
  const isPending = result?.status === 'pending';

  return (
    <div
      onClick={onToggle}
      style={{
        border: `1px solid ${selected ? chain.color : 'var(--border)'}`,
        borderRadius: 'var(--radius2)',
        padding: '1.25rem',
        cursor: 'pointer',
        background: selected
          ? `linear-gradient(135deg, var(--surface) 0%, rgba(${hexToRgb(chain.color)}, 0.05) 100%)`
          : 'var(--surface)',
        boxShadow: selected ? `0 0 16px rgba(${hexToRgb(chain.color)}, 0.2)` : 'none',
        transition: 'all 0.25s ease',
        position: 'relative',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* Corner accent */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 3,
          height: '100%',
          background: selected ? chain.color : 'transparent',
          transition: 'background 0.2s',
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: chain.color,
                letterSpacing: '0.08em',
              }}
            >
              {chain.name}
            </span>
            <span
              style={{
                fontSize: '0.6rem',
                fontFamily: 'var(--font-mono)',
                background: `rgba(${hexToRgb(chain.color)}, 0.15)`,
                color: chain.color,
                border: `1px solid rgba(${hexToRgb(chain.color)}, 0.4)`,
                borderRadius: '2px',
                padding: '1px 5px',
                letterSpacing: '0.1em',
              }}
            >
              {chain.badge}
            </span>
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--muted)' }}>
            Chain ID: {chain.chainId} · Gas: {chain.symbol}
          </div>
        </div>

        {/* Checkbox */}
        <div
          style={{
            width: 20,
            height: 20,
            border: `2px solid ${selected ? chain.color : 'var(--border2)'}`,
            borderRadius: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: selected ? `rgba(${hexToRgb(chain.color)}, 0.15)` : 'transparent',
            flexShrink: 0,
            transition: 'all 0.2s',
          }}
        >
          {selected && (
            <svg width="12" height="10" viewBox="0 0 12 10" fill="none">
              <path d="M1 5L4.5 8.5L11 1.5" stroke={chain.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      </div>

      <div style={{ fontSize: '0.72rem', color: 'var(--text3)', fontFamily: 'var(--font-mono)', marginBottom: '0.5rem' }}>
        {chain.gasNotes}
      </div>

      {/* Result display */}
      {result && (
        <div
          style={{
            marginTop: '0.75rem',
            padding: '0.6rem',
            borderRadius: 'var(--radius)',
            background: isSuccess ? 'rgba(0,232,122,0.07)' : isError ? 'rgba(255,59,92,0.07)' : 'rgba(255,166,35,0.07)',
            border: `1px solid ${isSuccess ? 'rgba(0,232,122,0.25)' : isError ? 'rgba(255,59,92,0.25)' : 'rgba(255,166,35,0.25)'}`,
            fontSize: '0.7rem',
            fontFamily: 'var(--font-mono)',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          {isSuccess && (
            <>
              <div style={{ color: 'var(--success)', marginBottom: '0.2rem' }}>✓ DEPLOYED</div>
              <div style={{ color: 'var(--text2)', wordBreak: 'break-all' }}>
                <span style={{ color: 'var(--text3)' }}>contract: </span>{result.contractAddress}
              </div>
              <div style={{ color: 'var(--text2)', marginTop: '0.2rem', wordBreak: 'break-all' }}>
                <span style={{ color: 'var(--text3)' }}>tx: </span>
                <a
                  href={`${chain.explorer}/tx/${result.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: chain.color }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {result.txHash?.slice(0, 20)}...
                </a>
              </div>
              {result.gasUsed && (
                <div style={{ color: 'var(--text3)', marginTop: '0.2rem' }}>gas used: {result.gasUsed}</div>
              )}
            </>
          )}
          {isError && (
            <div style={{ color: 'var(--danger)' }}>✗ {result.error}</div>
          )}
          {isPending && (
            <div style={{ color: 'var(--warn)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span
                style={{
                  display: 'inline-block',
                  width: 10,
                  height: 10,
                  border: '2px solid var(--warn)',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  animation: 'spin 0.8s linear infinite',
                }}
              />
              {statusMsg ?? 'Deploying...'}
            </div>
          )}
        </div>
      )}

      {/* Pending status without result object */}
      {!result && statusMsg && (
        <div
          style={{
            marginTop: '0.5rem',
            fontSize: '0.7rem',
            fontFamily: 'var(--font-mono)',
            color: 'var(--warn)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: 8,
              height: 8,
              border: '2px solid var(--warn)',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          {statusMsg}
        </div>
      )}
    </div>
  );
}

function hexToRgb(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
}
