import { useEffect } from 'react';
import { Link } from 'react-router';
import {
  Compass,
  Mail,
  Plus,
  ShieldCheck,
  FileText,
  Info,
  AlertCircle,
} from 'lucide-react';
import { SiteLayout } from '@/components/layout/SiteLayout';
import {
  CONTACT_EMAIL,
  SITE_NAME,
} from '@/config/site';
import { buildSuggestSpotUrl } from '@/lib/sidequest/reportLinks';
import { allSpots } from '@/data/spots';
import { applyDocumentMeta } from '@/lib/seo/meta';

export function AboutPage() {
  useEffect(() => {
    applyDocumentMeta({
      title: 'About Cebu Sidequest',
      description:
        `Who runs Cebu Sidequest, how we curate our ${allSpots.length} Cebu spots across 7 zones, and how VERIFIED YYYY-MM notes are checked.`,
      path: '/about',
    });
  }, []);

  return (
    <SiteLayout maxWidthClass="max-w-[860px]">
      <article className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
          <Info className="h-3.5 w-3.5" />
          About
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-[1.06] text-[var(--ink-primary)] sm:text-5xl">
          About {SITE_NAME}
        </h1>

        <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--ink-primary)]/90">
          <p>
            {SITE_NAME} is an independent Cebu field guide built to cut through scattered blog posts, outdated pins, and unrealistic one-day itineraries. Every spot in our directory is organized around practical real-world decisions: how you actually get there, what the road feels like, when light and weather cooperate, and roughly what budget tier to expect.
          </p>
          <p>
            We cover {allSpots.length} curated spots across seven zones—Metro Cebu, Busay &amp; Transcentral Highway, Mactan &amp; Olango, South Cebu, North Cebu, West Cebu, and Cebu’s offshore islands—paired with live Open-Meteo weather signals, interactive OpenFreeMap pins, local trip planning tools, and original long-form guides.
          </p>

          <h2 className="pt-4 font-serif text-3xl text-[var(--ink-primary)]">
            How we maintain VERIFIED YYYY-MM stamps
          </h2>
          <p>
            Each spot carries a <code>Verified YYYY-MM</code> month stamp indicating when its coordinates, access notes, status, and general budget tier were last reviewed against public maps, local advisories, and contributor reports. Because ferry schedules, local environmental fees, and road conditions shift quickly, we avoid hard-coding volatile peso prices as guarantees and encourage travelers to report updates directly.
          </p>

          <h2 className="pt-4 font-serif text-3xl text-[var(--ink-primary)]">
            Independent curation &amp; open corrections
          </h2>
          <p>
            Spotted a closed cafe, a wrong Google Maps pin, or a new environmental fee? Send a note through our{' '}
            <Link to="/contact" className="text-[var(--accent-primary)] underline">
              Contact page
            </Link>{' '}
            by email. Community updates keep this guide accurate for everyone exploring Cebu.
          </p>
        </div>
      </article>
    </SiteLayout>
  );
}

export function ContactPage() {
  useEffect(() => {
    applyDocumentMeta({
      title: 'Contact Cebu Sidequest',
      description:
        'Get in touch for spot corrections, new Cebu recommendations, partnership inquiries, or technical feedback.',
      path: '/contact',
    });
  }, []);

  const suggestUrl = buildSuggestSpotUrl();

  return (
    <SiteLayout maxWidthClass="max-w-[860px]">
      <article className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
          <Mail className="h-3.5 w-3.5" />
          Contact
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-[1.06] text-[var(--ink-primary)] sm:text-5xl">
          Contact &amp; Spot Updates
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-muted)]">
          Found an outdated road note, closed spot, or pin mistake? Reach out directly—we typically reply within 2 to 4 business days.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
            <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
              Direct Email
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-2 inline-flex items-center gap-2 text-base font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)]"
            >
              <Mail className="h-4 w-4 text-[var(--accent-primary)]" />
              {CONTACT_EMAIL}
            </a>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
              Best for general questions, privacy requests, editorial notes, or partnership inquiries.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
            <p className="font-mono text-[10px] tracking-[0.08em] text-[var(--accent-primary)] uppercase">
              Spot Suggestions &amp; Corrections
            </p>
            <div className="mt-2 flex flex-col gap-2">
              <a
                href={suggestUrl}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)]"
              >
                <Plus className="h-4 w-4 text-[var(--accent-primary)]" />
                Email a new Cebu spot suggestion
              </a>
              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                Opens your email app with a short template for the spot name, town, Google Maps link, and road tips.
              </p>
              <Link
                to="/about"
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                <Compass className="h-3.5 w-3.5" />
                How we verify spots &amp; updates
              </Link>
            </div>
          </div>
        </div>
      </article>
    </SiteLayout>
  );
}

