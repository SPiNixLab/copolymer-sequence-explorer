import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  ScatterController,
  Tooltip,
  type Plugin,
} from 'chart.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  analyticalRunLengthDistribution,
  sampleMayoLewisCurve,
  type SimulationResult,
} from '../engine';
import { InfoTooltip } from './InfoTooltip';
import { computeChainCompositionHistogram, exportChartPng } from './utils';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  ScatterController,
  Tooltip,
);

interface ThemeColors {
  text: string;
  textMuted: string;
  grid: string;
  monomerA: string;
  monomerASoft: string;
  monomerB: string;
  monomerBSoft: string;
  curve: string;
  diagonal: string;
  azeotrope: string;
  surface: string;
}

function getThemeColors(theme: 'light' | 'dark'): ThemeColors {
  if (theme === 'dark') {
    return {
      text: '#edf2f7',
      textMuted: '#94a3b8',
      grid: 'rgba(148, 163, 184, 0.16)',
      monomerA: '#3b9ed8',
      monomerASoft: 'rgba(59, 158, 216, 0.2)',
      monomerB: '#f09c2b',
      monomerBSoft: 'rgba(240, 156, 43, 0.22)',
      curve: '#e2e8f0',
      diagonal: '#64748b',
      azeotrope: '#34d399',
      surface: '#151c25',
    };
  }

  return {
    text: '#111827',
    textMuted: '#64748b',
    grid: 'rgba(15, 23, 42, 0.08)',
    monomerA: '#0b6fa4',
    monomerASoft: 'rgba(11, 111, 164, 0.18)',
    monomerB: '#d97706',
    monomerBSoft: 'rgba(217, 119, 6, 0.2)',
    curve: '#1e293b',
    diagonal: '#94a3b8',
    azeotrope: '#059669',
    surface: '#ffffff',
  };
}

interface ChartsProps {
  result: SimulationResult;
  theme: 'light' | 'dark';
  nameA: string;
  nameB: string;
}

function PngDownloadButton({
  id,
  label,
  onClick,
}: {
  id: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      id={id}
      type="button"
      className="btn btn-png"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    </button>
  );
}

