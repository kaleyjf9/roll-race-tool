export interface BikeSetup {
  id: string;
  year: number;
  make: string;
  model: string;
  hp: number;
  torque: number;
  redlineRPM: number;
  shiftRPM: number;
  wetWeight: number;
  riderWeight: number;
  riderHeight: number;
  fuelType: 'pump93' | 'e85' | 'mr12' | 'race';
  tuneType: string;
  exhaustMods: string;
  intakeMods: string;
  stockWheelbase: number; // inches
  lengthOverStock: number; // inches added over stock
}

export interface GearingSetup {
  primaryDrive: number;
  gearRatios: number[];
  frontSprocket: number;
  rearSprocket: number;
  chainPitch: number;
  chainLinks: number;
  rearTireSize: string;
  tireCircumferenceInches: number;
  tireDiameterInches: number;
}

export interface TireSetup {
  tireSize: string;
  tireType: 'street' | 'drag-radial' | 'slick';
  coldPSI: number;
  hotPSI: number;
  tireTemp: number;
  contactPatch: number;
  tractionScore: number;
  wheelspinRisk: 'low' | 'medium' | 'high';
}

export interface RaceConditions {
  zipCode: string;
  temperature: number;
  humidity: number;
  baroPressure: number;
  elevation: number;
  densityAltitude: number;
  windSpeed: number;
  windDirection: number;
  roadSurfaceTemp: number;
  roadCondition: 'dry' | 'damp' | 'cold' | 'prepped';
}

export interface DragyResult {
  zeroTo60?: number;
  zeroTo100?: number;
  sixtyTo130?: number;
  hundredTo150?: number;
  eighthMileET?: number;
  eighthMileTrap?: number;
  quarterMileET?: number;
  quarterMileTrap?: number;
  halfMileET?: number;
  halfMileTrap?: number;
}

export interface DragyRun {
  id: string;
  date: string;
  location: string;
  zipCode: string;
  lat?: number;
  lon?: number;
  temperature: number;
  densityAltitude: number;
  tireSize: string;
  tirePSI: number;
  frontSprocket: number;
  rearSprocket: number;
  riderWeight: number;
  results: DragyResult;
  notes: string;
  isCalibrationBaseline: boolean;
}

export interface RacePrediction {
  fortyToHundred: number;
  sixtyToOnThirty: number;
  hundredToOneFifty: number;
  eighthMileET: number;
  eighthMileTrap: number;
  quarterMileET: number;
  quarterMileTrap: number;
  halfMileET: number;
  halfMileTrap: number;
  standingMileET: number;
  standingMileTrap: number;
  idealShiftPoints: Record<number, number>;
  bestStartGear: number;
}

export interface CalibrationFactor {
  zeroTo60?: number;
  zeroTo100?: number;
  sixtyTo130?: number;
  hundredTo150?: number;
  eighthMileET?: number;
  quarterMileET?: number;
  halfMileET?: number;
}

export interface GearSpeedData {
  gear: number;
  ratio: number;
  combinedRatio: number;
  speedAtRedline: number;
  speedAtShift: number;
  speedAt6k: number;
  speedAt8k: number;
  speedAt10k: number;
  speedAt12k: number;
}
