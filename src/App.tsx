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
import { InfoTooltip } from './ui/InfoTooltip';
import {
  PRIMARY_PRESETS,
  findMatchingPreset,
  getDisplayMonomerNames,
  resetMonomerNames,
  resolveNamesForPreset,
  type MonomerNamesState,
  type Preset,
} from './ui/presets';
import { formatMetric } from './ui/utils';

const INITIAL_PARAMS: ConstantFeedParams = {
  r1: PRIMARY_PRESETS[0].r1,
  r2: PRIMARY_PRESETS[0].r2,
  f1: PRIMARY_PRESETS[0].f1,
  chainLength: 160,
  chainCount: 100,
  seed: 20261226,
};

const INITIAL_NAMES: MonomerNamesState = {
  enabled: false,
  nameA: PRIMARY_PRESETS[0].nameA ?? 'A',
  nameB: PRIMARY_PRESETS[0].nameB ?? 'B',
  source: 'preset',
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
  const [monomerNames, setMonomerNames] =
    useState<MonomerNamesState>(INITIAL_NAMES);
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
  const displayNames = getDisplayMonomerNames(monomerNames);

  const handleApplyPreset = (preset: Preset) => {
    setParams((prev) => ({
      ...prev,
      r1: preset.r1,
      r2: preset.r2,
      f1: preset.f1,
    }));
    setMonomerNames((prev) => resolveNamesForPreset(prev, preset));
  };

  const handleResetMonomerNames = () => {
    const active = findMatchingPreset(params.r1, params.r2, params.f1);
    setMonomerNames((prev) => resetMonomerNames(prev.enabled, active));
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
              <div className="brand-author-line">
                <span className="brand-author-badge">Shantanu P. Nikam, PhD.</span>
                <span className="header-profile-links">
                  <a
                    className="footer-link footer-link--github"
                    href="https://github.com/SPiNixLab"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub profile SPiNixLab (opens in new tab)"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                    <span>
                      GitHub<span className="github-handle-suffix"> · SPiNixLab</span>
                    </span>
                  </a>
                  <a
                    className="footer-link footer-link--linkedin"
                    href="https://www.linkedin.com/in/s-nikam/"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn profile of Shantanu P. Nikam, PhD. (opens in new tab)"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                    </svg>
                    <span>LinkedIn</span>
                  </a>
                </span>
                <span className="brand-subtitle">
                  <span className="brand-subtitle-part">Constant-feed terminal model</span>
                  <span className="brand-subtitle-sep" aria-hidden="true"> · </span>
                  <span className="brand-subtitle-part">Mayo–Lewis &amp; first-order Markov</span>
                </span>
              </div>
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
          monomerNames={monomerNames}
          errorMessage={errorMessage}
          onChange={setParams}
          onApplyPreset={handleApplyPreset}
          onRandomizeSeed={handleRandomizeSeed}
          onMonomerNamesChange={setMonomerNames}
          onResetMonomerNames={handleResetMonomerNames}
        />

        <div className="content-col">
          {activeResult && (
            <>
              <section className="kpi-strip" aria-label="Key simulation metrics">
                <div className="kpi-card">
                  <div className="kpi-label">
                    Composition <span className="math-var">F₁</span>
                    <InfoTooltip
                      label="About copolymer composition F1"
                      text="Mole fraction of Monomer A incorporated into the copolymer (F₁), as distinct from the feed mole fraction f₁."
                    />
                  </div>
                  <div className="kpi-value">{formatMetric(activeResult.analytical.F1, 4)}</div>
                  <div className="kpi-sub">
                    Sim {formatMetric(activeResult.empirical.F1, 4)}
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-label">
                    Mean Run Lengths
                    <InfoTooltip
                      label="About mean run lengths"
                      text="Average contiguous block length of Monomer A or B units (n̄ᵢ = 1 / Pᵢⱼ in the terminal model; weight-average nᵢ,w weights longer runs by unit count)."
                    />
                  </div>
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
                    <InfoTooltip
                      label="About Harwood run number R"
                      text="Average number of monomer sequence alternations per 100 units (R → 100 alternating, R = 200 f₁(1 − f₁) ideal random, R → 0 blocky)."
                    />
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
                    <InfoTooltip
                      label="About azeotrope f1"
                      text="Feed mole fraction where instantaneous copolymer composition equals feed composition (F₁ = f₁), eliminating drift (exists in (0, 1) when r₁, r₂ < 1 or r₁, r₂ > 1)."
                    />
                  </div>
                  <div className="kpi-value">{azeotropeLabel}</div>
                  <div className="kpi-sub">
                    r₁r₂ = {(activeResult.params.r1 * activeResult.params.r2).toFixed(3)}
                  </div>
                </div>
              </section>

              <ChainStrip
                chains={activeResult.chains}
                params={activeResult.params}
                theme={theme}
                nameA={displayNames.A}
                nameB={displayNames.B}
              />

              <Charts
                result={activeResult}
                theme={theme}
                nameA={displayNames.A}
                nameB={displayNames.B}
              />

              <ComparisonTable
                analytical={activeResult.analytical}
                empirical={activeResult.empirical}
                nameA={displayNames.A}
                nameB={displayNames.B}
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
        <div className="footer-links">
          <span className="footer-author">Shantanu P. Nikam, PhD.</span>
          <a
            className="footer-link"
            href="https://github.com/SPiNixLab"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile SPiNixLab (opens in new tab)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>GitHub · SPiNixLab</span>
          </a>
          <a
            className="footer-link"
            href="https://www.linkedin.com/in/s-nikam/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn profile of Shantanu P. Nikam, PhD. (opens in new tab)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
            <span>LinkedIn</span>
          </a>
        </div>
      </footer>
    </div>
  );
}

export default App;
