import { classifyRegime, clampNumber, PRESETS, type Preset } from './utils';
import type { ConstantFeedParams } from '../engine';

interface ControlsPanelProps {
  params: ConstantFeedParams;
  errorMessage: string | null;
  onChange: (next: ConstantFeedParams) => void;
  onApplyPreset: (preset: Preset) => void;
  onRandomizeSeed: () => void;
}

export function ControlsPanel({
  params,
  errorMessage,
  onChange,
  onApplyPreset,
  onRandomizeSeed,
}: ControlsPanelProps) {
  const activePresetId =
    PRESETS.find(
      (p) =>
        Math.abs(p.r1 - params.r1) < 1e-9 &&
        Math.abs(p.r2 - params.r2) < 1e-9 &&
        Math.abs(p.f1 - params.f1) < 1e-9,
    )?.id ?? null;

  const regime = classifyRegime(params.r1, params.r2);

  const updateField = <K extends keyof ConstantFeedParams>(
    key: K,
    value: ConstantFeedParams[K],
  ) => {
    onChange({ ...params, [key]: value });
  };

  return (
    <aside className="controls-panel card" aria-label="Simulation parameters">
      <div className="control-section">
        <div className="section-label">
          <span>Presets</span>
          <span className="regime-tag">{regime}</span>
        </div>
        <div className="preset-grid">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              id={`preset-${preset.id}`}
              type="button"
              className={`preset-btn${activePresetId === preset.id ? ' is-active' : ''}`}
              title={preset.description}
              onClick={() => onApplyPreset(preset)}
            >
              <span className="preset-name">{preset.label}</span>
              <span className="preset-meta">
                r₁={preset.r1} r₂={preset.r2}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="control-section">
        <div className="section-label">
          <span>Constant-Feed Kinetics</span>
          <span className="monomer-legend">
            <span className="legend-item">
              <span className="legend-swatch legend-swatch--a" />A
            </span>
            <span className="legend-item">
              <span className="legend-swatch legend-swatch--b" />B
            </span>
          </span>
        </div>

        <div className="param-group">
          <div className="param-row">
            <div className="param-header">
              <label className="param-label" htmlFor="input-r1">
                r₁ <span className="param-unit">(k₁₁ / k₁₂)</span>
              </label>
              <input
                id="input-r1"
                className="param-number"
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={params.r1}
                onChange={(e) =>
                  updateField('r1', clampNumber(parseFloat(e.target.value), 0, 100))
                }
              />
            </div>
            <input
              id="slider-r1"
              className="param-slider"
              type="range"
              aria-label="Reactivity ratio r1 slider"
              min={0}
              max={10}
              step={0.01}
              value={Math.min(params.r1, 10)}
              onChange={(e) => updateField('r1', parseFloat(e.target.value))}
            />
          </div>

          <div className="param-row">
            <div className="param-header">
              <label className="param-label" htmlFor="input-r2">
                r₂ <span className="param-unit">(k₂₂ / k₂₁)</span>
              </label>
              <input
                id="input-r2"
                className="param-number"
                type="number"
                min={0}
                max={100}
                step={0.01}
                value={params.r2}
                onChange={(e) =>
                  updateField('r2', clampNumber(parseFloat(e.target.value), 0, 100))
                }
              />
            </div>
            <input
              id="slider-r2"
              className="param-slider param-slider--b"
              type="range"
              aria-label="Reactivity ratio r2 slider"
              min={0}
              max={10}
              step={0.01}
              value={Math.min(params.r2, 10)}
              onChange={(e) => updateField('r2', parseFloat(e.target.value))}
            />
          </div>

          <div className="param-row">
            <div className="param-header">
              <label className="param-label" htmlFor="input-f1">
                Feed f₁ <span className="param-unit">(mol frac A)</span>
              </label>
              <input
                id="input-f1"
                className="param-number"
                type="number"
                min={0}
                max={1}
                step={0.01}
                value={params.f1}
                onChange={(e) =>
                  updateField('f1', clampNumber(parseFloat(e.target.value), 0, 1))
                }
              />
            </div>
            <input
              id="slider-f1"
              className="param-slider"
              type="range"
              aria-label="Feed mole fraction f1 slider"
              min={0}
              max={1}
              step={0.01}
              value={params.f1}
              onChange={(e) => updateField('f1', parseFloat(e.target.value))}
            />
          </div>
        </div>

        {errorMessage && (
          <div className="stall-alert" role="alert" style={{ marginTop: '0.85rem' }}>
            <strong>Simulation paused</strong>
            {errorMessage}
          </div>
        )}
      </div>

      <div className="control-section">
        <div className="section-label">
          <span>Chain Ensemble</span>
          <span className="tabular" style={{ fontSize: '0.7rem' }}>
            {(params.chainLength * params.chainCount).toLocaleString()} units
          </span>
        </div>

        <div className="param-group">
          <div className="param-row">
            <div className="param-header">
              <label className="param-label" htmlFor="input-dp">
                Chain Length <span className="param-unit">(DP)</span>
              </label>
              <input
                id="input-dp"
                className="param-number"
                type="number"
                min={10}
                max={2000}
                step={10}
                value={params.chainLength}
                onChange={(e) =>
                  updateField(
                    'chainLength',
                    Math.round(clampNumber(parseFloat(e.target.value), 10, 2000)),
                  )
                }
              />
            </div>
            <input
              id="slider-dp"
              className="param-slider"
              type="range"
              aria-label="Chain length DP slider"
              min={10}
              max={1000}
              step={10}
              value={Math.min(params.chainLength, 1000)}
              onChange={(e) =>
                updateField('chainLength', parseInt(e.target.value, 10))
              }
            />
          </div>

          <div className="param-row">
            <div className="param-header">
              <label className="param-label" htmlFor="input-chains">
                Number of Chains
              </label>
              <input
                id="input-chains"
                className="param-number"
                type="number"
                min={1}
                max={500}
                step={1}
                value={params.chainCount}
                onChange={(e) =>
                  updateField(
                    'chainCount',
                    Math.round(clampNumber(parseFloat(e.target.value), 1, 500)),
                  )
                }
              />
            </div>
            <input
              id="slider-chains"
              className="param-slider"
              type="range"
              aria-label="Number of chains slider"
              min={1}
              max={300}
              step={1}
              value={Math.min(params.chainCount, 300)}
              onChange={(e) =>
                updateField('chainCount', parseInt(e.target.value, 10))
              }
            />
          </div>

          <div className="param-row">
            <div className="param-header">
              <label className="param-label" htmlFor="input-seed">
                PRNG Seed <span className="param-unit">(uint32)</span>
              </label>
              <div className="param-number-wrap">
                <input
                  id="input-seed"
                  className="param-number param-number--seed"
                  type="number"
                  min={0}
                  max={0xffffffff}
                  step={1}
                  value={params.seed}
                  onChange={(e) =>
                    updateField(
                      'seed',
                      Math.floor(
                        clampNumber(parseFloat(e.target.value), 0, 0xffffffff),
                      ) >>> 0,
                    )
                  }
                />
              </div>
            </div>
            <div className="seed-row">
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Mulberry32 deterministic stream
              </span>
              <button
                id="btn-randomize-seed"
                type="button"
                className="btn seed-btn"
                onClick={onRandomizeSeed}
              >
                New seed
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
