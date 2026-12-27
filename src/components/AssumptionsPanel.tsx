import { useState } from 'react';

export function AssumptionsPanel() {
  const [open, setOpen] = useState(false);

  return (
    <section className="card" aria-label="Model Assumptions and Limitations">
      <button
        type="button"
        className="assumptions-toggle"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span>Model Assumptions &amp; Limitations (V1 Constant-Feed)</span>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {open ? 'Hide ▲' : 'Show ▼'}
        </span>
      </button>

      {open && (
        <div className="assumptions-body">
          <strong>Assumptions (V1):</strong>
          <ul>
            <li>
              <strong>Terminal model kinetics:</strong> propagation rate depends only on the
              active chain-end monomer and incoming monomer.
            </li>
            <li>
              <strong>Constant feed (f₁):</strong> feed composition is held fixed throughout chain
              growth (valid at low conversion or ideal feed replenishment).
            </li>
            <li>
              <strong>Long-chain &amp; irreversible propagation:</strong> initiation, transfer,
              termination, and depropagation do not perturb sequence probabilities.
            </li>
          </ul>

          <strong>Limitations &amp; Roadmap:</strong>
          <ul style={{ marginBottom: 0 }}>
            <li>
              Finite-chain simulations exhibit minor end-effect bias relative to infinite-chain
              analytical limits when n̄ᵢ approaches DP.
            </li>
            <li>
              Penultimate-unit and bootstrap effects are out of scope.
            </li>
            <li>
              <strong>V2 Roadmap:</strong> Batch and semi-batch composition drift (Skeist ODE /
              Meyer–Lowry) will be added in V2.
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}
