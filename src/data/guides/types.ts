import type { CebuZone } from '@/types/spot';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  spotLinks?: Array<{ spotId: string; note: string }>;
}

export interface TravelGuide {
  slug: string;
  title: string;
  shortTitle: string;
  excerpt: string;
  category: 'Routes & Transit' | 'Budgets & Planning' | 'Islands & Ferries' | 'Seasonal & Safety';
  readTimeMin: number;
  publishedDate: string;
  updatedDate: string;
  lastVerified: string;
  zones: CebuZone[];
  relatedSpotIds: string[];
  sections: GuideSection[];
  quickFacts: Array<{ label: string; value: string }>;
  // Concrete fares, schedules, or entrance fees that need owner fact-checking before launch
  verifyTodos: string[];
  // Optional future affiliate link fields (unused until real partner URLs are added)
  bookingUrl?: string;
  affiliateLabel?: string;
}
