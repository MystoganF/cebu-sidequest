import type { EssentialKind, EssentialPin } from '@/types/spot';

const KIND_PRIORITY: Record<EssentialKind, number> = {
  atm: 1,
  clinic: 2,
  pharmacy: 3,
  fuel: 4,
  convenience: 5,
};

function isGenericEssentialName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed) return true;
  return /^(nearby\s+)?(fuel|atm|bank|pharmacy|clinic|hospital|store|convenience(\s+store)?|gas\s+station)$/i.test(
    trimmed
  );
}

/**
 * Deduplicate nearby OSM essentials by (kind, normalized name), filter out noisy
 * generic placeholders when named entries exist, prioritize named ATMs/Clinics/
 * Pharmacies/Fuel, and cap identical fallback rows.
 */
export function cleanEssentialsList(
  pins: readonly EssentialPin[] | undefined,
  limit = 6
): EssentialPin[] {
  if (!pins || pins.length === 0) return [];

  const seen = new Set<string>();
  const named: EssentialPin[] = [];
  const generic: EssentialPin[] = [];

  for (const pin of pins) {
    const normName = pin.name.trim().toLowerCase().replace(/\s+/g, ' ');
    const key = `${pin.kind}:${normName}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (isGenericEssentialName(pin.name)) {
      generic.push(pin);
    } else {
      named.push(pin);
    }
  }

  const sortPins = (list: EssentialPin[]) =>
    list.sort(
      (a, b) =>
        a.distanceKm - b.distanceKm ||
        KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind]
    );

  sortPins(named);
  sortPins(generic);

  // Only include at most 1 generic fallback per kind if we still need items
  const result = [...named];
  if (result.length < limit) {
    const genericKindsUsed = new Set<EssentialKind>();
    for (const item of generic) {
      if (genericKindsUsed.has(item.kind)) continue;
      genericKindsUsed.add(item.kind);
      result.push(item);
      if (result.length >= limit) break;
    }
  }

  return result.slice(0, limit);
}
