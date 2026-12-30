import type { AnalyticalStatistics, EmpiricalStatistics } from '../engine';
import { formatDelta, formatMetric } from './utils';

interface ComparisonTableProps {
  analytical: AnalyticalStatistics;
  empirical: EmpiricalStatistics;
}

interface MetricRow {
  label: string;
  theo: number | null;
  sim: number | null;
  digits?: number;
}

function MetricTableCard({
  title,
  subtitle,
  groups,
}: {
  title: string;
  subtitle: string;
  groups: Array<{ heading: string; rows: MetricRow[] }>;
}) {
  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">{title}</h2>
          <p className="card-subtitle">{subtitle}</p>
        </div>
      </div>
      <div className="table-scroll">
        <table className="stats-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th className="num">Theoretical</th>
              <th className="num">Simulated</th>
              <th className="num">Δ (Sim − Theo)</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <FragmentRows key={group.heading} group={group} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FragmentRows({
  group,
}: {
  group: { heading: string; rows: MetricRow[] };
}) {
  return (
    <>
      <tr className="group-row">
        <td colSpan={4}>{group.heading}</td>
      </tr>
      {group.rows.map((row) => {
        const d = row.digits ?? 4;
        return (
          <tr key={`${group.heading}-${row.label}`}>
            <td>{row.label}</td>
            <td className="num">{formatMetric(row.theo, d)}</td>
            <td className="num">{formatMetric(row.sim, d)}</td>
            <td className="num delta-muted">{formatDelta(row.sim, row.theo, d)}</td>
          </tr>
        );
      })}
    </>
  );
}

export function ComparisonTable({
  analytical,
  empirical,
}: ComparisonTableProps) {
  const macroGroups = [
    {
      heading: 'Composition',
      rows: [
        { label: 'F₁ (mol frac A)', theo: analytical.F1, sim: empirical.F1 },
        { label: 'F₂ (mol frac B)', theo: analytical.F2, sim: empirical.F2 },
      ],
    },
    {
      heading: 'Mean Sequence Run Lengths',
      rows: [
        {
          label: 'n̄₁ (A number-avg)',
          theo: analytical.runLengths.numberAverageA,
          sim: empirical.runLengths.numberAverageA,
          digits: 3,
        },
        {
          label: 'n₁,w (A weight-avg)',
          theo: analytical.runLengths.weightAverageA,
          sim: empirical.runLengths.weightAverageA,
          digits: 3,
        },
        {
          label: 'n̄₂ (B number-avg)',
          theo: analytical.runLengths.numberAverageB,
          sim: empirical.runLengths.numberAverageB,
          digits: 3,
        },
        {
          label: 'n₂,w (B weight-avg)',
          theo: analytical.runLengths.weightAverageB,
          sim: empirical.runLengths.weightAverageB,
          digits: 3,
        },
      ],
    },
    {
      heading: 'Run Number & Transitions',
      rows: [
        {
          label: 'Harwood R (runs / 100 units)',
          theo: analytical.harwoodRunNumber,
          sim: empirical.harwoodRunNumber,
          digits: 2,
        },
        { label: 'P(A → A)', theo: analytical.transitions.pAA, sim: null },
        { label: 'P(A → B)', theo: analytical.transitions.pAB, sim: null },
        { label: 'P(B → B)', theo: analytical.transitions.pBB, sim: null },
        { label: 'P(B → A)', theo: analytical.transitions.pBA, sim: null },
      ],
    },
  ];

  const microGroups = [
    {
      heading: 'Diad Fractions (chain-normalized)',
      rows: [
        { label: 'AA', theo: analytical.diads.AA, sim: empirical.diads.AA },
        { label: 'AB', theo: analytical.diads.AB, sim: empirical.diads.AB },
        { label: 'BA', theo: analytical.diads.BA, sim: empirical.diads.BA },
        { label: 'BB', theo: analytical.diads.BB, sim: empirical.diads.BB },
        {
          label: 'AB + BA (hetero)',
          theo: analytical.diads.hetero,
          sim: empirical.diads.hetero,
        },
      ],
    },
    {
      heading: 'A-Centered Triads (sum = 1)',
      rows: [
        {
          label: 'AAA',
          theo: analytical.triads.centeredA?.AAA ?? null,
          sim: empirical.triads.centeredA?.AAA ?? null,
        },
        {
          label: 'AAB + BAA',
          theo: analytical.triads.centeredA?.AAB_BAA ?? null,
          sim: empirical.triads.centeredA?.AAB_BAA ?? null,
        },
        {
          label: 'BAB',
          theo: analytical.triads.centeredA?.BAB ?? null,
          sim: empirical.triads.centeredA?.BAB ?? null,
        },
      ],
    },
    {
      heading: 'B-Centered Triads (sum = 1)',
      rows: [
        {
          label: 'BBB',
          theo: analytical.triads.centeredB?.BBB ?? null,
          sim: empirical.triads.centeredB?.BBB ?? null,
        },
        {
          label: 'BBA + ABB',
          theo: analytical.triads.centeredB?.BBA_ABB ?? null,
          sim: empirical.triads.centeredB?.BBA_ABB ?? null,
        },
        {
          label: 'ABA',
          theo: analytical.triads.centeredB?.ABA ?? null,
          sim: empirical.triads.centeredB?.ABA ?? null,
        },
      ],
    },
  ];

  return (
    <section
      className="stats-tables-grid"
      aria-label="Theoretical versus simulated statistics"
    >
      <MetricTableCard
        title="Composition & Run Statistics"
        subtitle={`Ensemble: ${empirical.totalMonomers.toLocaleString()} monomer units (${empirical.chainCount} chains)`}
        groups={macroGroups}
      />
      <MetricTableCard
        title="Diad & Triad Microstructure"
        subtitle={`Counted: ${empirical.diadCount.toLocaleString()} diads · ${empirical.triadCount.toLocaleString()} triads`}
        groups={microGroups}
      />
    </section>
  );
}
