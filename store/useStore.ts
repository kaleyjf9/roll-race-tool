'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { calcTireDiameterInches, calcTireCircumferenceInches } from '@/lib/gearing';
import { calcDensityAltitude } from '@/lib/weather';
import type { BikeSetup, GearingSetup, TireSetup, RaceConditions, DragyRun, CalibrationFactor } from '@/types';

const DEFAULT_BIKE: BikeSetup = {
  id: 'default',
  year: 2010,
  make: 'BMW',
  model: 'S1000RR',
  hp: 193,
  torque: 83,
  redlineRPM: 14200,
  shiftRPM: 13800,
  wetWeight: 453,
  riderWeight: 180,
  riderHeight: 70,
  fuelType: 'pump93',
  tuneType: 'Stock',
  exhaustMods: 'None',
  intakeMods: 'None',
  stockWheelbase: 56.8, // S1000RR stock wheelbase in inches
  lengthOverStock: 0,
};

const DEFAULT_GEARING: GearingSetup = {
  primaryDrive: 1.840,
  gearRatios: [2.750, 2.062, 1.647, 1.400, 1.240, 1.111],
  frontSprocket: 17,
  rearSprocket: 46,
  chainPitch: 525,
  chainLinks: 114,
  rearTireSize: '190/55ZR17',
  tireCircumferenceInches: 79.3,
  tireDiameterInches: 25.24,
};

const DEFAULT_TIRE: TireSetup = {
  tireSize: '190/55ZR17',
  tireType: 'street',
  coldPSI: 32,
  hotPSI: 36,
  tireTemp: 140,
  contactPatch: 12.5,
  tractionScore: 7,
  wheelspinRisk: 'medium',
};

const DEFAULT_CONDITIONS: RaceConditions = {
  zipCode: '',
  temperature: 75,
  humidity: 50,
  baroPressure: 29.92,
  elevation: 0,
  densityAltitude: 0,
  windSpeed: 0,
  windDirection: 0,
  roadSurfaceTemp: 80,
  roadCondition: 'dry',
};

interface AppStore {
  bikeSetup: BikeSetup;
  gearingSetup: GearingSetup;
  tireSetup: TireSetup;
  raceConditions: RaceConditions;
  dragyRuns: DragyRun[];
  calibrationFactors: CalibrationFactor;

  setBike: (p: Partial<BikeSetup>) => void;
  setGearing: (p: Partial<GearingSetup>) => void;
  setGearRatio: (index: number, value: number) => void;
  setTireSize: (size: string) => void;
  setTire: (p: Partial<TireSetup>) => void;
  setConditions: (p: Partial<RaceConditions>) => void;

  addDragyRun: (run: DragyRun) => void;
  updateDragyRun: (id: string, p: Partial<DragyRun>) => void;
  deleteDragyRun: (id: string) => void;
  setCalibrationFactors: (f: CalibrationFactor) => void;
  resetAll: () => void;
}

export const useStore = create<AppStore>()(
  persist(
    (set) => ({
      bikeSetup: DEFAULT_BIKE,
      gearingSetup: DEFAULT_GEARING,
      tireSetup: DEFAULT_TIRE,
      raceConditions: DEFAULT_CONDITIONS,
      dragyRuns: [],
      calibrationFactors: {},

      setBike: (p) => set((s) => ({ bikeSetup: { ...s.bikeSetup, ...p } })),

      setGearing: (p) =>
        set((s) => {
          const next = { ...s.gearingSetup, ...p };
          if (p.rearTireSize) {
            next.tireDiameterInches = calcTireDiameterInches(p.rearTireSize);
            next.tireCircumferenceInches = calcTireCircumferenceInches(p.rearTireSize);
          }
          return { gearingSetup: next };
        }),

      setGearRatio: (index, value) =>
        set((s) => {
          const ratios = [...s.gearingSetup.gearRatios];
          ratios[index] = value;
          return { gearingSetup: { ...s.gearingSetup, gearRatios: ratios } };
        }),

      setTireSize: (size) =>
        set((s) => ({
          tireSetup: { ...s.tireSetup, tireSize: size },
          gearingSetup: {
            ...s.gearingSetup,
            rearTireSize: size,
            tireDiameterInches: calcTireDiameterInches(size),
            tireCircumferenceInches: calcTireCircumferenceInches(size),
          },
        })),

      setTire: (p) => set((s) => ({ tireSetup: { ...s.tireSetup, ...p } })),

      setConditions: (p) =>
        set((s) => {
          const next = { ...s.raceConditions, ...p };
          next.densityAltitude = calcDensityAltitude(next.elevation, next.temperature, next.baroPressure);
          return { raceConditions: next };
        }),

      addDragyRun: (run) => set((s) => ({ dragyRuns: [...s.dragyRuns, run] })),
      updateDragyRun: (id, p) =>
        set((s) => ({ dragyRuns: s.dragyRuns.map((r) => (r.id === id ? { ...r, ...p } : r)) })),
      deleteDragyRun: (id) => set((s) => ({ dragyRuns: s.dragyRuns.filter((r) => r.id !== id) })),
      setCalibrationFactors: (f) => set({ calibrationFactors: f }),

      resetAll: () =>
        set({
          bikeSetup: DEFAULT_BIKE,
          gearingSetup: DEFAULT_GEARING,
          tireSetup: DEFAULT_TIRE,
          raceConditions: DEFAULT_CONDITIONS,
        }),
    }),
    {
      name: 'roll-race-tool-v1',
      // Deep-merge so new fields added to defaults aren't wiped by old persisted state
      merge: (persisted, current) => {
        const p = persisted as Partial<AppStore>;
        return {
          ...current,
          ...p,
          bikeSetup: { ...current.bikeSetup, ...p.bikeSetup },
          gearingSetup: { ...current.gearingSetup, ...p.gearingSetup },
          tireSetup: { ...current.tireSetup, ...p.tireSetup },
          raceConditions: { ...current.raceConditions, ...p.raceConditions },
        };
      },
    }
  )
);
