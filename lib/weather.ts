export function calcDensityAltitude(
  elevation: number,
  temperature: number,
  baroPressure: number
): number {
  const pressureAltitude = elevation + 1000 * ((29.92 - baroPressure) / 0.0982);
  const standardTempF = 59 - 3.56 * (elevation / 1000);
  return pressureAltitude + 120 * (temperature - standardTempF);
}

export function calcAirDensityRatio(
  temperature: number,
  baroPressure: number,
  humidity: number
): number {
  const tempFactor = (59 + 459.67) / (temperature + 459.67);
  const pressFactor = baroPressure / 29.92;
  // Approximate vapor pressure saturation (inHg)
  const pvSat = 0.00885 * Math.exp(0.0572 * (temperature - 32));
  const pv = (humidity / 100) * pvSat;
  const humidityFactor = 1 - 0.00378 * (pv / baroPressure);
  return pressFactor * tempFactor * humidityFactor;
}

// SAE J1349 correction factor for naturally aspirated engine HP
export function calcHPCorrection(temperature: number, baroPressure: number): number {
  const cf = 1.180 * Math.sqrt((temperature + 459.67) / 545.67) * (29.234 / baroPressure);
  return 1.0 / cf;
}

// Returns effective tailwind speed in mph (negative = headwind)
export function calcTailwind(windSpeed: number, windDirection: number, raceHeading = 0): number {
  const relAngle = ((windDirection - raceHeading + 180) % 360) - 180;
  return windSpeed * Math.cos((relAngle * Math.PI) / 180);
}

export async function fetchWeatherByZip(zipCode: string): Promise<{
  temperature: number;
  humidity: number;
  baroPressure: number;
  windSpeed: number;
  windDirection: number;
  elevation: number;
} | null> {
  try {
    const geoResp = await fetch(`https://api.zippopotam.us/us/${zipCode}`);
    if (!geoResp.ok) return null;
    const geo = await geoResp.json();
    const lat = parseFloat(geo.places[0].latitude);
    const lon = parseFloat(geo.places[0].longitude);

    const [wxResp, elResp] = await Promise.all([
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,wind_direction_10m` +
        `&temperature_unit=fahrenheit&wind_speed_unit=mph`
      ),
      fetch(`https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`),
    ]);

    if (!wxResp.ok) return null;
    const wx = await wxResp.json();
    const c = wx.current;
    const baroPressure = c.surface_pressure * 0.02953;

    let elevation = 0;
    if (elResp.ok) {
      const elData = await elResp.json();
      elevation = elData.elevation[0] * 3.28084;
    }

    return {
      temperature: c.temperature_2m,
      humidity: c.relative_humidity_2m,
      baroPressure,
      windSpeed: c.wind_speed_10m,
      windDirection: c.wind_direction_10m,
      elevation,
    };
  } catch {
    return null;
  }
}
