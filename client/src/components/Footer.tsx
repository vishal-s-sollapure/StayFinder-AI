import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';

const FOOTER_DESTINATIONS = [
  'Bengaluru',
  'Coorg',
  'Goa',
  'Mysuru',
  'Mumbai',
  'Jaipur',
];

export function Footer() {
  return (
    <footer className="border-t border-sand bg-ivory-muted/65">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-xl font-semibold text-charcoal">
                StayFinder AI
              </span>
            </Link>
            <p className="text-sm font-semibold text-charcoal">
              Discover better stays. Plan smarter trips.
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-charcoal-muted">
              An AI-powered Indian accommodation discovery platform featuring
              curated demonstration properties, transparent INR pricing, and
              simulated bookings without live payments or live inventory claims.
            </p>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Indian Destinations
            </h2>
            <ul className="grid grid-cols-2 gap-2 text-sm">
              {FOOTER_DESTINATIONS.map((city) => (
                <li key={city}>
                  <Link
                    to={`/search?destination=${encodeURIComponent(city)}`}
                    className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                  >
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Discover
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/search"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  All Stays
                </Link>
              </li>
              <li>
                <Link
                  to="/search?category=Coastal+Villa"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  Villas
                </Link>
              </li>
              <li>
                <Link
                  to="/search?category=Boutique+Loft"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  Apartments
                </Link>
              </li>
              <li>
                <Link
                  to="/assistant"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  AI Assistant
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Trips & Account
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/wishlist"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  Saved Stays
                </Link>
              </li>
              <li>
                <Link
                  to="/my-bookings"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  My Bookings
                </Link>
              </li>
              <li>
                <Link
                  to="/profile"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  Profile
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  Sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-sand/80 pt-6 text-xs text-charcoal-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 StayFinder AI · Curated Indian Stay Discovery</p>
          <p>Seeded demonstration listings only · No live reservations or payments</p>
        </div>
      </div>
    </footer>
  );
}
