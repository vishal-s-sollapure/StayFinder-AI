import { useState } from 'react';
import { Heart, Menu, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useWishlist } from '../hooks/useWishlist';
import { BrandMark } from './BrandMark';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { wishlistCount } = useWishlist();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? 'text-terracotta-dark'
        : 'text-charcoal-soft hover:text-charcoal'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-sand/80 bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory rounded-lg"
          onClick={() => setMobileOpen(false)}
        >
          <BrandMark className="h-9 w-9 transition-transform duration-200 group-hover:scale-105" />
          <div className="flex flex-col">
            <span className="font-display text-xl font-semibold tracking-tight text-charcoal leading-none">
              StayFinder AI
            </span>
            <span className="mt-0.5 text-[11px] font-medium tracking-wide text-charcoal-muted">
              India · Curated Stays
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/search" className={navLinkClass}>
            Explore Stays
          </NavLink>
          <Link
            to="/#destinations"
            className="text-sm font-medium text-charcoal-soft transition-colors hover:text-charcoal"
          >
            Destinations
          </Link>
          <Link
            to="/#ai-assistant"
            className="text-sm font-medium text-charcoal-soft transition-colors hover:text-charcoal"
          >
            AI Stay Assistant
          </Link>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <NavLink
            to="/wishlist"
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                isActive
                  ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                  : 'border-sand bg-ivory-soft text-charcoal hover:border-charcoal'
              }`
            }
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                wishlistCount > 0 ? 'fill-terracotta text-terracotta' : ''
              }`}
              aria-hidden="true"
            />
            Saved ({wishlistCount})
          </NavLink>

          <Link to="/search" className="btn-primary py-2 px-4 text-xs">
            Browse Stays
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            to="/wishlist"
            aria-label={`Saved stays (${wishlistCount})`}
            className="inline-flex items-center gap-1 rounded-xl border border-sand bg-ivory-soft px-2.5 py-2 text-xs font-medium text-charcoal"
            onClick={() => setMobileOpen(false)}
          >
            <Heart
              className={`h-4 w-4 ${
                wishlistCount > 0 ? 'fill-terracotta text-terracotta' : ''
              }`}
              aria-hidden="true"
            />
            <span>{wishlistCount}</span>
          </Link>

          <button
            type="button"
            className="inline-flex items-center justify-center rounded-xl border border-sand bg-ivory-soft p-2 text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-sand bg-ivory px-4 py-4 md:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-3"
          >
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              Home
            </NavLink>
            <NavLink
              to="/search"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              Explore Stays
            </NavLink>
            <NavLink
              to="/wishlist"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              Saved Stays ({wishlistCount})
            </NavLink>
            <Link
              to="/#destinations"
              className="text-sm font-medium text-charcoal-soft hover:text-charcoal"
              onClick={() => setMobileOpen(false)}
            >
              Destinations
            </Link>
            <Link
              to="/#ai-assistant"
              className="text-sm font-medium text-charcoal-soft hover:text-charcoal"
              onClick={() => setMobileOpen(false)}
            >
              AI Stay Assistant
            </Link>
            <div className="pt-2 border-t border-sand/60 flex items-center justify-between">
              <span className="text-xs font-medium text-sage-dark">
                Demo Discovery Preview
              </span>
              <Link
                to="/search"
                className="btn-primary py-2 px-4 text-xs"
                onClick={() => setMobileOpen(false)}
              >
                Browse Stays
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
