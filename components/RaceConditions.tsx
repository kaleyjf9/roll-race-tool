'use client';
import { useState } from 'react';
import { useStore } from '@/store/useStore';
import { fetchWeatherByZip } from '@/lib/weather';

const ROAD_OPTIONS = [
  { value: 'dry', label: 'Dry' },
  { value: 'cold', label: 'Cold Pavement' },
  { value: 'damp', label: 'Damp' },
  { value: 'prepped', label: 'Prepped (VHT)' },
];

const DIRECTIONS = [
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
];

function degreesToCompass(deg: number): string {
  const idx = Math.round(deg / 22.5) % 16;
  return DIRECTIONS[idx];
}

export function RaceConditions() {
  const { raceConditions, setConditions } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const c = raceConditions;

  const fetchWeather = async () => {
    if (!c.zipCode || c.zipCode.length !== 5) { setError('Enter a valid 5-digit ZIP.'); return; }
    setLoading(true);
    setError('');
    const data = await fetchWeatherByZip(c.zipCode);
    setLoading(false);
    if (!data) { setError('Could not fetch weather. Check ZIP and try again.'); return; }
    setConditions({ ...data });
  };

  type NumericConditionKey = 'temperature' | 'humidity' | 'baroPressure' | 'elevation' | 'windSpeed' | 'windDirection' | 'roadSurfaceTemp' | 'densityAltitude';
  const num = (field: NumericConditionKey, step = 1) => ({
    type: 'number' as const,
    step,
    className: 'input',
    value: c[field] as number,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setConditions({ [field]: parseFloat(e.target.value) || 0 }),
  });

  const daColor = c.densityAltitude > 3000 ? '#ef4444' : c.densityAltitude > 1500 ? '#eab308' : '#22c55e';

  return (
    <div className="card space-y-4">
      <p className="section-title">Race Conditions</p>

      {/* ZIP auto-fill */}
      <div className="flex gap-2 items-end">
        <div className="flex-1">
          <label className="label">ZIP Code</label>
          <input
            type="text"
            className="input"
            value={c.zipCode}
            maxLength={5}
            onChange={(e) => setConditions({ zipCode: e.target.value })}
            placeholder="e.g. 90210"
          />
        </div>
        <button className="btn-primary" onClick={fetchWeather} disabled={loading}>
          {loading ? 'Fetching…' : 'Load Weather'}
        </button>
      </div>
      {error && <p className="text-xs" style={{ color: '#ef4444' }}>{error}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Temperature (°F)</label>
          <input {...num('temperature')} />
        </div>
        <div>
          <label className="label">Humidity (%)</label>
          <input {...num('humidity')} />
        </div>
        <div>
          <label className="label">Baro Pressure (inHg)</label>
          <input {...num('baroPressure', 0.01)} />
        </div>
        <div>
          <label className="label">Elevation (ft)</label>
          <input {...num('elevation')} />
        </div>
        <div>
          <label className="label">Wind Speed (mph)</label>
          <input {...num('windSpeed')} />
        </div>
        <div>
          <label className="label">Wind Direction (°)</label>
          <div className="flex gap-2 items-center">
            <input {...num('windDirection')} />
            <span className="text-xs font-mono w-8 text-center" style={{ color: 'var(--accent)', flexShrink: 0 }}>
              {degreesToCompass(c.windDirection)}
            </span>
          </div>
        </div>
        <div>
          <label className="label">Road Surface Temp (°F)</label>
          <input {...num('roadSurfaceTemp')} />
        </div>
        <div>
          <label className="label">Road Condition</label>
          <select
            className="select"
            value={c.roadCondition}
            onChange={(e) => setConditions({ roadCondition: e.target.value as typeof c.roadCondition })}
          >
            {ROAD_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* Computed adjustments */}
      <div className="grid grid-cols-3 gap-3">
        <div
          className="rounded-lg p-3 text-center"
          style={{ background: 'var(--surface2)', border: `1px solid ${daColor}40` }}
        >
          <div className="stat-value" style={{ color: daColor }}>
            {Math.round(c.densityAltitude).toLocaleString()}
          </div>
          <div className="stat-label">Density Alt (ft)</div>
        </div>
        <div
          className="rounded-lg p-3 text-center"
          style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
        >
          <div className="stat-value">
            {(c.windDirection >= 90 && c.windDirection <= 270
              ? '↙ Head'
              : '↗ Tail')}
          </div>
          <div className="stat-label">Wind Effect</div>
        </div>
        <div
          className="rounded-lg p-3 text-center"
          style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
        >
          <div className="stat-value" style={{ color: c.roadCondition === 'prepped' ? '#22c55e' : 'inherit' }}>
            {c.roadCondition === 'dry' ? 'Clean' : c.roadCondition === 'prepped' ? 'Prepped' : c.roadCondition === 'cold' ? 'Cold' : 'Damp'}
          </div>
          <div className="stat-label">Surface</div>
        </div>
      </div>

      <div
        className="rounded-lg p-3 text-xs"
        style={{ background: 'var(--surface2)', color: 'var(--muted)' }}
      >
        <span style={{ color: 'var(--text)' }}>DA impact: </span>
        Every 1,000 ft of density altitude costs roughly 3–4% engine power on a naturally aspirated engine.
        High humidity and heat add up fast — 3,000 ft DA is a real penalty.
      </div>
    </div>
  );
}
