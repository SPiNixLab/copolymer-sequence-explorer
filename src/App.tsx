import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  ENGINE_VERSION,
  EngineValidationError,
  exportSimulationCsv,
  runSimulation,
  type ConstantFeedParams,
  type SimulationResult,
} from './engine';
import { AssumptionsPanel } from './ui/AssumptionsPanel';
import { ChainStrip } from './ui/ChainStrip';
import { Charts } from './ui/Charts';
import { ComparisonTable } from './ui/ComparisonTable';
import { ControlsPanel } from './ui/ControlsPanel';
import { formatMetric, PRESETS, type Preset } from './ui/utils';

const INITIAL_PARAMS: ConstantFeedParams = {
  r1: PRESETS[0].r1,
  r2: PRESETS[0].r2,
  f1: PRESETS[0].f1,
  chainLength: 160,
  chainCount: 100,
  seed: 20261226,
};

function triggerCsvDownload(csv: string, params: ConstantFeedParams): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `copolymer_r1-${params.r1}_r2-${params.r2}_f1-${params.f1}_seed-${params.seed}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function App() {
  const [params, setParams] = useState<ConstantFeedParams>(INITIAL_PARAMS);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [lastValidResult, setLastValidResult] = useState<SimulationResult | null>(
    null,
  );

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const { result, errorMessage } = useMemo<{
    result: SimulationResult | null;
    errorMessage: string | null;
  }>(() => {
    try {
      return { result: runSimulation(params), errorMessage: null };
    } catch (err) {
      const message =
        err instanceof EngineValidationError
          ? err.message
          : 'Unexpected simulation error.';
      return { result: null, errorMessage: message };
    }
  }, [params]);

  useEffect(() => {
    if (result) {
      setLastValidResult(result);
    }
  }, [result]);

  const activeResult = result ?? lastValidResult;

  const handleApplyPreset = (preset: Preset) => {
    setParams((prev) => ({
      ...prev,
      r1: preset.r1,
      r2: preset.r2,
      f1: preset.f1,
    }));
  };

  const handleRandomizeSeed = () => {
    setParams((prev) => ({
      ...prev,
      seed: ((prev.seed * 1664525 + 1013904223) >>> 0),
    }));
  };

  const handleExportCsv = () => {
    if (!result) {
      return;
    }
    triggerCsvDownload(exportSimulationCsv(result), result.params);
  };

  const azeotropeLabel =
    activeResult?.azeotrope.type === 'point'
      ? activeResult.azeotrope.f1.toFixed(4)
      : activeResult?.azeotrope.type === 'all'
        ? 'All f₁'
        : 'None';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <span className="brand-bead brand-bead--a" />
              <span className="brand-bead brand-bead--a" />
              <span className="brand-bead brand-bead--b" />
              <span className="brand-bead brand-bead--a" />
              <span className="brand-bead brand-bead--b" />
            </div>
            <div>
              <h1 className="brand-title">Copolymer Sequence Visualizer</h1>
              <p className="brand-subtitle">
                Constant-feed terminal model · Mayo–Lewis &amp; first-order Markov (V1) · Shantanu P. Nikam, PhD.
              </p>
            </div>
          </div>

          <div className="header-actions">
            <button
              id="btn-theme-toggle"
              type="button"
              className="btn btn-icon"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="5" />
                  <line x1="12" y1="1" x2="12" y2="3" />
                  <line x1="12" y1="21" x2="12" y2="23" />
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                  <line x1="1" y1="12" x2="3" y2="12" />
                  <line x1="21" y1="12" x2="23" y2="12" />
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                </svg>
              )}
            </button>

            <button
              id="btn-export-csv"
              type="button"
              className="btn btn-primary"
              disabled={!result}
              onClick={handleExportCsv}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export CSV
            </button>
          </div>
        </div>
      </header>

      <main className="workspace">
        <ControlsPanel
          params={params}
          errorMessage={errorMessage}
          onChange={setParams}
          onApplyPreset={handleApplyPreset}
          onRandomizeSeed={handleRandomizeSeed}
        />

        <div className="content-col">
          {activeResult && (
            <>
              <section className="kpi-strip" aria-label="Key simulation metrics">
                <div className="kpi-card">
                  <div className="kpi-label">
                    Composition <span className="math-var">F₁</span>
                  </div>
                  <div className="kpi-value">{formatMetric(activeResult.analytical.F1, 4)}</div>
                  <div className="kpi-sub">
                    Sim {formatMetric(activeResult.empirical.F1, 4)}
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-label">Mean Run Lengths</div>
                  <div className="kpi-value">
                    {formatMetric(activeResult.analytical.runLengths.numberAverageA, 2)} /{' '}
                    {formatMetric(activeResult.analytical.runLengths.numberAverageB, 2)}
                  </div>
                  <div className="kpi-sub">
                    Sim {formatMetric(activeResult.empirical.runLengths.numberAverageA, 2)} /{' '}
                    {formatMetric(activeResult.empirical.runLengths.numberAverageB, 2)}
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-label">
                    Harwood Run Number <span className="math-var">R</span>
                  </div>
                  <div className="kpi-value">
                    {formatMetric(activeResult.analytical.harwoodRunNumber, 2)}
                  </div>
                  <div className="kpi-sub">
                    Sim {formatMetric(activeResult.empirical.harwoodRunNumber, 2)} runs/100
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-label">
                    Azeotrope <span className="math-var">f₁</span>
                  </div>
                  <div className="kpi-value">{azeotropeLabel}</div>
                  <div className="kpi-sub">
                    r₁r₂ = {(activeResult.params.r1 * activeResult.params.r2).toFixed(3)}
                  </div>
                </div>
              </section>

              <ChainStrip chains={activeResult.chains} theme={theme} />

              <Charts result={activeResult} theme={theme} />

              <ComparisonTable
                analytical={activeResult.analytical}
                empirical={activeResult.empirical}
              />
            </>
          )}

          <AssumptionsPanel />
        </div>
      </main>

      <footer className="app-footer">
        <span>
          Copolymer Sequence Visualizer · Engine v{ENGINE_VERSION} · Seeded Mulberry32 PRNG
        </span>
        <span>Shantanu P. Nikam, PhD. · V1 constant-feed model · MIT License</span>
      </footer>
    </div>
  );
}

export default App;
