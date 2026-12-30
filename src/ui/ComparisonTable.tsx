import type { ReactNode } from 'react';
import type { AnalyticalStatistics, EmpiricalStatistics } from '../engine';
import { InfoTooltip } from './InfoTooltip';
import { formatDelta, formatMetric } from './utils';

interface ComparisonTableProps {
  analytical: AnalyticalStatistics;
  empirical: EmpiricalStatistics;
  nameA: string;
  nameB: string;
}

interface MetricRow {
  label: ReactNode;
  key: string;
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
  groups: Array<{ heading: ReactNode; key: string; rows: MetricRow[] }>;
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
              <FragmentRows key={group.key} group={group} />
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
  group: { heading: ReactNode; key: string; rows: MetricRow[] };
}) {
  return (
    <>
      <tr className="group-row">
        <td colSpan={4}>{group.heading}</td>
      </tr>
      {group.rows.map((row) => {
        const d = row.digits ?? 4;
        return (
          <tr key={`${group.key}-${row.key}`}>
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
  nameA,
  nameB,
}: ComparisonTableProps) {
  const macroGroups = [
    {
      key: 'composition',
      heading: 'Composition',
      rows: [
        {
          key: 'F1',
          label: `F₁ (mol frac ${nameA})`,
          theo: analytical.F1,
          sim: empirical.F1,
        },
        {
          key: 'F2',
          label: `F₂ (mol frac ${nameB})`,
          theo: analytical.F2,
          sim: empirical.F2,
        },
      ],
    },
    {
      key: 'runs',
      heading: 'Mean Sequence Run Lengths',
      rows: [
        {
          key: 'n1',
          label: `n̄₁ (${nameA} number-avg)`,
          theo: analytical.runLengths.numberAverageA,
          sim: empirical.runLengths.numberAverageA,
          digits: 3,
        },
        {
          key: 'n1w',
          label: `n₁,w (${nameA} weight-avg)`,
          theo: analytical.runLengths.weightAverageA,
          sim: empirical.runLengths.weightAverageA,
          digits: 3,
        },
        {
          key: 'n2',
          label: `n̄₂ (${nameB} number-avg)`,
          theo: analytical.runLengths.numberAverageB,
          sim: empirical.runLengths.numberAverageB,
          digits: 3,
        },
        {
          key: 'n2w',
          label: `n₂,w (${nameB} weight-avg)`,
          theo: analytical.runLengths.weightAverageB,
          sim: empirical.runLengths.weightAverageB,
          digits: 3,
        },
      ],
    },
    {
      key: 'transitions',
      heading: 'Run Number & Transitions',
      rows: [
        {
          key: 'harwood',
          label: (
            <>
              Harwood R (runs / 100 units)
              <InfoTooltip
                label="About Harwood run number R"
                text="Average number of monomer sequence alternations per 100 units: R → 100 for alternating, R = 200 f₁(1 − f₁) for ideal random, and R → 0 for blocky copolymers."
              />
            </>
          ),
          theo: analytical.harwoodRunNumber,
          sim: empirical.harwoodRunNumber,
          digits: 2,
        },
        { key: 'pAA', label: 'P(A → A)', theo: analytical.transitions.pAA, sim: null },
        { key: 'pAB', label: 'P(A → B)', theo: analytical.transitions.pAB, sim: null },
        { key: 'pBB', label: 'P(B → B)', theo: analytical.transitions.pBB, sim: null },
        { key: 'pBA', label: 'P(B → A)', theo: analytical.transitions.pBA, sim: null },
      ],
    },
  ];

  const microGroups = [
    {
      key: 'diads',
      heading: (
        <>
          Diad Fractions (chain-normalized)
          <InfoTooltip
            label="About diad fractions"
            text="Adjacent monomer pair fractions (AA, AB/BA, BB) describing local bonding frequencies along the copolymer chain."
          />
        </>
      ),
      rows: [
        { key: 'AA', label: 'AA', theo: analytical.diads.AA, sim: empirical.diads.AA },
        { key: 'AB', label: 'AB', theo: analytical.diads.AB, sim: empirical.diads.AB },
        { key: 'BA', label: 'BA', theo: analytical.diads.BA, sim: empirical.diads.BA },
        { key: 'BB', label: 'BB', theo: analytical.diads.BB, sim: empirical.diads.BB },
        {
          key: 'hetero',
          label: 'AB + BA (hetero)',
          theo: analytical.diads.hetero,
          sim: empirical.diads.hetero,
        },
      ],
    },
    {
      key: 'triadsA',
      heading: (
        <>
          A-Centered Triads (sum = 1)
          <InfoTooltip
            label="About centered triads"
            text="3-unit centered sequence fractions (A- and B-centered), directly comparable to sequence-sensitive 1H or 13C NMR peaks."
          />
        </>
      ),
      rows: [
        {
          key: 'AAA',
          label: 'AAA',
          theo: analytical.triads.centeredA?.AAA ?? null,
          sim: empirical.triads.centeredA?.AAA ?? null,
        },
        {
          key: 'AAB_BAA',
          label: 'AAB + BAA',
          theo: analytical.triads.centeredA?.AAB_BAA ?? null,
          sim: empirical.triads.centeredA?.AAB_BAA ?? null,
        },
        {
          key: 'BAB',
          label: 'BAB',
          theo: analytical.triads.centeredA?.BAB ?? null,
          sim: empirical.triads.centeredA?.BAB ?? null,
        },
      ],
    },
    {
      key: 'triadsB',
      heading: 'B-Centered Triads (sum = 1)',
      rows: [
        {
          key: 'BBB',
          label: 'BBB',
          theo: analytical.triads.centeredB?.BBB ?? null,
          sim: empirical.triads.centeredB?.BBB ?? null,
        },
        {
          key: 'BBA_ABB',
          label: 'BBA + ABB',
          theo: analytical.triads.centeredB?.BBA_ABB ?? null,
          sim: empirical.triads.centeredB?.BBA_ABB ?? null,
        },
        {
          key: 'ABA',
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
