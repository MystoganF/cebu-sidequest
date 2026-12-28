export interface GlossaryEntry {
  term: string;
  aliases?: readonly string[];
  meaning: string;
}

export interface BisayaPhrase {
  bisaya: string;
  pronunciation: string;
  english: string;
  context: string;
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
    bisaya: 'Tagpila ni?',
    pronunciation: 'tahg-PEE-lah nee',
    english: 'How much is this?',
    context: 'Markets, entrance gates, snacks',
  },
  {
    bisaya: 'Pila ang plete padulong dinhi?',
    pronunciation: 'PEE-lah ahng PLEH-teh pah-doo-LOHNG deen-hee',
    english: 'How much is the fare to get here?',
    context: 'Jeepneys, tricycles, habal-habal',
  },
  {
    bisaya: 'Lugar lang.',
    pronunciation: 'loo-GAHR lahng',
    english: 'Pull over here, please.',
    context: 'Getting off a jeepney or multicab',
  },
  {
    bisaya: 'Asa padulong?',
    pronunciation: 'AH-sah pah-doo-LOHNG',
    english: 'Where is this headed?',
    context: 'Confirming a bus or jeepney route',
  },
  {
    bisaya: 'Maayong buntag / hapon.',
    pronunciation: 'mah-AH-yohng BOON-tahg / HAH-pohn',
    english: 'Good morning / Good afternoon.',
    context: 'Greeting guides, locals, and drivers',
  },
  {
    bisaya: 'Salamat kaayo.',
    pronunciation: 'sah-LAH-maht kah-AH-yoh',
    english: 'Thank you very much.',
    context: 'Anywhere',
  },
];