import type { TravelGuide } from './types';

export const guidesPart1: TravelGuide[] = [
  {
    slug: 'it-park-to-busay-tch-commute-guide',
    title: 'IT Park to Busay & Transcentral Highway: Commute, Habal-Habal & Scooter Guide',
    shortTitle: 'IT Park to Busay & TCH Guide',
    excerpt:
      'How to get from Cebu IT Park or JY Square up to TOPS, Temple of Leah, Sirao, and Balamban without overpaying or getting caught in ridge fog.',
    category: 'Routes & Transit',
    readTimeMin: 6,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['metro-cebu', 'busay-tch'],
    relatedSpotIds: [
      'it-park-sugbo-mercado',
      'tops-lookout',
      'temple-of-leah',
      'sirao-garden',
      'mountain-view-park',
      'la-vie-in-the-sky',
      'buwakan-ni-alejandra',
      'west-35-balamban',
    ],
    quickFacts: [
      { label: 'Starting hub', value: 'IT Park or JY Square (Lahug)' },
      { label: 'Best window', value: '5:30–8:00 AM or 4:00–7:00 PM' },
      { label: 'Ideal duration', value: 'Half day (4–6 hrs)' },
      { label: 'Weather sensitivity', value: 'High (fog & slick hairpins)' },
    ],
    verifyTodos: [
      'TODO: verify current TOPS shuttle round-trip fare and boarding bay at IT Park',
      'TODO: verify current habal-habal negotiated rates from JY Square to Sirao and Temple of Leah',
      'TODO: verify current entrance fees for TOPS, Temple of Leah, Sirao Garden, and Buwakan ni Alejandra',
    ],
    sections: [
      {
        heading: 'Choosing your jump-off point: IT Park vs. JY Square',
        paragraphs: [
          'Every upland trip north of Cebu City funnels up Veteran’s Drive through Lahug. If you are staying near IT Park, check whether the direct shuttle service to TOPS Lookout is running before hailing a motorcycle rider—it saves negotiating fares and handles groups or rainy afternoons comfortably.',
          'For multi-stop hops across Temple of Leah, Sirao Pictorial Garden, and Mountain View Nature’s Park, JY Square in Lahug remains the classic transfer hub where local habal-habal riders wait throughout the day. Confirm whether a quoted rate is one-way or includes waiting time before climbing on.',
        ],
      },
      {
        heading: 'Structuring the Busay ridge cluster without backtracking',
        paragraphs: [
          'The lower Busay stops sit fairly close together along branching ridge roads, whereas Balamban destinations lie noticeably farther west along the Transcentral Highway (TCH). Treat lower Busay as a relaxed 4-to-5-hour loop and only push to Balamban if you start early with your own scooter, car, or chartered ride.',
        ],
        bullets: [
          'Stop 1 (Mid-afternoon): Start farthest out at Sirao Pictorial Garden while daylight is still crisp for mountain views.',
          'Stop 2 (Late afternoon): Drop back toward Temple of Leah and adjacent viewpoints along the ridge.',
          'Stop 3 (Golden hour into night): Finish at TOPS Lookout or La Vie in the Sky once Cebu City lights flicker on below.',
          'Balamban add-on: Push onward along TCH to Buwakan ni Alejandra or West 35 Eco Mountain Resort only if you leave Lahug before mid-morning.',
        ],
        spotLinks: [
          { spotId: 'sirao-garden', note: 'Best visited before thick afternoon clouds settle on the hillside.' },
          { spotId: 'temple-of-leah', note: 'Steep driveway entrance; park carefully if riding two-up.' },
          { spotId: 'tops-lookout', note: 'Strong sunset-to-night views overlooking Metro Cebu and Mactan.' },
          { spotId: 'buwakan-ni-alejandra', note: 'Located farther along TCH in Balamban—plan extra fuel and time.' },
        ],
      },
      {
        heading: 'Habal-habal vs. rented scooter vs. car',
        paragraphs: [
          'Solo travelers who are uncomfortable riding steep switchbacks should stick with a shuttle or an experienced habal-habal driver familiar with the blind hairpins above JY Square. Agree clearly on return pickup timing because signal can dip near shaded bends after sunset.',
          'Experienced riders renting a 125cc–160cc scooter get the best flexibility along TCH toward Balamban. Check both front and rear brake pads, headlight aim, and tire tread before leaving the city—downhill descents back into Lahug expose faded brakes quickly.',
          'Cars handle rain and group comfort easily, though parking tightens sharply on weekend evenings near TOPS and Temple of Leah. Carry cash for parking attendants and roadside coffee stops.',
        ],
      },
      {
        heading: 'Realistic budget planning & weather prep',
        paragraphs: [
          'Lower Busay stays firmly in the budget-to-mid-range bracket if you combine modest entrance fees with street snacks or coffee. Costs climb primarily when adding chartered round-trip habal-habal wait fees, private car rental, or sit-down terrace dining at La Vie in the Sky or West 35.',
          'Temperatures drop noticeably compared with IT Park, especially after rain or past 6:00 PM. Pack a light windbreaker, bring small bills for entrance gates and parking, and check live rain chance before committing to an open ridge run.',
        ],
      },
    ],
  },
  {
    slug: 'south-cebu-loop-budget-bus-guide',
    title: 'South Cebu Loop by Ceres Bus: Realistic Pacing, Corridors & Budget Guide',
    shortTitle: 'South Cebu Bus Loop Guide',
    excerpt:
      'Stop cramming all of South Cebu into one exhausting day. Understand the two bus corridors from CSBT, realistic stops per day, and where cash runs thin.',
    category: 'Routes & Transit',
    readTimeMin: 7,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['south', 'metro-cebu'],
    relatedSpotIds: [
      'carcar-heritage-rotunda',
      'simala-shrine',
      'boljoon-patrocinio-church',
      'osmena-peak',
      'kawasan-falls',
      'panagsama-beach-moalboal',
      'aguinid-falls',
      'inambakan-falls',
      'tumalog-falls',
    ],
    quickFacts: [
      { label: 'Main terminal', value: 'Cebu South Bus Terminal (CSBT)' },
      { label: 'Corridors', value: 'Barili (West) & Oslob (East)' },
      { label: 'Ideal duration', value: '2–3 days (overnight recommended)' },
      { label: 'Cash advice', value: 'Withdraw in Carcar or Moalboal' },
    ],
    verifyTodos: [
      'TODO: verify current Ceres bus air-con vs. non-air-con fares from CSBT to Moalboal, Badian, Dalaguete, and Oslob',
      'TODO: verify current local environmental/guide fees at Kawasan Falls, Inambakan Falls, Aguinid Falls, and Tumalog Falls',
    ],
    sections: [
      {
        heading: 'The two highway corridors south of Carcar',
        paragraphs: [
          'South Cebu splits cleanly right after Carcar City. One Ceres bus corridor drops southwest through Barili toward Moalboal and Badian (home to Panagsama Beach, White Beach, and Kawasan Falls). The other tracks the southeast coast through Sibonga, Dalaguete, Boljoon, and Oslob (connecting Simala Shrine, Osmeña Peak, Tumalog Falls, and Sumilon jump-offs).',
          'Both highways eventually meet near Samboan and Santander at the southern tip, forming the classic South Cebu loop. Buses run frequently throughout daylight hours, making point-to-point commuting straightforward without booking a private van.',
        ],
      },
      {
        heading: 'A realistic 2-day or 3-day bus itinerary',
        paragraphs: [
          'Many first-time visitors underestimate coastal highway speeds and try to hit Oslob, Kawasan, and Moalboal in 12 hours. Give yourself at least one overnight in Moalboal or Oslob so you arrive at waterfalls early before tour vans crowd the pools.',
        ],
        bullets: [
          'Day 1 (West corridor): Early bus from CSBT → quick Carcar heritage/market stop → Moalboal (Panagsama sardine run & sunset).',
          'Day 2 (Southwest canyons): Morning hop south to Badian for Kawasan Falls → continue down to Ginatilan or Samboan for Inambakan or Aguinid Falls if energy holds.',
          'Day 3 (East return): Round the southern tip toward Oslob (Tumalog Falls) → coastal heritage stop at Boljoon Patrocinio de Maria Church → optional detour up to Osmeña Peak in Dalaguete or Simala Shrine in Sibonga → bus north to Cebu City.',
        ],
        spotLinks: [
          { spotId: 'carcar-heritage-rotunda', note: 'Smart breakfast/snack stop right where the north-south highways fork.' },
          { spotId: 'panagsama-beach-moalboal', note: 'Easy overnight base with walkable dining and shore reef access.' },
          { spotId: 'kawasan-falls', note: 'Arrive before 8:00 AM for quieter pools and better light.' },
          { spotId: 'boljoon-patrocinio-church', note: 'Calm coastal heritage pause right along the southeast bus highway.' },
        ],
      },
      {
        heading: 'Where money actually goes on a South Cebu trip',
        paragraphs: [
          'Public bus transport stays very affordable relative to van charters, especially if you travel light with one backpack. The biggest budget swings come from mandatory local guide fees at waterfalls, canyoneering packages in Badian, and short tricycle or habal-habal transfers from highway junctions up to trailheads.',
          'Keep crisp small bills handy—conductors, tricycle drivers, and barangay registration desks rarely break large notes early in the morning. Withdraw enough cash in Cebu City, Carcar, or Moalboal before heading into smaller towns like Ginatilan or Samboan.',
        ],
      },
      {
        heading: 'Timing, rain checks, and luggage tips',
        paragraphs: [
          'Start at CSBT before 5:30 AM on weekends to slip past southern metro congestion through Talisay and Minglanilla. During heavy rain, rivers in Badian, Ginatilan, and Samboan can turn muddy or close temporarily for safety—always build a dry backup stop like Simala Shrine or Carcar’s heritage block into your plan.',
        ],
      },
    ],
  },
  {
    slug: 'bantayan-vs-malapascua-ferry-breakdown',
    title: 'Bantayan vs. Malapascua: Ferry Ports, Transfer Times & Which Island Fits You',
    shortTitle: 'Bantayan vs. Malapascua Guide',
    excerpt:
      'A practical side-by-side breakdown of Hagnaya vs. Maya port logistics, beach character, crowds, and weather windows to pick the right northern island.',
    category: 'Islands & Ferries',
    readTimeMin: 6,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['north', 'islands'],
    relatedSpotIds: [
      'bantayan-kota-beach',
      'virgin-island-bantayan',
      'malapascua-bounty-beach',
      'maya-port-daanbantayan',
      'san-remigio-lapyahan',
    ],
    quickFacts: [
      { label: 'Bantayan port', value: 'Hagnaya Port (San Remigio) → Santa Fe' },
      { label: 'Malapascua port', value: 'Maya Port (Daanbantayan)' },
      { label: 'Recommended stay', value: 'At least 2 days / 1 night' },
      { label: 'Sea-state risk', value: 'Monsoon swells can halt sailings' },
    ],
    verifyTodos: [
      'TODO: verify current Hagnaya–Santa Fe RoRo ferry schedules, passenger fares, and terminal/environmental fees',
      'TODO: verify current Maya–Malapascua public pump-boat schedule, fare, and last afternoon departure cutoff',
      'TODO: verify current Virgin Island (Silion Island) landing/environmental fee',
    ],
    sections: [
      {
        heading: 'Getting there: Hagnaya Port vs. Maya Port',
        paragraphs: [
          'Both journeys begin at the Cebu North Bus Terminal near SM City Cebu and take several hours north depending on Mandaue and Liloan traffic. Departing on an early morning bus helps you connect cleanly with midday ferries and maximize daylight on the island.',
          'For Bantayan Island, buses pull right into Hagnaya Port in San Remigio, where larger RoRo ferries cross to Santa Fe—easier for travelers carrying rolling luggage or traveling with family. For Malapascua, buses run farther north to Maya Port in Daanbantayan, where smaller outrigger pump boats transfer passengers across the channel.',
        ],
        spotLinks: [
          { spotId: 'maya-port-daanbantayan', note: 'Jump-off shoreline for Malapascua—time arrival well before last boat.' },
          { spotId: 'san-remigio-lapyahan', note: 'Convenient mainland shoreline backup if ferries stall overnight.' },
        ],
      },
      {
        heading: 'Beach & trip personality comparison',
        paragraphs: [
          'Choose Bantayan if you want wide, walkable powder-white shorelines around Santa Fe, scooter-friendly island loops, lagoons, cafe-hopping, and easy day trips to Virgin Island. Its pace works equally well for couples, families, and groups.',
          'Choose Malapascua if your priority is diving, snorkeling, and a smaller village-island feel with no cars on sandy paths. Bounty Beach has a relaxed coastal rhythm, and days center on boats, coral reefs, and sunset drinks.',
        ],
        spotLinks: [
          { spotId: 'bantayan-kota-beach', note: 'Iconic sweeping sandbar in Santa Fe with shallow swimming water.' },
          { spotId: 'virgin-island-bantayan', note: 'Popular half-day boat hop from Santa Fe—visit early for calm water.' },
          { spotId: 'malapascua-bounty-beach', note: 'Walkable village beach hub anchored by dive shops and sunsets.' },
        ],
      },
      {
        heading: 'Cost structure & weather buffers',
        paragraphs: [
          'On paper, ferry rides are reasonable, but total island costs climb when adding terminal fees, local environmental fees, boat-sharing charters, and weekend resort rates. Splitting island-hopping boats among 3–4 travelers brings per-person cost down considerably.',
          'Always leave a flexible buffer before flying home from Mactan. Strong amihan winds or habagat gusts can trigger Coast Guard sailing suspensions at both Hagnaya and Maya with little advance notice.',
        ],
      },
    ],
  },
  {
    slug: 'camotes-weekend-itinerary-guide',
    title: 'Camotes Islands Weekend Itinerary: Port Strategy, Lake Danao & Coastal Stops',
    shortTitle: 'Camotes Weekend Itinerary',
    excerpt:
      'Plan a realistic 2-day escape to San Francisco, Camotes—covering port choices, scooter pacing between Santiago Bay and Lake Danao, and offline readiness.',
    category: 'Islands & Ferries',
    readTimeMin: 5,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['islands', 'north'],
    relatedSpotIds: ['camotes-santiago-bay', 'camotes-lake-danao'],
    quickFacts: [
      { label: 'Main jump-offs', value: 'Danao City Port (Consuelo) or Pier 1' },
      { label: 'Best duration', value: '2 days / 1 night (or 3 days relaxed)' },
      { label: 'On-island transit', value: 'Rented scooter or chartered tricycle' },
      { label: 'Signal note', value: 'Patchy away from town centers' },
    ],
    verifyTodos: [
      'TODO: verify current Danao–Consuelo RoRo and Pier 1 fastcraft schedules and passenger fares',
      'TODO: verify current daily scooter rental rate and Lake Danao Park entrance/activity fees',
    ],
    sections: [
      {
        heading: 'Picking your ferry departure port',
        paragraphs: [
          'Camotes sits east of mainland Cebu across the Camotes Sea. Most travelers cross via Danao City Port to Consuelo because RoRo sailings run more regularly and let you avoid downtown pier queues if you are already north of Mandaue. Fastcraft options from Cebu City Pier 1 save road travel when running—always verify live sailing schedules a day before departure.',
        ],
      },
      {
        heading: 'Simple 2-day pacing without rushing the island',
        paragraphs: [
          'The roads connecting Consuelo, Santiago Bay, and Lake Danao are scenic and relatively quiet, making Camotes comfortable for unhurried weekend loops.',
        ],
        bullets: [
          'Day 1: Catch a morning ferry → check in near Santiago Bay → swim and unwind along the wide shallow shoreline at golden hour.',
          'Day 2: Early ride inland to Lake Danao Park while light is soft and breezes stay cool → loop coastal viewpoints or town lunch → head back to Consuelo well ahead of your return ferry.',
        ],
        spotLinks: [
          { spotId: 'camotes-santiago-bay', note: 'Wide sandy crescent with low-tide flats and casual beachfront dining.' },
          { spotId: 'camotes-lake-danao', note: 'Quiet freshwater lake surrounded by hills—great break from salt and sun.' },
        ],
      },
      {
        heading: 'Practical prep for island roads and cash',
        paragraphs: [
          'Download offline maps before boarding the ferry and withdraw cash in Cebu City or Danao—ATMs on the islands are limited and occasionally offline. Fill up your scooter tank near main town junctions before exploring side roads, and pack sun protection plus a dry bag for unexpected rain squalls.',
        ],
      },
    ],
  },
  {
    slug: 'motorcycle-prep-and-cclex-rules',
    title: 'Motorcycle Ride Prep & CCLEX Rules for Cebu Road Trips',
    shortTitle: 'Motorcycle Prep & CCLEX Rules',
    excerpt:
      'Essential displacement rules for crossing CCLEX, pre-ride checks for Busay/TCH climbs, rain gear essentials, and highway pacing across Cebu.',
    category: 'Seasonal & Safety',
    readTimeMin: 6,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['metro-cebu', 'busay-tch', 'mactan'],
    relatedSpotIds: [
      'cclex-srp-viewpoint',
      'ten-thousand-roses',
      'tops-lookout',
      'buwakan-ni-alejandra',
      'west-35-balamban',
      'sogod-coast-stops',
    ],
    quickFacts: [
      { label: 'CCLEX check', value: 'Confirm current CC rules & RFID lane' },
      { label: 'Mountain key', value: 'Brake pads, tires & engine braking' },
      { label: 'Helmet standard', value: 'Full-face or ICC/PS-certified gear' },
      { label: 'Document check', value: 'Valid license + OR/CR copy always' },
    ],
    verifyTodos: [
      'TODO: verify current CCLEX motorcycle displacement limits (if any changes), toll fee, and RFID/cash lane rules',
      'TODO: verify current parking areas permitted around SRP Bayside for sunset viewing',
    ],
    sections: [
      {
        heading: 'Before crossing CCLEX between SRP and Cordova',
        paragraphs: [
          'The Cebu–Cordova Link Expressway (CCLEX) dramatically shortens rides between southern Cebu City and Cordova/Mactan, offering sweeping harbor views along the way. Because expressway toll policies, lane rules, and motorcycle engine-displacement thresholds can be updated by operators, double-check the latest CCLEX advisory before riding up to the toll plaza.',
          'Crosswinds on the main cable-stayed span can push lightweight bikes laterally—steady your throttle, avoid stopping on active shoulders for photos, and enjoy the views safely from the SRP bayside or Cordova pier once off the bridge.',
        ],
        spotLinks: [
          { spotId: 'cclex-srp-viewpoint', note: 'Safe mainland sunset vantage looking toward the bridge skyline.' },
          { spotId: 'ten-thousand-roses', note: 'Easy Cordova ride stop shortly after exiting the expressway.' },
        ],
      },
      {
        heading: 'Pre-ride safety checklist for Busay, TCH & coastal loops',
        paragraphs: [
          'Cebu’s mountain highways reward smooth riding and punish deferred maintenance. Spend five minutes inspecting your bike before heading up Lahug toward Balamban or down the south coast.',
        ],
        bullets: [
          'Check front and rear brake pad thickness and fluid level—long descents overheat tired brakes quickly.',
          'Inspect tire tread and pressure while tires are cold; wet concrete around mountain springs gets slick fast.',
          'Test headlights, brake lights, and turn signals in case mountain fog or dusk catches you before returning.',
          'Pack a compact rain poncho, microfiber cloth for visor fogging, power bank, and physical copies of OR/CR and license.',
        ],
      },
      {
        heading: 'Pacing and fuel planning outside Metro Cebu',
        paragraphs: [
          'Average speeds on Cebu provincial roads are slower than map apps imply because of town centers, tricycles, school zones, and narrow overtaking lanes. Plan around roughly 30–40 km/h real-world pacing on rural or mountain legs, top off fuel before leaving Danao, Carcar, Toledo, or Lahug, and avoid night riding along unlit highland curves.',
        ],
      },
    ],
  },
  {
    slug: 'rainy-season-vs-summer-cebu',
    title: 'Rainy Season vs. Summer in Cebu: Weather Windows, Monsoons & Backup Spots',
    shortTitle: 'Rainy vs. Summer in Cebu',
    excerpt:
      'Match your Cebu itinerary to amihan, dry summer, and habagat patterns—plus reliable rain-friendly spots whenever afternoon showers roll through.',
    category: 'Seasonal & Safety',
    readTimeMin: 6,
    publishedDate: '2026-12-30',
    updatedDate: '2026-12-30',
    lastVerified: '2026-12',
    zones: ['metro-cebu', 'busay-tch', 'south', 'west', 'islands'],
    relatedSpotIds: [
      'basilica-santo-nino',
      'yap-sandiego-house',
      'fort-san-pedro',
      'stamp-coffee-house',
      'simala-shrine',
      'kawasan-falls',
      'hermits-cove-aloguinsan',
    ],
    quickFacts: [
      { label: 'Driest window', value: 'March to May (hotter midday)' },
      { label: 'Cool & breezy', value: 'December to February (amihan)' },
      { label: 'Wetter afternoons', value: 'June to November (habagat)' },
      { label: 'Live check', value: 'Check Open-Meteo rain % per spot' },
    ],
    verifyTodos: [
      'TODO: confirm any seasonal closure notes for waterfalls or cave pools during peak habagat months',
    ],
    sections: [
      {
        heading: 'Understanding Cebu’s three practical travel moods',
        paragraphs: [
          'Cebu avoids the extreme rainfall spikes of some eastern Philippine islands, but wind direction still shapes day trips sharply. December through February brings the cooler amihan breeze—pleasant for hiking Osmeña Peak or walking heritage streets, though eastern island crossings can feel choppier.',
          'March through May brings the driest skies and clearest turquoise waterfall water, ideal for Bantayan, Malapascua, Moalboal, and West Cebu sunsets—just start outdoor climbs early to avoid intense midday heat. June through November brings habagat moisture: mornings often start sunny before localized thunderstorms roll across Busay, West Cebu, or South Cebu in the afternoon.',
        ],
      },
      {
        heading: 'Smart rainy-day swaps inside Metro & South Cebu',
        paragraphs: [
          'A sudden downpour does not ruin a Cebu day trip if you pivot away from exposed ridges, flash-flood canyons, and open pump boats toward indoor heritage or covered cafe stops.',
        ],
        bullets: [
          'Downtown heritage indoor/covered cluster: Yap-Sandiego Ancestral House, Basilica Minore del Santo Niño, and covered museum halls around Plaza Independencia.',
          'Slow afternoon coffee backup: Swap exposed Busay lookouts for neighborhood cafes like Stamp Coffee House when visibility drops.',
          'South Cebu wet pivot: Skip steep waterfall trails after heavy overnight rain and redirect to covered pilgrimage/heritage stops like Simala Shrine or Carcar’s market arcade.',
        ],
        spotLinks: [
          { spotId: 'yap-sandiego-house', note: 'Sheltered ancestral house stop right in downtown Cebu City.' },
          { spotId: 'stamp-coffee-house', note: 'Comfortable indoor break during afternoon city thunderstorms.' },
          { spotId: 'simala-shrine', note: 'Substantial covered walkways—dress modestly for entry.' },
        ],
      },
      {
        heading: 'Reading live signals before leaving town',
        paragraphs: [
          'Always glance at rain probability, wind gusts, and—if crossing to islands—wave height before committing to a long bus or ferry ride. Use the weather card inside each spot page on Cebu Sidequest, cross-check PAGASA advisories during tropical depressions, and never wade into canyon waterfalls while water is turning brown or rising.',
        ],
      },
    ],
  },
];
