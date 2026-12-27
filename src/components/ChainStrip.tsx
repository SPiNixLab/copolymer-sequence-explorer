import { useEffect, useRef, useState } from 'react';
import type { ChainSample, Monomer } from '../engine';
import { chainF1, getRunSpanAt, type HoverInspection } from '../utils';

interface ChainStripProps {
  chains: readonly ChainSample[];
  theme: 'light' | 'dark';
}

interface ChainHoverState extends HoverInspection {
  chainNumber: number;
}

const STRIP_COUNT_OPTIONS = [5, 10, 20] as const;

interface CanvasStripRowProps {
  sequence: readonly Monomer[];
  chainNumber: number;
  theme: 'light' | 'dark';
  onHover: (info: ChainHoverState | null) => void;
}

function CanvasStripRow({ sequence, chainNumber, theme, onHover }: CanvasStripRowProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || sequence.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const styles = getComputedStyle(document.documentElement);
    const colorA = styles.getPropertyValue('--monomer-a').trim() || '#0072b2';
    const colorB = styles.getPropertyValue('--monomer-b').trim() || '#d55e00';

    ctx.clearRect(0, 0, width, height);

    const n = sequence.length;
    const cellW = width / n;

    let runStart = 0;
    while (runStart < n) {
      const ch = sequence[runStart];
      let runEnd = runStart + 1;
      while (runEnd < n && sequence[runEnd] === ch) {
        runEnd += 1;
      }
      ctx.fillStyle = ch === 'A' ? colorA : colorB;
      const x = runStart * cellW;
      const w = Math.max(0.75, (runEnd - runStart) * cellW);
      ctx.fillRect(x, 0, w, height);
      runStart = runEnd;
    }
  }, [sequence, theme]);

  return (
    <canvas
      ref={canvasRef}
      className="strip-canvas-row"
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const relX = Math.max(0, Math.min(rect.width - 1, e.clientX - rect.left));
        const idx = Math.floor((relX / rect.width) * sequence.length);
        const span = getRunSpanAt(sequence, idx);
        onHover(span ? { ...span, chainNumber } : null);
      }}
      onMouseLeave={() => onHover(null)}
      aria-label={`High-DPI canvas sequence of chain ${chainNumber}`}
    />
  );
}

export function ChainStrip({ chains, theme }: ChainStripProps) {
  const [stripLimit, setStripLimit] = useState<number>(10);
  const [hovered, setHovered] = useState<ChainHoverState | null>(null);

  const visibleChains = chains.slice(0, Math.min(stripLimit, chains.length));
  const dp = visibleChains[0]?.sequence.length ?? 0;
  const useCanvas = dp > 180;

  useEffect(() => {
    setHovered(null);
  }, [chains, stripLimit]);

  if (chains.length === 0) {
    return null;
  }

  return (
    <section className="card" aria-label="Copolymer Sequence Strips">
      <div className="card-title" style={{ flexWrap: 'wrap' }}>
        <span>
          Chain Sequence Strips{' '}
          <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            (Showing {visibleChains.length} of {chains.length} chains, DP = {dp})
          </span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8rem', flexWrap: 'wrap' }}>
          <span>
            <span className="legend-dot" style={{ background: 'var(--monomer-a)' }} />A
          </span>
          <span>
            <span className="legend-dot" style={{ background: 'var(--monomer-b)' }} />B
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }} role="group" aria-label="Visible strip count">
            <span style={{ color: 'var(--text-muted)' }}>Strips:</span>
            {STRIP_COUNT_OPTIONS.map((count) => (
              <button
                key={count}
                type="button"
                className={`btn btn-sm ${stripLimit === count ? 'btn-active' : ''}`}
                onClick={() => setStripLimit(count)}
              >
                {count}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="strips-stack">
        {visibleChains.map((chain, idx) => {
          const chainNumber = idx + 1;
          const f1Pct = (chainF1(chain) * 100).toFixed(1);
          return (
            <div key={chain.id} className="strip-row">
              <div className="strip-row-label tabular">
                <span className="strip-row-name">Chain {chainNumber}</span>
                <span className="strip-row-f1">F₁ {f1Pct}%</span>
              </div>
              <div className="strip-row-track">
                {!useCanvas ? (
                  <div
                    className="strip-flex-row"
                    onMouseLeave={() => setHovered(null)}
                    role="img"
                    aria-label={`Sequence of chain ${chainNumber}`}
                  >
                    {chain.sequence.map((monomer, posIdx) => (
                      <div
                        key={posIdx}
                        className={`strip-cell-inline ${monomer === 'A' ? 'strip-cell-a' : 'strip-cell-b'}`}
                        onMouseEnter={() => {
                          const span = getRunSpanAt(chain.sequence, posIdx);
                          setHovered(span ? { ...span, chainNumber } : null);
                        }}
                        title={`Chain ${chainNumber}, Pos ${posIdx + 1}: ${monomer}`}
                      />
                    ))}
                  </div>
                ) : (
                  <CanvasStripRow
                    sequence={chain.sequence}
                    chainNumber={chainNumber}
                    theme={theme}
                    onHover={setHovered}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="inspector-bar tabular">
        {hovered ? (
          <>
            <span>
              <strong>Chain:</strong> #{hovered.chainNumber}
            </span>
            <span>
              <strong>Pos:</strong> {hovered.position} / {dp}
            </span>
            <span>
              <strong>Monomer:</strong> {hovered.monomer}
            </span>
            <span>
              <strong>Local Triad:</strong> <code>{hovered.triad}</code>
            </span>
            <span>
              <strong>Run Span:</strong> {hovered.runStart}–{hovered.runEnd} (len {hovered.runLength})
            </span>
          </>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>
            Hover over any sequence strip to inspect chain, position, monomer, local triad, and run span.
          </span>
        )}
      </div>
    </section>
  );
}
