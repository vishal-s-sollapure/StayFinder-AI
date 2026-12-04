import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiHttpError } from '../services/apiClient';
import { queryStayAssistant } from '../services/assistantService';
import type { Property } from '../types/stay';
import { addDaysIso, getDefaultDemoDates } from '../utils/pricing';
import { getPropertyPhotoUrl } from '../utils/propertyMedia';
import { StayPhoto } from './StayPhoto';

interface HeroSectionProps {
  featuredProperty?: Property;
}

export function HeroSection({ featuredProperty }: HeroSectionProps) {
  const navigate = useNavigate();
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const defaultDates = useMemo(() => getDefaultDemoDates(3), []);

  const [checkIn, setCheckIn] = useState(defaultDates.checkIn);
  const [checkOut, setCheckOut] = useState(defaultDates.checkOut);
  const [guests, setGuests] = useState(2);
  const [bookingError, setBookingError] = useState('');

  const [vibeQuery, setVibeQuery] = useState('');
  const [vibeLoading, setVibeLoading] = useState(false);
  const [vibeError, setVibeError] = useState('');

  const handleBookingSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (checkIn && checkIn < todayIso) {
      setBookingError('Arrival date cannot be in the past.');
      return;
    }
    if (checkIn && checkOut && checkOut <= checkIn) {
      setBookingError('Departure must be at least 1 night after arrival.');
      return;
    }
    setBookingError('');
    const params = new URLSearchParams();
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests > 0) params.set('guests', String(guests));
    navigate(`/search?${params.toString()}`);
  };

  const handleVibeSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = vibeQuery.trim();
    if (trimmed.length < 2) {
      setVibeError('Enter a brief description of your stay preference (at least 2 characters).');
      return;
    }
    setVibeError('');
    setVibeLoading(true);
    try {
      const result = await queryStayAssistant({ message: trimmed, history: [] });
      navigate('/assistant', {
        state: { preloadedPrompt: trimmed, preloadedResult: result },
      });
    } catch (err) {
      if (err instanceof ApiHttpError) {
        setVibeError(err.message);
      } else {
        setVibeError(
          'AI Concierge could not connect right now. Use the booking bar above or open AI Curated.'
        );
      }
    } finally {
      setVibeLoading(false);
    }
  };

  const spotlightPhoto = featuredProperty
    ? getPropertyPhotoUrl(featuredProperty)
    : '/images/stays/civil-lines-sandstone-haveli.jpg';

  return (
    <div className="bg-[#FFFFFF]">
      {/* Full-Bleed Architectural Hero */}
      <section className="relative flex min-h-[680px] flex-col justify-center overflow-hidden bg-[#EBE7DF] pb-24 pt-28 sm:min-h-[750px] sm:pb-32 sm:pt-32">
        <img
          src="/images/stays/assagao-laterite-house.jpg"
          alt="Sun-washed courtyard arches and still reflection pool at StayFinder AI sanctuary"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Asymmetric Warm-Limestone Fade for Left Editorial Typography */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#F6F4EF] via-[#F6F4EF]/90 via-45% to-[#F6F4EF]/10"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#F6F4EF]/35 via-transparent to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="max-w-2xl">
            <h1 className="font-display text-[3rem] font-normal leading-[1.03] tracking-[-0.015em] text-[#1F2720] sm:text-6xl lg:text-[4.65rem]">
              Stay somewhere <br />
              <em className="font-normal italic">remembered.</em>
            </h1>

            <p className="mt-4 text-xs font-normal tracking-[0.06em] text-[#1F2720]/70 sm:text-sm">
              Bengaluru, Coorg, Goa, Mysuru &amp; Jaipur · Curated Demo Sanctuaries
            </p>
          </div>

          {/* 4-Column Floating Horizontal Booking Bar */}
          <form
            onSubmit={handleBookingSubmit}
            aria-label="Check availability and search stays"
            className="mt-9 max-w-4xl border border-[#2E3A2F]/15 bg-white/95 shadow-[0_20px_50px_-15px_rgba(31,39,32,0.14)] backdrop-blur-md"
          >
            <div className="grid grid-cols-1 divide-y divide-[#1F2720]/10 md:grid-cols-12 md:divide-x md:divide-y-0">
              {/* 1. Arrival */}
              <div className="flex flex-col justify-center px-5 py-3.5 md:col-span-3">
                <label
                  htmlFor="hero-arrival"
                  className="mb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.18em] text-[#1F2720]/55"
                >
                  <span>Arrival</span>
                  <Calendar className="h-3.5 w-3.5 text-[#4A5D4E]" aria-hidden="true" />
                </label>
                <input
                  id="hero-arrival"
                  type="date"
                  value={checkIn}
                  min={todayIso}
                  onChange={(e) => {
                    const nextIn = e.target.value;
                    setCheckIn(nextIn);
                    if (nextIn && checkOut && checkOut <= nextIn) {
                      setCheckOut(addDaysIso(nextIn, 1));
                    }
                    setBookingError('');
                  }}
                  className="w-full bg-transparent text-xs font-medium text-[#1F2720] focus:outline-none sm:text-sm"
                />
              </div>

              {/* 2. Departure */}
              <div className="flex flex-col justify-center px-5 py-3.5 md:col-span-3">
                <label
                  htmlFor="hero-departure"
                  className="mb-1 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.18em] text-[#1F2720]/55"
                >
                  <span>Departure</span>
                  <Calendar className="h-3.5 w-3.5 text-[#4A5D4E]" aria-hidden="true" />
                </label>
                <input
                  id="hero-departure"
                  type="date"
                  value={checkOut}
                  min={checkIn ? addDaysIso(checkIn, 1) : todayIso}
                  onChange={(e) => {
                    setCheckOut(e.target.value);
                    setBookingError('');
                  }}
                  className="w-full bg-transparent text-xs font-medium text-[#1F2720] focus:outline-none sm:text-sm"
                />
              </div>

              {/* 3. Guests */}
              <div className="flex flex-col justify-center px-5 py-3.5 md:col-span-3">
                <label
                  htmlFor="hero-guests"
                  className="mb-1 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#1F2720]/55"
                >
                  Guests
                </label>
                <select
                  id="hero-guests"
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full bg-transparent text-xs font-medium text-[#1F2720] focus:outline-none sm:text-sm"
                >
                  {[1, 2, 3, 4, 5, 6].map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. BOOK A STAY CTA */}
              <div className="md:col-span-3">
                <button
                  type="submit"
                  className="flex h-full min-h-[56px] w-full items-center justify-center bg-[#2E3A2F] px-6 py-4 text-[11px] font-medium uppercase tracking-[0.22em] text-[#F6F4EF] transition-colors duration-200 hover:bg-[#1F2720] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F6F4EF]"
                >
                  BOOK A STAY
                </button>
              </div>
            </div>
          </form>

          {bookingError && (
            <p
              role="alert"
              className="mt-2.5 max-w-4xl border border-[#2E3A2F]/20 bg-[#F6F4EF] px-4 py-2 text-xs text-[#1F2720]"
            >
              {bookingError}
            </p>
          )}

          {/* Subtle Border-Bottom AI Concierge Prompt Bar */}
          <div className="mt-5 max-w-4xl">
            <form
              onSubmit={handleVibeSubmit}
              role="search"
              aria-label="Ask StayFinder AI Concierge"
              className="flex items-center gap-3 border-b border-[#1F2720]/30 pb-2 transition-colors focus-within:border-[#2E3A2F]"
            >
              <Sparkles
                className="h-3.5 w-3.5 shrink-0 text-[#4A5D4E]"
                aria-hidden="true"
              />
              <label htmlFor="vibe-search-input" className="sr-only">
                Ask StayFinder AI in plain language
              </label>
              <input
                id="vibe-search-input"
                type="text"
                maxLength={500}
                disabled={vibeLoading}
                value={vibeQuery}
                onChange={(e) => {
                  setVibeQuery(e.target.value);
                  if (vibeError) setVibeError('');
                }}
                placeholder="Ask StayFinder AI: 'Quiet limestone villa near Coorg coffee estates...'"
                className="w-full bg-transparent text-xs text-[#1F2720] placeholder:text-[#1F2720]/60 focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={vibeLoading}
                className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#2E3A2F] transition-colors hover:text-[#1F2720] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4A5D4E]"
              >
                {vibeLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>CURATING</span>
                  </>
                ) : (
                  <>
                    <span>CURATE</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            {vibeError && (
              <div
                role="alert"
                className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border border-[#2E3A2F]/20 bg-[#F6F4EF]/95 px-3.5 py-2 text-xs text-[#1F2720]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#4A5D4E]" aria-hidden="true" />
                  {vibeError}
                </span>
                <Link
                  to={`/assistant?q=${encodeURIComponent(vibeQuery.trim())}`}
                  className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#2E3A2F] underline"
                >
                  Open AI Curated →
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Below-the-Fold 12-Column Featured Sanctuary Split */}
      {featuredProperty && (
        <section
          aria-label="Featured Sanctuary"
          className="relative z-20 mx-auto -mt-12 max-w-6xl px-5 sm:-mt-16 sm:px-8 lg:px-10"
        >
          <div className="grid border border-[#1F2720]/10 bg-[#F6F4EF] lg:grid-cols-12">
            <Link
              to={`/stays/${featuredProperty.slug}`}
              className="group block aspect-[16/10] overflow-hidden bg-[#EBE7DF] lg:col-span-7 lg:aspect-auto lg:min-h-[340px]"
            >
              <StayPhoto
                src={spotlightPhoto}
                artworkVariant={featuredProperty.artworkVariant}
                alt={`${featuredProperty.title} — Featured sanctuary in ${featuredProperty.city}`}
                loading="eager"
                className="h-full w-full"
                imgClassName="transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </Link>

            <div className="flex flex-col justify-center bg-[#F6F4EF] p-8 sm:p-10 lg:col-span-5 lg:p-12">
              <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#1F2720]/55">
                FEATURED SANCTUARY
              </p>
              <h2 className="mt-2.5 font-display text-3xl font-normal leading-tight text-[#1F2720] sm:text-4xl">
                {featuredProperty.title}
              </h2>
              <div
                aria-hidden="true"
                className="my-5 h-px w-8 bg-[#4A5D4E]/50"
              />
              <p className="text-xs leading-relaxed text-[#1F2720]/70 sm:text-sm">
                {featuredProperty.shortDescription}
              </p>
              <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#1F2720]/10 pt-4">
                <span className="text-[11px] uppercase tracking-[0.16em] text-[#1F2720]/60">
                  {featuredProperty.neighborhood}, {featuredProperty.city}
                </span>
                <Link
                  to={`/stays/${featuredProperty.slug}`}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#2E3A2F] transition-colors hover:text-[#1F2720]"
                >
                  <span>Explore</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
