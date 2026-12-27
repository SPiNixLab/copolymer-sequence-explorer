import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  type Plugin,
} from 'chart.js';
import { useEffect, useRef, useState } from 'react';
import type { SimulationResult } from '../engine';
import { analyticalRunLengthDistribution, sampleMayoLewisCurve } from '../engine';
import { buildCompositionHistogram } from '../utils';

Chart.register(
  LineController,
  LineElement,
  PointElement,
  BarController,
  BarElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
);

interface ChartsProps {
  result: SimulationResult;
  theme: 'light' | 'dark';
}

function getThemePalette(theme: 'light' | 'dark') {
  const isDark = theme === 'dark';
  return {
    text: isDark ? '#e2e8f0' : '#334155',
    grid: isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(148, 163, 184, 0.28)',
    monomerA: isDark ? '#38bdf8' : '#0072b2',
    monomerASoft: isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(0, 114, 178, 0.45)',
    monomerB: isDark ? '#fb923c' : '#d55e00',
    monomerBSoft: isDark ? 'rgba(251, 146, 60, 0.45)' : 'rgba(213, 94, 0, 0.45)',
    diagonal: isDark ? '#64748b' : '#94a3b8',
    azeotrope: isDark ? '#c084fc' : '#7e22ce',
    simRing: isDark ? '#4ade80' : '#15803d',
  };
}

