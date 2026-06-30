'use client';
import { useStore } from '@/store/useStore';
import type { BikeSetup as BikeSetupType } from '@/types';

const FUEL_OPTIONS = [
  { value: 'pump93', label: '93 Pump' },
  { value: 'e85', label: 'E85' },
  { value: 'mr12', label: 'MR12' },
  { value: 'race', label: 'Race Gas' },
];

export function BikeSetup() {
  const { bikeSetup, setBike } = useStore();

  const num = (field: keyof BikeSetupType) => ({
    type: 'number' as const,
    className: 'input',
    value: (bikeSetup[field] as number | undefined) ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setBike({ [field]: parseFloat(e.target.value) || 0 }),
  });

  const txt = (field: keyof BikeSetupType) => ({
    type: 'text' as const,
    className: 'input',
    value: bikeSetup[field] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setBike({ [field]: e.target.value }),
  });

  return (
    <div className="card space-y-4">
      <p className="section-title">Bike Setup</p>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label">Year</label>
          <input {...num('year')} placeholder="2010" />
        </div>
        <div>
          <label className="label">Make</label>
          <input {...txt('make')} placeholder="BMW" />
        </div>
        <div>
          <label className="label">Model</label>
          <input {...txt('model')} placeholder="S1000RR" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Horsepower (hp)</label>
          <input {...num('hp')} placeholder="193" />
        </div>
        <div>
          <label className="label">Torque (lb-ft)</label>
          <input {...num('torque')} placeholder="83" />
        </div>
        <div>
          <label className="label">Redline RPM</label>
          <input {...num('redlineRPM')} placeholder="14200" />
        </div>
        <div>
          <label className="label">Shift RPM</label>
          <input {...num('shiftRPM')} placeholder="13800" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Wet Weight (lbs)</label>
          <input {...num('wetWeight')} placeholder="453" />
        </div>
        <div>
          <label className="label">Rider Weight (lbs)</label>
          <input {...num('riderWeight')} placeholder="180" />
        </div>
        <div>
          <label className="label">Rider Height (in)</label>
          <input {...num('riderHeight')} placeholder="70" />
        </div>
        <div>
          <label className="label">Fuel Type</label>
          <select
            className="select"
            value={bikeSetup.fuelType}
            onChange={(e) => setBike({ fuelType: e.target.value as typeof bikeSetup.fuelType })}
          >
            {FUEL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Tune Type</label>
          <input {...txt('tuneType')} placeholder="Stock / Stage 1 / Custom" />
        </div>
        <div>
          <label className="label">Exhaust Mods</label>
          <input {...txt('exhaustMods')} placeholder="Akrapovic slip-on…" />
        </div>
        <div>
          <label className="label">Intake Mods</label>
          <input {...txt('intakeMods')} placeholder="K&N filter…" />
        </div>
      </div>

      {/* Wheelbase / LOS */}
      <div>
        <p className="label" style={{ marginBottom: '0.6rem' }}>Wheelbase</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Stock Wheelbase (in)</label>
            <input {...num('stockWheelbase')} step={0.1} placeholder="56.8" />
          </div>
          <div>
            <label className="label">Length Over Stock (in)</label>
            <input {...num('lengthOverStock')} step={0.25} placeholder="0" />
          </div>
        </div>

        {/* Live wheelbase summary */}
        {(() => {
          const stock = bikeSetup.stockWheelbase || 57;
          const los = bikeSetup.lengthOverStock || 0;
          const current = stock + los;
          const cgFromFront = 0.52 * stock;
          const rearPct = (cgFromFront / current) * 100;
          const frontPct = 100 - rearPct;
          const losColor = los === 0 ? 'var(--muted)' : los > 0 ? 'var(--accent)' : '#ef4444';
          return (
            <div
              className="mt-2 rounded-lg p-3 grid grid-cols-4 gap-2 text-center"
              style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
            >
              <div>
                <div className="font-bold text-sm" style={{ color: 'var(--text)' }}>
                  {stock.toFixed(1)}&Prime;
                </div>
                <div className="stat-label">Stock WB</div>
              </div>
              <div>
                <div className="font-bold text-sm" style={{ color: losColor }}>
                  {los === 0 ? '—' : `+${los.toFixed(2)}`}&Prime;
                </div>
                <div className="stat-label">LOS</div>
              </div>
              <div>
                <div className="font-bold text-sm" style={{ color: 'var(--accent)' }}>
                  {current.toFixed(1)}&Prime;
                </div>
                <div className="stat-label">Current WB</div>
              </div>
              <div>
                <div className="font-bold text-sm" style={{ color: rearPct < 48 ? '#eab308' : 'var(--text)' }}>
                  {frontPct.toFixed(1)} / {rearPct.toFixed(1)}
                </div>
                <div className="stat-label">F / R Weight %</div>
              </div>
            </div>
          );
        })()}
      </div>

      <div
        className="rounded-lg p-3 text-xs"
        style={{ background: 'var(--surface2)', color: 'var(--muted)' }}
      >
        Total run weight: <span style={{ color: 'var(--text)', fontWeight: 600 }}>
          {bikeSetup.wetWeight + bikeSetup.riderWeight} lbs
        </span>
        &nbsp;·&nbsp; Power-to-weight: <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
          {((bikeSetup.hp / (bikeSetup.wetWeight + bikeSetup.riderWeight)) * 1000).toFixed(1)} hp/klb
        </span>
        {bikeSetup.lengthOverStock > 0 && (
          <>
            &nbsp;·&nbsp; <span style={{ color: '#eab308' }}>
              LOS reduces rear traction bias — less wheelie risk, more launch stability
            </span>
          </>
        )}
      </div>
    </div>
  );
}
