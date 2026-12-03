import { Compass, ShieldCheck, Sparkles, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { DestinationCard } from '../components/DestinationCard';
import { PropertyCard } from '../components/PropertyCard';
import { SearchBar } from '../components/SearchBar';
import { useDestinations } from '../hooks/useDestinations';
import { useProperties } from '../hooks/useProperties';

const AI_CAPABILITIES = [
  {
    title: 'Natural-language stay matching',
    description:
      'Describe pace, sunlight, work setup, or family needs in plain language instead of toggling dozens of checkboxes.',
  },
  {
    title: 'Season & regional context for India',
    description:
      'Planned itinerary guidance accounting for monsoon shifts, coffee harvest seasons in Kodagu, and quiet off-peak weeks.',
  },
  {
    title: 'Transparent INR trip budgeting',
    description:
      'Server-side Gemini orchestration (upcoming phase) will compare nightly tariffs against realistic travel routes without exposing keys.',
  },
];

export function HomePage() {
  const { destinations, source: destinationsSource } = useDestinations();
  const {
    properties: featuredProperties,
    loading: propertiesLoading,
    source: propertiesSource,
  } = useProperties({ featured: true, sort: 'featured' });

  const activeSource =
    propertiesSource === 'api' || destinationsSource === 'api'
      ? 'api'
      : 'fallback';

  return (
    <div>
      {/* Hero Section */}
      <section className="relative border-b border-sand/70 bg-gradient-to-b from-ivory to-ivory-muted/40">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-sand bg-ivory-soft px-3.5 py-1.5 text-xs font-semibold tracking-wide text-terracotta-dark">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Curated Indian Stays · Warm Minimalism
            </span>

            <h1 className="font-display text-4xl font-semibold tracking-tight text-charcoal sm:text-5xl lg:text-6xl leading-[1.08]">
              Discover better stays.
              <span className="block text-terracotta-dark">
                Plan smarter trips.
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-charcoal-soft sm:text-lg">
              StayFinder AI is an accommodation discovery platform shaped for
              India—pairing architectural coffee-estate cottages, heritage
              havelis, and coastal retreats with thoughtful trip planning.
            </p>
          </div>

          <div className="mt-8 sm:mt-10">
            <SearchBar />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-charcoal-muted">
            <span className="font-semibold text-charcoal-soft">
              Quick explore:
            </span>
            {['Bengaluru', 'Coorg', 'Goa', 'Mysuru', 'Mumbai', 'Jaipur'].map(
              (city) => (
                <Link
                  key={city}
                  to={`/search?destination=${encodeURIComponent(city)}`}
                  className="rounded-full border border-sand bg-ivory-soft px-3 py-1 font-medium text-charcoal-soft transition-colors hover:border-terracotta hover:text-terracotta-dark"
                >
                  {city}
                </Link>
              )
            )}
          </div>
        </div>
      </section>

      {/* Featured Indian Destinations */}
      <section
        id="destinations"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
              Initial Demo Regions
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
              Featured Indian destinations
            </h2>
            <p className="mt-2 max-w-xl text-sm text-charcoal-soft">
              Six contrasting landscapes—from Western Ghats coffee hills to
              sandstone courtyards and coastal villages.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta-dark transition-colors hover:text-charcoal"
          >
            Explore all demo stays
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <DestinationCard key={destination.id} destination={destination} />
          ))}
        </div>
      </section>

      {/* Featured Demonstration Accommodations */}
      <section className="border-y border-sand/70 bg-ivory-muted/35">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sage-dark">
                Seeded Showcase
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
                Featured stays across India
              </h2>
              <p className="mt-2 max-w-xl text-sm text-charcoal-soft">
                A curated preview of our demonstration catalogue with transparent
                INR tariffs and calm architectural detail.
              </p>
            </div>
            <Link to="/search" className="btn-secondary">
              Filter & compare stays
            </Link>
          </div>

          <div className="mt-6">
            <DemoNoticeBanner source={activeSource} compact />
          </div>

          {propertiesLoading ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-96 animate-pulse rounded-3xl border border-sand bg-ivory-soft"
                />
              ))}
            </div>
          ) : (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* AI Stay Assistant Introduction */}
      <section
        id="ai-assistant"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
      >
        <div className="overflow-hidden rounded-[2rem] border border-sand bg-charcoal text-ivory shadow-card">
          <div className="grid gap-10 p-7 sm:p-10 lg:grid-cols-12 lg:p-12">
            <div className="space-y-5 lg:col-span-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-sand/30 bg-ivory/10 px-3.5 py-1.5 text-xs font-medium text-sand">
                <Sparkles className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                Live · Server-Side Gemini Integration
              </span>

              <h2 className="font-display text-3xl font-semibold leading-tight text-ivory sm:text-4xl">
                Meet the StayFinder AI Assistant
              </h2>

              <p className="text-sm leading-relaxed text-sand/90 sm:text-base">
                Ask in plain language for INR budgets, group sizes, amenities,
                or side-by-side comparisons—every stay recommendation is queried
                directly from our Supabase catalogue.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/assistant"
                  className="inline-flex items-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-xs font-semibold text-ivory transition-colors hover:bg-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sand"
                >
                  Open AI Stay Assistant
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-sand/20 bg-ivory/5 p-3.5 text-xs text-sand">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-sage-light"
                  aria-hidden="true"
                />
                <span>
                  Gemini runs strictly on the Express backend. Extracted
                  preferences are Zod-validated before querying Supabase—no keys
                  or ungrounded prices ever reach the browser.
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7 lg:grid-cols-1">
              {AI_CAPABILITIES.map((capability, index) => (
                <div
                  key={capability.title}
                  className="rounded-2xl border border-sand/20 bg-ivory/5 p-5"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-terracotta/25 text-xs font-semibold text-sand">
                      0{index + 1}
                    </span>
                    <h3 className="font-sans text-sm font-semibold text-ivory">
                      {capability.title}
                    </h3>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-sand/85 sm:text-sm">
                    {capability.description}
                  </p>
                </div>
              ))}
              <div className="sm:col-span-3 lg:col-span-1 flex flex-wrap gap-2 pt-1">
                {[
                  'Find a peaceful villa in Coorg for four people under ₹8,000 per night.',
                  'Suggest family-friendly stays near Bengaluru.',
                ].map((sample) => (
                  <Link
                    key={sample}
                    to={`/assistant?q=${encodeURIComponent(sample)}`}
                    className="rounded-full border border-sand/30 bg-ivory/10 px-3.5 py-1.5 text-xs text-sand transition-colors hover:border-sand hover:text-ivory"
                  >
                    Try: &ldquo;{sample}&rdquo;
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
