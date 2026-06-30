'use client';
import { useStore } from '@/store/useStore';
import { calcGearSpeedTable } from '@/lib/gearing';

const PRESET_TIRES = ['190/55ZR17', '200/55ZR17', '200/60ZR17', '180/55ZR17'];
const GEAR_LABELS = ['1st', '2nd', '3rd', '4th', '5th', '6th'];

export function GearingSetup() {
  const { gearingSetup, bikeSetup, setGearing, setGearRatio } = useStore();

  const g = gearingSetup;
  const table = calcGearSpeedTable(
    g.primaryDrive,
    g.gearRatios,
    g.frontSprocket,
    g.rearSprocket,
    g.tireCircumferenceInches,
    bikeSetup.shiftRPM,
    bikeSetup.redlineRPM
  );

  return (
    <div className="card space-y-5">
      <p className="section-title">Gearing</p>

      {/* Drive ratios */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Primary Drive Ratio</label>
          <input
            type="number"
            step="0.001"
            className="input"
            value={g.primaryDrive}
            onChange={(e) => setGearing({ primaryDrive: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="label">Front Sprocket (T)</label>
          <input
            type="number"
            className="input"
            value={g.frontSprocket}
            onChange={(e) => setGearing({ frontSprocket: parseInt(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="label">Rear Sprocket (T)</label>
          <input
            type="number"
            className="input"
            value={g.rearSprocket}
            onChange={(e) => setGearing({ rearSprocket: parseInt(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="label">Chain Pitch</label>
          <select
            className="select"
            value={g.chainPitch}
            onChange={(e) => setGearing({ chainPitch: parseInt(e.target.value) })}
          >
            <option value={420}>420</option>
            <option value={428}>428</option>
            <option value={520}>520</option>
            <option value={525}>525</option>
            <option value={530}>530</option>
          </select>
        </div>
        <div>
          <label className="label">Chain Links</label>
          <input
            type="number"
            className="input"
            value={g.chainLinks}
            onChange={(e) => setGearing({ chainLinks: parseInt(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="label">Sprocket Ratio</label>
          <div className="input" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            {(g.rearSprocket / g.frontSprocket).toFixed(3)}
          </div>
        </div>
      </div>

      {/* Gear ratios grid */}
      <div>
        <label className="label" style={{ marginBottom: '0.6rem' }}>Individual Gear Ratios</label>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {g.gearRatios.map((ratio, i) => (
            <div key={i}>
              <label className="label">{GEAR_LABELS[i]}</label>
              <input
                type="number"
                step="0.001"
                className="input"
                value={ratio}
                onChange={(e) => setGearRatio(i, parseFloat(e.target.value) || 0)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Tire */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="label">Rear Tire Size</label>
          <div className="flex gap-2">
            <select
              className="select"
              value={PRESET_TIRES.includes(g.rearTireSize) ? g.rearTireSize : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setGearing({ rearTireSize: e.target.value });
              }}
            >
              {PRESET_TIRES.map((t) => <option key={t} value={t}>{t}</option>)}
              <option value="custom">Custom</option>
            </select>
            <input
              type="text"
              className="input"
              value={g.rearTireSize}
              onChange={(e) => setGearing({ rearTireSize: e.target.value })}
              placeholder="190/55ZR17"
            />
          </div>
        </div>
        <div>
          <label className="label">Circumference (in)</label>
          <div className="input" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            {g.tireCircumferenceInches.toFixed(2)}
          </div>
        </div>
        <div>
          <label className="label">Diameter (in)</label>
          <div className="input" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            {g.tireDiameterInches.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Speed per gear table */}
      <div>
        <label className="label" style={{ marginBottom: '0.6rem' }}>Speed Per Gear (mph)</label>
        <div className="overflow-x-auto">
          <table className="w-full text-xs" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ color: 'var(--muted)', borderBottom: '1px solid var(--border)' }}>
                <th className="text-left py-1.5 pr-3">Gear</th>
                <th className="text-right py-1.5 px-2">Ratio</th>
                <th className="text-right py-1.5 px-2">6k</th>
                <th className="text-right py-1.5 px-2">8k</th>
                <th className="text-right py-1.5 px-2">10k</th>
                <th className="text-right py-1.5 px-2">12k</th>
                <th className="text-right py-1.5 px-2" style={{ color: 'var(--accent)' }}>Shift</th>
              </tr>
            </thead>
            <tbody>
              {table.map((row) => (
                <tr key={row.gear} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="py-1.5 pr-3 font-semibold">{GEAR_LABELS[row.gear - 1]}</td>
                  <td className="text-right py-1.5 px-2" style={{ color: 'var(--muted)' }}>
                    {row.ratio.toFixed(3)}
                  </td>
                  <td className="text-right py-1.5 px-2">{row.speedAt6k.toFixed(1)}</td>
                  <td className="text-right py-1.5 px-2">{row.speedAt8k.toFixed(1)}</td>
                  <td className="text-right py-1.5 px-2">{row.speedAt10k.toFixed(1)}</td>
                  <td className="text-right py-1.5 px-2">{row.speedAt12k.toFixed(1)}</td>
                  <td
                    className="text-right py-1.5 px-2 font-bold"
                    style={{ color: 'var(--accent)' }}
                  >
                    {row.speedAtShift.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
