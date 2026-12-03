import { useState } from 'react';
import { CalendarCheck2, Heart, LogOut, Menu, User, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useWishlist } from '../hooks/useWishlist';
import { BrandMark } from './BrandMark';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { wishlistCount } = useWishlist();
  const { user, profile, isAuthenticated, isLoading, logout } = useAuth();
  const navigate = useNavigate();

  const displayName =
    profile?.fullName?.trim() ||
    user?.fullName?.trim() ||
    user?.email?.split('@')[0] ||
    'Account';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive
        ? 'text-terracotta-dark'
        : 'text-charcoal-soft hover:text-charcoal'
    }`;

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-sand/80 bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-ivory rounded-lg"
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
          className="hidden items-center gap-6 lg:flex"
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
          <NavLink to="/assistant" className={navLinkClass}>
            AI Assistant
          </NavLink>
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

          {!isLoading && isAuthenticated ? (
            <>
              <NavLink
                to="/my-bookings"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                    isActive
                      ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                      : 'border-sand bg-ivory-soft text-charcoal hover:border-charcoal'
                  }`
                }
              >
                <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>My Bookings</span>
              </NavLink>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `inline-flex max-w-[160px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                    isActive
                      ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                      : 'border-sand bg-ivory-soft text-charcoal hover:border-charcoal'
                  }`
                }
              >
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{displayName}</span>
              </NavLink>

              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary px-3.5 py-1.5 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn-secondary px-3.5 py-1.5 text-xs">
                Sign in
              </NavLink>
              <NavLink to="/register" className="btn-primary px-4 py-2 text-xs">
                Register
              </NavLink>
            </>
          )}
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
            <NavLink
              to="/assistant"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              AI Assistant
            </NavLink>
            {!isLoading && isAuthenticated && (
              <NavLink
                to="/my-bookings"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                My Bookings
              </NavLink>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sand/60 pt-3">
              {!isLoading && isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal"
                    onClick={() => setMobileOpen(false)}
                  >
                    <User className="h-3.5 w-3.5 text-terracotta-dark" aria-hidden="true" />
                    {displayName}
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-secondary px-3.5 py-2 text-xs"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="btn-secondary px-4 py-2 text-xs"
                    onClick={() => setMobileOpen(false)}
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className="btn-primary px-4 py-2 text-xs"
                    onClick={() => setMobileOpen(false)}
                  >
                    Create account
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
