'use client';
import { useState } from 'react';
import { useStore } from '@/store/useStore';
import { calcFullPrediction } from '@/lib/predictions';
import { calcCalibrationFactors, getMetricStats, formatDiff } from '@/lib/calibration';
import type { DragyRun, DragyResult } from '@/types';

const METRIC_LABELS: Record<keyof DragyResult, string> = {
  zeroTo60: '0–60',
  zeroTo100: '0–100',
  sixtyTo130: '60–130',
  hundredTo150: '100–150',
  eighthMileET: '1/8 ET',
  eighthMileTrap: '1/8 Trap',
  quarterMileET: '1/4 ET',
  quarterMileTrap: '1/4 Trap',
  halfMileET: '1/2 ET',
  halfMileTrap: '1/2 Trap',
};

const ET_METRICS: (keyof DragyResult)[] = ['sixtyTo130', 'hundredTo150', 'eighthMileET', 'quarterMileET', 'halfMileET'];

export function DragyHistory() {
  const { dragyRuns, bikeSetup, gearingSetup, tireSetup, raceConditions, updateDragyRun, deleteDragyRun, setCalibrationFactors } = useStore();
  const [editId, setEditId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');

  const basePred = calcFullPrediction(bikeSetup, gearingSetup, tireSetup, raceConditions, {});

  const predMap: Partial<Record<keyof DragyResult, number>> = {
    sixtyTo130: basePred.sixtyToOnThirty,
    hundredTo150: basePred.hundredToOneFifty,
    eighthMileET: basePred.eighthMileET,
    quarterMileET: basePred.quarterMileET,
    halfMileET: basePred.halfMileET,
  };

  const setBaseline = (run: DragyRun) => {
    dragyRuns.forEach((r) => updateDragyRun(r.id, { isCalibrationBaseline: r.id === run.id }));
    const factors = calcCalibrationFactors(dragyRuns, predMap);
    setCalibrationFactors(factors);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Delete this run?')) return;
    deleteDragyRun(id);
    const remaining = dragyRuns.filter((r) => r.id !== id);
    const factors = calcCalibrationFactors(remaining, predMap);
    setCalibrationFactors(factors);
  };

  const startEdit = (run: DragyRun) => {
    setEditId(run.id);
    setEditNotes(run.notes);
  };

  const saveEdit = () => {
    if (editId) updateDragyRun(editId, { notes: editNotes });
    setEditId(null);
  };

  if (dragyRuns.length === 0) {
    return (
      <div
        className="rounded-xl p-8 text-center"
        style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
      >
        <p style={{ color: 'var(--muted)' }}>No Dragy runs saved yet.</p>
        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
          Go to the Dragy Input section and add your first run.
        </p>
      </div>
    );
  }

  const sorted = [...dragyRuns].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="space-y-6">
      {/* Summary stats */}
      <div className="card">
        <p className="section-title">Summary Stats</p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr style={{ color: 'var(--muted)', borderBottom: '1px solid var(--border)' }}>
                <th className="text-left py-2 pr-4">Metric</th>
                <th className="text-right py-2 px-2">Predicted</th>
                <th className="text-right py-2 px-2 text-green-400">Best</th>
                <th className="text-right py-2 px-2">Avg</th>
                <th className="text-right py-2 px-2 text-red-400">Worst</th>
                <th className="text-right py-2 px-2">Latest</th>
              </tr>
            </thead>
            <tbody>
              {ET_METRICS.map((metric) => {
                const stats = getMetricStats(dragyRuns, metric);
                const pred = predMap[metric];
                if (!stats.best) return null;
                return (
                  <tr key={metric} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="py-2 pr-4 font-semibold">{METRIC_LABELS[metric]}</td>
                    <td className="text-right py-2 px-2" style={{ color: 'var(--muted)' }}>
                      {pred?.toFixed(3)}s
                    </td>
                    <td className="text-right py-2 px-2 font-bold" style={{ color: '#22c55e' }}>
                      {stats.best?.toFixed(3)}s
                    </td>
                    <td className="text-right py-2 px-2">{stats.average?.toFixed(3)}s</td>
                    <td className="text-right py-2 px-2" style={{ color: '#ef4444' }}>
                      {stats.worst?.toFixed(3)}s
                    </td>
                    <td className="text-right py-2 px-2" style={{ color: 'var(--accent)' }}>
                      {stats.mostRecent?.toFixed(3)}s
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Run list */}
      <div className="space-y-3">
        {sorted.map((run) => {
          const isBaseline = run.isCalibrationBaseline;
          const r = run.results;
          return (
            <div
              key={run.id}
              className="card"
              style={{
                border: isBaseline
                  ? '1px solid #f97316' : '1px solid var(--border)',
              }}
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{run.date}</span>
                    {isBaseline && (
                      <span
                        className="text-xs px-1.5 py-0.5 rounded"
                        style={{ background: '#f9731620', color: 'var(--accent)', border: '1px solid #f9731640' }}
                      >
                        Calibration Baseline
                      </span>
                    )}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                    {run.location || '—'} &middot; {run.zipCode || 'No ZIP'} &middot; {run.temperature}°F &middot; DA: {run.densityAltitude} ft
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
                    {run.tireSize} @ {run.tirePSI} PSI &middot; {run.frontSprocket}/{run.rearSprocket} T &middot; {run.riderWeight} lbs
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button className="btn-ghost" style={{ fontSize: '0.7rem', padding: '0.25rem 0.6rem' }}
                    onClick={() => setBaseline(run)}>
                    Set Baseline
                  </button>
                  <button className="btn-ghost" style={{ fontSize: '0.7rem', padding: '0.25rem 0.6rem' }}
                    onClick={() => startEdit(run)}>
                    Edit
                  </button>
                  <button
                    className="btn-ghost"
                    style={{ fontSize: '0.7rem', padding: '0.25rem 0.6rem', borderColor: '#ef444440', color: '#ef4444' }}
                    onClick={() => handleDelete(run.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Results grid */}
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                {(Object.keys(METRIC_LABELS) as (keyof DragyResult)[]).map((key) => {
                  const val = r[key];
                  if (val == null) return null;
                  const pred = predMap[key];
                  const isTrap = key.toLowerCase().includes('trap');
                  return (
                    <div
                      key={key}
                      className="rounded-lg p-2 text-center"
                      style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
                    >
                      <div className="font-bold text-sm font-mono" style={{ color: 'var(--accent)' }}>
                        {val.toFixed(isTrap ? 1 : 3)}{isTrap ? '' : 's'}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--muted)' }}>
                        {METRIC_LABELS[key]}
                      </div>
                      {pred && !isTrap && (
                        <div className="text-xs mt-0.5" style={{ color: val < pred ? '#22c55e' : '#ef4444' }}>
                          {formatDiff(pred, val).split('(')[1]?.replace(')', '')}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Notes */}
              {editId === run.id ? (
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    className="input flex-1"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                  />
                  <button className="btn-primary" onClick={saveEdit}>Save</button>
                  <button className="btn-ghost" onClick={() => setEditId(null)}>Cancel</button>
                </div>
              ) : run.notes ? (
                <div className="mt-3 text-xs px-2" style={{ color: 'var(--muted)' }}>
                  📝 {run.notes}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
