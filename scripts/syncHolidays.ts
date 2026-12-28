import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { HolidayEntrySchema, type HolidayEntry } from '../src/types/spot.ts';
import { fetchWithRetry } from './lib/utils.ts';

interface RawNagerHoliday {
  date?: string;
  localName?: string;
  name?: string;
  global?: boolean;
  subdivisionCodes?: string[] | null;
}

async function run(): Promise<void> {
  const year = process.argv[2] ?? '2027';
  if (!/^\d{4}$/.test(year)) {
    throw new Error(`Invalid year argument: "${year}". Expected YYYY.`);
  }

  const url = `https://nagerholidays.com/api/v4/Holidays/PH/${year}`;
  const res = await fetchWithRetry(url);
  if (!res.ok) {
    throw new Error(`Nager.Date v4 returned HTTP ${res.status}`);
  }

  const raw = (await res.json()) as unknown;
  const list: RawNagerHoliday[] = Array.isArray(raw)
    ? (raw as RawNagerHoliday[])
    : Array.isArray((raw as { holidays?: unknown })?.holidays)
      ? ((raw as { holidays: RawNagerHoliday[] }).holidays)
      : [];

  const seen = new Set<string>();
  const normalized: HolidayEntry[] = [];

  for (const item of list) {
    const rawDate = item.date?.slice(0, 10);
    const localName = item.localName?.trim();
    const name = item.name?.trim();
    if (!rawDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || !name) continue;

    const appliesToCebu =
      item.global === true ||
      !Array.isArray(item.subdivisionCodes) ||
      item.subdivisionCodes.length === 0 ||
      item.subdivisionCodes.includes('PH-CEB');

    if (!appliesToCebu) continue;

    const key = `${rawDate}:${name}`;
    if (seen.has(key)) continue;
    seen.add(key);

    normalized.push({
      date: rawDate,
      localName: localName || name,
      name,
    });
  }

  normalized.sort((a, b) => a.date.localeCompare(b.date));

  const validated = z.array(HolidayEntrySchema).parse(normalized);
  const outPath = path.resolve(process.cwd(), 'src', 'data', 'holidays.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(validated, null, 2), 'utf-8');

  console.log(
    `Saved ${validated.length} PH/Cebu holidays for ${year}. Remember to add lunar Eid dates from Proclamation No. 1427 once announced.`
  );
}

run().catch((err: unknown) => {
  console.error('syncHolidays failed:', err);
  process.exitCode = 1;
});