import { allSpots } from './index';

export interface HeroSlide {
  id: string;
  spotId: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  credit: string;
  locationLabel: string;
}

export const heroSlides: readonly HeroSlide[] = [
  {
    id: 'slide-osmena',
    spotId: 'osmena-peak',
    eyebrow: 'South Cebu Highlands',
    title: 'Find your next Cebu sidequest.',
    subtitle: 'Curated ridges, coves, cafes, and heritage detours—sorted by transpo, weather, and budget.',
    image: '/images/hero/hero-01-osmena-peak.webp',
    credit: 'Doyyyyyj · CC BY-SA 4.0',
    locationLabel: 'Osmeña Peak, Dalaguete',
  },
  {
    id: 'slide-bantayan',
    spotId: 'bantayan-kota-beach',
    eyebrow: 'Northern Islands',
    title: 'Clear water, zero guesswork.',
    subtitle: 'Check live sea waves, ferry notes, and golden-hour timing before riding out.',
    image: '/images/hero/hero-02-bantayan-aerial.webp',
    credit: 'Kent Pelayo · Unsplash',
    locationLabel: 'Bantayan Island, Santa Fe',
  },
  {
    id: 'slide-kawasan',
    spotId: 'kawasan-falls',
    eyebrow: 'Waterfalls & Forest',
    title: 'Skip the endless scroll.',
    subtitle: `Filter ${allSpots.length} vetted stops across all seven Cebu zones or ask the AI matcher.`,
    image: '/images/hero/hero-03-kawasan-falls.webp',
    credit: 'MJ Tangonan · Unsplash',
    locationLabel: 'Kawasan Falls, Badian',
  },
  {
    id: 'slide-tops',
    spotId: 'tops-lookout',
    eyebrow: 'Busay & TCH Ridge',
    title: 'City lights from the ridge.',
    subtitle: 'Real road notes, elevation, and rain-friendly backups for late-afternoon runs.',
    image: '/images/hero/hero-04-tops-city-view.webp',
    credit: 'Jcninoo · CC BY 4.0',
    locationLabel: 'TOPS Lookout, Busay',
  },
];