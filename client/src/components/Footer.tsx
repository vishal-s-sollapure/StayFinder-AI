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
    <footer className="border-t border-[#1F2720]/10 bg-[#EBE7DF]/55 text-[#1F2720]">
      <div className="container-page py-14 sm:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-3">
              <BrandMark className="h-7 w-7" />
              <span className="font-sans text-[12px] font-medium uppercase tracking-[0.26em] text-[#1F2720]">
                StayFinder
              </span>
            </Link>
            <p className="font-display text-lg text-[#4A5D4E]">
              Architectural stays &amp; unhurried sanctuaries across India.
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-[#1F2720]/60">
              An AI-curated Indian stay discovery platform featuring
              demonstration properties, transparent INR tariffs, and simulated
              bookings without live payments.
            </p>
          </div>

          <div className="space-y-3 md:col-span-3">
            <h2 className="font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#1F2720]/50">
              Indian Destinations
            </h2>
            <ul className="grid grid-cols-2 gap-2.5 text-sm">
              {FOOTER_DESTINATIONS.map((city) => (
                <li key={city}>
                  <Link
                    to={`/search?destination=${encodeURIComponent(city)}`}
                    className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                  >
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h2 className="font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#1F2720]/50">
              Discover
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/search"
                  className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                >
                  All Stays
                </Link>
              </li>
              <li>
                <Link
                  to="/search?category=Coastal+Villa"
                  className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                >
                  Villas
                </Link>
              </li>
              <li>
                <Link
                  to="/search?category=Boutique+Loft"
                  className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                >
                  Apartments
                </Link>
              </li>
              <li>
                <Link
                  to="/assistant"
                  className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                >
                  AI Curated
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-2">
            <h2 className="font-sans text-[11px] font-medium uppercase tracking-[0.18em] text-[#1F2720]/50">
              Trips &amp; Account
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/wishlist"
                  className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                >
                  Saved Stays
                </Link>
              </li>
              <li>
                <Link
                  to="/my-bookings"
                  className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                >
                  My Bookings
                </Link>
              </li>
              <li>
                <Link
                  to="/profile"
                  className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                >
                  Profile
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="text-[#1F2720]/75 transition-colors hover:text-[#2E3A2F]"
                >
                  Sign in
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-[#1F2720]/10 pt-6 text-[11px] uppercase tracking-[0.14em] text-[#1F2720]/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 StayFinder AI · Curated Indian Stay Discovery</p>
          <p>Seeded demonstration listings only · No live payments</p>
        </div>
      </div>
    </footer>
  );
}
