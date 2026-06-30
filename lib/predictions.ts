import type { BikeSetup, GearingSetup, TireSetup, RaceConditions, RacePrediction } from '@/types';
import { calcCombinedRatio, calcSpeedMPH, calcRPMAtSpeed } from './gearing';
import { calcHPCorrection, calcAirDensityRatio, calcTailwind } from './weather';
import { calcMu } from './traction';

const AIR_DENSITY_STD = 0.0765; // lb/ft³ at sea level, 59°F
const CD = 0.34; // tucked sportbike drag coefficient
const FRONTAL_AREA = 4.4; // ft² frontal area
const DRIVETRAIN_EFF = 0.90;
const DT = 0.005; // integration time step (seconds)

// Inline-4 superbike power curve fraction based on RPM/redline ratio
function powerFraction(rpm: number, redline: number): number {
  const r = rpm / redline;
  if (r <= 0) return 0;
  if (r < 0.20) return 0.04 + (r / 0.20) * 0.16;
  if (r < 0.38) return 0.20 + ((r - 0.20) / 0.18) * 0.22;
  if (r < 0.55) return 0.42 + ((r - 0.38) / 0.17) * 0.23;
  if (r < 0.72) return 0.65 + ((r - 0.55) / 0.17) * 0.18;
  if (r < 0.88) return 0.83 + ((r - 0.72) / 0.16) * 0.15;
  if (r <= 1.00) return 0.98 + ((r - 0.88) / 0.12) * 0.02;
  return 0;
}

function selectGear(
  velocityFPS: number,
  gearRatios: number[],
  primary: number,
  front: number,
  rear: number,
  circ: number,
  shiftRPM: number,
  currentGear: number
): number {
  const speedMPH = velocityFPS / 1.467;
  // Stay in current gear unless RPM exceeds shift or drops below 2500
  const combined = calcCombinedRatio(primary, gearRatios[currentGear], front, rear);
  const rpm = calcRPMAtSpeed(speedMPH, combined, circ);
  if (rpm >= shiftRPM && currentGear < gearRatios.length - 1) return currentGear + 1;
  if (rpm < 2500 && currentGear > 0) return currentGear - 1;
  return currentGear;
}

interface IntegrateOptions {
  startMPH: number;
  endCondition: { type: 'speed'; valueMPH: number } | { type: 'distance'; valueFt: number };
  bikeSetup: BikeSetup;
  gearing: GearingSetup;
  tireSetup: TireSetup;
  conditions: RaceConditions;
  calFactor?: number;
}

function integrate(opts: IntegrateOptions): { time: number; finalSpeedMPH: number; distanceFt: number } {
  const { startMPH, endCondition, bikeSetup, gearing, tireSetup, conditions, calFactor = 1.0 } = opts;
  const { wetWeight, riderWeight, hp, redlineRPM, shiftRPM } = bikeSetup;
  const { primaryDrive, gearRatios, frontSprocket, rearSprocket, tireCircumferenceInches } = gearing;

  const totalWeight = wetWeight + riderWeight;
  const mass = totalWeight / 32.174; // slugs

  // LOS shifts the rear axle back, reducing static rear weight fraction.
  // CG stays at the same physical point relative to the frame.
  const stockWB = bikeSetup.stockWheelbase || 57.0; // inches
  const los = bikeSetup.lengthOverStock || 0;
  const currentWB = stockWB + los;
  const cgFromFront = 0.52 * stockWB; // CG at 52% from front on stock bike
  const staticRearFraction = cgFromFront / currentWB; // reduces as LOS grows

  const hpCorr = calcHPCorrection(conditions.temperature, conditions.baroPressure);
  const corrHP = hp * hpCorr;

  const airRho = AIR_DENSITY_STD * calcAirDensityRatio(conditions.temperature, conditions.baroPressure, conditions.humidity);
  const mu = calcMu(tireSetup, conditions.roadCondition);
  const tailwindFPS = calcTailwind(conditions.windSpeed, conditions.windDirection) * 1.467;

  let v = Math.max(startMPH * 1.467, 0.5); // ft/s
  let t = 0;
  let d = 0;
  let gear = 0;
  let shiftCooldown = 0;

  // Initial gear selection
  for (let g = gearRatios.length - 1; g >= 0; g--) {
    const combined = calcCombinedRatio(primaryDrive, gearRatios[g], frontSprocket, rearSprocket);
    const rpm = calcRPMAtSpeed(v / 1.467, combined, tireCircumferenceInches);
    if (rpm >= 3000 && rpm <= shiftRPM) { gear = g; break; }
    if (g === 0) gear = 0;
  }

  const maxIter = 200000;
  for (let i = 0; i < maxIter; i++) {
    if (endCondition.type === 'speed' && v >= endCondition.valueMPH * 1.467) break;
    if (endCondition.type === 'distance' && d >= endCondition.valueFt) break;

    // Shift logic
    if (shiftCooldown > 0) {
      shiftCooldown--;
    } else {
      const newGear = selectGear(v, gearRatios, primaryDrive, frontSprocket, rearSprocket, tireCircumferenceInches, shiftRPM, gear);
      if (newGear !== gear) { gear = newGear; shiftCooldown = 24; } // ~120ms shift
    }

    const combined = calcCombinedRatio(primaryDrive, gearRatios[gear], frontSprocket, rearSprocket);
    const rpm = Math.max(800, calcRPMAtSpeed(v / 1.467, combined, tireCircumferenceInches));
    const pFrac = powerFraction(rpm, redlineRPM);

    // Engine force at wheel
    const wheelHP = corrHP * pFrac * DRIVETRAIN_EFF;
    const F_engine = (wheelHP * 550) / v;

    // Traction limit: static rear fraction (reduced by LOS) + dynamic weight transfer
    const rearWeight = totalWeight * (staticRearFraction + Math.min(0.20, (F_engine / totalWeight) * 0.12));
    const F_traction = mu * rearWeight;
    const F_drive = Math.min(F_engine, F_traction);

    // Aerodynamic drag (uses speed relative to air)
    const effectiveV = v + tailwindFPS;
    const F_drag = 0.5 * (airRho / 32.174) * CD * FRONTAL_AREA * effectiveV * Math.abs(effectiveV);

    // Rolling resistance
    const F_roll = totalWeight * 0.013;

    const F_net = F_drive - F_drag - F_roll;
    const a = F_net / mass;

    v = Math.max(v + a * DT, 0.5);
    d += v * DT;
    t += DT;
  }

  return { time: t * calFactor, finalSpeedMPH: v / 1.467, distanceFt: d };
}

