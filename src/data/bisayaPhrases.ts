export interface GlossaryEntry {
  term: string;
  aliases?: readonly string[];
  meaning: string;
}

export type PhraseCategory = 'Transit' | 'Price & Food' | 'Polite' | 'Emergency';

export interface BisayaPhrase {
  bisaya: string;
  pronunciation: string;
  english: string;
  context: string;
  usageHint: string;
  category: PhraseCategory;
}

export const GLOSSARY_TERMS: readonly GlossaryEntry[] = [
  {
    term: 'habal-habal',
    meaning:
      'Motorcycle taxi commonly used for steep mountain ridges, trailheads, and rural stretches where jeepneys rarely reach. Agree on the fare before riding.',
  },
  {
    term: 'pakyaw',
    meaning:
      'Chartering an entire tricycle, multicab, van, or pump boat exclusively for your group rather than paying per seat.',
  },
  {
    term: 'barkada',
    meaning:
      'A close group of friends—often used for group-friendly cafes, cottages, and boat rentals.',
  },
  {
    term: 'RoRo',
    meaning:
      'Roll-on/Roll-off car ferry used on crossings like Hagnaya to Santa Fe (Bantayan) and Danao to Camotes.',
  },
  {
    term: 'habagat',
    meaning:
      'Southwest monsoon (typically June–October), bringing warmer humid winds and occasional rough western-coast swells.',
  },
  {
    term: 'amihan',
    meaning:
      'Northeast monsoon (typically November–February), bringing cooler air and brisk eastern-coast breezes.',
  },
  {
    term: 'sari-sari',
    meaning:
      'Small neighborhood convenience stall—usually cash-only, great for bottled water and basic snacks in rural towns.',
  },
  {
    term: 'barangay',
    meaning:
      'The smallest local administrative district in the Philippines; rural waterfalls and coves often collect entrance fees at the barangay desk.',
  },
];

export const SURVIVAL_PHRASES: readonly BisayaPhrase[] = [
  {
    bisaya: 'Lugar lang.',
    pronunciation: 'loo-GAHR lahng',
    english: 'Pull over here, please.',
    context: 'Jeepneys, modern buses & multicabs',
    usageHint: 'Say clearly when approaching your stop—tap the ceiling or handbar if noisy.',
    category: 'Transit',
  },
  {
    bisaya: 'Asa padulong?',
    pronunciation: 'AH-sah pah-doo-LOHNG',
    english: 'Where is this headed?',
    context: 'Confirming a bus or jeepney route',
    usageHint: 'Ask the conductor or driver before boarding at terminals or roadside stops.',
    category: 'Transit',
  },
  {
    bisaya: 'Pila ang plete padulong dinhi?',
    pronunciation: 'PEE-lah ahng PLEH-teh pah-doo-LOHNG deen-hee',
    english: 'How much is the fare to get here?',
    context: 'Tricycles, habal-habal & buses',
    usageHint: 'Show the place name on your phone and agree on the rate before riding.',
    category: 'Transit',
  },
  {
    bisaya: 'Tagpila ni?',
    pronunciation: 'tahg-PEE-lah nee',
    english: 'How much is this?',
    context: 'Markets, food stalls & entrance gates',
    usageHint: 'Point to the item or snack; keep small PHP 20/50/100 bills handy.',
    category: 'Price & Food',
  },
  {
    bisaya: 'Tubig, palihug.',
    pronunciation: 'TOO-big pah-LEE-hoog',
    english: 'Water, please.',
    context: 'Carenderias, cafes & sari-sari stalls',
    usageHint: 'Ask for "bugnaw" (cold) if you want chilled bottled water after a hike.',
    category: 'Price & Food',
  },
  {
    bisaya: 'Maayong buntag / hapon.',
    pronunciation: 'mah-AH-yohng BOON-tahg / HAH-pohn',
    english: 'Good morning / Good afternoon.',
    context: 'Greeting guides, locals & drivers',
    usageHint: 'A warm greeting before asking for directions goes a long way in rural towns.',
    category: 'Polite',
  },
  {
    bisaya: 'Salamat kaayo.',
    pronunciation: 'sah-LAH-maht kah-AH-yoh',
    english: 'Thank you very much.',
    context: 'Anywhere',
    usageHint: 'Add "Bai" or "Ma\'am/Sir" casually for friendly everyday warmth.',
    category: 'Polite',
  },
  {
    bisaya: 'Palihug, tabang.',
    pronunciation: 'pah-LEE-hoog TAH-bahng',
    english: 'Please help.',
    context: 'Urgent assistance or medical/road issues',
    usageHint: 'Use when flagging down barangay officials, police, or clinic staff.',
    category: 'Emergency',
  },
  {
    bisaya: 'Asa ang pinakaduol nga clinic / pharmacy?',
    pronunciation: 'AH-sah ahng pee-nah-kah-DOO-ohl ngah clinic',
    english: 'Where is the nearest clinic / pharmacy?',
    context: 'Health or trail-scrape emergencies',
    usageHint: 'Pairs well with the Nearby Essentials list inside each spot page.',
    category: 'Emergency',
  },
];
