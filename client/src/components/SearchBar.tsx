import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Calendar, MapPin, Search, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { addDaysIso } from '../utils/pricing';

interface SearchBarProps {
  initialDestination?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
  compact?: boolean;
}

const DESTINATION_SUGGESTIONS = [
  { city: 'Bengaluru', region: 'Karnataka · Lofts & Garden Stays' },
  { city: 'Coorg', region: 'Karnataka · Coffee Estate Cottages' },
  { city: 'Goa', region: 'Coastal Villas & Latin Quarter' },
  { city: 'Mysuru', region: 'Karnataka · Heritage & Yoga Retreats' },
  { city: 'Mumbai', region: 'Maharashtra · Bandra & Art Deco' },
  { city: 'Jaipur', region: 'Rajasthan · Sandstone Havelis' },
];

export function SearchBar({
  initialDestination = '',
  initialCheckIn = '',
  initialCheckOut = '',
  initialGuests = 2,
  compact = false,
}: SearchBarProps) {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLFormElement>(null);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [destination, setDestination] = useState(initialDestination);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState<number>(initialGuests);
  const [dateError, setDateError] = useState<string>('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const filteredSuggestions = useMemo(() => {
    const token = destination.trim().toLowerCase();
    if (!token) return DESTINATION_SUGGESTIONS;
    const matches = DESTINATION_SUGGESTIONS.filter(
      (item) =>
        item.city.toLowerCase().includes(token) ||
        item.region.toLowerCase().includes(token)
    );
    return matches.length > 0 ? matches : DESTINATION_SUGGESTIONS;
  }, [destination]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowSuggestions(false);

    if (checkIn && checkIn < todayIso) {
      setDateError('Check-in date cannot be in the past.');
      return;
    }

    if (checkIn && checkOut && checkOut <= checkIn) {
      setDateError('Check-out date must be at least 1 night after check-in.');
      return;
    }

    setDateError('');
    const params = new URLSearchParams();
    if (destination.trim()) params.set('destination', destination.trim());
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests > 0) params.set('guests', String(guests));

    const query = params.toString();
    navigate(query ? `/search?${query}` : '/search');
  };

  return (
    <form
      ref={containerRef}
      onSubmit={handleSubmit}
      className="relative"
      aria-label="Search stays in India"
    >
      <div
        className={`rounded-[18px] border border-sand bg-ivory-soft shadow-pill transition-all duration-200 focus-within:border-terracotta/70 focus-within:shadow-card-hover ${
          compact ? 'p-3 lg:px-4 lg:py-3' : 'p-4 lg:px-5 lg:py-3.5'
        }`}
      >
        <div className="grid gap-3 lg:grid-cols-12 lg:items-center lg:gap-0">
          {/* 1. WHERE */}
          <div className="relative lg:col-span-3 lg:border-r lg:border-sand lg:pr-4">
            <label
              htmlFor="search-destination"
              className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <MapPin
                className="h-3.5 w-3.5 text-terracotta"
                aria-hidden="true"
              />
              Where
            </label>
            <input
              id="search-destination"
              type="text"
              autoComplete="off"
              list="indian-destinations"
              value={destination}
              onFocus={() => setShowSuggestions(true)}
              onClick={() => setShowSuggestions(true)}
              onChange={(e) => {
                setDestination(e.target.value);
                setShowSuggestions(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setShowSuggestions(false);
              }}
              placeholder="Coorg, Goa, Jaipur..."
              className="w-full rounded-[14px] border border-sand bg-ivory px-3 py-2.5 text-sm font-medium text-charcoal placeholder:font-normal placeholder:text-charcoal-muted focus:border-terracotta focus:outline-none lg:rounded-lg lg:border-transparent lg:bg-transparent lg:px-1 lg:py-1"
            />
            <datalist id="indian-destinations">
              {DESTINATION_SUGGESTIONS.map((item) => (
                <option key={item.city} value={item.city} />
              ))}
            </datalist>

            {showSuggestions && (
              <div
                role="listbox"
                aria-label="Suggested Indian destinations"
                className="absolute left-0 top-full z-30 mt-3 w-full min-w-[270px] rounded-[16px] border border-sand bg-ivory-soft p-2 shadow-card-hover"
              >
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-charcoal-muted">
                  Curated Indian Destinations
                </p>
                {filteredSuggestions.map((item) => (
                  <button
                    key={item.city}
                    type="button"
                    role="option"
                    aria-selected={destination.toLowerCase() === item.city.toLowerCase()}
                    onClick={() => {
                      setDestination(item.city);
                      setShowSuggestions(false);
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-ivory-muted focus-visible:bg-ivory-muted focus-visible:outline-none"
                  >
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-terracotta-dark"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-semibold text-charcoal">
                        {item.city}
                      </p>
                      <p className="text-[11px] text-charcoal-muted">
                        {item.region}
                      </p>
                    </div>
                  </button>
                ))}
                {destination && (
                  <button
                    type="button"
                    onClick={() => {
                      setDestination('');
                      setShowSuggestions(false);
                    }}
                    className="mt-1 w-full rounded-xl border-t border-sand/60 px-3 py-2 text-left text-xs font-semibold text-terracotta-dark hover:bg-ivory-muted"
                  >
                    Explore all across India
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 2. WHEN */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5 lg:border-r lg:border-sand lg:px-4">
            <div>
              <label
                htmlFor="search-checkin"
                className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
              >
                <Calendar
                  className="h-3.5 w-3.5 text-terracotta"
                  aria-hidden="true"
                />
                Check-in
              </label>
              <input
                id="search-checkin"
                type="date"
                value={checkIn}
                min={todayIso}
                onChange={(e) => {
                  const nextIn = e.target.value;
                  setCheckIn(nextIn);
                  if (nextIn && checkOut && checkOut <= nextIn) {
                    setCheckOut(addDaysIso(nextIn, 1));
                  }
                  setDateError('');
                }}
                className="w-full rounded-[14px] border border-sand bg-ivory px-3 py-2 text-xs font-medium text-charcoal focus:border-terracotta focus:outline-none lg:rounded-lg lg:border-transparent lg:bg-transparent lg:px-1 lg:py-1 sm:text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="search-checkout"
                className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
              >
                <Calendar
                  className="h-3.5 w-3.5 text-terracotta"
                  aria-hidden="true"
                />
                Check-out
              </label>
              <input
                id="search-checkout"
                type="date"
                value={checkOut}
                min={checkIn ? addDaysIso(checkIn, 1) : todayIso}
                onChange={(e) => {
                  setCheckOut(e.target.value);
                  setDateError('');
                }}
                className="w-full rounded-[14px] border border-sand bg-ivory px-3 py-2 text-xs font-medium text-charcoal focus:border-terracotta focus:outline-none lg:rounded-lg lg:border-transparent lg:bg-transparent lg:px-1 lg:py-1 sm:text-sm"
              />
            </div>
          </div>

          {/* 3. WHO */}
          <div className="lg:col-span-2 lg:px-4">
            <label
              htmlFor="search-guests"
              className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <Users
                className="h-3.5 w-3.5 text-terracotta"
                aria-hidden="true"
              />
              Guests
            </label>
            <select
              id="search-guests"
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full rounded-[14px] border border-sand bg-ivory px-3 py-2 text-sm font-medium text-charcoal focus:border-terracotta focus:outline-none lg:rounded-lg lg:border-transparent lg:bg-transparent lg:px-1 lg:py-1"
            >
              {[1, 2, 3, 4, 5, 6].map((count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? 'guest' : 'guests'}
                </option>
              ))}
            </select>
          </div>

          {/* Search Submit Button (Terracotta) */}
          <div className="lg:col-span-2 lg:flex lg:justify-end">
            <button
              type="submit"
              className="btn-terracotta min-h-[46px] w-full rounded-[14px] px-5 py-2.5 text-sm shadow-sm lg:w-full"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Search</span>
            </button>
          </div>
        </div>
      </div>

      {dateError && (
        <p
          className="mt-2.5 rounded-xl bg-terracotta-light px-3.5 py-2 text-xs font-medium text-terracotta-dark"
          role="alert"
        >
          {dateError}
        </p>
      )}
    </form>
  );
}