export function calcRollTime(
  startMPH: number,
  endMPH: number,
  bikeSetup: BikeSetup,
  gearing: GearingSetup,
  tireSetup: TireSetup,
  conditions: RaceConditions,
  calFactor = 1.0
): number {
  const r = integrate({ startMPH, endCondition: { type: 'speed', valueMPH: endMPH }, bikeSetup, gearing, tireSetup, conditions, calFactor });
  return r.time;
}

export function calcDistanceRun(
  distanceFt: number,
  bikeSetup: BikeSetup,
  gearing: GearingSetup,
  tireSetup: TireSetup,
  conditions: RaceConditions,
  calFactor = 1.0
): { et: number; trap: number } {
  const r = integrate({ startMPH: 0, endCondition: { type: 'distance', valueFt: distanceFt }, bikeSetup, gearing, tireSetup, conditions, calFactor });
  return { et: r.time, trap: r.finalSpeedMPH };
}

export function calcIdealShiftPoints(bikeSetup: BikeSetup, gearing: GearingSetup): Record<number, number> {
  const { primaryDrive, gearRatios, frontSprocket, rearSprocket, tireCircumferenceInches } = gearing;
  const points: Record<number, number> = {};
  gearRatios.forEach((ratio, i) => {
    const combined = calcCombinedRatio(primaryDrive, ratio, frontSprocket, rearSprocket);
    points[i + 1] = Math.round(calcSpeedMPH(bikeSetup.shiftRPM, combined, tireCircumferenceInches) * 10) / 10;
  });
  return points;
}

export function calcBestStartGear(rollMPH: number, bikeSetup: BikeSetup, gearing: GearingSetup): number {
  const { primaryDrive, gearRatios, frontSprocket, rearSprocket, tireCircumferenceInches } = gearing;
  const targetRPM = bikeSetup.shiftRPM * 0.80;
  let best = 1;
  let bestDiff = Infinity;
  gearRatios.forEach((ratio, i) => {
    const combined = calcCombinedRatio(primaryDrive, ratio, frontSprocket, rearSprocket);
    const rpm = calcRPMAtSpeed(rollMPH, combined, tireCircumferenceInches);
    const diff = Math.abs(rpm - targetRPM);
    if (diff < bestDiff && rpm >= 3000 && rpm <= bikeSetup.shiftRPM) {
      bestDiff = diff;
      best = i + 1;
    }
  });
  return best;
}

export function calcFullPrediction(
  bikeSetup: BikeSetup,
  gearing: GearingSetup,
  tireSetup: TireSetup,
  conditions: RaceConditions,
  calFactors: Partial<Record<string, number>> = {}
): RacePrediction {
  const cf = (k: string) => calFactors[k] ?? 1.0;
  const eighth = calcDistanceRun(660, bikeSetup, gearing, tireSetup, conditions, cf('eighthMileET'));
  const quarter = calcDistanceRun(1320, bikeSetup, gearing, tireSetup, conditions, cf('quarterMileET'));
  const half = calcDistanceRun(2640, bikeSetup, gearing, tireSetup, conditions, cf('halfMileET'));
  const mile = calcDistanceRun(5280, bikeSetup, gearing, tireSetup, conditions, 1.0);

  return {
    fortyToHundred: calcRollTime(40, 100, bikeSetup, gearing, tireSetup, conditions, cf('sixtyTo130')),
    sixtyToOnThirty: calcRollTime(60, 130, bikeSetup, gearing, tireSetup, conditions, cf('sixtyTo130')),
    hundredToOneFifty: calcRollTime(100, 150, bikeSetup, gearing, tireSetup, conditions, cf('hundredTo150')),
    eighthMileET: eighth.et,
    eighthMileTrap: eighth.trap,
    quarterMileET: quarter.et,
    quarterMileTrap: quarter.trap,
    halfMileET: half.et,
    halfMileTrap: half.trap,
    standingMileET: mile.et,
    standingMileTrap: mile.trap,
    idealShiftPoints: calcIdealShiftPoints(bikeSetup, gearing),
    bestStartGear: calcBestStartGear(40, bikeSetup, gearing),
  };
}
