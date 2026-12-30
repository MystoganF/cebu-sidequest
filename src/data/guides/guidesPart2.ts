import type { TravelGuide } from './types';

export const guidesPart2: TravelGuide[] = [
  {
    slug: 'solo-vs-group-cebu-budget-guide',
    title: 'Solo vs. Group Travel in Cebu: Where Sharing Saves Money (and Where Commuting Wins)',
    shortTitle: 'Solo vs. Group Budget Guide',
    excerpt:
      'Compare fixed vs. per-person costs across buses, boats, habal-habal charters, scooters, and rooms so you pick the smartest Cebu setup for your headcount.',
    category: 'Budgets & Planning',
    readTimeMin: 6,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['metro-cebu', 'south', 'mactan', 'west', 'islands'],
    relatedSpotIds: [
      'it-park-sugbo-mercado',
      'magellans-cross',
      'pescador-island-moalboal',
      'virgin-island-bantayan',
      'sumilon-island-sandbar',
      'bojo-river-aloguinsan',
      'kawasan-falls',
    ],
    quickFacts: [
      { label: 'Best solo value', value: 'Public buses + walkable Metro stops' },
      { label: 'Group sweet spot', value: '3–4 travelers splitting boats & cars' },
      { label: 'Biggest cost swing', value: 'Private boats & guided activities' },
      { label: 'Currency tip', value: 'Small PHP bills outside cities' },
    ],
    verifyTodos: [
      'TODO: verify current private vs. joiner boat charter ranges for Pescador Island, Virgin Island, and Sumilon Island',
      'TODO: verify current Bojo River Cruise package pricing per head vs. group boat tiers',
    ],
    sections: [
      {
        heading: 'Solo travelers: lean on fixed-seat public transit',
        paragraphs: [
          'If you are traveling alone across Cebu, every fixed charter—whether a private boat to Virgin Island, a round-trip car to South Cebu, or a solo room in Santa Fe—hits your budget hard. Public Ceres buses, modern jeepneys, shuttles, and joiner tours keep costs proportional to one seat instead of a whole vehicle.',
          'Build your solo routes around easy-commute bases like Metro Cebu, Moalboal’s Panagsama strip, or Santa Fe on Bantayan where food, cafes, beaches, and jump-off piers sit within walking distance.',
        ],
        spotLinks: [
          { spotId: 'magellans-cross', note: 'Free downtown heritage anchor reachable by simple jeepney.' },
          { spotId: 'it-park-sugbo-mercado', note: 'Affordable solo meal variety with zero group-minimum orders.' },
        ],
      },
      {
        heading: 'Groups of 3 to 5: when splitting beats commuting',
        paragraphs: [
          'Once you hit three or four people, private boat charters, cottage rentals, car rentals, and negotiated tricycle hops often match or beat per-head public transfers while saving hours of waiting at highway junctions. This shows up sharpest on island hops like Pescador Island Reef, Virgin Island, and Sumilon Island Sandbar.',
        ],
        bullets: [
          'Fixed-cost winners for groups: car rentals, cottages at beaches/springs, private boat hops, and parking fees.',
          'Always-per-head expenses: environmental fees, ferry passenger tickets, individual entrance fees, and mandatory waterfall safety guides.',
          'Food hack: Carcar market stops and night markets like Sugbo Mercado let mixed budgets eat together without splitting pricey single bills.',
        ],
        spotLinks: [
          { spotId: 'pescador-island-moalboal', note: 'Splitting a pump boat trims snorkeling costs dramatically for 3–4 people.' },
          { spotId: 'sumilon-island-sandbar', note: 'Splurge resort pass vs. split boat trip—weigh total value before booking.' },
          { spotId: 'bojo-river-aloguinsan', note: 'Mid-range guided mangrove eco-tour with clear per-guest value.' },
        ],
      },
      {
        heading: 'How to avoid surprise fees on the road',
        paragraphs: [
          'Always separate entrance fees from environmental fees, cottage fees, parking, and guide tips when estimating daily budgets. Ask clearly at registration desks whether prices cover life vests, dry bags, or round-trip transfers—and keep a small buffer in cash for rural towns where e-wallets lose signal.',
        ],
      },
    ],
  },
  {
    slug: 'metro-cebu-heritage-coffee-day-walk',
    title: 'Metro Cebu Heritage & Coffee Day Walk: From Plaza Independencia to IT Park',
    shortTitle: 'Metro Cebu Heritage & Coffee Walk',
    excerpt:
      'A low-stress, commute-friendly route linking Magellan’s Cross, Santo Niño, Fort San Pedro, Colon Street, Yap-Sandiego House, and an evening food finish.',
    category: 'Routes & Transit',
    readTimeMin: 5,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['metro-cebu'],
    relatedSpotIds: [
      'magellans-cross',
      'basilica-santo-nino',
      'fort-san-pedro',
      'yap-sandiego-house',
      'colon-street',
      'cebu-taoist-temple',
      'stamp-coffee-house',
      'it-park-sugbo-mercado',
    ],
    quickFacts: [
      { label: 'Budget tier', value: 'Free to budget' },
      { label: 'Best start time', value: '7:30–8:30 AM (beat heat & traffic)' },
      { label: 'Transit needed', value: 'Walkable core + 1 short ride' },
      { label: 'Dress note', value: 'Modest attire for Basilica & Temple' },
    ],
    verifyTodos: [
      'TODO: verify current entrance fees for Fort San Pedro and Yap-Sandiego Ancestral House',
      'TODO: verify current opening hours and dress-code enforcement at Cebu Taoist Temple',
    ],
    sections: [
      {
        heading: 'Morning block: walkable historic Cebu (2.5–3 hours)',
        paragraphs: [
          'Start early around Plaza Independencia before direct sun bounces off the stone walls. Fort San Pedro, Magellan’s Cross, Basilica Minore del Santo Niño, Colon Street, and Yap-Sandiego Ancestral House form a compact downtown triangle you can walk comfortably without paying for repeated short rides.',
        ],
        bullets: [
          '7:30 AM — Basilica Minore del Santo Niño and Magellan’s Cross right next door while crowds are calmer.',
          '8:45 AM — Walk south toward Plaza Independencia to explore Fort San Pedro’s shaded ramparts.',
          '10:00 AM — Loop through Colon Street toward Yap-Sandiego Ancestral House in Parian.',
        ],
        spotLinks: [
          { spotId: 'basilica-santo-nino', note: 'Active church—dress modestly and keep voices low inside.' },
          { spotId: 'fort-san-pedro', note: 'Shaded triangular stone fort ideal before midday heat peaks.' },
          { spotId: 'yap-sandiego-house', note: 'Compact 17th-century coral-stone house packed with heritage detail.' },
        ],
      },
      {
        heading: 'Midday reset: cool down with coffee & quiet views',
        paragraphs: [
          'Once downtown humidity climbs around 11:00 AM, hop in a taxi, modern jeepney, or ride-hail uptown to recharge at a neighborhood cafe like Stamp Coffee House. If energy stays high in the early afternoon, swing by Cebu Taoist Temple in Beverly Hills for breezy hillside views over the city.',
        ],
        spotLinks: [
          { spotId: 'stamp-coffee-house', note: 'Relaxed indoor midday break between heritage and evening stops.' },
          { spotId: 'cebu-taoist-temple', note: 'Hillside temple with steps—keep attire respectful and voices quiet.' },
        ],
      },
      {
        heading: 'Evening finish: IT Park & Sugbo Mercado',
        paragraphs: [
          'Wrap up at Cebu IT Park where shaded walkways, cafes, and Sugbo Mercado make dinner effortless regardless of group preferences. Aim to arrive right after sunset on weekends to snag seating before peak dinner crowds roll in.',
        ],
      },
    ],
  },
  {
    slug: 'west-cebu-aloguinsan-to-tuburan-guide',
    title: 'West Cebu Sunset Coast: Aloguinsan Coves, Bojo River & Tuburan Cold Springs',
    shortTitle: 'West Cebu Sunset Coast Guide',
    excerpt:
      'Skip the crowded east highway for mangrove river cruises, quiet limestone coves, and spring-fed swims facing the Tañon Strait.',
    category: 'Routes & Transit',
    readTimeMin: 6,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['west'],
    relatedSpotIds: [
      'bojo-river-aloguinsan',
      'hermits-cove-aloguinsan',
      'hidden-beach-aloguinsan',
      'molobolo-spring-tuburan',
      'maravilla-beach-tabuelan',
    ],
    quickFacts: [
      { label: 'Coastline', value: 'Tañon Strait (sunset-facing)' },
      { label: 'Pacing', value: 'Split South-West vs. North-West' },
      { label: 'Best light', value: 'Mid-morning rivers, late-day coves' },
      { label: 'Return buffer', value: 'Leave before dusk if commuting' },
    ],
    verifyTodos: [
      'TODO: verify current Hermit’s Cove, Hidden Beach, and Molobolo Spring environmental/cottage fees',
      'TODO: verify whether Bojo River Cruise currently requires advance slot booking on weekends',
    ],
    sections: [
      {
        heading: 'Why West Cebu feels slower and quieter',
        paragraphs: [
          'The western flank of Cebu receives a fraction of the tour-van traffic flowing toward Oslob and Moalboal. That means calmer mangrove channels, wide golden sunsets over Negros Island, and noticeably more relaxed pacing—at the cost of thinner public bus frequency late in the afternoon.',
        ],
      },
      {
        heading: 'Two smart single-day West Cebu clusters',
        paragraphs: [
          'Aloguinsan (southwest) and Tuburan/Tabuelan (northwest) sit far enough apart that trying to hit both in one day turns into a highway sprint. Pick one cluster per trip.',
        ],
        bullets: [
          'Aloguinsan eco-cove day: Pair a morning Bojo River Cruise with an afternoon swim and sunset watch at Hermit’s Cove or Hidden Beach.',
          'Tuburan–Tabuelan day: Cool off first at freshwater Molobolo Spring before heading north along the coast to catch open shoreline light at Maravilla Beach.',
        ],
        spotLinks: [
          { spotId: 'bojo-river-aloguinsan', note: 'Guided community-run paddle through emerald mangrove channels.' },
          { spotId: 'hermits-cove-aloguinsan', note: 'Compact cove reached via descending coastal steps—carry light bags.' },
          { spotId: 'molobolo-spring-tuburan', note: 'Cold freshwater spring pools great for beating peak midday heat.' },
          { spotId: 'maravilla-beach-tabuelan', note: 'Relaxed sunset stretch along the northern west coast.' },
        ],
      },
      {
        heading: 'Commute & safety notes along remote coves',
        paragraphs: [
          'Cell coverage drops quickly near Hermit’s Cove and Hidden Beach. Pre-arrange your habal-habal pickup time back to the town center or highway before descending to the shore, bring drinking water and snacks, and plan to be back on a main highway before dark if commuting.',
        ],
      },
    ],
  },
  {
    slug: 'dalaguete-highlands-osmena-kandungaw',
    title: 'Dalaguete Highlands Guide: Osmeña Peak vs. Kandungaw Peak Ridge Tips',
    shortTitle: 'Osmeña vs. Kandungaw Peak Guide',
    excerpt:
      'Compare hike effort, sunrise logistics, wind exposure, and combining Dalaguete’s vegetable-terrace ridges with a Southeast Cebu coastal return.',
    category: 'Routes & Transit',
    readTimeMin: 5,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['south'],
    relatedSpotIds: ['osmena-peak', 'kandungaw-peak', 'boljoon-patrocinio-church', 'carcar-heritage-rotunda'],
    quickFacts: [
      { label: 'Jump-off town', value: 'Dalaguete (Southeast Cebu)' },
      { label: 'Trail difficulty', value: 'Easy–moderate short ridge climbs' },
      { label: 'Best window', value: '5:30–8:30 AM before clouds build' },
      { label: 'Pack list', value: 'Windbreaker, grip shoes, headlamp' },
    ],
    verifyTodos: [
      'TODO: verify current registration/environmental and mandatory local guide fees for Osmeña Peak and Kandungaw Peak',
      'TODO: verify current habal-habal rates from Dalaguete highway junction to Mantalongon market/trailhead',
    ],
    sections: [
      {
        heading: 'Osmeña Peak vs. Kandungaw Peak: which ridge suits your day?',
        paragraphs: [
          'Both peaks crown Dalaguete’s cool highland spine in southern Cebu, surrounded by layered limestone ridges and vegetable farms. Osmeña Peak is the shorter, more accessible hike with wide panoramic sweeps toward both coasts, making it popular for sunrise visits and first-time hikers.',
          'Kandungaw Peak feels wilder and quieter with more exposed limestone scrambles and dramatic narrow ridge silhouettes—ideal if you want fewer crowds and enjoy slightly steeper footing.',
        ],
        spotLinks: [
          { spotId: 'osmena-peak', note: 'Quick, iconic summit walk—start early before midday cloud cover.' },
          { spotId: 'kandungaw-peak', note: 'Steeper, quieter ridge alternative with exposed rock viewpoints.' },
        ],
      },
      {
        heading: 'Timing sunrise and beating highland fog',
        paragraphs: [
          'Clouds routinely gather across Dalaguete’s peaks before mid-morning, particularly outside dry summer months. Leaving Cebu City on an ultra-early bus (or staying overnight in Dalaguete or Alcoy) gives you crisp early light and cool hiking temperatures.',
          'After descending, reward yourself with a relaxed coastal drive south to Boljoon Patrocinio de Maria Church or back north past Carcar City.',
        ],
      },
      {
        heading: 'Gear & safety on limestone trails',
        paragraphs: [
          'Even though both hikes are relatively short, wet limestone becomes remarkably slippery—skip smooth-soled lifestyle sneakers and wear shoes with real tread. Bring a light windbreaker (summit breezes feel chilly right after dawn), water, and small cash for local trail registration desks.',
        ],
      },
    ],
  },
  {
    slug: 'golden-hour-viewpoints-cebu',
    title: 'Golden Hour & Sunset Viewpoints Across Cebu: Where to Catch Best Light',
    shortTitle: 'Best Sunset & Sunrise Spots',
    excerpt:
      'Pick the right coast and ridge for sunrise vs. sunset light—from Busay city overlooks and CCLEX bayside to west-facing beaches in Moalboal and Cordova.',
    category: 'Budgets & Planning',
    readTimeMin: 5,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['metro-cebu', 'busay-tch', 'mactan', 'south', 'west', 'islands'],
    relatedSpotIds: [
      'tops-lookout',
      'la-vie-in-the-sky',
      'cclex-srp-viewpoint',
      'ten-thousand-roses',
      'panagsama-beach-moalboal',
      'white-beach-moalboal',
      'maravilla-beach-tabuelan',
      'bantayan-kota-beach',
    ],
    quickFacts: [
      { label: 'East/highland', value: 'Best for sunrise & city lights' },
      { label: 'West coast', value: 'Direct sea-horizon sunsets' },
      { label: 'Arrive buffer', value: '30–45 mins before sunset peak' },
      { label: 'Afterglow rule', value: 'Stay 20 mins past horizon dip' },
    ],
    verifyTodos: [
      'TODO: verify current sunset-hour entry queue expectations and evening closing times for TOPS and 10,000 Roses',
    ],
    sections: [
      {
        heading: 'Match your coast to sunrise vs. sunset',
        paragraphs: [
          'Cebu runs north-to-south like a long spine, which makes golden-hour planning simple once you check a map: the eastern ridges and coast catch sunrise glowing off Bohol and Mactan, while the western coast (Moalboal, Aloguinsan, Tuburan, Tabuelan) watches the sun drop cleanly into the Tañon Strait.',
        ],
      },
      {
        heading: 'Top effortless sunset picks by zone',
        paragraphs: [
          'Below are four reliable spots across Metro Cebu, Busay, Cordova, and the west coast where sunset and blue hour pay off without complicated logistics.',
        ],
        bullets: [
          'Metro Cebu: SRP Bayside & CCLEX Sunset Strip gives an unobstructed bridge skyline without leaving town.',
          'Busay & TCH: TOPS Lookout and La Vie in the Sky deliver blue-hour color transitioning directly into Metro Cebu city lights.',
          'Mactan & Cordova: 10,000 Roses Cafe & Cordova Pier lights up nicely right after dusk across the bay toward Cebu City.',
          'South & West coasts: Panagsama Beach, White Beach (Basdaku), and Maravilla Beach offer direct horizon sunsets right from the sand.',
        ],
        spotLinks: [
          { spotId: 'cclex-srp-viewpoint', note: 'Free bayside promenade—great breezy pre-dinner stop.' },
          { spotId: 'tops-lookout', note: 'Arrive 45 minutes early on weekends for front-rail space.' },
          { spotId: 'white-beach-moalboal', note: 'Broad west-facing sandy beach with vivid afternoon skies.' },
          { spotId: 'ten-thousand-roses', note: 'Best right around blue hour as the LED field switches on.' },
        ],
      },
      {
        heading: 'Logistics after the sun drops',
        paragraphs: [
          'Remember that rural transport tapers off quickly right after sunset. If you are catching golden hour up in Busay, out in Cordova, or along West Cebu beaches without your own wheels, confirm how you will get back before the sky turns completely dark.',
        ],
      },
    ],
  },
  {
    slug: 'cebu-first-timers-3-day-itinerary',
    title: 'First-Timer’s 3-Day Cebu Itinerary: City Heritage, Ridge Views & One Major Escape',
    shortTitle: '3-Day First-Timer Cebu Plan',
    excerpt:
      'A balanced, zero-burnout blueprint combining Metro Cebu culture, a Busay golden-hour evening, and your choice of South Cebu canyons or a northern coast escape.',
    category: 'Budgets & Planning',
    readTimeMin: 6,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['metro-cebu', 'busay-tch', 'mactan', 'south', 'north'],
    relatedSpotIds: [
      'magellans-cross',
      'basilica-santo-nino',
      'fort-san-pedro',
      'it-park-sugbo-mercado',
      'tops-lookout',
      'temple-of-leah',
      'mactan-shrine',
      'kawasan-falls',
      'panagsama-beach-moalboal',
      'sogod-coast-stops',
    ],
    quickFacts: [
      { label: 'Ideal pace', value: '1 city day + 1 ridge + 1 day loop' },
      { label: 'Best base', value: 'IT Park or Cebu Business Park' },
      { label: 'Flight buffer', value: 'Save Mactan stops for departure day' },
      { label: 'Transit mix', value: 'Ride-hail, shuttle & Ceres bus' },
    ],
    verifyTodos: [
      'TODO: verify current airport-to-IT Park MyBus/taxi travel time estimates during peak hours',
    ],
    sections: [
      {
        heading: 'Day 1: Downtown heritage + IT Park night market',
        paragraphs: [
          'Keep Day 1 compact and jet-lag friendly. Explore Magellan’s Cross, Basilica Minore del Santo Niño, and Fort San Pedro in the morning before escaping heat at a cafe. Late afternoon, stroll SRP Bayside or head straight into Cebu IT Park and Sugbo Mercado for dinner.',
        ],
        spotLinks: [
          { spotId: 'magellans-cross', note: 'Iconic quick first-morning stop paired with the Basilica.' },
          { spotId: 'it-park-sugbo-mercado', note: 'Easy, safe home base with transit connections toward Busay.' },
        ],
      },
      {
        heading: 'Day 2: Busay ridge afternoon & sunset city views',
        paragraphs: [
          'Sleep in slightly, grab late coffee, and head up Veteran’s Drive from IT Park or JY Square mid-afternoon. Pair Temple of Leah or Sirao Garden while daylight holds, then watch sunset and night lights from TOPS Lookout.',
        ],
        spotLinks: [
          { spotId: 'temple-of-leah', note: 'Strong hillside panoramas best visited before late fog.' },
          { spotId: 'tops-lookout', note: 'Signature panoramic view across Cebu City and Mactan.' },
        ],
      },
      {
        heading: 'Day 3: Pick ONE major coastal/nature escape (no doubling up)',
        paragraphs: [
          'Resist the temptation to chase both northern islands and southern waterfalls on a 3-day trip. Pick the single corridor that fits your energy and departure flight time.',
        ],
        bullets: [
          'Option A (Classic South): Early bus to Moalboal for Panagsama Beach sardine run and/or Badian’s Kawasan Falls.',
          'Option B (Easy Mactan wrap-up): If flying out late afternoon, stick near Mactan Shrine and coastal lunch spots to dodge bridge traffic.',
          'Option C (Relaxed North drive): Rent wheels for an unhurried coastal cruise past Sogod Coastal Highway Overlooks and northern beaches.',
        ],
        spotLinks: [
          { spotId: 'kawasan-falls', note: 'Best started early—leave a full day buffer from flight departure.' },
          { spotId: 'mactan-shrine', note: 'Ideal low-stress final stop close to MCIA airport.' },
          { spotId: 'sogod-coast-stops', note: 'Scenic northern stretch with far less tour-bus pressure.' },
        ],
      },
    ],
  },
];
