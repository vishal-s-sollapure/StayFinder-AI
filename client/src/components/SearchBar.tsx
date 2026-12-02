import { useState, type FormEvent } from 'react';
import { Calendar, MapPin, Search, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface SearchBarProps {
  initialDestination?: string;
  initialCheckIn?: string;
  initialCheckOut?: string;
  initialGuests?: number;
  compact?: boolean;
}

const SUGGESTED_CITIES = [
  'Bengaluru',
  'Coorg',
  'Goa',
  'Mysuru',
  'Mumbai',
  'Jaipur',
];

export function SearchBar({
  initialDestination = '',
  initialCheckIn = '',
  initialCheckOut = '',
  initialGuests = 2,
  compact = false,
}: SearchBarProps) {
  const navigate = useNavigate();
  const [destination, setDestination] = useState(initialDestination);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [guests, setGuests] = useState<number>(initialGuests);
  const [dateError, setDateError] = useState<string>('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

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
      onSubmit={handleSubmit}
      className={`rounded-3xl border border-sand bg-ivory-soft shadow-card ${
        compact ? 'p-4' : 'p-4 sm:p-5'
      }`}
      aria-label="Search stays in India"
    >
      <div className="grid gap-3 md:grid-cols-12 md:items-end">
        <div className="md:col-span-4">
          <label
            htmlFor="search-destination"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            <MapPin className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
            Destination
          </label>
          <input
            id="search-destination"
            type="text"
            list="indian-destinations"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="Bengaluru, Coorg, Goa, Jaipur..."
            className="input-field"
          />
          <datalist id="indian-destinations">
            {SUGGESTED_CITIES.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-4">
          <div>
            <label
              htmlFor="search-checkin"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <Calendar className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              Check-in
            </label>
            <input
              id="search-checkin"
              type="date"
              value={checkIn}
              onChange={(e) => {
                setCheckIn(e.target.value);
                setDateError('');
              }}
              className="input-field"
            />
          </div>
          <div>
            <label
              htmlFor="search-checkout"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
            >
              <Calendar className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
              Check-out
            </label>
            <input
              id="search-checkout"
              type="date"
              value={checkOut}
              min={checkIn || undefined}
              onChange={(e) => {
                setCheckOut(e.target.value);
                setDateError('');
              }}
              className="input-field"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="search-guests"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            <Users className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
            Guests
          </label>
          <select
            id="search-guests"
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="input-field"
          >
            {[1, 2, 3, 4, 5, 6].map((count) => (
              <option key={count} value={count}>
                {count} {count === 1 ? 'Guest' : 'Guests'}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <button type="submit" className="btn-primary w-full py-2.5">
            <Search className="h-4 w-4" aria-hidden="true" />
            Search Stays
          </button>
        </div>
      </div>

      {dateError && (
        <p className="mt-2.5 text-xs font-medium text-terracotta-dark" role="alert">
          {dateError}
        </p>
      )}
    </form>
  );
}
