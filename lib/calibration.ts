import type { DragyRun, DragyResult, CalibrationFactor } from '@/types';

type MetricKey = keyof DragyResult;

function geoMean(values: number[]): number {
  if (values.length === 0) return 1.0;
  const logSum = values.reduce((s, v) => s + Math.log(v), 0);
  return Math.exp(logSum / values.length);
}

export function calcCalibrationFactors(
  dragyRuns: DragyRun[],
  baselinePredictions: Partial<Record<MetricKey, number>>
): CalibrationFactor {
  const runs = dragyRuns.filter(r => !r.isCalibrationBaseline || dragyRuns.some(x => x.isCalibrationBaseline));
  const factors: CalibrationFactor = {};

  const build = (predKey: keyof CalibrationFactor, metric: MetricKey) => {
    const predicted = baselinePredictions[metric];
    if (!predicted) return;
    const actuals = runs.map(r => r.results[metric]).filter((v): v is number => v != null && v > 0);
    if (actuals.length === 0) return;
    factors[predKey] = geoMean(actuals.map(a => a / predicted));
  };

  build('sixtyTo130', 'sixtyTo130');
  build('hundredTo150', 'hundredTo150');
  build('eighthMileET', 'eighthMileET');
  build('quarterMileET', 'quarterMileET');
  build('halfMileET', 'halfMileET');
  build('zeroTo60', 'zeroTo60');
  build('zeroTo100', 'zeroTo100');

  return factors;
}

export function getMetricStats(runs: DragyRun[], metric: MetricKey) {
  const isTrap = metric.toLowerCase().includes('trap');
  const sorted = runs
    .map(r => ({ run: r, val: r.results[metric] }))
    .filter((x): x is { run: DragyRun; val: number } => x.val != null)
    .sort((a, b) => isTrap ? b.val - a.val : a.val - b.val);

  if (sorted.length === 0) return { best: null, worst: null, average: null, mostRecent: null };

  const byDate = [...sorted].sort((a, b) =>
    new Date(b.run.date).getTime() - new Date(a.run.date).getTime()
  );
  const avg = sorted.reduce((s, x) => s + x.val, 0) / sorted.length;

  return {
    best: sorted[0].val,
    worst: sorted[sorted.length - 1].val,
    average: Math.round(avg * 1000) / 1000,
    mostRecent: byDate[0].val,
  };
}

export function formatDiff(predicted: number, actual: number): string {
  const diff = actual - predicted;
  const pct = (diff / predicted) * 100;
  const sign = diff >= 0 ? '+' : '';
  return `${sign}${diff.toFixed(3)}s (${sign}${pct.toFixed(1)}%)`;
}
