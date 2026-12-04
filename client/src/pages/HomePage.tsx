import { useMemo } from 'react';
import {
  ArrowRight,
  HeartHandshake,
  IndianRupee,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { DestinationCard } from '../components/DestinationCard';
import { HeroSection } from '../components/HeroSection';
import { PropertyGrid } from '../components/PropertyGrid';
import { useDestinations } from '../hooks/useDestinations';
import { useProperties } from '../hooks/useProperties';
import type { PropertyCategory } from '../types/stay';

const CATEGORY_LINKS: Array<{
  label: string;
  category?: PropertyCategory;
}> = [
  { label: 'All Stays' },
  { label: 'Coastal Villas', category: 'Coastal Villa' },
  { label: 'Estate Cottages', category: 'Estate Cottage' },
  { label: 'Heritage Havelis', category: 'Heritage Haveli' },
  { label: 'Boutique Lofts', category: 'Boutique Loft' },
  { label: 'Garden Retreats', category: 'Garden Retreat' },
  { label: 'Sea-View Studios', category: 'Sea-View Studio' },
];

const AI_PROMPT_EXAMPLES = [
  'Peaceful villa in Coorg for 4 guests under ₹8,000',
  'Workspace-friendly loft in Bengaluru with fast Wi-Fi',
  'Suggest heritage stays in Jaipur or Mysuru',
];

const TRUST_PILLARS = [
  {
    icon: Sparkles,
    title: 'Grounded AI matching',
    description:
      'Natural-language stay curation queried strictly against verified catalogue attributes—never hallucinated listings.',
  },
  {
    icon: IndianRupee,
    title: 'Transparent INR pricing',
    description:
      'Nightly tariffs, preparation fees, and estimated GST appear clearly in Indian Rupees with zero surprise charges.',
  },
  {
    icon: ShieldCheck,
    title: 'Private account isolation',
    description:
      'Shortlists and simulated bookings are protected under Supabase Row-Level Security for your signed-in account.',
  },
  {
    icon: HeartHandshake,
    title: 'Honest demonstration data',
    description:
      'All listings and booking flows are clearly labelled as illustrative portfolio demos without real payment collection.',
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

  const featuredSanctuary = useMemo(
    () =>
      allProperties.find((p) => p.slug === 'jaipur-sandstone-courtyard-haveli') ||
      allProperties.find((p) => p.featured && p.slug !== 'goa-assagao-laterite-villa') ||
      allProperties[0],
    [allProperties]
  );

  const curatedGridProperties = useMemo(
    () => allProperties.slice(0, 6),
    [allProperties]
  );

  return (
    <div className="bg-[#F6F4EF] text-[#1F2720]">
      {/* 1. Full-Bleed Architectural Hero + Floating Booking Bar + Overlapping Sanctuary */}
      <HeroSection featuredProperty={featuredSanctuary} />

      {/* 2. Subtle Category Taxonomy Strip & Honest Demo Disclosure */}
      <section className="border-t border-[#1F2720]/10 bg-[#F6F4EF] py-6">
        <div className="container-page flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <nav
            aria-label="Browse stays by architectural type"
            className="flex items-center gap-6 overflow-x-auto pb-1 lg:pb-0"
          >
            {CATEGORY_LINKS.map((item) => {
              const target = item.category
                ? `/search?category=${encodeURIComponent(item.category)}`
                : '/search';
              return (
                <Link
                  key={item.label}
                  to={target}
                  className="shrink-0 text-[11px] font-medium uppercase tracking-[0.16em] text-[#1F2720]/60 transition-colors hover:text-[#2E3A2F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3A2F]"
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="shrink-0">
            <DemoNoticeBanner source={activeSource} compact />
          </div>
        </div>
      </section>

      {/* 3. Pure Crisp White Gallery Grid — Rooms & Suites Crafted for Rest */}
      <PropertyGrid
        properties={curatedGridProperties}
        loading={propertiesLoading}
        eyebrow="Curated Stays"
        headingLine1="Rooms & Suites Crafted"
        headingLine2="for Rest"
        subtitle="Each sanctuary is thoughtfully chosen for natural light, architectural stillness, and regional hospitality across India."
        actionLabel={`Explore All ${allProperties.length || 12} Stays`}
        actionTo="/search"
        sectionId="curated-stays"
        background="white"
      />

      {/* 4. Curated Regions & Landscapes */}
      <section
        id="retreats"
        className="border-t border-[#1F2720]/10 bg-[#F6F4EF] py-20 sm:py-24"
      >
        <div className="container-page">
          <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#1F2720]/50">
                Curated Regions
              </p>
              <h2 className="mt-3 font-display text-[36px] font-normal leading-[1.08] tracking-[-0.015em] text-[#4A5D4E] sm:text-[46px]">
                Regional Notes for
                <br />
                Unhurried Journeys
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#1F2720]/70">
                Six contrasting landscapes across India—from misty Western Ghats
                coffee estates to laterite courtyards and sandstone havelis.
              </p>
            </div>

            <Link
              to="/search"
              className="group inline-flex w-fit items-center gap-2 border-b border-[#1F2720]/30 pb-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#1F2720] transition-colors hover:border-[#2E3A2F] hover:text-[#4A5D4E]"
            >
              <span>View Full Collection</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {destinations.map((destination) => (
              <DestinationCard key={destination.id} destination={destination} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. AI Stay Concierge Invitation */}
      <section className="border-t border-[#1F2720]/10 bg-[#FFFFFF] py-20 sm:py-24">
        <div className="container-page grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#4A5D4E]">
              AI Stay Concierge
            </p>
            <h2 className="mt-3 font-display text-[36px] font-normal leading-[1.08] tracking-[-0.015em] text-[#1F2720] sm:text-[44px]">
              Describe your pace,
              <br />
              we will match the house.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#1F2720]/70">
              Share your destination mood, guest count, work requirements, or INR
              budget in plain language. StayFinder AI compares real catalogue
              amenities and recommends stays with calm clarity.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/assistant" className="btn-primary min-h-[44px] gap-2">
                <span>Open Stay Concierge</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link to="/search" className="btn-secondary min-h-[44px]">
                Browse Index
              </Link>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#1F2720]/50">
              Try an example prompt
            </p>
            {AI_PROMPT_EXAMPLES.map((prompt) => (
              <Link
                key={prompt}
                to={`/assistant?q=${encodeURIComponent(prompt)}`}
                className="group flex items-center justify-between gap-4 border border-[#1F2720]/12 bg-[#F6F4EF] px-5 py-4 text-sm text-[#1F2720] transition-colors duration-200 hover:border-[#2E3A2F] hover:bg-[#EBE7DF]"
              >
                <span>&ldquo;{prompt}&rdquo;</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[#4A5D4E] transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Editorial Standards & Honest Demo Transparency */}
      <section className="border-t border-[#1F2720]/10 bg-[#F6F4EF] py-16 sm:py-20">
        <div className="container-page">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#1F2720]/50">
                Trust &amp; Transparency
              </p>
              <h2 className="mt-2 font-display text-3xl font-normal text-[#4A5D4E] sm:text-4xl">
                Built for quiet clarity
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#1F2720]/60">
              All properties and bookings on StayFinder AI are simulated
              hospitality demonstrations. No live room inventory is held and no
              payment is charged.
            </p>
          </div>

          <div className="grid gap-px border border-[#1F2720]/10 bg-[#1F2720]/10 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="bg-[#F6F4EF] p-6 sm:p-7">
                  <Icon
                    className="h-4 w-4 text-[#4A5D4E]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 font-display text-xl font-medium text-[#1F2720]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#1F2720]/70">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