export function PrivacyPolicyPage() {
  useEffect(() => {
    applyDocumentMeta({
      title: 'Privacy Policy',
      description:
        'How Cebu Sidequest handles localStorage, weather and mapping APIs, AI trip planning requests, and third-party advertising cookies.',
      path: '/privacy-policy',
    });
  }, []);

  return (
    <SiteLayout maxWidthClass="max-w-[860px]">
      <article className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
          <ShieldCheck className="h-3.5 w-3.5" />
          Privacy Policy
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-[1.06] text-[var(--ink-primary)] sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-2 font-mono text-[10px] text-[var(--ink-muted)]">
          Last updated: December 30, 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--ink-primary)]/90">
          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              1. Information stored in your browser (localStorage)
            </h2>
            <p className="mt-2">
              {SITE_NAME} does not require accounts or store your saved trips on a central database. Your saved <strong>Laag List</strong>, <strong>Sidequest Passport</strong> visited stamps, <strong>Migo</strong> chat history and cached AI plans, and short-lived route/weather caches stay strictly inside your browser&apos;s <code>localStorage</code>. You can clear them anytime from the Passport or Migo drawers or your browser settings.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              2. Location, weather, mapping, and routing services
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Optional geolocation:</strong> If you click &ldquo;Near me&rdquo; or &ldquo;Use GPS,&rdquo; your browser requests your coordinates solely to calculate distances and routes locally. Coordinates are not saved as a user profile.
              </li>
              <li>
                <strong>Open-Meteo:</strong> Fetches current weather and marine forecasts using approximate spot coordinates.
              </li>
              <li>
                <strong>OpenFreeMap &amp; MapLibre:</strong> Loads interactive vector map tiles directly from OpenFreeMap servers.
              </li>
              <li>
                <strong>OpenRouteService (via <code>/api/route</code>):</strong> When configured, driving distance queries are proxied server-side without logging personal identity.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              3. AI Trip Assistant (<code>/api/ai</code>)
            </h2>
            <p className="mt-2">
              When you submit a prompt in the Sidequest Assistant, the prompt text and selected trip filters (zone, budget, group type, saved spot IDs) are sent through our serverless endpoint to Google&apos;s Gemini API to generate a grounded itinerary suggestion. Do not enter sensitive personal details (names, addresses, ID numbers, or contact info) into the prompt box.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              4. Advertising &amp; third-party cookies (Google AdSense)
            </h2>
            <p className="mt-2">
              When advertising is enabled on our live custom domain, third-party vendors—including Google—use cookies to serve ads based on a user&apos;s prior visits to this website or other websites. Google&apos;s use of advertising cookies (including the DoubleClick DART cookie) enables it and its partners to serve ads to users based on their visit to this site and/or other sites on the Internet.
            </p>
            <p className="mt-2">
              Users may opt out of personalized advertising by visiting{' '}
              <a
                href="https://adssettings.google.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-primary)] underline"
              >
                Google Ads Settings
              </a>
              . Alternatively, you can opt out of a third-party vendor&apos;s use of cookies for personalized advertising by visiting{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent-primary)] underline"
              >
                www.aboutads.info
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              5. Contact
            </h2>
            <p className="mt-2">
              For privacy questions or removal requests, email{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-[var(--accent-primary)] underline"
              >
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </SiteLayout>
  );
}

export function TermsPage() {
  useEffect(() => {
    applyDocumentMeta({
      title: 'Terms of Use',
      description:
        'Terms of use and travel disclaimer for Cebu Sidequest—road conditions, ferry schedules, weather, and entrance fees can change.',
      path: '/terms',
    });
  }, []);

  return (
    <SiteLayout maxWidthClass="max-w-[860px]">
      <article className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--accent-primary)] uppercase">
          <FileText className="h-3.5 w-3.5" />
          Terms
        </p>
        <h1 className="mt-2 font-serif text-4xl leading-[1.06] text-[var(--ink-primary)] sm:text-5xl">
          Terms of Use
        </h1>
        <p className="mt-2 font-mono text-[10px] text-[var(--ink-muted)]">
          Last updated: December 30, 2026
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--ink-primary)]/90">
          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              1. Informational travel guide only
            </h2>
            <p className="mt-2">
              {SITE_NAME} provides curated travel notes, estimates, and weather/route tools for general planning purposes. Road conditions, construction detours, waterfall closures, ferry and bus schedules, and entrance or environmental fees can change without notice. Always confirm current conditions with local authorities, port operators, and PAGASA weather bulletins before departing.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              2. Safety &amp; personal responsibility
            </h2>
            <p className="mt-2">
              Outdoor activities—including mountain hiking, riding steep curves along Busay/TCH, swimming, canyoneering, and island boat crossings—carry inherent risks. You remain responsible for proper safety gear, vehicle condition, local permits, and deciding when to postpone travel due to weather.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              3. AI-assisted planning &amp; external links
            </h2>
            <p className="mt-2">
              Suggestions returned by our optional AI Sidequest Assistant are automated and should be double-checked like any itinerary draft. Links to Google Maps, Waze, Wikimedia Commons, and other external services are governed by those services&apos; own terms and privacy policies.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-[var(--ink-primary)]">
              4. Attribution &amp; content reuse
            </h2>
            <p className="mt-2">
              Original travel copy on {SITE_NAME} may not be scraped and republished wholesale. Third-party images, map data, and weather feeds retain their respective licenses (credited inside our Credits modal and on individual spot pages).
            </p>
          </section>
        </div>
      </article>
    </SiteLayout>
  );
}

export function NotFoundPage() {
  useEffect(() => {
    applyDocumentMeta({
      title: 'Page Not Found',
      description: 'The requested page could not be found on Cebu Sidequest.',
      path: '/404',
      noIndex: true,
    });
  }, []);

  return (
    <SiteLayout maxWidthClass="max-w-[720px]">
      <section className="rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-16 text-center sm:px-10">
        <AlertCircle className="mx-auto h-10 w-10 text-[var(--accent-primary)]" />
        <h1 className="mt-4 font-serif text-4xl text-[var(--ink-primary)] sm:text-5xl">
          Page not found
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--ink-muted)]">
          That trail does not exist. Head back to the Cebu explorer, browse our 7 zone pages, or read one of our travel guides.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            to="/"
            className="rounded-xl bg-[var(--ink-primary)] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-primary)]"
          >
            Back to Explorer
          </Link>
          <Link
            to="/guides"
            className="rounded-xl border border-[var(--border-subtle)] bg-white px-5 py-2.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)]"
          >
            Browse Travel Guides
          </Link>
        </div>
      </section>
    </SiteLayout>
  );
}
