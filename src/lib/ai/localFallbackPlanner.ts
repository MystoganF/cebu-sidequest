import type { LaagSpot } from '../../types/spot';
import type {
  AiFallbackReason,
  AiSidequestRequest,
  AiSidequestResponse,
  AiStopRecommendation,
} from './sidequestAiCore';

const CEBU_CITY_FALLBACK = { lat: 10.3157, lng: 123.8854 };
const WINDING_FACTOR = 1.28;
const EST_ROAD_KMH = 34;

function haversineKmPure(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const r = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return r * 2 * Math.atan2(Math.sqrt(Math.min(1, a)), Math.sqrt(Math.max(0, 1 - a)));
}

function parseSunsetMinutes(raw: string | undefined): number {
  if (!raw) return 17 * 60 + 35; // conservative Cebu default ~5:35 PM
  const m = raw.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
  if (!m) return 17 * 60 + 35;
  let hh = Number(m[1]);
  const mm = Number(m[2]);
  const mer = m[3]?.toLowerCase();
  if (mer === 'pm' && hh < 12) hh += 12;
  if (mer === 'am' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

function formatClock(totalMin: number): string {
  const wrapped = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h24 = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  const mer = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${mer}`;
}

// Keep fallback stops in coherent real-world Cebu corridors
function getCorridorKey(spot: LaagSpot): string {
  const muni = spot.municipality.toLowerCase();
  if (spot.zone === 'busay-tch') return 'busay-tch';
  if (spot.zone === 'metro-cebu') return 'metro-cebu';
  if (spot.zone === 'mactan') return 'mactan';
  if (spot.zone === 'islands') return `islands-${muni}`;
  if (spot.zone === 'north') return 'north';
  if (spot.zone === 'west') {
    if (muni.includes('tuburan') || muni.includes('tabuelan')) return 'west-north';
    return 'west-south';
  }
  // Split south Cebu accurately between southwest Barili corridor and southeast Oslob corridor
  if (
    muni.includes('moalboal') ||
    muni.includes('badian') ||
    muni.includes('alegria') ||
    muni.includes('dumanjug') ||
    muni.includes('ginatilan')
  ) {
    return 'south-west';
  }
  return 'south-east';
}

function corridorDriveNote(corridor: string): string {
  switch (corridor) {
    case 'busay-tch':
      return 'Expect steep climbs and tight hairpins past JY Square. Use engine braking descending after dark and watch for mountain fog.';
    case 'south-west':
      return 'Uses the inland Carcar to Barili crossing toward Moalboal and Badian. Allow extra buffer past Carcar traffic.';
    case 'south-east':
      return 'Follows the east-coast highway via Carcar, Dalaguete, and Boljoon. Watch narrow town bends and parked tricycles.';
    case 'west-north':
      return 'Reached via Transcentral Highway through Balamban to Tuburan and Tabuelan, or via Cebu North Road—do not route through Barili.';
    case 'west-south':
      return 'Aloguinsan coves have limited signal and steep final stretches; confirm return rides before descending to the shore.';
    case 'mactan':
      return 'Bridge bottlenecks peak on Friday evenings and Sunday returns—keep buffer time around flights.';
    case 'north':
      return 'Clear Mandaue and Liloan early in the morning; fuel up in Danao or Bogo before coastal diversions.';
    default:
      return 'Cluster downtown stops on foot to avoid Osmeña Boulevard and Colon rush-hour congestion.';
  }
}

interface IntentFlags {
  beach: boolean;
  sunset: boolean;
  coffee: boolean;
  mountain: boolean;
  heritage: boolean;
  waterfall: boolean;
  romantic: boolean;
  budget: boolean;
  driving: boolean;
}

function detectIntent(prompt: string): IntentFlags {
  const q = prompt.toLowerCase();
  return {
    beach: /beach|sand|swim|coast|sea|island|reef|cove/.test(q),
    sunset: /sunset|golden|overlook|view|night\s*lights|city\s*lights/.test(q),
    coffee: /coffee|cafe|drink|food|dinner|eat/.test(q),
    mountain: /mountain|ridge|peak|hike|busay|tch|highland/.test(q),
    heritage: /heritage|church|history|temple|ancestral|colon/.test(q),
    waterfall: /fall|waterfall|river|spring|canyon/.test(q),
    romantic: /romantic|couple|date|anniversary/.test(q),
    budget: /cheap|budget|affordable|free|tipid|saver/.test(q),
    driving: /driv|car|motor|scooter|ride|road\s*trip/.test(q),
  };
}

const MATCH_STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'into',
  'near',
  'cebu',
  'city',
  'beach',
  'white',
  'sand',
  'falls',
  'waterfall',
  'peak',
  'park',
  'house',
  'street',
  'church',
  'shrine',
  'island',
  'river',
  'spring',
  'cove',
  'bay',
  'view',
  'viewpoint',
  'point',
  'strip',
  'eco',
  'port',
  'plaza',
  'coast',
  'rotunda',
  'ridge',
  'lake',
  'mount',
  'mountain',
  'san',
  'santa',
  'santo',
  'del',
  'las',
  'los',
  'north',
  'south',
  'east',
  'west',
  'hidden',
  'sunset',
  'drive',
  'old',
  'new',
]);

function normalizeForMatch(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWordMatch(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  return new RegExp(`(?:^|\\s)${escapeRegExp(needle)}(?:$|\\s)`).test(haystack);
}

function getExplicitAnchorScore(spot: LaagSpot, normalizedPrompt: string): number {
  if (!normalizedPrompt) return 0;

  let anchorScore = 0;
  const normalizedName = normalizeForMatch(spot.name);
  const normalizedId = normalizeForMatch(spot.id);
  const normalizedMuni = normalizeForMatch(spot.municipality);

  // Full spot name or ID match gets the strongest anchor boost
  if (normalizedName.length >= 4 && hasWordMatch(normalizedPrompt, normalizedName)) {
    anchorScore += 60;
  } else if (normalizedId.length >= 4 && hasWordMatch(normalizedPrompt, normalizedId)) {
    anchorScore += 55;
  }

  // Exact municipality match (ignoring generic city/cebu tokens)
  const muniTokens = normalizedMuni
    .split(' ')
    .filter((tok) => tok.length >= 4 && !MATCH_STOP_WORDS.has(tok));
  if (muniTokens.length > 0 && muniTokens.every((tok) => hasWordMatch(normalizedPrompt, tok))) {
    anchorScore += 28;
  } else {
    for (const tok of muniTokens) {
      if (hasWordMatch(normalizedPrompt, tok)) {
        anchorScore += 22;
        break;
      }
    }
  }

  // Distinctive spot-name tokens (e.g. "Maravilla", "Inambakan", "Kandungaw")
  const nameTokens = normalizedName
    .split(' ')
    .filter((tok) => tok.length >= 4 && !MATCH_STOP_WORDS.has(tok) && !muniTokens.includes(tok));
  let tokenMatches = 0;
  for (const tok of nameTokens) {
    if (hasWordMatch(normalizedPrompt, tok)) {
      anchorScore += 18;
      tokenMatches += 1;
      if (tokenMatches >= 2) break;
    }
  }

  return anchorScore;
}

function estimateLegMinutes(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  minMinutes: number
): number {
  const km = haversineKmPure(from.lat, from.lng, to.lat, to.lng) * WINDING_FACTOR;
  return Math.max(minMinutes, Math.round((km / EST_ROAD_KMH) * 60));
}

function scoreSpot(
  spot: LaagSpot,
  req: AiSidequestRequest,
  intent: IntentFlags,
  normalizedPrompt: string
): { score: number; anchorScore: number } {
  const anchorScore = getExplicitAnchorScore(spot, normalizedPrompt);
  let score = anchorScore;
  if (req.zone !== 'all' && spot.zone === req.zone) score += 8;
  if (req.budget !== 'all' && spot.budgetTier === req.budget) score += 5;
  if (req.groupFit !== 'all' && spot.groupFit.includes(req.groupFit)) score += 3;
  if (req.savedSpotIds?.includes(spot.id)) score += 4;

  if (intent.beach && spot.categories.includes('beach')) score += 6;
  if (intent.sunset && (spot.bestTime.includes('sunset') || spot.categories.includes('viewpoint'))) score += 6;
  if (intent.coffee && (spot.categories.includes('cafe') || spot.categories.includes('food-trip'))) score += 6;
  if (intent.mountain && (spot.categories.includes('mountain') || spot.zone === 'busay-tch')) score += 6;
  if (intent.heritage && spot.categories.includes('heritage')) score += 6;
  if (intent.waterfall && spot.categories.includes('nature')) score += 6;
  if (intent.romantic && (spot.vibes.includes('romantic') || spot.vibes.includes('scenic'))) score += 5;
  if (intent.budget && (spot.budgetTier === 'free' || spot.budgetTier === 'budget')) score += 4;
  if (intent.driving && (spot.transpoAccess.includes('motorcycle-friendly') || spot.transpoAccess.includes('car-recommended'))) {
    score += 3;
  }

  // Prefer accessible mainland spots when no zone filter or explicit anchor is given on quick/half-day trips
  if (
    anchorScore === 0 &&
    req.zone === 'all' &&
    (req.timeAvailable === 'quick' || req.timeAvailable === 'half-day')
  ) {
    if (spot.zone === 'busay-tch' || spot.zone === 'metro-cebu' || spot.zone === 'mactan') {
      score += 3;
    }
    if (spot.zone === 'islands') score -= 6;
  }

  return { score, anchorScore };
}

function estimateBudgetForTier(
  tier: string,
  stopCount: number,
  isCouple: boolean
): { php: string; note: string } {
  if (tier === 'free') {
    return {
      php: isCouple ? 'PHP 200–500 for 2' : 'PHP 100–250 per person',
      note: 'Free entry stops; estimate covers rough local snacks, parking, or fuel share.',
    };
  }
  if (tier === 'splurge') {
    return {
      php: isCouple ? 'PHP 3,000–5,500 for 2' : 'PHP 1,500–2,800 per person',
      note: 'Reflects higher day-use/resort or dining costs; confirm exact current rates directly.',
    };
  }
  if (tier === 'mid') {
    return {
      php: isCouple ? `PHP ${stopCount * 500}–${stopCount * 850} for 2` : `PHP ${stopCount * 250}–${stopCount * 450} per person`,
      note: 'Covers mid-range entry/dining plus rough fuel or transfer estimates.',
    };
  }
  return {
    php: isCouple ? `PHP ${stopCount * 250}–${stopCount * 450} for 2` : `PHP ${stopCount * 150}–${stopCount * 250} per person`,
    note: 'Budget-tier stops with modest local fees; fuel and snacks are rough estimates.',
  };
}

/**
 * Pure deterministic fallback planner safe for both Cloudflare Workers and browsers.
 * Returns the exact same schema as Gemini responses so Show Route, OSM links,
 * and GPX/GeoJSON/Markdown exports work seamlessly when AI quota runs out.
 */
export function buildLocalFallbackPlan(
  request: AiSidequestRequest,
  spots: readonly LaagSpot[],
  reason: AiFallbackReason
): AiSidequestResponse {
  const activeSpots = spots.filter((s) => s.status !== 'temporarily-closed');
  const intent = detectIntent(request.prompt);
  const normalizedPrompt = normalizeForMatch(request.prompt);
  const origin = request.originCoords ?? CEBU_CITY_FALLBACK;

  // Score every spot, then anchor on an explicit name/municipality match if present
  const scored = activeSpots
    .map((spot) => {
      const { score, anchorScore } = scoreSpot(spot, request, intent, normalizedPrompt);
      return {
        spot,
        score,
        anchorScore,
        corridor: getCorridorKey(spot),
        distFromOrigin: haversineKmPure(
          origin.lat,
          origin.lng,
          spot.coords.lat,
          spot.coords.lng
        ),
      };
    })
    .sort(
      (a, b) =>
        b.anchorScore - a.anchorScore ||
        b.score - a.score ||
        a.distFromOrigin - b.distFromOrigin
    );

  const primary = scored[0];
  const targetCorridor = primary ? primary.corridor : 'metro-cebu';
  const maxStops = request.timeAvailable === 'quick' ? 2 : 3;

  const corridorCandidates = scored.filter((item) => item.corridor === targetCorridor);
  const picked =
    primary && primary.anchorScore > 0
      ? [
          primary,
          ...corridorCandidates.filter((item) => item.spot.id !== primary.spot.id),
        ].slice(0, maxStops)
      : corridorCandidates.slice(0, maxStops);

  const cluster = [...picked].sort((a, b) => a.distFromOrigin - b.distFromOrigin);

  const chosen = cluster.length > 0 ? cluster : scored.slice(0, maxStops);
  const firstStop = chosen[0]?.spot;
  const lastStop = chosen[chosen.length - 1]?.spot;

  // Estimate one-way road duration to first stop and between consecutive stops
  const driveToFirstMin = firstStop
    ? estimateLegMinutes(origin, firstStop.coords, 15)
    : 30;
  const legMinutes = chosen.map((item, idx) =>
    idx === 0
      ? 0
      : estimateLegMinutes(chosen[idx - 1]!.spot.coords, item.spot.coords, 12)
  );
  const totalInterStopMin = legMinutes.reduce((sum, min) => sum + min, 0);

  const sunsetMin = parseSunsetMinutes(request.sunsetTime);
  const stayPerStop = request.timeAvailable === 'quick' ? 35 : 45;

  // Back-calculate realistic start time so sunset plans arrive before sunset
  let arrivalAtFirstMin: number;
  if (intent.sunset) {
    const totalOnRoute = chosen.length * stayPerStop + totalInterStopMin;
    arrivalAtFirstMin = Math.max(7 * 60 + 30, sunsetMin - totalOnRoute + 15);
  } else if (request.timeAvailable === 'full-day' || request.timeAvailable === 'weekend') {
    arrivalAtFirstMin = 8 * 60 + 30;
  } else {
    arrivalAtFirstMin = 14 * 60;
  }

  const leaveMin = Math.max(5 * 60 + 30, arrivalAtFirstMin - driveToFirstMin);
  const bestLeaveTime = `${formatClock(leaveMin)}–${formatClock(leaveMin + 20)}`;

  let cursorMin = arrivalAtFirstMin;
  const stops: AiStopRecommendation[] = chosen.map(({ spot }, idx) => {
    if (idx > 0) {
      cursorMin += legMinutes[idx]!;
    }

    const startStr = formatClock(cursorMin);
    const endStr = formatClock(cursorMin + stayPerStop);
    cursorMin += stayPerStop;

    const isEastRidge = spot.zone === 'busay-tch';
    const timingTip = isEastRidge
      ? 'East-facing ridge: expect warm golden hour and city lights rather than a sea-horizon sunset.'
      : spot.bestTime.includes('sunset')
        ? 'Arrive 30 min before sunset for clear horizon light.'
        : `Best during ${spot.bestTime.slice(0, 2).join(' or ')}.`;

    return {
      spotId: spot.id,
      title: spot.name,
      suggestedWindow: `${startStr}–${endStr}`,
      stayDuration: `${stayPerStop} min`,
      reason: spot.highlights[0] ?? `Matches your ${targetCorridor} route.`,
      timingTip,
      localTip:
        spot.practicalTips[0] ??
        spot.roadNote ??
        `Budget note: ${spot.budgetNote}`,
    };
  });

  const effectiveTier =
    request.budget !== 'all'
      ? request.budget
      : chosen[0]?.spot.budgetTier ?? 'budget';
  const isCouple = intent.romantic || request.groupFit === 'couple';
  const budgetInfo = estimateBudgetForTier(effectiveTier, stops.length, isCouple);

  const weekendNote =
    request.timeAvailable === 'weekend'
      ? 'Structured as a focused 1-day weekend drive in one corridor—add an overnight nearby to slow it down.'
      : `Ordered closest-to-farthest across ${firstStop?.municipality ?? 'Cebu'} to minimize backtracking.`;

  const weatherTip = request.weatherSummary
    ? `Live Metro Cebu reading: ${request.weatherSummary}. Check ridge fog or coastal winds before leaving.`
    : 'Live weather unavailable right now—pack light rain gear and watch for late-afternoon showers or ridge fog.';

  const headlineBase = lastStop
    ? `${lastStop.municipality} Corridor Plan`
    : 'Cebu Corridor Plan';

  return {
    headline: intent.sunset ? `${headlineBase} for Sunset` : headlineBase,
    summary: `Stops: ${chosen.map((c) => c.spot.name).join(', ')}. ${weekendNote}`,
    bestLeaveTime,
    estimatedBudgetPhp: budgetInfo.php,
    estimatedBudgetNote: budgetInfo.note,
    driveTip: corridorDriveNote(targetCorridor),
    weatherTip,
    stops,
    source: 'local-fallback',
    fallbackReason: reason,
  };
}
