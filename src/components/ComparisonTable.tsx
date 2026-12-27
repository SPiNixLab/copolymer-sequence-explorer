import type { AnalyticalStatistics, EmpiricalStatistics } from '../engine';
import { formatNumber, formatSignedDelta } from '../utils';

interface ComparisonTableProps {
  analytical: AnalyticalStatistics;
  empirical: EmpiricalStatistics;
}

interface MetricRow {
  label: string;
  theo: number;
  sim: number;
  digits?: number;
}

export function ComparisonTable({ analytical, empirical }: ComparisonTableProps) {
  const rows: MetricRow[] = [
    { label: 'Copolymer F₁ (A)', theo: analytical.F1, sim: empirical.F1 },
    { label: 'Copolymer F₂ (B)', theo: analytical.F2, sim: empirical.F2 },
    { label: 'Number-avg run length n̄₁ (A)', theo: analytical.runLengths.numberAverageA ?? Number.NaN, sim: empirical.runLengths.numberAverageA ?? Number.NaN, digits: 3 },
    { label: 'Weight-avg run length n̄₁,w (A)', theo: analytical.runLengths.weightAverageA ?? Number.NaN, sim: empirical.runLengths.weightAverageA ?? Number.NaN, digits: 3 },
    { label: 'Number-avg run length n̄₂ (B)', theo: analytical.runLengths.numberAverageB ?? Number.NaN, sim: empirical.runLengths.numberAverageB ?? Number.NaN, digits: 3 },
    { label: 'Weight-avg run length n̄₂,w (B)', theo: analytical.runLengths.weightAverageB ?? Number.NaN, sim: empirical.runLengths.weightAverageB ?? Number.NaN, digits: 3 },
    { label: 'Harwood run number R', theo: analytical.harwoodRunNumber, sim: empirical.harwoodRunNumber, digits: 2 },
    { label: 'P₁₁ = P(A → A)', theo: analytical.transitions.pAA, sim: Number.NaN },
    { label: 'P₁₂ = P(A → B)', theo: analytical.transitions.pAB, sim: Number.NaN },
    { label: 'P₂₂ = P(B → B)', theo: analytical.transitions.pBB, sim: Number.NaN },
    { label: 'P₂₁ = P(B → A)', theo: analytical.transitions.pBA, sim: Number.NaN },
    { label: 'Diad f_AA', theo: analytical.diads.AA, sim: empirical.diads.AA },
    { label: 'Diad f_AB + f_BA', theo: analytical.diads.hetero, sim: empirical.diads.hetero },
    { label: 'Diad f_BB', theo: analytical.diads.BB, sim: empirical.diads.BB },
    { label: 'A-centered triad AAA | A', theo: analytical.triads.centeredA?.AAA ?? Number.NaN, sim: empirical.triads.centeredA?.AAA ?? Number.NaN },
    { label: 'A-centered triad AAB+BAA | A', theo: analytical.triads.centeredA?.AAB_BAA ?? Number.NaN, sim: empirical.triads.centeredA?.AAB_BAA ?? Number.NaN },
    { label: 'A-centered triad BAB | A', theo: analytical.triads.centeredA?.BAB ?? Number.NaN, sim: empirical.triads.centeredA?.BAB ?? Number.NaN },
    { label: 'B-centered triad BBB | B', theo: analytical.triads.centeredB?.BBB ?? Number.NaN, sim: empirical.triads.centeredB?.BBB ?? Number.NaN },
    { label: 'B-centered triad BBA+ABB | B', theo: analytical.triads.centeredB?.BBA_ABB ?? Number.NaN, sim: empirical.triads.centeredB?.BBA_ABB ?? Number.NaN },
    { label: 'B-centered triad ABA | B', theo: analytical.triads.centeredB?.ABA ?? Number.NaN, sim: empirical.triads.centeredB?.ABA ?? Number.NaN },
  ];

  return (
    <section className="card" aria-label="Theoretical vs Simulated Statistics">
      <h2 className="card-title">Analytical vs. Simulated Microstructure</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Theoretical</th>
              <th>Simulated</th>
              <th>Δ (Sim − Theo)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td>{row.label}</td>
                <td>{formatNumber(row.theo, row.digits ?? 4)}</td>
                <td>{formatNumber(row.sim, row.digits ?? 4)}</td>
                <td>{formatSignedDelta(row.sim, row.theo, row.digits ?? 4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
