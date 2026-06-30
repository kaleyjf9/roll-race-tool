import type { TireSetup, RaceConditions } from '@/types';

const BASE_MU: Record<TireSetup['tireType'], number> = {
  street: 1.25,
  'drag-radial': 1.55,
  slick: 1.80,
};

const ROAD_MOD: Record<RaceConditions['roadCondition'], number> = {
  dry: 1.0,
  cold: 0.82,
  damp: 0.62,
  prepped: 1.18,
};

const OPTIMAL_TEMP: Record<TireSetup['tireType'], number> = {
  street: 175,
  'drag-radial': 195,
  slick: 210,
};

const OPTIMAL_PSI: Record<TireSetup['tireType'], number> = {
  street: 33,
  'drag-radial': 18,
  slick: 22,
};

export function calcMu(tireSetup: TireSetup, roadCondition: RaceConditions['roadCondition']): number {
  const base = BASE_MU[tireSetup.tireType];
  const road = ROAD_MOD[roadCondition];

  const optTemp = OPTIMAL_TEMP[tireSetup.tireType];
  const tempDelta = Math.abs(tireSetup.tireTemp - optTemp);
  const tempMod = Math.max(0.72, 1.0 - tempDelta * 0.0025);

  const optPSI = OPTIMAL_PSI[tireSetup.tireType];
  const psiDelta = tireSetup.hotPSI - optPSI;
  const psiMod = Math.max(0.82, 1.0 - psiDelta * 0.006);

  return base * road * tempMod * psiMod;
}

export function calcContactPatch(widthMM: number, totalWeightLbs: number, psi: number): number {
  const rearLoadLbs = totalWeightLbs * 0.50;
  return rearLoadLbs / psi;
}

export function calcTractionScore(mu: number): number {
  return Math.max(1, Math.min(10, Math.round(((mu - 0.5) / 1.4) * 10 * 10) / 10));
}

export function calcWheelspinRisk(
  hp: number,
  totalWeightLbs: number,
  mu: number,
  speedMPH: number
): TireSetup['wheelspinRisk'] {
  const velocityFPS = Math.max(1, speedMPH * 1.467);
  const engineForce = hp * 550 * 0.90 / velocityFPS;
  const rearWeight = totalWeightLbs * 0.52;
  const maxTraction = mu * rearWeight;
  const ratio = engineForce / maxTraction;
  if (ratio > 1.8) return 'high';
  if (ratio > 1.2) return 'medium';
  return 'low';
}
