import type { ChainSample, ConstantFeedParams, Monomer } from '../engine';

export {
  ALL_PRESETS,
  EXTENDED_PRESETS,
  PRIMARY_PRESETS,
  type Preset,
} from './presets';

/**
 * Classifies the kinetic sequence tendency for display beside the kinetics controls.
 */
export function classifyRegime(r1: number, r2: number): string {
  if (r1 === 0 && r2 === 0) {
    return 'Strictly alternating';
  }
  const product = r1 * r2;
  if (Math.abs(r1 - 1) < 1e-9 && Math.abs(r2 - 1) < 1e-9) {
    return 'Ideal random (Bernoulli)';
  }
  if (Math.abs(product - 1) < 1e-6) {
    return 'Ideal (r₁r₂ ≈ 1)';
  }
  if (r1 < 1 && r2 < 1) {
    return product < 0.05 ? 'Strongly alternating' : 'Alternating tendency';
  }
  if (r1 > 1 && r2 > 1) {
    return 'Blocky tendency';
  }
  return 'Composition-biased';
}

export interface CompositionBin {
  start: number;
  end: number;
  midpoint: number;
  label: string;
  count: number;
  fraction: number;
}

/**
 * Bins per-chain mole fractions F1 into equal-width histogram bins spanning [0, 1].
 */
export function computeChainCompositionHistogram(
  chains: readonly ChainSample[],
  binCount = 20,
): CompositionBin[] {
  const safeBins = Math.max(2, Math.floor(binCount));
  const counts = new Array<number>(safeBins).fill(0);

  for (const chain of chains) {
    if (chain.sequence.length === 0) {
      continue;
    }
    let countA = 0;
    for (let i = 0; i < chain.sequence.length; i++) {
      if (chain.sequence[i] === 'A') {
        countA++;
      }
    }
    const f1 = countA / chain.sequence.length;
    const idx = Math.min(safeBins - 1, Math.floor(f1 * safeBins));
    counts[idx]++;
  }

  const total = chains.length || 1;
  return counts.map((count, i) => {
    const start = i / safeBins;
    const end = (i + 1) / safeBins;
    const midpoint = (start + end) / 2;
    return {
      start,
      end,
      midpoint,
      label: midpoint.toFixed(2),
      count,
      fraction: count / total,
    };
  });
}

export interface MonomerContext {
  position: number;
  monomer: Monomer;
  triad: string;
  runLength: number;
  runStart: number;
  runEnd: number;
}

/**
 * Extracts local triad context and contiguous run bounds (1-based positions)
 * for a monomer index in a chain.
 */
export function getMonomerContext(
  sequence: readonly Monomer[],
  index: number,
): MonomerContext | null {
  if (sequence.length === 0 || index < 0 || index >= sequence.length) {
    return null;
  }

  const monomer = sequence[index];
  let runStart = index;
  while (runStart > 0 && sequence[runStart - 1] === monomer) {
    runStart--;
  }
  let runEnd = index;
  while (runEnd < sequence.length - 1 && sequence[runEnd + 1] === monomer) {
    runEnd++;
  }

  const left = index > 0 ? sequence[index - 1] : '·';
  const right = index < sequence.length - 1 ? sequence[index + 1] : '·';

  return {
    position: index + 1,
    monomer,
    triad: `${left}${monomer}${right}`,
    runLength: runEnd - runStart + 1,
    runStart: runStart + 1,
    runEnd: runEnd + 1,
  };
}

export interface LoupeUnit {
  /** 1-based position in the full chain. */
  position: number;
  monomer: Monomer;
  isActive: boolean;
  isInTriad: boolean;
  isInRun: boolean;
}

export interface LoupeWindow {
  units: LoupeUnit[];
  windowStartPos: number;
  windowEndPos: number;
  context: MonomerContext;
}

/**
 * Builds a magnified local sequence window (±radius units around `index`)
 * with triad and contiguous-run membership flags.
 */