function MayoLewisChart({ result, theme }: ChartsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'scatter'> | null>(null);

  const curvePoints = useMemo(
    () =>
      sampleMayoLewisCurve(result.params.r1, result.params.r2, 100).map((p) => ({
        x: p.f1,
        y: p.F1,
      })),
    [result.params.r1, result.params.r2],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const c = getThemeColors(theme);
    const azeotropeData =
      result.azeotrope.type === 'point'
        ? [{ x: result.azeotrope.f1, y: result.azeotrope.f1 }]
        : [];

    const datasets = [
      {
        label: 'F₁ = f₁ diagonal',
        data: [
          { x: 0, y: 0 },
          { x: 1, y: 1 },
        ],
        showLine: true,
        borderColor: c.diagonal,
        borderWidth: 1.5,
        borderDash: [5, 4],
        pointRadius: 0,
        pointHoverRadius: 0,
        fill: false,
      },
      {
        label: 'Mayo–Lewis curve',
        data: curvePoints,
        showLine: true,
        borderColor: c.curve,
        borderWidth: 2.2,
        pointRadius: 0,
        pointHoverRadius: 3,
        fill: false,
      },
      ...(azeotropeData.length > 0
        ? [
            {
              label: 'Azeotrope',
              data: azeotropeData,
              showLine: false,
              pointStyle: 'rectRot' as const,
              pointRadius: 6,
              pointHoverRadius: 8,
              backgroundColor: c.azeotrope,
              borderColor: c.surface,
              borderWidth: 1.5,
            },
          ]
        : []),
      {
        label: 'Operating point (theo)',
        data: [{ x: result.params.f1, y: result.analytical.F1 }],
        showLine: false,
        pointRadius: 6.5,
        pointHoverRadius: 8,
        backgroundColor: c.monomerA,
        borderColor: c.surface,
        borderWidth: 2,
      },
      {
        label: 'Simulated mean F₁',
        data: [{ x: result.params.f1, y: result.empirical.F1 }],
        showLine: false,
        pointRadius: 7,
        pointHoverRadius: 9,
        backgroundColor: 'transparent',
        borderColor: c.monomerB,
        borderWidth: 2.2,
      },
    ];

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvas, {
      type: 'scatter',
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: c.textMuted,
              boxWidth: 10,
              boxHeight: 10,
              padding: 10,
              font: { size: 11 },
              usePointStyle: true,
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const pt = ctx.raw as { x: number; y: number };
                return `${ctx.dataset.label}: f₁=${pt.x.toFixed(3)}, F₁=${pt.y.toFixed(4)}`;
              },
            },
          },
        },
        scales: {
          x: {
            type: 'linear',
            min: 0,
            max: 1,
            title: { display: true, text: 'Feed mole fraction f₁', color: c.textMuted, font: { size: 11 } },
            ticks: { color: c.textMuted, font: { size: 10 } },
            grid: { color: c.grid },
          },
          y: {
            type: 'linear',
            min: 0,
            max: 1,
            title: { display: true, text: 'Copolymer mole fraction F₁', color: c.textMuted, font: { size: 11 } },
            ticks: { color: c.textMuted, font: { size: 10 } },
            grid: { color: c.grid },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [curvePoints, result, theme]);

  return (
    <article className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            Mayo–Lewis Composition
            <InfoTooltip
              label="About Mayo–Lewis composition"
              text="Plots instantaneous copolymer composition F₁ versus feed mole fraction f₁ for the constant-feed terminal model. Shows the F₁ = f₁ diagonal, any azeotropic crossover (when both r₁, r₂ < 1 or both > 1), and the current operating point."
            />
          </h2>
          <p className="card-subtitle">
            {result.azeotrope.type === 'point'
              ? `Azeotrope at f₁ = ${result.azeotrope.f1.toFixed(3)}`
              : result.azeotrope.type === 'all'
                ? 'Azeotropic across all f₁'
                : 'No interior azeotrope'}
          </p>
        </div>
        <PngDownloadButton
          id="btn-png-mayo-lewis"
          label="Download Mayo–Lewis plot as PNG"
          onClick={() => {
            if (canvasRef.current) {
              exportChartPng(canvasRef.current, {
                title: 'Mayo–Lewis Composition',
                params: result.params,
                theme,
                filename: `mayo-lewis-seed-${result.params.seed}.png`,
              });
            }
          }}
        />
      </div>
      <div className="card-body">
        <div className="chart-canvas-wrap">
          <canvas ref={canvasRef} aria-label="Mayo-Lewis F1 versus f1 plot" />
        </div>
      </div>
    </article>
  );
}

