import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Property } from '../types/stay';
import { PropertyCard } from './PropertyCard';

interface PropertyGridProps {
  properties: Property[];
  loading?: boolean;
  eyebrow?: string;
  headingLine1?: string;
  headingLine2?: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  sectionId?: string;
  background?: 'white' | 'limestone';
}

export function PropertyGrid({
  properties,
  loading = false,
  eyebrow = 'Curated Stays',
  headingLine1 = 'Rooms & Suites Crafted',
  headingLine2 = 'for Rest',
  subtitle = 'Each sanctuary is thoughtfully chosen for architectural quiet, restorative light, and regional warmth.',
  actionLabel = 'Explore All Stays',
  actionTo = '/search',
  sectionId = 'curated-stays',
  background = 'white',
}: PropertyGridProps) {
  const bgClass = background === 'white' ? 'bg-[#FFFFFF]' : 'bg-[#F6F4EF]';

  return (
    <section id={sectionId} className={`${bgClass} border-t border-[#1F2720]/10 py-20 sm:py-24`}>
      <div className="container-page">
        {/* Left-Aligned Editorial Gallery Header */}
        <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#1F2720]/50">
              {eyebrow}
            </p>
            <h2 className="mt-3 font-display text-[38px] font-normal leading-[1.06] tracking-[-0.015em] text-[#4A5D4E] sm:text-[48px]">
              {headingLine1}
              {headingLine2 && (
                <>
                  <br />
                  {headingLine2}
                </>
              )}
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#1F2720]/70">
              {subtitle}
            </p>
          </div>

          {actionLabel && actionTo && (
            <Link
              to={actionTo}
              className="group inline-flex w-fit items-center gap-2 border-b border-[#1F2720]/30 pb-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#1F2720] transition-colors hover:border-[#2E3A2F] hover:text-[#4A5D4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E3A2F]"
            >
              <span>{actionLabel}</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>

        {/* 3-Column Editorial Gallery Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-[3/4] w-full bg-[#EBE7DF]" />
                <div className="pt-5">
                  <div className="h-3 w-24 bg-[#EBE7DF]" />
                  <div className="mt-3 h-6 w-3/4 bg-[#EBE7DF]" />
                  <div className="mt-2 h-3 w-1/2 bg-[#EBE7DF]" />
                  <div className="mt-4 h-8 w-full bg-[#EBE7DF]" />
                  <div className="mt-5 h-5 w-1/2 border-t border-[#2E3A2F]/10 pt-3 bg-[#EBE7DF]" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => (
              <PropertyCard key={property.slug} property={property} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