export function getLoupeWindow(
  sequence: readonly Monomer[],
  index: number,
  radius = 6,
): LoupeWindow | null {
  const context = getMonomerContext(sequence, index);
  if (!context) {
    return null;
  }

  const startIdx = Math.max(0, index - radius);
  const endIdx = Math.min(sequence.length - 1, index + radius);
  const triadStartIdx = Math.max(0, index - 1);
  const triadEndIdx = Math.min(sequence.length - 1, index + 1);
  const runStartIdx = context.runStart - 1;
  const runEndIdx = context.runEnd - 1;

  const units: LoupeUnit[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    units.push({
      position: i + 1,
      monomer: sequence[i],
      isActive: i === index,
      isInTriad: i >= triadStartIdx && i <= triadEndIdx,
      isInRun: i >= runStartIdx && i <= runEndIdx,
    });
  }

  return {
    units,
    windowStartPos: startIdx + 1,
    windowEndPos: endIdx + 1,
    context,
  };
}

/**
 * Returns 1-based chain display label ("Chain 1", "Chain 2", ...).
 */
export function formatChainLabel(zeroBasedIndex: number): string {
  return `Chain ${zeroBasedIndex + 1}`;
}

export function formatMetric(value: number | null, digits = 4): string {
  if (value === null) {
    return '—';
  }
  if (!Number.isFinite(value)) {
    return value > 0 ? '∞' : '−∞';
  }
  return value.toFixed(digits);
}

export function formatDelta(
  simulated: number | null,
  theoretical: number | null,
  digits = 4,
): string {
  if (
    simulated === null ||
    theoretical === null ||
    !Number.isFinite(simulated) ||
    !Number.isFinite(theoretical)
  ) {
    return '—';
  }
  const diff = simulated - theoretical;
  const rounded = diff.toFixed(digits);
  if (rounded === `-0.${'0'.repeat(digits)}` || rounded === `0.${'0'.repeat(digits)}`) {
    return `0.${'0'.repeat(digits)}`;
  }
  return diff > 0 ? `+${rounded}` : rounded;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

function triggerPngDownload(canvas: HTMLCanvasElement, filename: string): void {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Composites a Chart.js canvas onto a 2x offscreen canvas with active theme
 * background, title, parameter subtitle, and attribution footer, then downloads PNG.
 */
export function exportChartPng(
  sourceCanvas: HTMLCanvasElement,
  options: {
    title: string;
    params: ConstantFeedParams;
    theme: 'light' | 'dark';
    filename: string;
  },
): void {
  const { title, params, theme, filename } = options;
  const scale = 2;
  const padX = 28;
  const headerH = 58;
  const footerH = 30;
  const srcW = sourceCanvas.clientWidth || sourceCanvas.width / (window.devicePixelRatio || 1);
  const srcH = sourceCanvas.clientHeight || sourceCanvas.height / (window.devicePixelRatio || 1);

  const outW = Math.max(srcW, 420) + padX * 2;
  const outH = srcH + headerH + footerH;

  const offscreen = document.createElement('canvas');
  offscreen.width = Math.round(outW * scale);
  offscreen.height = Math.round(outH * scale);
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    return;
  }

  const isDark = theme === 'dark';
  const bg = isDark ? '#151c25' : '#ffffff';
  const text = isDark ? '#edf2f7' : '#111827';
  const muted = isDark ? '#8494a7' : '#64748b';
  const border = isDark ? '#253141' : '#dfe4ec';

  ctx.scale(scale, scale);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, outW, outH);

  ctx.fillStyle = text;
  ctx.font = '600 16px Inter, system-ui, sans-serif';
  ctx.fillText(title, padX, 26);

  ctx.fillStyle = muted;
  ctx.font = '12px "JetBrains Mono", monospace';
  ctx.fillText(
    `r₁=${params.r1}  r₂=${params.r2}  f₁=${params.f1}  DP=${params.chainLength}  seed=${params.seed}`,
    padX,
    46,
  );

  ctx.drawImage(sourceCanvas, padX, headerH, srcW, srcH);

  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.moveTo(padX, outH - footerH + 4);
  ctx.lineTo(outW - padX, outH - footerH + 4);
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = '11px Inter, system-ui, sans-serif';
  ctx.fillText(
    'Copolymer Sequence Visualizer · Shantanu P. Nikam, PhD.',
    padX,
    outH - 10,
  );

  triggerPngDownload(offscreen, filename);
}

