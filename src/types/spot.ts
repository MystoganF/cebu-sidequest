import { z } from 'zod';

const HttpUrlSchema = z.string().refine(
  (val) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  },
  { message: 'Must be a valid http or https URL' }
);

const LocalImagePathSchema = z
  .string()
  .regex(/^\/images\/[a-z0-9/_-]+\.(webp|jpg|jpeg|png)$/i, {
    message: 'localImage must be a safe relative path under /images/',
  });

export const CebuZoneSchema = z.enum([
  'metro-cebu',
  'busay-tch',
  'mactan',
  'south',
  'north',
  'west',
  'islands',
]);

export const SpotCategorySchema = z.enum([
  'cafe',
  'beach',
  'mountain',
  'viewpoint',
  'heritage',
  'food-trip',
  'nature',
  'nightlife',
  'activity',
]);

export const SpotVibeSchema = z.enum([
  'chill',
  'scenic',
  'romantic',
  'adventurous',
  'aesthetic',
  'crowded-lively',
  'quiet',
]);

export const GroupFitSchema = z.enum(['solo', 'couple', 'barkada', 'family']);

export const BudgetTierSchema = z.enum(['free', 'budget', 'mid', 'splurge']);

export const TranspoAccessSchema = z.enum([
  'commute-easy',
  'commute-transfer',
  'motorcycle-friendly',
  'car-recommended',
  'boat-needed',
]);

export const BestTimeSchema = z.enum([
  'sunrise',
  'morning',
  'afternoon',
  'sunset',
  'night',
  'anytime',
]);

export const WeatherFitSchema = z.enum(['rain-friendly', 'best-dry', 'mixed']);

export const SpotStatusSchema = z.enum([
  'active',
  'temporarily-closed',
  'needs-recheck',
]);

export const LaagSpotSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(2),
  zone: CebuZoneSchema,
  municipality: z.string().min(2),
  categories: z.array(SpotCategorySchema).min(1),
  vibes: z.array(SpotVibeSchema).min(1),
  groupFit: z.array(GroupFitSchema).min(1),
  budgetTier: BudgetTierSchema,
  budgetNote: z.string().min(2),
  transpoAccess: z.array(TranspoAccessSchema).min(1),
  roadNote: z.string().optional(),
  bestTime: z.array(BestTimeSchema).min(1),
  durationRange: z.string().min(2),
  weatherFit: WeatherFitSchema,
  coords: z.object({
    lat: z.number().min(9.3).max(11.6),
    lng: z.number().min(123.2).max(124.7),
  }),
  googleMapsUrl: HttpUrlSchema,
  highlights: z.array(z.string().min(2)).min(1),
  practicalTips: z.array(z.string().min(2)).min(1),
  // Image priority: localImage -> wikiImages.json -> Field-Guide Card
  localImage: LocalImagePathSchema.optional(),
  photoCredit: z.string().optional(),
  wikiTitle: z.string().optional(),
  commonsFile: z.string().optional(),
  status: SpotStatusSchema,
  lastVerified: z.string().regex(/^\d{4}-\d{2}$/),
  // Optional future affiliate link fields (unused until real partner URLs are added)
  bookingUrl: z
    .string()
    .refine(
      (val) => {
        try {
          return new URL(val).protocol === 'https:';
        } catch {
          return false;
        }
      },
      { message: 'bookingUrl must be a valid https URL' }
    )
    .optional(),
  affiliateLabel: z.string().min(2).max(60).optional(),
});

export const WikiImageEntrySchema = z.object({
  url: HttpUrlSchema,
  artist: z.string().min(1),
  license: z.string().min(1),
  licenseUrl: HttpUrlSchema.optional(),
  sourcePage: HttpUrlSchema,
});

export const ElevationEntrySchema = z.object({
  elevationM: z.number(),
  fetchedAt: z.string(),
});

export const EssentialKindSchema = z.enum([
  'fuel',
  'atm',
  'pharmacy',
  'clinic',
  'convenience',
]);

export const EssentialPinSchema = z.object({
  kind: EssentialKindSchema,
  name: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
  distanceKm: z.number().nonnegative(),
});

export const HolidayEntrySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  localName: z.string().min(1),
  name: z.string().min(1),
  note: z.string().optional(),
});

export const WikiImageMapSchema = z.record(z.string(), WikiImageEntrySchema);
export const ElevationMapSchema = z.record(z.string(), ElevationEntrySchema);
export const EssentialsMapSchema = z.record(z.string(), z.array(EssentialPinSchema));

export type CebuZone = z.infer<typeof CebuZoneSchema>;
export type SpotCategory = z.infer<typeof SpotCategorySchema>;
export type SpotVibe = z.infer<typeof SpotVibeSchema>;
export type GroupFit = z.infer<typeof GroupFitSchema>;
export type BudgetTier = z.infer<typeof BudgetTierSchema>;
export type TranspoAccess = z.infer<typeof TranspoAccessSchema>;
export type BestTime = z.infer<typeof BestTimeSchema>;
export type WeatherFit = z.infer<typeof WeatherFitSchema>;
export type SpotStatus = z.infer<typeof SpotStatusSchema>;
export type LaagSpot = z.infer<typeof LaagSpotSchema>;
export type WikiImageEntry = z.infer<typeof WikiImageEntrySchema>;
export type ElevationEntry = z.infer<typeof ElevationEntrySchema>;
export type EssentialKind = z.infer<typeof EssentialKindSchema>;
export type EssentialPin = z.infer<typeof EssentialPinSchema>;
export type HolidayEntry = z.infer<typeof HolidayEntrySchema>;

export interface EnrichedLaagSpot extends LaagSpot {
  wikiImage?: WikiImageEntry;
  elevationM?: number;
  essentials?: EssentialPin[];
}