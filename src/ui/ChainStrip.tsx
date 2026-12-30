import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChainSample, ConstantFeedParams, Monomer } from '../engine';
import {
  exportChainStripsPng,
  formatChainLabel,
  getLoupeWindow,
} from './utils';

interface ChainStripProps {
  chains: readonly ChainSample[];
  params: ConstantFeedParams;
  theme: 'light' | 'dark';
  nameA: string;
  nameB: string;
}

interface ActiveInspection {
  chainIndex: number;
  monomerIndex: number;
}

interface CanvasChainBarProps {
  chain: ChainSample;
  theme: 'light' | 'dark';
  onHover: (index: number | null) => void;
  onPin: (index: number) => void;
}

function CanvasChainBar({ chain, theme, onHover, onPin }: CanvasChainBarProps) {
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

  const indexFromEvent = (event: React.MouseEvent<HTMLCanvasElement>): number | null => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || chain.sequence.length === 0) {
      return null;
    }
    const ratio = Math.min(
      0.999999,
      Math.max(0, (event.clientX - rect.left) / rect.width),
    );
    return Math.floor(ratio * chain.sequence.length);
  };

  return (
    <canvas
      ref={canvasRef}
      className="chain-canvas"
      onMouseMove={(e) => onHover(indexFromEvent(e))}
      onMouseLeave={() => onHover(null)}
      onClick={(e) => {
        const idx = indexFromEvent(e);
        if (idx !== null) {
          e.stopPropagation();
          onPin(idx);
        }
      }}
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

export function ChainStrip({
  chains,
  params,
  theme,
  nameA,
  nameB,
}: ChainStripProps) {
  const [visibleCount, setVisibleCount] = useState<number>(10);
  const [selectedChainIdx, setSelectedChainIdx] = useState<number>(0);
  const [showLetters, setShowLetters] = useState<boolean>(false);
  const [hovered, setHovered] = useState<ActiveInspection | null>(null);
  const [pinned, setPinned] = useState<ActiveInspection | null>(null);
  const [trackWidth, setTrackWidth] = useState<number>(600);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) {
        setTrackWidth(Math.max(100, w - 160));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const displayedChains = useMemo(
    () => chains.slice(0, Math.min(visibleCount, chains.length)),
    [chains, visibleCount],
  );

  const safeSelectedIdx =
    selectedChainIdx < displayedChains.length ? selectedChainIdx : 0;
  const activeChain = displayedChains[safeSelectedIdx] ?? null;
  const dp = activeChain?.sequence.length ?? 0;
  const useCanvas = dp > 180;
  const canFitLetters = !useCanvas && dp > 0 && trackWidth / dp >= 11;

  const activeInspection = hovered ?? pinned;
  const inspectedChain = activeInspection
    ? (displayedChains[activeInspection.chainIndex] ?? activeChain)
    : null;
  const loupe =
    activeInspection && inspectedChain
      ? getLoupeWindow(inspectedChain.sequence, activeInspection.monomerIndex, 6)
      : null;

  const togglePin = (chainIndex: number, monomerIndex: number) => {
    setSelectedChainIdx(chainIndex);
    setPinned((prev) =>
      prev &&
      prev.chainIndex === chainIndex &&
      prev.monomerIndex === monomerIndex
        ? null
        : { chainIndex, monomerIndex },
    );
  };

  return (
    <section className="card" aria-label="Sampled copolymer chain sequences">
      <div className="card-header">
        <div>
          <h2 className="card-title">Copolymer Sequence Strips</h2>
          <p className="card-subtitle">
            {displayedChains.length} of {chains.length} sampled chains ·{' '}
            {useCanvas ? 'Canvas run-batched view' : 'Interactive block view'} · hover or tap any unit to inspect
          </p>
        </div>
        <div className="strip-controls">
          <div className="monomer-legend">
            <span className="legend-item">
              <span className="legend-swatch legend-swatch--a" />
              {nameA === 'A' ? 'Monomer A' : `A = ${nameA}`}
            </span>
            <span className="legend-item">
              <span className="legend-swatch legend-swatch--b" />
              {nameB === 'B' ? 'Monomer B' : `B = ${nameB}`}
            </span>
          </div>

          <label
            className="toggle-label"
            htmlFor="toggle-strip-letters"
            title={
              useCanvas
                ? 'Letters unavailable in Canvas mode (DP > 180)'
                : !canFitLetters
                  ? 'Blocks too narrow for letters at current DP/width'
                  : 'Show A/B letters inside monomer blocks'
            }
          >
            <input
              id="toggle-strip-letters"
              type="checkbox"
              checked={showLetters}
              disabled={useCanvas}
              onChange={(e) => setShowLetters(e.target.checked)}
            />
            <span>Show A/B letters</span>
          </label>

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

          <button
            id="btn-png-strips"
            type="button"
            className="btn btn-png"
            aria-label="Download chain strips as PNG"
            title="Download chain strips as PNG"
            onClick={() =>
              exportChainStripsPng(displayedChains, {
                params,
                theme,
                nameA,
                nameB,
              })
            }
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          </button>
        </div>
      </div>

      <div className="card-body">
        <div className="chain-list" ref={listRef}>
          {displayedChains.map((chain, chainIndex) => {
            const f1 = chainFractionA(chain);
            const isSelected = safeSelectedIdx === chainIndex;
            const label = formatChainLabel(chainIndex);

            return (
              <div
                key={chain.id}
                role="button"
                tabIndex={0}
                aria-label={`${label}, F1 equals ${f1.toFixed(3)}`}
                className={`chain-row${isSelected ? ' is-selected' : ''}`}
                onClick={() => setSelectedChainIdx(chainIndex)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedChainIdx(chainIndex);
                  }
                }}
              >
                <span className="chain-row-label">{label}</span>
                <div className="chain-track">
                  {useCanvas ? (
                    <CanvasChainBar
                      chain={chain}
                      theme={theme}
                      onHover={(idx) =>
                        setHovered(
                          idx === null ? null : { chainIndex, monomerIndex: idx },
                        )
                      }
                      onPin={(idx) => togglePin(chainIndex, idx)}
                    />
                  ) : (
                    chain.sequence.map((m, idx) => (
                      <span
                        key={idx}
                        className={`chain-bead chain-bead--${m === 'A' ? 'a' : 'b'}`}
                        onMouseEnter={() =>
                          setHovered({ chainIndex, monomerIndex: idx })
                        }
                        onMouseLeave={() => setHovered(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePin(chainIndex, idx);
                        }}
                      >
                        {showLetters && canFitLetters ? m : null}
                      </span>
                    ))
                  )}
                </div>
                <span className="chain-row-stat">F₁={f1.toFixed(3)}</span>
              </div>
            );
          })}
        </div>

        <div className="loupe-panel" aria-live="polite">
          {loupe && activeInspection ? (
            <>
              <div className="loupe-meta">
                <span>
                  <span className="inspector-mono">
                    {formatChainLabel(activeInspection.chainIndex)}
                  </span>{' '}
                  · Pos <span className="inspector-mono">{loupe.context.position}</span> ·{' '}
                  <span
                    className="inspector-mono"
                    style={{
                      color:
                        loupe.context.monomer === 'A'
                          ? 'var(--monomer-a)'
                          : 'var(--monomer-b)',
                      fontWeight: 600,
                    }}
                  >
                    {loupe.context.monomer === 'A' ? nameA : nameB}
                  </span>
                </span>
                <div className="loupe-badges">
                  <span className="loupe-badge">Triad: {loupe.context.triad}</span>
                  <span className="loupe-badge">
                    {loupe.context.monomer} run: Pos {loupe.context.runStart}–
                    {loupe.context.runEnd} · len {loupe.context.runLength}
                  </span>
                  {pinned && !hovered && (
                    <button
                      type="button"
                      className="btn-link-reset"
                      onClick={() => setPinned(null)}
                    >
                      Unpin
                    </button>
                  )}
                </div>
              </div>
              <div
                className="loupe-strip"
                aria-label={`Magnified sequence window positions ${loupe.windowStartPos} to ${loupe.windowEndPos}`}
              >
                {loupe.units.map((u) => (
                  <span
                    key={u.position}
                    className={`loupe-unit loupe-unit--${u.monomer === 'A' ? 'a' : 'b'}${u.isInRun ? ' is-run' : ''}${u.isInTriad ? ' is-triad' : ''}${u.isActive ? ' is-active' : ''}`}
                    title={`Pos ${u.position}: ${u.monomer}`}
                  >
                    {u.monomer}
                  </span>
                ))}
              </div>
            </>
          ) : activeChain ? (
            <div className="loupe-meta">
              <span>
                Selected{' '}
                <span className="inspector-mono">
                  {formatChainLabel(safeSelectedIdx)}
                </span>{' '}
                · DP <span className="inspector-mono">{activeChain.sequence.length}</span> · F₁{' '}
                <span className="inspector-mono">
                  {chainFractionA(activeChain).toFixed(4)}
                </span>
              </span>
              <span>Hover or tap any monomer unit above to open the magnified triad/run loupe.</span>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
