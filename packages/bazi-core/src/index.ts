import { buildChart } from './chart.ts';
import { analyze } from './scoring.ts';
import type { BaziAnalysis, BirthInput } from './types.ts';

export * from './types.ts';
export { buildChart, yearGanZhi, monthGanZhi } from './chart.ts';
export type { RawChart } from './chart.ts';
export { analyze } from './scoring.ts';
export { parseBirthInput } from './validate.ts';
export type { ValidateResult } from './validate.ts';

/** 一站式入口：输入生日 → 完整分析结果 */
export function analyzeBirth(input: BirthInput, now?: number): BaziAnalysis {
  const chart = buildChart(input);
  return analyze(chart, { now });
}
