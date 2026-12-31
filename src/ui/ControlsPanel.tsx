import { useEffect, useRef, useState } from 'react';
import type { ConstantFeedParams } from '../engine';
import { InfoTooltip } from './InfoTooltip';
import {
  EXTENDED_PRESETS,
  PRIMARY_PRESETS,
  findMatchingPreset,
  getDisplayMonomerNames,
  type MonomerNamesState,
  type Preset,
} from './presets';
import { classifyRegime, clampNumber } from './utils';

interface ControlsPanelProps {
  params: ConstantFeedParams;
  monomerNames: MonomerNamesState;
  errorMessage: string | null;
  onChange: (next: ConstantFeedParams) => void;
  onApplyPreset: (preset: Preset) => void;
  onRandomizeSeed: () => void;
  onMonomerNamesChange: (next: MonomerNamesState) => void;
  onResetMonomerNames: () => void;
}

export function ControlsPanel({
  params,
  monomerNames,
  errorMessage,
  onChange,
  onApplyPreset,
  onRandomizeSeed,
  onMonomerNamesChange,
  onResetMonomerNames,
}: ControlsPanelProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const activePreset = findMatchingPreset(params.r1, params.r2, params.f1);
  const activePresetId = activePreset?.id ?? null;
  const regime = classifyRegime(params.r1, params.r2);
  const displayNames = getDisplayMonomerNames(monomerNames);

  useEffect(() => {
    if (!moreOpen) {
      return;
    }
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [moreOpen]);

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
          {PRIMARY_PRESETS.map((preset) => (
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

        <div className="preset-dropdown-wrap" ref={dropdownRef}>
          <button
            id="btn-more-presets"
            type="button"
            className="btn preset-more-btn"
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            onClick={() => setMoreOpen((prev) => !prev)}
          >
            <span>More presets</span>
            <span aria-hidden="true">{moreOpen ? '▴' : '▾'}</span>
          </button>

          {moreOpen && (
            <div className="preset-menu" role="menu" aria-label="Literature polymer presets">
              {EXTENDED_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  id={`preset-${preset.id}`}
                  type="button"
                  role="menuitem"
                  className={`preset-menu-item${activePresetId === preset.id ? ' is-active' : ''}`}
                  title={preset.description}
                  onClick={() => {
                    onApplyPreset(preset);
                    setMoreOpen(false);
                  }}
                >
                  <span className="preset-name">{preset.label}</span>
                  <span className="preset-meta">
                    r₁={preset.r1} r₂={preset.r2} f₁={preset.f1}
                  </span>
                </button>
              ))}
              <div className="preset-menu-note">
                Approximate textbook values; verify exact temp/solvent in literature.
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="control-section">
        <div className="custom-names-toggle-row">
          <label className="toggle-label" htmlFor="toggle-custom-names">
            <input
              id="toggle-custom-names"
              type="checkbox"
              checked={monomerNames.enabled}
              onChange={(e) =>
                onMonomerNamesChange({
                  ...monomerNames,
                  enabled: e.target.checked,
                })
              }
            />
            <span>Custom names</span>
          </label>
          {monomerNames.enabled && (
            <button
              id="btn-reset-names"
              type="button"
              className="btn-link-reset"
              onClick={onResetMonomerNames}
            >
              Reset names
            </button>
          )}
        </div>

        {monomerNames.enabled && (
          <div className="custom-names-inputs">
            <div className="custom-name-field">
              <label htmlFor="input-name-a">Monomer A</label>
              <input
                id="input-name-a"
                className="custom-name-input"
                type="text"
                maxLength={24}
                value={monomerNames.nameA}
                onChange={(e) =>
                  onMonomerNamesChange({
                    ...monomerNames,
                    nameA: e.target.value,
                    source: 'custom',
                  })
                }
              />
            </div>
            <div className="custom-name-field">
              <label htmlFor="input-name-b">Monomer B</label>
              <input
                id="input-name-b"
                className="custom-name-input"
                type="text"
                maxLength={24}
                value={monomerNames.nameB}
                onChange={(e) =>
                  onMonomerNamesChange({
                    ...monomerNames,
                    nameB: e.target.value,
                    source: 'custom',
                  })
                }
              />
            </div>
          </div>
        )}
      </div>

      <div className="control-section">
        <div className="section-label">
          <span>Constant-Feed Kinetics</span>
          <span className="monomer-legend" title={`A = ${displayNames.A}, B = ${displayNames.B}`}>
            <span className="legend-item">
              <span className="legend-swatch legend-swatch--a" />
              {monomerNames.enabled ? `A=${displayNames.A}` : 'A'}
            </span>
            <span className="legend-item">
              <span className="legend-swatch legend-swatch--b" />
              {monomerNames.enabled ? `B=${displayNames.B}` : 'B'}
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
            <strong>
              Simulation paused
              <InfoTooltip
                label="About kinetic stalls"
                text="In the terminal model, r₁ = 0 with pure A feed (f₁ = 1) or r₂ = 0 with pure B feed (f₁ = 0) prevents homopropagation, so chains cannot grow."
              />
            </strong>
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
                <InfoTooltip
                  label="About PRNG seed"
                  text="Uses the deterministic Mulberry32 PRNG instead of Math.random(), turning the seed into a repeatable stream in [0, 1) so the same seed always reproduces identical chains and CSV exports. uint32 means an unsigned 32-bit integer from 0 to 4,294,967,295 (2³² − 1)."
                />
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
