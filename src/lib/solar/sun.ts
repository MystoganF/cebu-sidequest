import { getMoonIllumination, getTimes } from 'suncalc';

const manilaTimeFormatter = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

const manilaHourFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Manila',
  hour: '2-digit',
  hour12: false,
});

export interface SolarSummary {
  sunrise: string;
  morningGoldenEnd: string;
  eveningGoldenStart: string;
  sunset: string;
  dusk: string;
  moonFractionPct: number;
  moonLabel: string;
}

function formatTime(date: Date | null | undefined): string {
  if (!date || Number.isNaN(date.getTime())) return '—';
  return manilaTimeFormatter.format(date);
}

function describeMoonPhase(phase: number): string {
  if (phase < 0.06 || phase >= 0.94) return 'New moon';
  if (phase < 0.22) return 'Waxing crescent';
  if (phase < 0.28) return 'First quarter';
  if (phase < 0.47) return 'Waxing gibbous';
  if (phase < 0.53) return 'Full moon';
  if (phase < 0.72) return 'Waning gibbous';
  if (phase < 0.78) return 'Last quarter';
  return 'Waning crescent';
}

export function getSolarSummary(
  lat: number,
  lng: number,
  date: Date = new Date()
): SolarSummary {
  const times = getTimes(date, lat, lng);
  const moon = getMoonIllumination(date);

  return {
    sunrise: formatTime(times.sunrise),
    morningGoldenEnd: formatTime(times.goldenHourEnd),
    eveningGoldenStart: formatTime(times.goldenHour),
    sunset: formatTime(times.sunset),
    dusk: formatTime(times.dusk),
    moonFractionPct: Math.round(moon.fraction * 100),
    moonLabel: describeMoonPhase(moon.phase),
  };
}

export function getManilaHour(date: Date = new Date()): number {
  const hour = Number(manilaHourFormatter.format(date));
  return Number.isFinite(hour) ? hour : 12;
}