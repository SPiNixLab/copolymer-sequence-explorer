import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChainSample, Monomer } from '../engine';
import { getMonomerContext, type MonomerContext } from './utils';

interface ChainStripProps {
  chains: readonly ChainSample[];
  theme: 'light' | 'dark';
}

interface HoveredInfo {
  chainId: number;
  context: MonomerContext;
}

interface CanvasChainBarProps {
  chain: ChainSample;
  theme: 'light' | 'dark';
  onHover: (index: number | null) => void;
}

function CanvasChainBar({ chain, theme, onHover }: CanvasChainBarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const colorA = theme === 'dark' ? '#3b9ed8' : '#0b6fa4';
    const colorB = theme === 'dark' ? '#f09c2b' : '#d97706';

    const width = Math.max(canvas.clientWidth || 600, 1);
    const height = 18;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const seq = chain.sequence;
    const len = seq.length;
    if (len === 0) {
      return;
    }

    // Batch contiguous runs into single fillRect calls for crisp 60fps rendering
    let runStart = 0;
    let runMonomer: Monomer = seq[0];

    for (let i = 1; i <= len; i++) {
      if (i === len || seq[i] !== runMonomer) {
        const x0 = (runStart / len) * width;
        const x1 = (i / len) * width;
        ctx.fillStyle = runMonomer === 'A' ? colorA : colorB;
        ctx.fillRect(x0, 0, Math.max(x1 - x0, 0.75), height);
        if (i < len) {
          runStart = i;
          runMonomer = seq[i];
        }
      }
    }
  }, [chain, theme]);

  const handleMouseMove = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || chain.sequence.length === 0) {
      return;
    }
    const ratio = Math.min(
      0.999999,
      Math.max(0, (event.clientX - rect.left) / rect.width),
    );
    const idx = Math.floor(ratio * chain.sequence.length);
    onHover(idx);
  };

  return (
    <canvas
      ref={canvasRef}
      className="chain-canvas"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => onHover(null)}
    />
  );
}

function chainFractionA(chain: ChainSample): number {
  if (chain.sequence.length === 0) {
    return 0;
  }
  let a = 0;
  for (let i = 0; i < chain.sequence.length; i++) {
    if (chain.sequence[i] === 'A') {
      a++;
    }
  }
  return a / chain.sequence.length;
}

export function ChainStrip({ chains, theme }: ChainStripProps) {
  const [visibleCount, setVisibleCount] = useState<number>(10);
  const [selectedChainId, setSelectedChainId] = useState<number>(0);
  const [hovered, setHovered] = useState<HoveredInfo | null>(null);

  const displayedChains = useMemo(
    () => chains.slice(0, Math.min(visibleCount, chains.length)),
    [chains, visibleCount],
  );

  const activeChain =
    chains.find((c) => c.id === selectedChainId) ?? chains[0] ?? null;

  const useCanvas = (activeChain?.sequence.length ?? 0) > 180;

  return (
    <section className="card" aria-label="Sampled copolymer chain sequences">
      <div className="card-header">
        <div>
          <h2 className="card-title">Copolymer Sequence Strips</h2>
          <p className="card-subtitle">
            {displayedChains.length} of {chains.length} sampled chains ·{' '}
            {useCanvas ? 'Canvas run-batched view' : 'Interactive block view'} · hover any unit to inspect triad and run
          </p>
        </div>
        <div className="strip-controls">
          <div className="monomer-legend">
            <span className="legend-item">
              <span className="legend-swatch legend-swatch--a" />
              Monomer A
            </span>
            <span className="legend-item">
              <span className="legend-swatch legend-swatch--b" />
              Monomer B
            </span>
          </div>
          <select
            id="select-visible-chains"
            className="strip-select"
            aria-label="Number of visible chains"
            value={visibleCount}
            onChange={(e) => setVisibleCount(parseInt(e.target.value, 10))}
          >
            <option value={5}>Show 5</option>
            <option value={10}>Show 10</option>
            <option value={20}>Show 20</option>
          </select>
        </div>
      </div>

      <div className="card-body">
        <div className="chain-list">
          {displayedChains.map((chain) => {
            const f1 = chainFractionA(chain);
            const isSelected = activeChain?.id === chain.id;

            return (
              <div
                key={chain.id}
                role="button"
                tabIndex={0}
                className={`chain-row${isSelected ? ' is-selected' : ''}`}
                onClick={() => setSelectedChainId(chain.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedChainId(chain.id);
                  }
                }}
              >
                <span className="chain-row-label">#{chain.id}</span>
                <div className="chain-track">
                  {useCanvas ? (
                    <CanvasChainBar
                      chain={chain}
                      theme={theme}
                      onHover={(idx) => {
                        if (idx === null) {
                          setHovered(null);
                          return;
                        }
                        const ctx = getMonomerContext(chain.sequence, idx);
                        if (ctx) {
                          setHovered({ chainId: chain.id, context: ctx });
                        }
                      }}
                    />
                  ) : (
                    chain.sequence.map((m, idx) => (
                      <span
                        key={idx}
                        className={`chain-bead chain-bead--${m === 'A' ? 'a' : 'b'}`}
                        onMouseEnter={() => {
                          const ctx = getMonomerContext(chain.sequence, idx);
                          if (ctx) {
                            setHovered({ chainId: chain.id, context: ctx });
                          }
                        }}
                        onMouseLeave={() => setHovered(null)}
                      />
                    ))
                  )}
                </div>
                <span className="chain-row-stat">
                  F₁={f1.toFixed(3)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="strip-inspector" aria-live="polite">
          {hovered ? (
            <>
              <span>
                Chain <span className="inspector-mono">#{hovered.chainId}</span> · Pos{' '}
                <span className="inspector-mono">{hovered.context.position}</span> · Monomer{' '}
                <span
                  className="inspector-mono"
                  style={{
                    color:
                      hovered.context.monomer === 'A'
                        ? 'var(--monomer-a)'
                        : 'var(--monomer-b)',
                    fontWeight: 600,
                  }}
                >
                  {hovered.context.monomer}
                </span>
              </span>
              <span>
                Triad <span className="inspector-mono">{hovered.context.triad}</span> · Run length{' '}
                <span className="inspector-mono">{hovered.context.runLength}</span> (
                <span className="inspector-mono">
                  {hovered.context.runStart}–{hovered.context.runEnd}
                </span>
                )
              </span>
            </>
          ) : activeChain ? (
            <>
              <span>
                Selected chain <span className="inspector-mono">#{activeChain.id}</span> · DP{' '}
                <span className="inspector-mono">{activeChain.sequence.length}</span> · F₁{' '}
                <span className="inspector-mono">
                  {chainFractionA(activeChain).toFixed(4)}
                </span>
              </span>
              <span>Hover any monomer block above to inspect local triad and run span.</span>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
