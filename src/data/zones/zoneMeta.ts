import type { CebuZone } from '@/types/spot';

export interface ZonePageMeta {
  slug: CebuZone;
  title: string;
  tagline: string;
  intro: string[];
  transitOverview: string;
  budgetSummary: string;
  bestWindow: string;
  roadSafetyTip: string;
  relatedGuideSlugs: string[];
}

export const ALL_ZONE_SLUGS: readonly CebuZone[] = [
  'metro-cebu',
  'busay-tch',
  'mactan',
  'south',
  'north',
  'west',
  'islands',
];

export const ZONE_PAGE_META: Record<CebuZone, ZonePageMeta> = {
  'metro-cebu': {
    slug: 'metro-cebu',
    title: 'Metro Cebu',
    tagline: 'Spanish-era heritage streets, neighborhood coffee, night markets, and SRP sunset walks.',
    intro: [
      'Metro Cebu is the easiest starting point on the island because almost every landmark, ancestral house, and food hub sits within short jeepney, modern-jeep, or ride-hailing hops. You can cover centuries-old churches near Plaza Independencia in the morning, slip into a quiet coffee shop around lunchtime, and wrap up at IT Park or the SRP bayside once the heat breaks.',
      'The trade-off is urban traffic—particularly along Osmeña Boulevard, Colon, Banilad, and Talamban during late afternoon rush hour. Cluster downtown heritage stops tightly on foot and leave cross-city rides for midday or late evening.',
    ],
    transitOverview:
      'Easy public commute via traditional jeepneys, air-conditioned modern buses, taxis, and Angkas/Grab/Move It. Downtown heritage stops are walkable once you reach Sto. Niño or Colon.',
    budgetSummary:
      'Lowest barrier to entry on Cebu. Several headline churches and bayside walks are free, museum/heritage entries stay modest, and Sugbo Mercado lets groups eat well on a flexible budget.',
    bestWindow: 'Early morning (7:00–10:00 AM) for heritage streets; sunset to night for IT Park and SRP.',
    roadSafetyTip:
      'Keep bags zipped near busy Colon and Carbon markets, and watch uneven heritage sidewalks during heavy afternoon downpours.',
    relatedGuideSlugs: [
      'metro-cebu-heritage-coffee-day-walk',
      'motorcycle-prep-and-cclex-rules',
      'rainy-season-vs-summer-cebu',
    ],
  },
  'busay-tch': {
    slug: 'busay-tch',
    title: 'Busay & TCH (Transcentral Highway)',
    tagline: 'Cool mountain ridges, panoramic city lookouts, flower gardens, and winding Balamban climbs.',
    intro: [
      'Minutes north of Lahug and IT Park, the road tilts steeply upward into Busay and onto the Transcentral Highway (TCH) toward Balamban. Elevation drops the temperature noticeably, making this the go-to escape for sunrise coffee, sunset ridge decks, and weekend motorcycle rides.',
      'Because the highway climbs quickly across narrow shoulders and sharp hairpins, braking control and weather timing matter far more here than in the city. Fog and rain roll in fast during habagat afternoons, cutting visibility along exposed curves.',
    ],
    transitOverview:
      'Dedicated shuttles and habal-habal riders operate from JY Square and IT Park for lower Busay stops like TOPS and Temple of Leah. Reaching Balamban stops (Buwakan ni Alejandra, West 35) is easiest by scooter, private car, or V-hire heading toward Balamban.',
    budgetSummary:
      'Budget to mid-range depending on whether you stick to lookout entrances and roadside coffee or stay for sit-down mountain dining.',
    bestWindow: 'Clear sunrise (5:30–8:00 AM) or late afternoon (4:00–7:00 PM) when city lights turn on.',
    roadSafetyTip:
      'Use engine braking descending Busay, check tire pressure and rear brake pads before climbing TCH, and avoid overtaking on blind ridge curves.',
    relatedGuideSlugs: [
      'it-park-to-busay-tch-commute-guide',
      'motorcycle-prep-and-cclex-rules',
      'golden-hour-viewpoints-cebu',
    ],
  },
  mactan: {
    slug: 'mactan',
    title: 'Mactan & Olango',
    tagline: 'Airport-side resorts, historical shrines, Cordova sunset piers, and Olango birdwatching.',
    intro: [
      'Connected to mainland Cebu by three bridges—including the CCLEX expressway linking SRP to Cordova—Mactan blends quick urban access with island day trips. It is the practical zone for arriving travelers, short layovers, and afternoon coastal drives.',
      'Beyond the resort strip in Marigondon, Santa Rosa port on Olango Island unlocks shallow marine sanctuaries and seasonal migratory bird flats that feel surprisingly quiet compared to Lapu-Lapu traffic.',
    ],
    transitOverview:
      'Jeepneys and modern buses cover Mactan Shrine, Cordova, and port jump-off points. Pump boats from Angasil or Punta Engaño piers cross to Olango Island on short daily runs.',
    budgetSummary:
      'Wide range from free historical parks to modest sanctuary fees on Olango and mid-range coastal resort day passes.',
    bestWindow: 'Early morning for Olango low-tide flats and snorkeling; late afternoon for 10,000 Roses and CCLEX.',
    roadSafetyTip:
      'Bridge bottlenecks build sharply on Friday evenings and Sunday returns. Factor extra buffer when catching flights out of MCIA.',
    relatedGuideSlugs: [
      'motorcycle-prep-and-cclex-rules',
      'solo-vs-group-cebu-budget-guide',
      'rainy-season-vs-summer-cebu',
    ],
  },
  south: {
    slug: 'south',
    title: 'South Cebu',
    tagline: 'Canyon waterfalls, Dalaguete peaks, Moalboal sardines, and Spanish-era coastal churches.',
    intro: [
      'South Cebu holds the densest stretch of classic Cebu day-trip and loop destinations—spanning Carcar’s heritage rotunda, Simala’s hilltop monastery, Dalaguete’s jagged ridges, Badian’s turquoise canyons, Moalboal reefs, and Samboan/Ginatilan waterfalls.',
      'Trying to cover both the southeast (Oslob/Samboan) and southwest (Moalboal/Badian) sides in a single hurried day means spending most hours on the highway. Splitting the south into one corridor per day—or running an overnight loop—keeps every stop enjoyable.',
    ],
    transitOverview:
      'Ceres buses depart continuously from the Cebu South Bus Terminal (CSBT) along both the Barili (west/Moalboal/Badian) and Oslob (east/Dalaguete/Samboan) corridors, linking easily with tricycles and habal-habal riders at town junctions.',
    budgetSummary:
      'Very friendly for backpackers and small groups on public buses, though guided canyoneering and waterfall guide fees add up quickly if stacking multiple falls in one day.',
    bestWindow: 'December to May for clear turquoise rivers and dry mountain trails; start before 6:00 AM to beat midday queues.',
    roadSafetyTip:
      'Check flash-flood warnings before entering waterfalls during heavy rain. Pack dry bags, sturdy grip sandals, and cash—ATMs thin out between major towns.',
    relatedGuideSlugs: [
      'south-cebu-loop-budget-bus-guide',
      'dalaguete-highlands-osmena-kandungaw',
      'golden-hour-viewpoints-cebu',
      'cebu-first-timers-3-day-itinerary',
    ],
  },
  north: {
    slug: 'north',
    title: 'North Cebu',
    tagline: 'Laid-back coastal highways, quiet baywalks, eco-adventure inland parks, and island gateways.',
    intro: [
      'North Cebu trades the intense crowds of the south for longer stretches of quiet sea wall, unhurried towns, and staging ports toward Bantayan and Malapascua. Many travelers pass straight through toward Maya or Hagnaya, missing clean roadside viewpoints in Sogod and sandy stretches in San Remigio.',
      'Road travel north starts with slow congestion through Mandaue, Consolacion, Liloan, and Compostela before opening up nicely past Danao.',
    ],
    transitOverview:
      'North-bound Ceres buses and V-hires leave from the Cebu North Bus Terminal at SM City Cebu. Motorcycles and private cars enjoy smoother pacing once past Carmen and Danao.',
    budgetSummary:
      'Generally budget-friendly with free baywalks and coastal stops, except for full-day activity packages at inland eco-parks like Danasan.',
    bestWindow: 'Dry morning departures (5:00–6:00 AM) to skip Mandaue/Liloan traffic and arrive at northern beaches before noon.',
    roadSafetyTip:
      'Fuel up in Danao or Bogo before remote diversions, and watch for livestock, tricycles, and sudden rain slicks along coastal bends.',
    relatedGuideSlugs: [
      'bantayan-vs-malapascua-ferry-breakdown',
      'camotes-weekend-itinerary-guide',
      'cebu-first-timers-3-day-itinerary',
    ],
  },
  west: {
    slug: 'west',
    title: 'West Cebu',
    tagline: 'Emerald mangrove rivers, secluded coves, cold freshwater springs, and sunset horizons.',
    intro: [
      'Facing the Tañon Strait and Negros Island, West Cebu is the island’s sunset coast. Aloguinsan anchors the southern stretch with guided mangrove river cruises and limestone coves, while Tuburan and Tabuelan up north deliver clear cold springs and wide quiet shorelines.',
      'Because public transit is less frequent than the main south highway, West Cebu rewards slow pacing, early departures, and cash readiness.',
    ],
    transitOverview:
      'V-hires and buses reach Aloguinsan via Toledo/Pinamungajan or Carcar cross-island routes, and Tuburan/Tabuelan via Lugo or Transcentral Highway. Final cove/spring stretches typically require habal-habal riders.',
    budgetSummary:
      'Strong value for day trips—modest environmental and cottage fees keep total spend low, with Bojo River Cruise standing as the mid-range guided highlight.',
    bestWindow: 'Mid-morning for Bojo River light and clear spring water; late afternoon for unobstructed sunsets over Tañon Strait.',
    roadSafetyTip:
      'Limited cell signal and few late-night public vehicles past sunset. Confirm your return ride window before settling in at secluded coves.',
    relatedGuideSlugs: [
      'west-cebu-aloguinsan-to-tuburan-guide',
      'rainy-season-vs-summer-cebu',
      'solo-vs-group-cebu-budget-guide',
    ],
  },
  islands: {
    slug: 'islands',
    title: 'Cebu Islands',
    tagline: 'White-sand sandbars, reef diving, turquoise lagoons, and multi-day ferry escapes.',
    intro: [
      'Cebu’s offshore islands—Bantayan, Malapascua, Camotes, Sumilon, and Pescador—offer the sharpest contrast to city life. Each demands its own port timing, sea-state check, and overnight buffer rather than rushed same-day backtracking.',
      'Always verify PAGASA wind advisories and Coast Guard cancellations during habagat (southwest monsoon) or amihan swells before locking in non-refundable rooms.',
    ],
    transitOverview:
      'Island hops require port connections: Hagnaya Port for Bantayan, Maya Port for Malapascua, Danao or Pier 1 for Camotes, Bancogon/Sumilon jump-offs in Oslob, and Panagsama boat rentals for Pescador Island.',
    budgetSummary:
      'Mid-range once ferry fares, environmental fees, boat shares, and overnight lodging combine. Splitting pump boats among 3–4 travelers trims per-person costs significantly.',
    bestWindow: 'Late January through May for calmer crossings and peak water clarity across northern and southern islands.',
    roadSafetyTip:
      'Keep one flexible buffer day on island trips in case rough seas suspend ferry sailings, and pack waterproof dry bags for exposed pump-boat bows.',
    relatedGuideSlugs: [
      'bantayan-vs-malapascua-ferry-breakdown',
      'camotes-weekend-itinerary-guide',
      'solo-vs-group-cebu-budget-guide',
    ],
  },
};
