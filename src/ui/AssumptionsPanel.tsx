import { useState } from 'react';

export function AssumptionsPanel() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <section className="card" aria-label="Model assumptions and limitations">
      <button
        id="btn-assumptions-toggle"
        type="button"
        className="accordion-trigger"
        aria-expanded={open}
        aria-controls="assumptions-content"
        onClick={() => setOpen((prev) => !prev)}
      >
        <div>
          <h2 className="card-title">Model Assumptions &amp; Limitations</h2>
          <p className="card-subtitle">
            Constant-feed terminal model (Mayo–Lewis + first-order Markov) · V1 scope
          </p>
        </div>
        <svg
          className={`accordion-chevron${open ? ' is-open' : ''}`}
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div id="assumptions-content" className="assumptions-body">
          <div>
            <h3>Assumptions (V1)</h3>
            <ul>
              <li>
                <strong>Terminal-model kinetics:</strong> monomer addition rate
                depends only on the active chain-end identity and the incoming
                monomer (<code>r₁ = k₁₁ / k₁₂</code>, <code>r₂ = k₂₂ / k₂₁</code>).
              </li>
              <li>
                <strong>Constant feed composition:</strong> <code>f₁</code> is held
                fixed throughout chain growth, corresponding to differential / low
                conversion or perfectly replenished feed.
              </li>
              <li>
                <strong>Long-chain steady state:</strong> initiation, chain transfer,
                and termination do not perturb average composition or sequence
                transition probabilities.
              </li>
              <li>
                <strong>Reproducible stochastic sampling:</strong> chains are drawn
                from a seeded Mulberry32 PRNG so identical parameters and seeds yield
                byte-identical sequences and CSV exports.
              </li>
            </ul>
          </div>

          <div>
            <h3>Limitations</h3>
            <ul>
              <li>
                <strong>Finite-chain end effects:</strong> simulated diad, triad,
                and truncated run-length statistics can deviate slightly from
                infinite-chain analytical limits when mean run lengths approach{' '}
                <code>DP</code>.
              </li>
              <li>
                <strong>Kinetic stalls:</strong> pure single-monomer feeds with zero
                homopropagation (<code>r₁ = 0, f₁ = 1</code> or{' '}
                <code>r₂ = 0, f₁ = 0</code>) cannot propagate and are rejected
                explicitly.
              </li>
              <li>
                <strong>Out-of-scope effects:</strong> penultimate-unit, bootstrap,
                depropagation, phase-separation, and full molar-mass dispersity
                kinetics are not modeled.
              </li>
            </ul>
          </div>

          <div className="v2-callout">
            <strong>Planned for V2 — Batch &amp; Semi-Batch Composition Drift:</strong>{' '}
            This V1 app intentionally models only a constant feed (single{' '}
            <code>f₁</code>). V2 will add ODE integration of the Skeist /
            Meyer–Lowry drift equations, independent monomer feed profiles, and
            conversion-dependent sequence gradients along growing chains.
          </div>
        </div>
      )}
      </section>

      <aside className="disclaimer-box" role="note" aria-label="Public data disclaimer">
        No proprietary data was used in generating this visualizer. All data and equations used here are public information.
      </aside>
    </>
  );
}
