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
    <footer className="border-t border-sand bg-ivory-muted/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <Link to="/" className="inline-flex items-center gap-3">
              <BrandMark className="h-8 w-8" />
              <span className="font-display text-xl font-semibold text-charcoal">
                StayFinder AI
              </span>
            </Link>
            <p className="text-sm font-medium text-charcoal">
              Discover better stays. Plan smarter trips.
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-charcoal-muted">
              An original Indian accommodation discovery platform built in
              controlled phases. Current phase showcases curated demonstration
              stays and architecture foundations.
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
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

          <div className="md:col-span-3 space-y-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              Platform
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  to="/"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  Overview
                </Link>
              </li>
              <li>
                <Link
                  to="/search"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  Search Demo Stays
                </Link>
              </li>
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
                  to="/#ai-assistant"
                  className="text-charcoal-soft transition-colors hover:text-terracotta-dark"
                >
                  AI Stay Assistant Roadmap
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-sand/80 pt-6 text-xs text-charcoal-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} StayFinder AI · Original Phase 3
            Stay Discovery
          </p>
          <p>Demo listings only · Not real accommodation inventory</p>
        </div>
      </div>
    </footer>
  );
}
