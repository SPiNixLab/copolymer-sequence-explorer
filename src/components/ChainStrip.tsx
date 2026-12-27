import { useEffect, useRef, useState } from 'react';
import type { ChainSample } from '../engine';
import { chainF1, getRunSpanAt, type HoverInspection } from '../utils';

interface ChainStripProps {
  chains: readonly ChainSample[];
  theme: 'light' | 'dark';
}

export function ChainStrip({ chains, theme }: ChainStripProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [hovered, setHovered] = useState<HoverInspection | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const safeIdx = Math.min(selectedIdx, Math.max(0, chains.length - 1));
  const activeChain = chains[safeIdx];
  const sequence = activeChain?.sequence ?? [];
  const useCanvas = sequence.length > 180;

  useEffect(() => {
    setHovered(null);
  }, [safeIdx, sequence]);

  useEffect(() => {
    if (!useCanvas || !canvasRef.current || sequence.length === 0) return;
    const canvas = canvasRef.current;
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

    // Run-batched rendering for crisp, fast high-DP drawing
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
  }, [sequence, useCanvas, theme]);

  if (!activeChain) {
    return null;
  }

  return (
    <section className="card" aria-label="Copolymer Sequence Strip">
      <div className="card-title">
        <span>
          Chain Sequence Strip{' '}
          <span style={{ fontWeight: 400, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
            (DP = {sequence.length}, F₁ = {(chainF1(activeChain) * 100).toFixed(1)}%)
          </span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8rem' }}>
          <span>
            <span className="legend-dot" style={{ background: 'var(--monomer-a)' }} />A
          </span>
          <span>
            <span className="legend-dot" style={{ background: 'var(--monomer-b)' }} />B
          </span>
          <label htmlFor="chain-select" style={{ color: 'var(--text-muted)' }}>
            Chain:
          </label>
          <select
            id="chain-select"
            value={safeIdx}
            onChange={(e) => setSelectedIdx(Number(e.target.value))}
            style={{
              padding: '0.2rem 0.45rem',
              borderRadius: '5px',
              border: '1px solid var(--border)',
              background: 'var(--surface-alt)',
              color: 'var(--text)',
              fontSize: '0.8rem',
            }}
          >
            {chains.map((c, idx) => (
              <option key={c.id} value={idx}>
                #{idx + 1} (F₁={(chainF1(c) * 100).toFixed(1)}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {!useCanvas ? (
        <div
          className="strip-flex"
          onMouseLeave={() => setHovered(null)}
          role="img"
          aria-label={`Sequence of chain ${safeIdx + 1}`}
        >
          {Array.from(sequence).map((monomer, idx) => (
            <div
              key={idx}
              className={`strip-cell ${monomer === 'A' ? 'strip-cell-a' : 'strip-cell-b'}`}
              onMouseEnter={() => setHovered(getRunSpanAt(sequence, idx))}
              title={`Pos ${idx + 1}: ${monomer}`}
            />
          ))}
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          className="strip-canvas"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = Math.max(0, Math.min(rect.width - 1, e.clientX - rect.left));
            const idx = Math.floor((relX / rect.width) * sequence.length);
            setHovered(getRunSpanAt(sequence, idx));
          }}
          onMouseLeave={() => setHovered(null)}
          aria-label={`High-DPI canvas sequence of chain ${safeIdx + 1}`}
        />
      )}

      <div className="inspector-bar tabular">
        {hovered ? (
          <>
            <span>
              <strong>Pos:</strong> {hovered.position} / {sequence.length}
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
            Hover over the sequence strip to inspect monomer position, local triad, and run span.
          </span>
        )}
      </div>
    </section>
  );
}
