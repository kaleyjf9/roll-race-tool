'use client';
import { useState } from 'react';
import { useStore } from '@/store/useStore';
import { calcFullPrediction } from '@/lib/predictions';
import { calcCalibrationFactors, formatDiff } from '@/lib/calibration';
import type { DragyRun, DragyResult } from '@/types';

function numField(
  label: string,
  field: keyof DragyResult,
  value: string,
  onChange: (f: keyof DragyResult, v: string) => void,
  unit = 's'
) {
  return (
    <div key={field}>
      <label className="label">{label} <span style={{ color: 'var(--muted)', textTransform: 'none', letterSpacing: 0 }}>({unit})</span></label>
      <input
        type="number"
        step="0.001"
        className="input"
        value={value}
        onChange={(e) => onChange(field, e.target.value)}
        placeholder="—"
      />
    </div>
  );
}

const BLANK_RESULTS: Record<keyof DragyResult, string> = {
  zeroTo60: '', zeroTo100: '', sixtyTo130: '', hundredTo150: '',
  eighthMileET: '', eighthMileTrap: '', quarterMileET: '', quarterMileTrap: '',
  halfMileET: '', halfMileTrap: '',
};

export function DragyInput() {
  const { bikeSetup, gearingSetup, tireSetup, raceConditions, dragyRuns, addDragyRun, setCalibrationFactors } = useStore();

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    location: '',
    zipCode: '',
    temperature: '',
    densityAltitude: '',
    tireSize: gearingSetup.rearTireSize,
    tirePSI: '34',
    frontSprocket: String(gearingSetup.frontSprocket),
    rearSprocket: String(gearingSetup.rearSprocket),
    riderWeight: String(bikeSetup.riderWeight),
    notes: '',
    results: { ...BLANK_RESULTS },
  });

  const setResult = (field: keyof DragyResult, val: string) =>
    setForm((f) => ({ ...f, results: { ...f.results, [field]: val } }));

  const handleSave = async () => {
    // Geocode ZIP to lat/lon so it can show on the map
    let lat: number | undefined;
    let lon: number | undefined;
    if (form.zipCode?.length === 5) {
      try {
        const geo = await fetch(`https://api.zippopotam.us/us/${form.zipCode}`);
        if (geo.ok) {
          const data = await geo.json();
          lat = parseFloat(data.places[0].latitude);
          lon = parseFloat(data.places[0].longitude);
        }
      } catch { /* non-fatal */ }
    }

    const run: DragyRun = {
      id: crypto.randomUUID(),
      date: form.date,
      location: form.location,
      zipCode: form.zipCode,
      lat,
      lon,
      temperature: parseFloat(form.temperature) || 0,
      densityAltitude: parseFloat(form.densityAltitude) || 0,
      tireSize: form.tireSize,
      tirePSI: parseFloat(form.tirePSI) || 0,
      frontSprocket: parseInt(form.frontSprocket) || gearingSetup.frontSprocket,
      rearSprocket: parseInt(form.rearSprocket) || gearingSetup.rearSprocket,
      riderWeight: parseFloat(form.riderWeight) || bikeSetup.riderWeight,
      notes: form.notes,
      isCalibrationBaseline: false,
      results: Object.fromEntries(
        Object.entries(form.results)
          .filter(([, v]) => v !== '')
          .map(([k, v]) => [k, parseFloat(v)])
      ) as DragyResult,
    };

    addDragyRun(run);

    // Recalculate calibration
    const basePred = calcFullPrediction(bikeSetup, gearingSetup, tireSetup, raceConditions, {});
    const factors = calcCalibrationFactors([...dragyRuns, run], {
      sixtyTo130: basePred.sixtyToOnThirty,
      hundredTo150: basePred.hundredToOneFifty,
      eighthMileET: basePred.eighthMileET,
      quarterMileET: basePred.quarterMileET,
      halfMileET: basePred.halfMileET,
    });
    setCalibrationFactors(factors);

    // Reset result fields
    setForm((f) => ({ ...f, results: { ...BLANK_RESULTS } }));
  };

  // Show diffs against base predictions
  const basePred = calcFullPrediction(bikeSetup, gearingSetup, tireSetup, raceConditions, {});

  const r = form.results;
  const diffs = [
    { label: '60–130', pred: basePred.sixtyToOnThirty, actual: parseFloat(r.sixtyTo130) },
    { label: '100–150', pred: basePred.hundredToOneFifty, actual: parseFloat(r.hundredTo150) },
    { label: '1/8 ET', pred: basePred.eighthMileET, actual: parseFloat(r.eighthMileET) },
    { label: '1/4 ET', pred: basePred.quarterMileET, actual: parseFloat(r.quarterMileET) },
    { label: '1/2 ET', pred: basePred.halfMileET, actual: parseFloat(r.halfMileET) },
  ].filter((d) => !isNaN(d.actual) && d.actual > 0);

  return (
    <div className="card space-y-5">
      <p className="section-title">Dragy / Real-World Data</p>

      {/* Run meta */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="label">Run Date</label>
          <input type="date" className="input" value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
        </div>
        <div>
          <label className="label">Location</label>
          <input type="text" className="input" value={form.location}
            onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            placeholder="Street, track, strip…" />
        </div>
        <div>
          <label className="label">ZIP Code</label>
          <input type="text" className="input" value={form.zipCode}
            onChange={(e) => setForm((f) => ({ ...f, zipCode: e.target.value }))} />
        </div>
        <div>
          <label className="label">Air Temp (°F)</label>
          <input type="number" className="input" value={form.temperature}
            onChange={(e) => setForm((f) => ({ ...f, temperature: e.target.value }))} />
        </div>
        <div>
          <label className="label">Density Alt (ft)</label>
          <input type="number" className="input" value={form.densityAltitude}
            onChange={(e) => setForm((f) => ({ ...f, densityAltitude: e.target.value }))} />
        </div>
        <div>
          <label className="label">Tire Size</label>
          <input type="text" className="input" value={form.tireSize}
            onChange={(e) => setForm((f) => ({ ...f, tireSize: e.target.value }))} />
        </div>
        <div>
          <label className="label">Tire PSI</label>
          <input type="number" className="input" value={form.tirePSI}
            onChange={(e) => setForm((f) => ({ ...f, tirePSI: e.target.value }))} />
        </div>
        <div>
          <label className="label">Rider Weight (lbs)</label>
          <input type="number" className="input" value={form.riderWeight}
            onChange={(e) => setForm((f) => ({ ...f, riderWeight: e.target.value }))} />
        </div>
        <div>
          <label className="label">Front Sprocket</label>
          <input type="number" className="input" value={form.frontSprocket}
            onChange={(e) => setForm((f) => ({ ...f, frontSprocket: e.target.value }))} />
        </div>
        <div>
          <label className="label">Rear Sprocket</label>
          <input type="number" className="input" value={form.rearSprocket}
            onChange={(e) => setForm((f) => ({ ...f, rearSprocket: e.target.value }))} />
        </div>
      </div>

      {/* Dragy results */}
      <div>
        <p className="label" style={{ marginBottom: '0.6rem' }}>Dragy Results</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {numField('0 – 60', 'zeroTo60', r.zeroTo60, setResult)}
          {numField('0 – 100', 'zeroTo100', r.zeroTo100, setResult)}
          {numField('60 – 130', 'sixtyTo130', r.sixtyTo130, setResult)}
          {numField('100 – 150', 'hundredTo150', r.hundredTo150, setResult)}
          {numField('1/8 Mile ET', 'eighthMileET', r.eighthMileET, setResult)}
          {numField('1/8 Mile Trap', 'eighthMileTrap', r.eighthMileTrap, setResult, 'mph')}
          {numField('1/4 Mile ET', 'quarterMileET', r.quarterMileET, setResult)}
          {numField('1/4 Mile Trap', 'quarterMileTrap', r.quarterMileTrap, setResult, 'mph')}
          {numField('1/2 Mile ET', 'halfMileET', r.halfMileET, setResult)}
          {numField('1/2 Mile Trap', 'halfMileTrap', r.halfMileTrap, setResult, 'mph')}
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="label">Notes</label>
        <textarea
          className="input"
          style={{ minHeight: '4rem', resize: 'vertical' }}
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          placeholder="Wheelspin on 1-2 shift, headwind, upright position, cold pavement…"
        />
      </div>

      {/* Live diff preview */}
      {diffs.length > 0 && (
        <div
          className="rounded-lg p-3 space-y-1.5"
          style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
        >
          <p className="text-xs font-semibold" style={{ color: 'var(--muted)' }}>
            Predicted vs. Entered
          </p>
          {diffs.map((d) => {
            const delta = d.actual - d.pred;
            const color = Math.abs(delta) < 0.2 ? '#22c55e' : delta > 0 ? '#ef4444' : '#22c55e';
            return (
              <div key={d.label} className="flex justify-between text-xs">
                <span style={{ color: 'var(--muted)' }}>{d.label}</span>
                <span className="font-mono">
                  Pred <span style={{ color: 'var(--text)' }}>{d.pred.toFixed(3)}s</span>
                  &nbsp;·&nbsp;
                  Actual <span style={{ color: 'var(--text)' }}>{d.actual.toFixed(3)}s</span>
                  &nbsp;·&nbsp;
                  <span style={{ color }}>{formatDiff(d.pred, d.actual)}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      <button className="btn-primary w-full" onClick={handleSave}>
        Save Run &amp; Update Calibration
      </button>
    </div>
  );
}