function CompositionHistogramChart({ result, theme }: ChartsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'bar'> | null>(null);

  const bins = useMemo(
    () => computeChainCompositionHistogram(result.chains, 20),
    [result.chains],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const c = getThemeColors(theme);

    const refLinePlugin: Plugin<'bar'> = {
      id: 'compositionRefLines',
      afterDatasetsDraw(chart) {
        const { ctx, chartArea } = chart;
        if (!chartArea) {
          return;
        }
        const drawVertical = (val: number, color: string, dash: number[]) => {
          const x =
            chartArea.left +
            Math.min(1, Math.max(0, val)) * (chartArea.right - chartArea.left);
          ctx.save();
          ctx.beginPath();
          ctx.setLineDash(dash);
          ctx.lineWidth = 2;
          ctx.strokeStyle = color;
          ctx.moveTo(x, chartArea.top);
          ctx.lineTo(x, chartArea.bottom);
          ctx.stroke();
          ctx.restore();
        };
        drawVertical(result.analytical.F1, c.curve, [5, 3]);
        drawVertical(result.empirical.F1, c.monomerB, []);
      },
    };

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: bins.map((b) => b.label),
        datasets: [
          {
            label: 'Fraction of chains',
            data: bins.map((b) => b.fraction),
            backgroundColor: c.monomerA,
            borderRadius: 2,
            barPercentage: 0.96,
            categoryPercentage: 0.94,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: c.textMuted,
              boxWidth: 10,
              boxHeight: 10,
              font: { size: 11 },
            },
          },
          tooltip: {
            callbacks: {
              title: (items) => {
                const idx = items[0]?.dataIndex ?? 0;
                const b = bins[idx];
                return `Chain F₁ in [${b.start.toFixed(2)}, ${b.end.toFixed(2)}]`;
              },
              label: (ctx) => {
                const b = bins[ctx.dataIndex];
                return `${b.count} chains (${(b.fraction * 100).toFixed(1)}%)`;
              },
            },
          },
        },
        scales: {
          x: {
            title: { display: true, text: 'Per-chain composition F₁', color: c.textMuted, font: { size: 11 } },
            ticks: {
              color: c.textMuted,
              font: { size: 10 },
              maxRotation: 0,
              autoSkip: true,
              maxTicksLimit: 6,
            },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Chain fraction', color: c.textMuted, font: { size: 11 } },
            ticks: { color: c.textMuted, font: { size: 10 } },
            grid: { color: c.grid },
          },
        },
      },
      plugins: [refLinePlugin],
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [bins, result.analytical.F1, result.empirical.F1, theme]);

  return (
    <article className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            Chain Composition Histogram
            <InfoTooltip
              label="About chain composition histogram"
              text="Shows how the individual monomer A fraction (F₁) varies across the simulated ensemble of chains of length DP, illustrating finite-chain sampling spread around the theoretical Mayo–Lewis average."
            />
          </h2>
          <p className="card-subtitle">
            Theo {result.analytical.F1.toFixed(3)} · Sim {result.empirical.F1.toFixed(3)}
          </p>
        </div>
        <PngDownloadButton
          id="btn-png-composition"
          label="Download chain composition histogram as PNG"
          onClick={() => {
            if (canvasRef.current) {
              exportChartPng(canvasRef.current, {
                title: 'Chain Composition Histogram',
                params: result.params,
                theme,
                filename: `composition-histogram-seed-${result.params.seed}.png`,
              });
            }
          }}
        />
      </div>
      <div className="card-body">
        <div className="chart-canvas-wrap">
          <canvas ref={canvasRef} aria-label="Chain composition distribution histogram" />
        </div>
      </div>
    </article>
  );
}

