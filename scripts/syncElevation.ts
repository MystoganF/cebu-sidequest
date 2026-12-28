import fs from 'node:fs/promises';
import path from 'node:path';
import { allSpots } from '../src/data/spots/index.ts';
import { ElevationMapSchema, type ElevationEntry } from '../src/types/spot.ts';
import { fetchWithRetry } from './lib/utils.ts';

const BATCH_SIZE = 100;

interface ElevationResponse {
  elevation?: number[];
}

async function run(): Promise<void> {
  const fetchedAt = new Date().toISOString().slice(0, 10);
  const output: Record<string, ElevationEntry> = {};

  for (let i = 0; i < allSpots.length; i += BATCH_SIZE) {
    const batch = allSpots.slice(i, i + BATCH_SIZE);
    const lats = batch.map((s) => s.coords.lat.toFixed(5)).join(',');
    const lngs = batch.map((s) => s.coords.lng.toFixed(5)).join(',');
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${lats}&longitude=${lngs}`;

    const res = await fetchWithRetry(url);
    if (!res.ok) {
      throw new Error(`Open-Meteo Elevation returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as ElevationResponse;
    if (!Array.isArray(data.elevation) || data.elevation.length !== batch.length) {
      throw new Error('Elevation response length did not match requested batch.');
    }

    batch.forEach((spot, idx) => {
      const value = data.elevation?.[idx];
      if (typeof value === 'number' && Number.isFinite(value)) {
        output[spot.id] = {
          elevationM: Math.round(value),
          fetchedAt,
        };
      }
    });
  }

  const validated = ElevationMapSchema.parse(output);
  const outPath = path.resolve(process.cwd(), 'src', 'data', 'elevation.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(validated, null, 2), 'utf-8');
  console.log(`Saved elevation for ${Object.keys(validated).length}/${allSpots.length} spots.`);
}

run().catch((err: unknown) => {
  console.error('syncElevation failed:', err);
  process.exitCode = 1;
});