export function Charts({ result, theme }: ChartsProps) {
  const [runMonomer, setRunMonomer] = useState<'A' | 'B'>('A');

  const mlCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const histCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const runCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // 1. Mayo-Lewis F1 vs f1 curve
  useEffect(() => {
    const canvas = mlCanvasRef.current;
    if (!canvas) return;
    const palette = getThemePalette(theme);

    const curvePoints = sampleMayoLewisCurve(result.params.r1, result.params.r2, 101).map((p) => ({
      x: p.f1,
      y: p.F1,
    }));
    const azeotropePoints =
      result.azeotrope.type === 'point'
        ? [{ x: result.azeotrope.f1, y: result.azeotrope.f1 }]
        : [];

    const chart = new Chart(canvas, {
      type: 'line',
      data: {
        datasets: [
          {
            label: 'Mayo–Lewis F₁(f₁)',
            data: curvePoints,
            borderColor: palette.monomerA,
            backgroundColor: palette.monomerA,
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.1,
          },
          {
            label: 'F₁ = f₁',
            data: [
              { x: 0, y: 0 },
              { x: 1, y: 1 },
            ],
            borderColor: palette.diagonal,
            borderDash: [5, 5],
            borderWidth: 1.5,
            pointRadius: 0,
          },
          ...(azeotropePoints.length > 0
            ? [
                {
                  label: 'Azeotrope',
                  data: azeotropePoints,
                  borderColor: palette.azeotrope,
                  backgroundColor: palette.azeotrope,
                  pointRadius: 6,
                  pointStyle: 'triangle' as const,
                  showLine: false,
                },
              ]
            : []),
          {
            label: 'Theoretical',
            data: [{ x: result.params.f1, y: result.analytical.F1 }],
            borderColor: palette.monomerB,
            backgroundColor: palette.monomerB,
            pointRadius: 6,
            showLine: false,
          },
          {
            label: 'Simulated Mean',
            data: [{ x: result.params.f1, y: result.empirical.F1 }],
            borderColor: palette.simRing,
            backgroundColor: 'transparent',
            borderWidth: 2.5,
            pointRadius: 9,
            showLine: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            type: 'linear',
            min: 0,
            max: 1,
            title: { display: true, text: 'Feed f₁', color: palette.text },
            ticks: { color: palette.text },
            grid: { color: palette.grid },
          },
          y: {
            type: 'linear',
            min: 0,
            max: 1,
            title: { display: true, text: 'Copolymer F₁', color: palette.text },
            ticks: { color: palette.text },
            grid: { color: palette.grid },
          },
        },
        plugins: {
          legend: {
            labels: { color: palette.text, boxWidth: 12, font: { size: 11 } },
          },
        },
      },
    });

    return () => chart.destroy();
  }, [result, theme]);

  // 2. Chain composition distribution histogram
  useEffect(() => {
    const canvas = histCanvasRef.current;
    if (!canvas) return;
    const palette = getThemePalette(theme);
    const binCount = 20;
    const bins = buildCompositionHistogram(result.chains, binCount);

    const theoX = result.analytical.F1 * binCount - 0.5;
    const simX = result.empirical.F1 * binCount - 0.5;

    const refLinePlugin: Plugin<'bar'> = {
      id: 'compositionRefLines',
      afterDatasetsDraw(c) {
        const { ctx, chartArea, scales } = c;
        const xScale = scales.x;
        if (!xScale) return;

        const drawLine = (binPos: number, color: string, dashed: boolean) => {
          const x = xScale.getPixelForValue(binPos);
          if (x < chartArea.left || x > chartArea.right) return;
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          if (dashed) ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(x, chartArea.top);
          ctx.lineTo(x, chartArea.bottom);
          ctx.stroke();
          ctx.restore();
        };

        drawLine(theoX, palette.monomerB, false);
        drawLine(simX, palette.simRing, true);
      },
    };

    const chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: bins.map((b) => b.label),
        datasets: [
          {
            label: 'Chain Count',
            data: bins.map((b) => b.count),
            backgroundColor: palette.monomerASoft,
            borderColor: palette.monomerA,
            borderWidth: 1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            title: { display: true, text: 'Chain F₁ Bin', color: palette.text },
            ticks: { color: palette.text, maxRotation: 45, autoSkip: true, maxTicksLimit: 10 },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Chains', color: palette.text },
            ticks: { color: palette.text, precision: 0 },
            grid: { color: palette.grid },
          },
        },
        plugins: {
          legend: {
            labels: { color: palette.text, boxWidth: 12, font: { size: 11 } },
          },
        },
      },
      plugins: [refLinePlugin],
    });

    return () => chart.destroy();
  }, [result, theme]);

  // 3. Sequence run-length distribution (empirical bars vs analytical geometric Markov curve)
  useEffect(() => {
    const canvas = runCanvasRef.current;
    if (!canvas) return;
    const palette = getThemePalette(theme);

    const empDist =
      runMonomer === 'A'
        ? result.empirical.runLengthDistribution.A
        : result.empirical.runLengthDistribution.B;

    const maxLen = Math.min(25, Math.max(8, empDist.length > 0 ? empDist[empDist.length - 1].length : 8));
    const lengths = Array.from({ length: maxLen }, (_, i) => i + 1);

    const empMap = new Map(empDist.map((b) => [b.length, b.fraction]));
    const empValues = lengths.map((len) => empMap.get(len) ?? 0);

    const pSame =
      runMonomer === 'A' ? result.analytical.transitions.pAA : result.analytical.transitions.pBB;
    const pSwitch =
      runMonomer === 'A' ? result.analytical.transitions.pAB : result.analytical.transitions.pBA;

    const theoDist = analyticalRunLengthDistribution(pSame, pSwitch, maxLen);
    const theoMap = new Map(theoDist.map((b) => [b.length, b.fraction]));
    const theoValues = lengths.map((len) => theoMap.get(len) ?? 0);

    const barColor = runMonomer === 'A' ? palette.monomerASoft : palette.monomerBSoft;
    const borderColor = runMonomer === 'A' ? palette.monomerA : palette.monomerB;

    const chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: lengths.map(String),
        datasets: [
          {
            type: 'bar',
            label: `Empirical ${runMonomer} runs`,
            data: empValues,
            backgroundColor: barColor,
            borderColor,
            borderWidth: 1,
          },
          {
            type: 'line',
            label: `Analytical Markov`,
            data: theoValues,
            borderColor: palette.text,
            backgroundColor: palette.text,
            borderWidth: 2,
            pointRadius: 2.5,
            tension: 0.15,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            title: { display: true, text: 'Run Length n', color: palette.text },
            ticks: { color: palette.text },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: 'Fraction N(n)', color: palette.text },
            ticks: { color: palette.text },
            grid: { color: palette.grid },
          },
        },
        plugins: {
          legend: {
            labels: { color: palette.text, boxWidth: 12, font: { size: 11 } },
          },
        },
      },
    });

    return () => chart.destroy();
  }, [result, theme, runMonomer]);

  return (
    <div className="charts-grid">
      <section className="card" aria-label="Mayo-Lewis Curve">
        <h2 className="card-title">Mayo–Lewis Composition Curve</h2>
        <div className="chart-box">
          <canvas ref={mlCanvasRef} />
        </div>
      </section>

      <section className="card" aria-label="Chain Composition Distribution">
        <h2 className="card-title">
          Chain F₁ Distribution
          <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>
            Solid: Theo | Dashed: Sim
          </span>
        </h2>
        <div className="chart-box">
          <canvas ref={histCanvasRef} />
        </div>
      </section>

      <section className="card" aria-label="Run-Length Distribution">
        <div className="card-title">
          <span>Run-Length Distribution</span>
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            <button
              type="button"
              className={`btn btn-sm ${runMonomer === 'A' ? 'btn-active' : ''}`}
              onClick={() => setRunMonomer('A')}
            >
              A runs
            </button>
            <button
              type="button"
              className={`btn btn-sm ${runMonomer === 'B' ? 'btn-active' : ''}`}
              onClick={() => setRunMonomer('B')}
            >
              B runs
            </button>
          </div>
        </div>
        <div className="chart-box">
          <canvas ref={runCanvasRef} />
        </div>
      </section>
    </div>
  );
}
