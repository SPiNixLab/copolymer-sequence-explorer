import type { SimulationResult } from './types';

function formatStat(value: number | null): string {
  if (value === null) {
    return '';
  }
  if (!Number.isFinite(value)) {
    return value > 0 ? 'inf' : '-inf';
  }
  return value.toFixed(6);
}

/**
 * Serializes a V1 simulation result into a deterministic CSV string with
 * commented parameter, seed, and summary metadata headers.
 * Uses LF (`\n`) line endings so identical seeds yield byte-identical output.
 */
export function exportSimulationCsv(result: SimulationResult): string {
  const { engineVersion, params, azeotrope, analytical, empirical, chains } =
    result;
  const { pAA, pAB, pBB, pBA } = analytical.transitions;

  const azeotropeF1 =
    azeotrope.type === 'point'
      ? formatStat(azeotrope.f1)
      : azeotrope.type === 'all'
        ? 'all'
        : '';

  const lines: string[] = [
    `# engine_version=${engineVersion}`,
    `# r1=${String(params.r1)},r2=${String(params.r2)},f1=${String(params.f1)},chain_length=${params.chainLength},chain_count=${params.chainCount},seed=${params.seed}`,
    `# azeotrope_type=${azeotrope.type},azeotrope_f1=${azeotropeF1}`,
    `# pAA=${formatStat(pAA)},pAB=${formatStat(pAB)},pBB=${formatStat(pBB)},pBA=${formatStat(pBA)}`,
    `# analytical_F1=${formatStat(analytical.F1)},empirical_F1=${formatStat(empirical.F1)},analytical_harwood_R=${formatStat(analytical.harwoodRunNumber)},empirical_harwood_R=${formatStat(empirical.harwoodRunNumber)}`,
    `# analytical_nA_avg=${formatStat(analytical.runLengths.numberAverageA)},analytical_nA_w=${formatStat(analytical.runLengths.weightAverageA)},analytical_nB_avg=${formatStat(analytical.runLengths.numberAverageB)},analytical_nB_w=${formatStat(analytical.runLengths.weightAverageB)}`,
    `# empirical_nA_avg=${formatStat(empirical.runLengths.numberAverageA)},empirical_nA_w=${formatStat(empirical.runLengths.weightAverageA)},empirical_nB_avg=${formatStat(empirical.runLengths.numberAverageB)},empirical_nB_w=${formatStat(empirical.runLengths.weightAverageB)}`,
    'chain_id,length,count_A,count_B,fraction_A,sequence',
  ];

  const sortedChains = [...chains].sort((a, b) => a.id - b.id);

  for (const chain of sortedChains) {
    let countA = 0;
    for (let i = 0; i < chain.sequence.length; i++) {
      if (chain.sequence[i] === 'A') {
        countA++;
      }
    }
    const len = chain.sequence.length;
    const countB = len - countA;
    const fractionA = len > 0 ? formatStat(countA / len) : '';

    lines.push(
      `${chain.id},${len},${countA},${countB},${fractionA},${chain.sequence.join('')}`,
    );
  }

  return `${lines.join('\n')}\n`;
}
