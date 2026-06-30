'use client';
import { useStore } from '@/store/useStore';
import { calcMu, calcContactPatch, calcTractionScore, calcWheelspinRisk } from '@/lib/traction';
import { parseTireSize } from '@/lib/gearing';

const RISK_COLOR = { low: '#22c55e', medium: '#eab308', high: '#ef4444' };
const RISK_BG = { low: '#14532d', medium: '#422006', high: '#450a0a' };

export function TireSetup() {
  const { tireSetup, bikeSetup, raceConditions, setTire, setTireSize } = useStore();

  const parsed = parseTireSize(tireSetup.tireSize);
  const mu = calcMu(tireSetup, raceConditions.roadCondition);
  const totalWeight = bikeSetup.wetWeight + bikeSetup.riderWeight;
  const contactPatch = parsed
    ? calcContactPatch(parsed.width, totalWeight, tireSetup.hotPSI)
    : 0;
  const tractionScore = calcTractionScore(mu);
  const wheelspinRisk = calcWheelspinRisk(bikeSetup.hp, totalWeight, mu, 60);

  return (
    <div className="card space-y-4">
      <p className="section-title">Tire Setup</p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="label">Tire Size</label>
          <input
            type="text"
            className="input"
            value={tireSetup.tireSize}
            onChange={(e) => setTireSize(e.target.value)}
            placeholder="190/55ZR17"
          />
        </div>
        <div>
          <label className="label">Tire Type</label>
          <select
            className="select"
            value={tireSetup.tireType}
            onChange={(e) => setTire({ tireType: e.target.value as typeof tireSetup.tireType })}
          >
            <option value="street">Street</option>
            <option value="drag-radial">Drag Radial</option>
            <option value="slick">Slick</option>
          </select>
        </div>
        <div>
          <label className="label">Cold PSI</label>
          <input
            type="number"
            className="input"
            value={tireSetup.coldPSI}
            onChange={(e) => setTire({ coldPSI: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="label">Hot PSI</label>
          <input
            type="number"
            className="input"
            value={tireSetup.hotPSI}
            onChange={(e) => setTire({ hotPSI: parseFloat(e.target.value) || 0 })}
          />
        </div>
        <div>
          <label className="label">Tire Temp (°F)</label>
          <input
            type="number"
            className="input"
            value={tireSetup.tireTemp}
            onChange={(e) => setTire({ tireTemp: parseFloat(e.target.value) || 0 })}
          />
        </div>
      </div>

      {/* Computed stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div
          className="rounded-lg p-3 text-center"
          style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
        >
          <div className="stat-value">{contactPatch.toFixed(1)}</div>
          <div className="stat-label">Contact Patch (in²)</div>
        </div>
        <div
          className="rounded-lg p-3 text-center"
          style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
        >
          <div className="stat-value" style={{ color: 'var(--accent)' }}>
            {tractionScore.toFixed(1)}/10
          </div>
          <div className="stat-label">Traction Score</div>
        </div>
        <div
          className="rounded-lg p-3 text-center"
          style={{ background: 'var(--surface2)', border: '1px solid var(--border)' }}
        >
          <div className="stat-value">{mu.toFixed(3)}</div>
          <div className="stat-label">Friction Coeff (μ)</div>
        </div>
        <div
          className="rounded-lg p-3 text-center"
          style={{
            background: RISK_BG[wheelspinRisk],
            border: `1px solid ${RISK_COLOR[wheelspinRisk]}40`,
          }}
        >
          <div className="stat-value" style={{ color: RISK_COLOR[wheelspinRisk] }}>
            {wheelspinRisk.toUpperCase()}
          </div>
          <div className="stat-label">Wheelspin Risk @60</div>
        </div>
      </div>

      <div
        className="rounded-lg p-3 text-xs space-y-1"
        style={{ background: 'var(--surface2)', color: 'var(--muted)' }}
      >
        <p>
          <span style={{ color: 'var(--text)' }}>PSI tip: </span>
          Drag radials perform best at 16–20 PSI hot. Street tires at 30–34 PSI.
          Slicks at 20–24 PSI depending on compound and temp.
        </p>
        <p>
          <span style={{ color: 'var(--text)' }}>Temp tip: </span>
          Optimal grip window is 160–200°F for most sport compounds.
          Cold tires (&lt;120°F) reduce grip significantly.
        </p>
      </div>
    </div>
  );
}
