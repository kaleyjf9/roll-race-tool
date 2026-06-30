'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/store/useStore';
import { calcFullPrediction } from '@/lib/predictions';
import type { RacePrediction } from '@/types';

const GEAR_LABELS = ['1st', '2nd', '3rd', '4th', '5th', '6th'];

function Row({ label, value, unit = 's', accent = false }: { label: string; value: number; unit?: string; accent?: boolean }) {
  return (
    <div
      className="flex justify-between items-center py-2 px-3 rounded-lg"
      style={{ background: accent ? '#1c1208' : 'var(--surface2)', marginBottom: '0.25rem' }}
    >
      <span className="text-sm" style={{ color: 'var(--muted)' }}>{label}</span>
      <span
        className="font-bold font-mono text-sm tabular-nums"
        style={{ color: accent ? 'var(--accent)' : 'var(--text)' }}
      >
        {value.toFixed(3)}{unit}
      </span>
    </div>
  );
}

function TrapRow({ label, et, trap }: { label: string; et: number; trap: number }) {
  return (
    <div
      className="flex justify-between items-center py-2 px-3 rounded-lg"
      style={{ background: 'var(--surface2)', marginBottom: '0.25rem' }}
    >
      <span className="text-sm" style={{ color: 'var(--muted)' }}>{label}</span>
      <span className="flex gap-4">
        <span className="font-bold font-mono text-sm tabular-nums" style={{ color: 'var(--text)' }}>
          {et.toFixed(3)}s
        </span>
        <span className="font-bold font-mono text-sm tabular-nums" style={{ color: 'var(--accent)' }}>
          {trap.toFixed(1)} mph
        </span>
      </span>
    </div>
  );
}

export function PredictionOutput() {
  const { bikeSetup, gearingSetup, tireSetup, raceConditions, calibrationFactors, dragyRuns } = useStore();
  const [showCalibrated, setShowCalibrated] = useState(false);

  const hasCalibration = Object.keys(calibrationFactors).length > 0;

  const raw = useMemo<RacePrediction>(
    () => calcFullPrediction(bikeSetup, gearingSetup, tireSetup, raceConditions, {}),
    [bikeSetup, gearingSetup, tireSetup, raceConditions]
  );

  const calibrated = useMemo<RacePrediction>(
    () => calcFullPrediction(bikeSetup, gearingSetup, tireSetup, raceConditions, calibrationFactors as Record<string, number>),
    [bikeSetup, gearingSetup, tireSetup, raceConditions, calibrationFactors]
  );

  const pred = showCalibrated && hasCalibration ? calibrated : raw;

  const shiftPoints = pred.idealShiftPoints;
  const bestRunNote = dragyRuns.length > 0
    ? ` (${dragyRuns.length} Dragy run${dragyRuns.length > 1 ? 's' : ''} logged)`
    : '';

  return (
    <div className="card space-y-5">
      <div className="flex items-center justify-between">
        <p className="section-title" style={{ marginBottom: 0 }}>Predictions</p>
        {hasCalibration && (
          <button
            className={showCalibrated ? 'btn-primary' : 'btn-ghost'}
            style={{ fontSize: '0.75rem', padding: '0.3rem 0.75rem' }}
            onClick={() => setShowCalibrated(!showCalibrated)}
          >
            {showCalibrated ? '⚡ Calibrated' : 'Calibrated'}
          </button>
        )}
      </div>

      {showCalibrated && hasCalibration && (
        <div
          className="text-xs rounded-lg px-3 py-2"
          style={{ background: '#14532d20', border: '1px solid #22c55e40', color: '#86efac' }}
        >
          Using Dragy calibration{bestRunNote}. Predictions adjusted to your real-world data.
        </div>
      )}

      {/* Roll races */}
      <div>
        <p className="label" style={{ marginBottom: '0.5rem' }}>Roll Races</p>
        <Row label="40 – 100 mph" value={pred.fortyToHundred} accent />
        <Row label="60 – 130 mph" value={pred.sixtyToOnThirty} accent />
        <Row label="100 – 150 mph" value={pred.hundredToOneFifty} accent />
      </div>

      {/* Standing distance */}
      <div>
        <p className="label" style={{ marginBottom: '0.5rem' }}>
          Standing Runs &nbsp;
          <span style={{ color: 'var(--muted)', textTransform: 'none', letterSpacing: 0 }}>
            · ET / Trap Speed
          </span>
        </p>
        <TrapRow label="1/8 Mile (660 ft)" et={pred.eighthMileET} trap={pred.eighthMileTrap} />
        <TrapRow label="1/4 Mile (1,320 ft)" et={pred.quarterMileET} trap={pred.quarterMileTrap} />
        <TrapRow label="1/2 Mile (2,640 ft)" et={pred.halfMileET} trap={pred.halfMileTrap} />
        <TrapRow label="Standing Mile" et={pred.standingMileET} trap={pred.standingMileTrap} />
      </div>

      {/* Shift points */}
      <div>
        <p className="label" style={{ marginBottom: '0.5rem' }}>Ideal Shift Points</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {Object.entries(shiftPoints).map(([gear, speed]) => (
            <div
              key={gear}
              className="rounded-lg py-2 px-2 text-center"
              style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
            >
              <div className="font-bold text-sm" style={{ color: 'var(--accent)' }}>
                {speed.toFixed(0)}
              </div>
              <div className="text-xs" style={{ color: 'var(--muted)' }}>
                {GEAR_LABELS[parseInt(gear) - 1]}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        className="flex gap-4 rounded-lg p-3"
        style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
      >
        <div className="text-center flex-1">
          <div className="font-bold text-lg" style={{ color: '#22c55e' }}>
            {GEAR_LABELS[pred.bestStartGear - 1]}
          </div>
          <div className="stat-label">Best Start Gear @40</div>
        </div>
        <div className="text-center flex-1">
          <div className="font-bold text-lg" style={{ color: 'var(--text)' }}>
            {pred.quarterMileTrap.toFixed(0)} mph
          </div>
          <div className="stat-label">¼ Mile Trap</div>
        </div>
        <div className="text-center flex-1">
          <div className="font-bold text-lg" style={{ color: 'var(--text)' }}>
            {pred.standingMileTrap.toFixed(0)} mph
          </div>
          <div className="stat-label">Mile Trap</div>
        </div>
      </div>

      <div
        className="rounded-lg p-3 text-xs"
        style={{ background: 'var(--surface2)', color: 'var(--muted)' }}
      >
        <span style={{ color: '#eab308' }}>⚠ These are estimates</span> based on physics modeling.
        Actual times depend on rider technique, traction conditions, gearing, and mechanical state.
        Add Dragy runs in the calibration section to generate corrected predictions for your specific bike.
      </div>
    </div>
  );
}
