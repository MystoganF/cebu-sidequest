export interface SpotWeather {
  temperatureC: number;
  windSpeedKmh: number;
  rainChancePct: number;
  weatherCode: number;
  conditionLabel: string;
  waveHeightM?: number;
  wavePeriodS?: number;
  fetchedAt: number;
}

const CACHE_PREFIX = 'csq:wx:v1:';
const CACHE_TTL_MS = 30 * 60 * 1000;

function gridKey(lat: number, lng: number, includeMarine: boolean): string {
  return `${CACHE_PREFIX}${lat.toFixed(1)}_${lng.toFixed(1)}_${includeMarine ? 'm' : 'w'}`;
}

function readCache(key: string): SpotWeather | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SpotWeather;
    if (
      typeof parsed?.fetchedAt !== 'number' ||
      Date.now() - parsed.fetchedAt > CACHE_TTL_MS
    ) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key: string, data: SpotWeather): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function describeWeatherCode(code: number): string {
  if (code === 0) return 'Clear';
  if (code === 1 || code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Light drizzle';
  if (code >= 61 && code <= 65) return 'Rain';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Mixed skies';
}

interface ForecastResponse {
  current?: {
    temperature_2m?: number;
    wind_speed_10m?: number;
    weather_code?: number;
  };
  hourly?: {
    precipitation_probability?: number[];
  };
}

interface MarineResponse {
  current?: {
    wave_height?: number;
    wave_period?: number;
  };
}

export async function fetchSpotWeather(
  lat: number,
  lng: number,
  includeMarine = false
): Promise<SpotWeather | null> {
  const key = gridKey(lat, lng, includeMarine);
  const cached = readCache(key);
  if (cached) return cached;

  try {
    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
      `&current=temperature_2m,weather_code,wind_speed_10m` +
      `&hourly=precipitation_probability&forecast_days=1&timezone=Asia%2FManila`;

    const forecastRes = await fetch(forecastUrl, {
      signal: AbortSignal.timeout(8_000),
    });
    if (!forecastRes.ok) return null;

    const forecast = (await forecastRes.json()) as ForecastResponse;
    const temp = forecast.current?.temperature_2m;
    const wind = forecast.current?.wind_speed_10m;
    const code = forecast.current?.weather_code ?? 2;

    if (typeof temp !== 'number' || typeof wind !== 'number') return null;

    const probs = forecast.hourly?.precipitation_probability ?? [];
    const maxRainNextFew = probs.length > 0 ? Math.max(...probs.slice(0, 6)) : 0;

    let waveHeightM: number | undefined;
    let wavePeriodS: number | undefined;

    if (includeMarine) {
      try {
        const marineUrl =
          `https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
          `&current=wave_height,wave_period`;
        const marineRes = await fetch(marineUrl, {
          signal: AbortSignal.timeout(8_000),
        });
        if (marineRes.ok) {
          const marine = (await marineRes.json()) as MarineResponse;
          if (typeof marine.current?.wave_height === 'number') {
            waveHeightM = Number(marine.current.wave_height.toFixed(2));
          }
          if (typeof marine.current?.wave_period === 'number') {
            wavePeriodS = Number(marine.current.wave_period.toFixed(1));
          }
        }
      } catch {
        // Non-fatal: still return standard weather
      }
    }

    const result: SpotWeather = {
      temperatureC: Math.round(temp),
      windSpeedKmh: Math.round(wind),
      rainChancePct: Math.round(maxRainNextFew),
      weatherCode: code,
      conditionLabel: describeWeatherCode(code),
      ...(waveHeightM !== undefined ? { waveHeightM } : {}),
      ...(wavePeriodS !== undefined ? { wavePeriodS } : {}),
      fetchedAt: Date.now(),
    };

    writeCache(key, result);
    return result;
  } catch {
    return null;
  }
}