function RunLengthChart({ result, theme, nameA, nameB }: ChartsProps) {
  const [monomer, setMonomer] = useState<'A' | 'B'>('A');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'bar' | 'line'> | null>(null);

  const plotData = useMemo(() => {
    const empiricalBins =
      monomer === 'A'
        ? result.empirical.runLengthDistribution.A
        : result.empirical.runLengthDistribution.B;

    const pSame =
      monomer === 'A'
        ? result.analytical.transitions.pAA
        : result.analytical.transitions.pBB;
    const pCross =
      monomer === 'A'
        ? result.analytical.transitions.pAB
        : result.analytical.transitions.pBA;

    const maxEmpirical = empiricalBins.reduce(
      (max, b) => Math.max(max, b.length),
      0,
    );
    const expectedMean = pCross > 0 ? 1 / pCross : 1;
    const maxLen = Math.max(
      6,
      Math.min(25, Math.max(maxEmpirical, Math.ceil(expectedMean * 3))),
    );

    const empMap = new Map<number, { count: number; fraction: number }>();
    for (const bin of empiricalBins) {
      empMap.set(bin.length, { count: bin.count, fraction: bin.fraction });
    }

    const theoBins = analyticalRunLengthDistribution(pSame, pCross, maxLen);
    const theoMap = new Map<number, number>();
    for (const bin of theoBins) {
      theoMap.set(bin.length, bin.fraction);
    }

    const lengths = Array.from({ length: maxLen }, (_, i) => i + 1);
    const simFractions = lengths.map((l) => empMap.get(l)?.fraction ?? 0);
    const simCounts = lengths.map((l) => empMap.get(l)?.count ?? 0);
    const theoFractions = lengths.map((l) => theoMap.get(l) ?? 0);
    const truncatedRuns = empiricalBins
      .filter((b) => b.length > maxLen)
      .reduce((acc, b) => acc + b.count, 0);

    return { lengths, simFractions, simCounts, theoFractions, truncatedRuns, pCross };
  }, [monomer, result]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const c = getThemeColors(theme);
    const barColor = monomer === 'A' ? c.monomerA : c.monomerB;

    chartRef.current?.destroy();
    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: plotData.lengths.map(String),
        datasets: [
          {
            type: 'bar',
            label: `Simulated (${monomer} runs)`,
            data: plotData.simFractions,
            backgroundColor: barColor,
            borderRadius: 2,
            barPercentage: 0.82,
            categoryPercentage: 0.88,
            order: 2,
          },
          {
            type: 'line',
            label: 'Analytical geometric',
            data: plotData.theoFractions,
            borderColor: c.curve,
            backgroundColor: c.curve,
            borderWidth: 2,
            pointRadius: 2.5,
            pointHoverRadius: 4.5,
            tension: 0.15,
            order: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: c.textMuted,
              boxWidth: 10,
              boxHeight: 10,
              font: { size: 11 },
            },
          },
          tooltip: {
            callbacks: {
              title: (items) => `Run length n = ${items[0]?.label ?? ''}`,
              label: (ctx) => {
                const val = ctx.raw as number;
                if (ctx.datasetIndex === 0) {
                  const count = plotData.simCounts[ctx.dataIndex] ?? 0;
                  return `Simulated: ${(val * 100).toFixed(2)}% (${count} runs)`;
                }
                return `Theoretical: ${(val * 100).toFixed(2)}%`;
              },
            },
          },
        },
        scales: {
          x: {
            title: {
              display: true,
              text: `Contiguous ${monomer} run length (n)`,
              color: c.textMuted,
              font: { size: 11 },
            },
            ticks: { color: c.textMuted, font: { size: 10 }, maxRotation: 0 },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Run fraction', color: c.textMuted, font: { size: 11 } },
            ticks: { color: c.textMuted, font: { size: 10 } },
            grid: { color: c.grid },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [monomer, plotData, theme]);

  return (
    <article className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            Run-Length Distribution
            <InfoTooltip
              label="About run-length distribution"
              text="Shows the frequency of contiguous monomer run lengths across the simulated chains compared against the analytical first-order Markov geometric decay curves (larger Pᵢᵢ values produce longer runs and heavier tails)."
            />
          </h2>
          <p className="card-subtitle">
            {plotData.pCross === 0
              ? 'Infinite homopolymer limit (no terminating runs)'
              : plotData.truncatedRuns > 0
                ? `Showing n = 1–${plotData.lengths.length} (${plotData.truncatedRuns} longer runs omitted)`
                : `Empirical bars vs. geometric Markov theory`}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div className="segmented" role="group" aria-label="Select monomer for run-length chart">
            <button
              id="btn-runlen-a"
              type="button"
              className={`segmented-btn${monomer === 'A' ? ' is-active' : ''}`}
              onClick={() => setMonomer('A')}
            >
              {nameA === 'A' ? 'A runs' : `${nameA} (A)`}
            </button>
            <button
              id="btn-runlen-b"
              type="button"
              className={`segmented-btn${monomer === 'B' ? ' is-active' : ''}`}
              onClick={() => setMonomer('B')}
            >
              {nameB === 'B' ? 'B runs' : `${nameB} (B)`}
            </button>
          </div>
          <PngDownloadButton
            id="btn-png-run-length"
            label="Download run-length distribution as PNG"
            onClick={() => {
              if (canvasRef.current) {
                exportChartPng(canvasRef.current, {
                  title: `Run-Length Distribution (${monomer === 'A' ? nameA : nameB})`,
                  params: result.params,
                  theme,
                  filename: `run-length-${monomer}-seed-${result.params.seed}.png`,
                });
              }
            }}
          />
        </div>
      </div>
      <div className="card-body">
        <div className="chart-canvas-wrap">
          <canvas ref={canvasRef} aria-label={`Sequence run-length distribution for monomer ${monomer}`} />
        </div>
      </div>
    </article>
  );
}

export function Charts({ result, theme, nameA, nameB }: ChartsProps) {
  return (
    <section className="charts-grid" aria-label="Simulation plots">
      <MayoLewisChart result={result} theme={theme} nameA={nameA} nameB={nameB} />
      <CompositionHistogramChart result={result} theme={theme} nameA={nameA} nameB={nameB} />
      <RunLengthChart result={result} theme={theme} nameA={nameA} nameB={nameB} />
    </section>
  );
}
