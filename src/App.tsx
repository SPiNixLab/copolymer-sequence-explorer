import { useEffect, useMemo, useState } from 'react';
import {
  EngineValidationError,
  exportSimulationCsv,
  runSimulation,
  type ConstantFeedParams,
  type SimulationResult,
} from './engine';
import { AssumptionsPanel } from './components/AssumptionsPanel';
import { ChainStrip } from './components/ChainStrip';
import { Charts } from './components/Charts';
import { ComparisonTable } from './components/ComparisonTable';
import { ControlsPanel } from './components/ControlsPanel';
import { DEFAULT_PARAMS, formatNumber } from './utils';

export function App() {
  const [params, setParams] = useState<ConstantFeedParams>(DEFAULT_PARAMS);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const { result, errorMessage } = useMemo<{
    result: SimulationResult | null;
    errorMessage: string | null;
  }>(() => {
    try {
      const sim = runSimulation(params);
      return { result: sim, errorMessage: null };
    } catch (err) {
      if (err instanceof EngineValidationError) {
        return { result: null, errorMessage: err.message };
      }
      return {
        result: null,
        errorMessage: err instanceof Error ? err.message : 'Simulation failed.',
      };
    }
  }, [params]);

  const handleExportCsv = () => {
    if (!result) return;
    const csv = exportSimulationCsv(result);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `copolymer-r1_${params.r1}-r2_${params.r2}-f1_${params.f1}-seed_${params.seed}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1 className="app-title">Copolymer Sequence Visualizer</h1>
          <p className="app-subtitle">
            Constant-Feed Terminal Model (Mayo–Lewis &amp; First-Order Markov)
          </p>
          <p className="app-byline">Shantanu P. Nikam, PhD.</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-label="Toggle color theme"
          >
            {theme === 'light' ? '🌙 Dark' : '☀️ Light'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleExportCsv}
            disabled={!result}
          >
            Export CSV
          </button>
        </div>
      </header>

      <div className="layout-grid">
        <ControlsPanel params={params} onChange={setParams} errorMessage={errorMessage} />

        <main className="main-stack">
          {result ? (
            <>
              <section className="kpi-strip tabular" aria-label="Key Performance Indicators">
                <div className="kpi-card">
                  <div className="kpi-label">Theoretical F₁</div>
                  <div className="kpi-value">{formatNumber(result.analytical.F1, 4)}</div>
                  <div className="kpi-sub">
                    Sim: {formatNumber(result.empirical.F1, 4)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Mean Run n̄₁ (A)</div>
                  <div className="kpi-value">
                    {formatNumber(result.analytical.runLengths.numberAverageA ?? Number.NaN, 2)}
                  </div>
                  <div className="kpi-sub">
                    Sim: {formatNumber(result.empirical.runLengths.numberAverageA ?? Number.NaN, 2)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Mean Run n̄₂ (B)</div>
                  <div className="kpi-value">
                    {formatNumber(result.analytical.runLengths.numberAverageB ?? Number.NaN, 2)}
                  </div>
                  <div className="kpi-sub">
                    Sim: {formatNumber(result.empirical.runLengths.numberAverageB ?? Number.NaN, 2)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Harwood Run R</div>
                  <div className="kpi-value">
                    {formatNumber(result.analytical.harwoodRunNumber, 2)}
                  </div>
                  <div className="kpi-sub">
                    Sim: {formatNumber(result.empirical.harwoodRunNumber, 2)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-label">Azeotrope f₁,az</div>
                  <div className="kpi-value">
                    {result.azeotrope.type === 'point'
                      ? formatNumber(result.azeotrope.f1, 4)
                      : result.azeotrope.type === 'all'
                        ? 'All f₁'
                        : 'None'}
                  </div>
                  <div className="kpi-sub">
                    r₁·r₂ = {formatNumber(params.r1 * params.r2, 3)}
                  </div>
                </div>
              </section>

              <ChainStrip chains={result.chains} theme={theme} />
              <Charts result={result} theme={theme} />
              <ComparisonTable analytical={result.analytical} empirical={result.empirical} />
              <AssumptionsPanel />
            </>
          ) : (
            <div className="card">
              <p style={{ margin: 0, color: 'var(--error-text)' }}>
                {errorMessage ?? 'Adjust parameters to run the simulation.'}
              </p>
            </div>
          )}
        </main>
      </div>

      <footer className="app-footer">
        <span>Copolymer Sequence Visualizer — Constant-Feed Terminal Model</span>
        <span>Shantanu P. Nikam, PhD.</span>
      </footer>
    </div>
  );
}

export default App;