/**
 * Renders visible copolymer chain strips onto a 2x offscreen canvas and downloads PNG.
 */
export function exportChainStripsPng(
  chains: readonly ChainSample[],
  options: {
    params: ConstantFeedParams;
    theme: 'light' | 'dark';
    nameA: string;
    nameB: string;
  },
): void {
  const { params, theme, nameA, nameB } = options;
  if (chains.length === 0) {
    return;
  }

  const scale = 2;
  const padX = 28;
  const headerH = 74;
  const rowH = 26;
  const footerH = 32;
  const width = 920;
  const height = headerH + chains.length * rowH + footerH + 8;

  const offscreen = document.createElement('canvas');
  offscreen.width = width * scale;
  offscreen.height = height * scale;
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    return;
  }

  const isDark = theme === 'dark';
  const bg = isDark ? '#151c25' : '#ffffff';
  const text = isDark ? '#edf2f7' : '#111827';
  const muted = isDark ? '#8494a7' : '#64748b';
  const border = isDark ? '#253141' : '#dfe4ec';
  const colorA = isDark ? '#3b9ed8' : '#0b6fa4';
  const colorB = isDark ? '#f09c2b' : '#d97706';

  ctx.scale(scale, scale);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Header
  ctx.fillStyle = text;
  ctx.font = '600 16px Inter, system-ui, sans-serif';
  ctx.fillText('Copolymer Sequence Strips', padX, 28);

  ctx.fillStyle = muted;
  ctx.font = '12px "JetBrains Mono", monospace';
  ctx.fillText(
    `r₁=${params.r1}  r₂=${params.r2}  f₁=${params.f1}  DP=${params.chainLength}  seed=${params.seed}`,
    padX,
    48,
  );

  // Legend
  const legendY = 18;
  ctx.fillStyle = colorA;
  ctx.fillRect(width - 260, legendY, 10, 10);
  ctx.fillStyle = text;
  ctx.font = '12px Inter, system-ui, sans-serif';
  ctx.fillText(`A: ${nameA}`, width - 244, legendY + 9);

  ctx.fillStyle = colorB;
  ctx.fillRect(width - 135, legendY, 10, 10);
  ctx.fillStyle = text;
  ctx.fillText(`B: ${nameB}`, width - 119, legendY + 9);

  // Strips
  const labelW = 68;
  const statW = 68;
  const trackX = padX + labelW;
  const trackW = width - padX * 2 - labelW - statW;

  chains.forEach((chain, rowIdx) => {
    const y = headerH + rowIdx * rowH;
    ctx.fillStyle = muted;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(formatChainLabel(rowIdx), padX, y + 13);

    const seq = chain.sequence;
    const len = seq.length;
    let countA = 0;
    let runStart = 0;
    let runMonomer: Monomer = seq[0];

    for (let i = 0; i <= len; i++) {
      if (i < len && seq[i] === 'A') {
        countA++;
      }
      if (i === len || seq[i] !== runMonomer) {
        const x0 = trackX + (runStart / len) * trackW;
        const x1 = trackX + (i / len) * trackW;
        ctx.fillStyle = runMonomer === 'A' ? colorA : colorB;
        ctx.fillRect(x0, y + 2, Math.max(x1 - x0, 0.75), 16);
        if (i < len) {
          runStart = i;
          runMonomer = seq[i];
        }
      }
    }

    const f1 = len > 0 ? countA / len : 0;
    ctx.fillStyle = text;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillText(`F₁=${f1.toFixed(3)}`, trackX + trackW + 10, y + 13);
  });

  // Footer
  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.moveTo(padX, height - footerH + 4);
  ctx.lineTo(width - padX, height - footerH + 4);
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = '11px Inter, system-ui, sans-serif';
  ctx.fillText(
    'Copolymer Sequence Visualizer · Shantanu P. Nikam, PhD.',
    padX,
    height - 10,
  );

  triggerPngDownload(offscreen, `copolymer-chains-seed-${params.seed}.png`);
}
