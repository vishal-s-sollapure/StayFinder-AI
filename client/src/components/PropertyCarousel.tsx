import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Property } from '../types/stay';
import { PropertyCard } from './PropertyCard';

interface PropertyCarouselProps {
  title: string;
  subtitle: string;
  properties: Property[];
  exploreHref?: string;
}

export function PropertyCarousel({
  title,
  subtitle,
  properties,
  exploreHref,
}: PropertyCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollButtons();
    const el = trackRef.current;
    if (!el) return;

    const onScroll = () => updateScrollButtons();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateScrollButtons);

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [properties.length, updateScrollButtons]);

  if (properties.length === 0) {
    return null;
  }

  const scrollByStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(280, Math.round(el.clientWidth * 0.78));
    el.scrollBy({ left: direction * distance, behavior: 'smooth' });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-charcoal sm:text-3xl">
            {title}
          </h2>
          <p className="mt-1 text-sm text-charcoal-soft">{subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          {exploreHref && (
            <Link
              to={exploreHref}
              className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-terracotta-dark transition-colors hover:text-charcoal"
            >
              <span>See all</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          )}

          <button
            type="button"
            disabled={!canScrollPrev}
            onClick={() => scrollByStep(-1)}
            aria-label={`Scroll ${title} left`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-ivory-soft text-charcoal transition-colors hover:border-charcoal disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={!canScrollNext}
            onClick={() => scrollByStep(1)}
            aria-label={`Scroll ${title} right`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-ivory-soft text-charcoal transition-colors hover:border-charcoal disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="mt-5 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 scrollbar-none"
      >
        {properties.map((property) => (
          <div
            key={property.id}
            className="w-[82%] shrink-0 snap-start sm:w-[46%] md:w-[31.5%] lg:w-[calc((100%-3.75rem)/4)]"
          >
            <PropertyCard property={property} />
          </div>
        ))}
      </div>
    </section>
  );
}
