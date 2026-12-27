import type { ConstantFeedParams } from '../engine';
import { MAX_UINT32_SEED } from '../engine';
import { PRESETS, clampNumber, detectKineticStall, generateRandomSeed } from '../utils';

interface ControlsPanelProps {
  params: ConstantFeedParams;
  onChange: (next: ConstantFeedParams) => void;
  errorMessage: string | null;
}

export function ControlsPanel({ params, onChange, errorMessage }: ControlsPanelProps) {
  const stallWarning = detectKineticStall(params.r1, params.r2, params.f1);

  const updateField = <K extends keyof ConstantFeedParams>(
    key: K,
    value: ConstantFeedParams[K],
  ) => {
    onChange({ ...params, [key]: value });
  };

  return (
    <aside className="card" aria-label="Simulation Parameters">
      <h2 className="card-title">Parameters (Constant Feed)</h2>

      <div className="preset-grid" role="group" aria-label="Monomer pair presets">
        {PRESETS.map((preset) => {
          const isActive =
            Math.abs(params.r1 - preset.r1) < 1e-6 &&
            Math.abs(params.r2 - preset.r2) < 1e-6 &&
            Math.abs(params.f1 - preset.f1) < 1e-6;
          return (
            <button
              key={preset.id}
              type="button"
              className={`btn btn-sm ${isActive ? 'btn-active' : ''}`}
              title={preset.description}
              onClick={() =>
                onChange({
                  ...params,
                  r1: preset.r1,
                  r2: preset.r2,
                  f1: preset.f1,
                })
              }
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className="control-group">
        <div className="control-header">
          <label htmlFor="r1-num">
            Reactivity ratio r₁ (k₁₁ / k₁₂)
          </label>
        </div>
        <div className="control-row">
          <input
            aria-label="r1 slider"
            type="range"
            min={0}
            max={10}
            step={0.01}
            value={Math.min(10, params.r1)}
            onChange={(e) => updateField('r1', Number(e.target.value))}
          />
          <input
            id="r1-num"
            type="number"
            min={0}
            max={1000}
            step={0.01}
            value={params.r1}
            onChange={(e) => updateField('r1', clampNumber(Number(e.target.value), 0, 1000))}
          />
        </div>
      </div>

      <div className="control-group">
        <div className="control-header">
          <label htmlFor="r2-num">
            Reactivity ratio r₂ (k₂₂ / k₂₁)
          </label>
        </div>
        <div className="control-row">
          <input
            aria-label="r2 slider"
            type="range"
            min={0}
            max={10}
            step={0.01}
            value={Math.min(10, params.r2)}
            onChange={(e) => updateField('r2', Number(e.target.value))}
          />
          <input
            id="r2-num"
            type="number"
            min={0}
            max={1000}
            step={0.01}
            value={params.r2}
            onChange={(e) => updateField('r2', clampNumber(Number(e.target.value), 0, 1000))}
          />
        </div>
      </div>

      <div className="control-group">
        <div className="control-header">
          <label htmlFor="f1-num">
            Feed mole fraction f₁ (A)
          </label>
          <span className="tabular" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            f₂ = {(1 - params.f1).toFixed(2)}
          </span>
        </div>
        <div className="control-row">
          <input
            aria-label="f1 slider"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={params.f1}
            onChange={(e) => updateField('f1', Number(e.target.value))}
          />
          <input
            id="f1-num"
            type="number"
            min={0}
            max={1}
            step={0.01}
            value={params.f1}
            onChange={(e) => updateField('f1', clampNumber(Number(e.target.value), 0, 1))}
          />
        </div>
      </div>

      <div className="control-group">
        <div className="control-header">
          <label htmlFor="dp-num">Chain length (DP)</label>
        </div>
        <div className="control-row">
          <input
            aria-label="Chain length slider"
            type="range"
            min={10}
            max={1000}
            step={10}
            value={Math.min(1000, params.chainLength)}
            onChange={(e) => updateField('chainLength', Number(e.target.value))}
          />
          <input
            id="dp-num"
            type="number"
            min={1}
            max={5000}
            step={1}
            value={params.chainLength}
            onChange={(e) =>
              updateField('chainLength', Math.round(clampNumber(Number(e.target.value), 1, 5000)))
            }
          />
        </div>
      </div>

      <div className="control-group">
        <div className="control-header">
          <label htmlFor="chains-num">Number of chains</label>
        </div>
        <div className="control-row">
          <input
            aria-label="Number of chains slider"
            type="range"
            min={1}
            max={500}
            step={1}
            value={Math.min(500, params.chainCount)}
            onChange={(e) => updateField('chainCount', Number(e.target.value))}
          />
          <input
            id="chains-num"
            type="number"
            min={1}
            max={2000}
            step={1}
            value={params.chainCount}
            onChange={(e) =>
              updateField('chainCount', Math.round(clampNumber(Number(e.target.value), 1, 2000)))
            }
          />
        </div>
      </div>

      <div className="control-group" style={{ marginBottom: 0 }}>
        <div className="control-header">
          <label htmlFor="seed-num">PRNG Seed (Mulberry32)</label>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => updateField('seed', generateRandomSeed())}
          >
            New seed
          </button>
        </div>
        <div className="control-row">
          <input
            id="seed-num"
            type="number"
            style={{ width: '100%' }}
            min={0}
            max={MAX_UINT32_SEED}
            step={1}
            value={params.seed}
            onChange={(e) =>
              updateField(
                'seed',
                Math.round(clampNumber(Number(e.target.value), 0, MAX_UINT32_SEED)) >>> 0,
              )
            }
          />
        </div>
      </div>

      {stallWarning && (
        <div className="alert alert-warn" role="alert">
          {stallWarning}
        </div>
      )}

      {errorMessage && !stallWarning && (
        <div className="alert alert-error" role="alert">
          {errorMessage}
        </div>
      )}
    </aside>
  );
}
