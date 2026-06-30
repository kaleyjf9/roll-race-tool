import type { GearSpeedData } from '@/types';

export function parseTireSize(tireSize: string): { width: number; aspect: number; rim: number } | null {
  const match = tireSize.replace(/\s/g, '').match(/^(\d+)\/(\d+)[ZzRr]?[Rr]?(\d+)/i);
  if (!match) return null;
  return { width: parseInt(match[1]), aspect: parseInt(match[2]), rim: parseInt(match[3]) };
}

export function calcTireDiameterInches(tireSize: string): number {
  const parsed = parseTireSize(tireSize);
  if (!parsed) return 25.0;
  const sidewallMM = parsed.width * (parsed.aspect / 100);
  const totalMM = sidewallMM * 2 + parsed.rim * 25.4;
  return totalMM / 25.4;
}

export function calcTireCircumferenceInches(tireSize: string): number {
  return Math.PI * calcTireDiameterInches(tireSize);
}

export function calcCombinedRatio(
  primaryDrive: number,
  gearRatio: number,
  frontSprocket: number,
  rearSprocket: number
): number {
  return primaryDrive * gearRatio * (rearSprocket / frontSprocket);
}

export function calcSpeedMPH(
  engineRPM: number,
  combinedRatio: number,
  circumferenceInches: number
): number {
  const wheelRPM = engineRPM / combinedRatio;
  return (wheelRPM * circumferenceInches * 60) / 63360;
}

export function calcRPMAtSpeed(
  speedMPH: number,
  combinedRatio: number,
  circumferenceInches: number
): number {
  const wheelRPM = (speedMPH * 63360) / (circumferenceInches * 60);
  return wheelRPM * combinedRatio;
}

export function calcGearSpeedTable(
  primaryDrive: number,
  gearRatios: number[],
  frontSprocket: number,
  rearSprocket: number,
  circumferenceInches: number,
  shiftRPM: number,
  redlineRPM: number
): GearSpeedData[] {
  return gearRatios.map((ratio, i) => {
    const combined = calcCombinedRatio(primaryDrive, ratio, frontSprocket, rearSprocket);
    return {
      gear: i + 1,
      ratio,
      combinedRatio: combined,
      speedAtRedline: calcSpeedMPH(redlineRPM, combined, circumferenceInches),
      speedAtShift: calcSpeedMPH(shiftRPM, combined, circumferenceInches),
      speedAt6k: calcSpeedMPH(6000, combined, circumferenceInches),
      speedAt8k: calcSpeedMPH(8000, combined, circumferenceInches),
      speedAt10k: calcSpeedMPH(10000, combined, circumferenceInches),
      speedAt12k: calcSpeedMPH(12000, combined, circumferenceInches),
    };
  });
}
