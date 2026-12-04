import { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  Compass,
  HeartHandshake,
  IndianRupee,
  Palmtree,
  ShieldCheck,
  Sparkles,
  Trees,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { StayPhoto } from '../components/StayPhoto';
import { getDestinationPhotoUrl } from '../utils/propertyMedia';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { DestinationCard } from '../components/DestinationCard';
import { PropertyCarousel } from '../components/PropertyCarousel';
import { SearchBar } from '../components/SearchBar';
import { VibeSearchPanel } from '../components/VibeSearchPanel';
import { useDestinations } from '../hooks/useDestinations';
import { useProperties } from '../hooks/useProperties';
import type { DestinationSlug, PropertyCategory } from '../types/stay';

const CATEGORY_BAR: Array<{
  label: string;
  category?: PropertyCategory;
  icon: typeof Compass;
}> = [
  { label: 'All Stays', icon: Compass },
  { label: 'Coastal Villas', category: 'Coastal Villa', icon: Palmtree },
  { label: 'Estate Cottages', category: 'Estate Cottage', icon: Trees },
  { label: 'Heritage Havelis', category: 'Heritage Haveli', icon: Building2 },
  { label: 'Boutique Lofts', category: 'Boutique Loft', icon: Building2 },
  { label: 'Garden Retreats', category: 'Garden Retreat', icon: Trees },
  { label: 'Sea-View Studios', category: 'Sea-View Studio', icon: Palmtree },
];

const AI_PROMPT_EXAMPLES = [
  'Peaceful villa in Coorg for 4 guests under ₹8,000',
  'Workspace-friendly loft in Bengaluru with fast Wi-Fi',
  'Suggest heritage stays in Jaipur or Mysuru',
];

const INSPIRATION_STORIES: Array<{
  title: string;
  region: string;
  summary: string;
  href: string;
  variant: DestinationSlug;
}> = [
  {
    title: 'Misty mornings on Arabica estates',
    region: 'Coorg · Western Ghats',
    summary:
      'Wake above cardamom slopes and shade-grown coffee plantations in timber-framed hillside cottages.',
    href: '/search?destination=Coorg',
    variant: 'coorg',
  },
  {
    title: 'Sandstone courtyards & craft ateliers',
    region: 'Jaipur · Rajasthan',
    summary:
      'Restored lime-plaster havelis and terracotta terraces tucked near Jaipur’s block-print studios.',
    href: '/search?destination=Jaipur',
    variant: 'jaipur',
  },
  {
    title: 'Unhurried village lanes & coastal air',
    region: 'Goa · Assagao & Fontainhas',
    summary:
      'Discover red laterite courtyards and restored Latin Quarter balconies away from noisy beachfront strips.',
    href: '/search?destination=Goa',
    variant: 'goa',
  },
];

const TRUST_PILLARS = [
  {
    icon: Sparkles,
    title: 'Grounded AI matching',
    description:
      'Natural-language stay recommendations queried strictly against verified catalogue attributes—never hallucinated listings.',
  },
  {
    icon: IndianRupee,
    title: 'Transparent INR pricing',
    description:
      'Every stay shows nightly tariffs, preparation fee, estimated service charge, and estimated GST upfront in Indian Rupees.',
  },
  {
    icon: ShieldCheck,
    title: 'Private account isolation',
    description:
      'Saved wishlists and simulated reservations run under Supabase Row-Level Security tied strictly to your signed-in account.',
  },
  {
    icon: HeartHandshake,
    title: 'Honest demonstration data',
    description:
      'Every listing and booking flow is clearly labelled as curated demo data with zero hidden charges or live payment collection.',
  },
];

export function HomePage() {
  const { destinations, source: destinationsSource } = useDestinations();
  const {
    properties: allProperties,
    loading: propertiesLoading,
    source: propertiesSource,
  } = useProperties({ sort: 'featured' });

  const activeSource =
    propertiesSource === 'api' || destinationsSource === 'api'
      ? 'api'
      : 'fallback';

  const discoverySections = useMemo(() => {
    const sections = [
      {
        id: 'bengaluru',
        title: 'Popular stays in Bengaluru',
        subtitle:
          'Sunlit work-ready lofts and quiet leafy residences across Indiranagar and Sadashivanagar.',
        exploreHref: '/search?destination=Bengaluru',
        properties: allProperties.filter(
          (p) => p.destinationSlug === 'bengaluru'
        ),
      },
      {
        id: 'goa',
        title: 'Guest favourites in Goa',
        subtitle:
          'Frangipani-shaded laterite villas in Assagao and restored townhouses in Fontainhas.',
        exploreHref: '/search?destination=Goa',
        properties: allProperties.filter((p) => p.destinationSlug === 'goa'),
      },
      {
        id: 'coorg',
        title: 'Peaceful escapes in Coorg',
        subtitle:
          'Planters cottages and elevated cedar cabins set inside misty Kodagu highlands.',
        exploreHref: '/search?destination=Coorg',
        properties: allProperties.filter((p) => p.destinationSlug === 'coorg'),
      },
      {
        id: 'weekend-villas',
        title: 'Beautiful villas & heritage retreats for weekend trips',
        subtitle:
          'Spacious coastal villas, estate cottages, and sandstone havelis curated for unhurried getaways.',
        exploreHref: '/search?category=Coastal+Villa',
        properties: allProperties.filter((p) =>
          ['Coastal Villa', 'Estate Cottage', 'Heritage Haveli'].includes(
            p.category
          )
        ),
      },
      {
        id: 'city-apartments',
        title: 'Apartments & studios for city explorers',
        subtitle:
          'Walkable boutique lofts and sea-breeze studios across Bengaluru, Mumbai, Jaipur, and Mysuru.',
        exploreHref: '/search?category=Boutique+Loft',
        properties: allProperties.filter((p) =>
          ['Boutique Loft', 'Sea-View Studio'].includes(p.category)
        ),
      },
      {
        id: 'under-5000',
        title: 'Affordable stays under ₹5,000',
        subtitle:
          'Thoughtfully proportioned courtyard homes and rooftop suites offering standout INR value.',
        exploreHref: '/search?maxPrice=5000',
        properties: allProperties.filter((p) => p.nightlyPriceInr < 5000),
      },
    ];

    return sections.filter((section) => section.properties.length > 0);
  }, [allProperties]);

  return (
    <div>
      {/* Editorial Asymmetric Hero + Layered Stay Photography */}
      <section className="relative overflow-hidden border-b border-sand bg-ivory">
        {/* Desktop Editorial Architectural Backdrop with Smooth Sage Canvas Feather */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[62%] lg:block"
        >
          <img
            src="/images/stays/assagao-laterite-house.jpg"
            alt=""
            className="h-full w-full object-cover object-center opacity-85"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #E6EAE3 0%, rgba(230, 234, 227, 0.94) 24%, rgba(230, 234, 227, 0.45) 58%, rgba(230, 234, 227, 0.14) 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-28"
            style={{
              background:
                'linear-gradient(180deg, rgba(230, 234, 227, 0) 0%, #E6EAE3 100%)',
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-7 pt-6 sm:px-6 sm:pb-9 sm:pt-9 lg:px-8">
          {/* Asymmetric Left Editorial Headline */}
          <div className="max-w-2xl text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-sand bg-ivory-soft/95 px-3.5 py-1 text-xs font-semibold tracking-wide text-terracotta">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Curated Indian Stay Discovery
            </span>

            <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.04] tracking-tight text-charcoal sm:text-5xl lg:text-[3.75rem]">
              Discover better stays.{' '}
              <span className="block text-terracotta sm:inline">
                Plan smarter trips.
              </span>
            </h1>

            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-charcoal-soft sm:text-base">
              Architectural Indian villas, coffee-estate cottages, and heritage
              courtyards—with clear INR tariffs and grounded AI stay matching.
            </p>
          </div>

          {/* Mobile/Tablet Framed Architectural Teaser */}
          <div className="mt-4 overflow-hidden rounded-[16px] border border-sand bg-ivory-soft shadow-card lg:hidden">
            <div className="relative aspect-[16/7] w-full overflow-hidden">
              <img
                src="/images/stays/assagao-laterite-house.jpg"
                alt="Illustrative Goan courtyard villa atmosphere"
                className="h-full w-full object-cover object-center"
              />
              <span className="absolute bottom-2.5 left-3 rounded-full border border-sand bg-ivory-soft/95 px-2.5 py-0.5 text-[10px] font-medium text-charcoal">
                Illustrative coastal sanctuary · Goa
              </span>
            </div>
          </div>

          {/* Grounded Horizontal Search & AI Vibe Bar */}
          <div className="mt-5 max-w-5xl space-y-2.5 lg:mt-6">
            <SearchBar />
            <VibeSearchPanel />
          </div>

          {/* Category Quick-Browse Bar */}
          <nav
            aria-label="Browse stays by category"
            className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none sm:flex-wrap"
          >
            {CATEGORY_BAR.map((item, idx) => {
              const Icon = item.icon;
              const isAllActive = idx === 0;
              const to = item.category
                ? `/search?category=${encodeURIComponent(item.category)}`
                : '/search';
              return (
                <Link
                  key={item.label}
                  to={to}
                  aria-current={isAllActive ? 'page' : undefined}
                  className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                    isAllActive
                      ? 'border-charcoal bg-charcoal text-[var(--accent-primary-text)]'
                      : 'border-sand bg-ivory-muted text-charcoal hover:border-sand-dark hover:bg-ivory-soft hover:text-terracotta-dark'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      isAllActive ? 'text-terracotta-light' : 'text-terracotta'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      {/* Transparency Strip */}
      <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
        <DemoNoticeBanner source={activeSource} />
      </div>

      {/* Horizontal Property Discovery Sections */}
      <div className="pb-6 pt-2">
        {propertiesLoading ? (
          <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
            {[1, 2].map((sectionKey) => (
              <div key={sectionKey} className="space-y-4">
                <div className="h-7 w-64 animate-pulse rounded-xl bg-ivory-muted" />
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {[1, 2, 3, 4].map((cardKey) => (
                    <div
                      key={cardKey}
                      className="aspect-[4/3] animate-pulse rounded-2xl border border-sand bg-ivory-soft"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          discoverySections.map((section) => (
            <PropertyCarousel
              key={section.id}
              title={section.title}
              subtitle={section.subtitle}
              properties={section.properties}
              exploreHref={section.exploreHref}
            />
          ))
        )}
      </div>

      {/* AI Stay Assistant Promotion */}
      <section
        id="ai-assistant"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8"
      >
        <div className="overflow-hidden rounded-[18px] border border-sand bg-charcoal text-ivory shadow-card">
          <div className="grid gap-8 p-7 sm:p-10 lg:grid-cols-12 lg:items-center lg:p-11">
            <div className="space-y-4 lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full border border-sand/30 bg-ivory-soft/10 px-3.5 py-1 text-xs font-medium text-ivory-soft">
                <Sparkles
                  className="h-3.5 w-3.5 text-terracotta-light"
                  aria-hidden="true"
                />
                StayFinder AI Concierge
              </span>

              <h2 className="font-display text-3xl font-semibold leading-tight text-ivory-soft sm:text-4xl lg:text-5xl">
                Find a stay that matches your kind of trip.
              </h2>

              <p className="max-w-xl text-sm leading-relaxed text-sand sm:text-base">
                Tell us your destination, budget and preferences. Let AI help
                you discover suitable stays.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/assistant"
                  className="btn-terracotta min-h-[44px]"
                >
                  <span>Explore with AI</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/search"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-sand/40 px-5 py-2.5 text-xs font-semibold text-ivory-soft transition-colors duration-200 hover:bg-ivory-soft/10"
                >
                  Browse all stays
                </Link>
              </div>
            </div>

            <div className="space-y-2.5 lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-widest text-sand">
                Try an example prompt
              </p>
              {AI_PROMPT_EXAMPLES.map((prompt) => (
                <Link
                  key={prompt}
                  to={`/assistant?q=${encodeURIComponent(prompt)}`}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-sand/25 bg-ivory-soft/5 px-4 py-3 text-xs text-ivory-soft transition-colors duration-150 hover:border-terracotta hover:bg-ivory-soft/10 sm:text-sm"
                >
                  <span>&ldquo;{prompt}&rdquo;</span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-terracotta-light"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Popular Indian Destinations */}
      <section
        id="destinations"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
              Curated Regions
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
              Popular destinations across India
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-charcoal-soft">
              Six contrasting landscapes—from Western Ghats coffee highlands to
              coastal villages and heritage courtyards.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta-dark transition-colors hover:text-charcoal"
          >
            <span>Explore all demo stays</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <DestinationCard key={destination.id} destination={destination} />
          ))}
        </div>
      </section>

      {/* Travel Inspiration */}
      <section className="border-y border-sand/70 bg-ivory-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-sage-dark">
              Travel Inspiration
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
              Regional notes for slower Indian journeys
            </h2>
          </div>

          <div className="mt-7 grid gap-6 md:grid-cols-3">
            {INSPIRATION_STORIES.map((story) => (
              <Link
                key={story.title}
                to={story.href}
                className="group flex flex-col overflow-hidden rounded-[18px] border border-sand bg-ivory-soft shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <StayPhoto
                    src={getDestinationPhotoUrl(story.variant)}
                    artworkVariant={story.variant}
                    alt={`${story.title} — ${story.region}`}
                    className="h-full w-full"
                    zoomOnHover
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-dark">
                      {story.region}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-charcoal">
                      {story.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-charcoal-soft">
                      {story.summary}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal group-hover:text-terracotta-dark">
                    Explore stays in this region
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose StayFinder AI + Trust & Transparency */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
              Why Choose StayFinder AI
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
              Built for clarity, craft, and transparent trip planning
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-charcoal-muted">
            Trust &amp; Transparency: All listings and reservations on this site
            are simulated demonstrations. No real-time room inventory is held
            and no payment is charged.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-[16px] border border-sand bg-ivory-soft p-6 shadow-card"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-terracotta-light text-terracotta-dark">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-charcoal">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-charcoal-soft sm:text-sm">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
